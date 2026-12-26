"""Immutable review metadata only. Never write prices or touch the live factory."""
import hashlib
import json
import os
import sqlite3
import tempfile
from pathlib import Path

FIELDS = (('2026-12-21', 'close'), ('2026-12-22', 'open'))


def classify(states):
    for state in ('identity_or_unit_review', 'unit_review', 'conflict',
                  'trade_review', 'missing'):
        if state in states:
            return state
    if states == ['existing', 'existing']:
        return 'both_match'
    if 'existing' in states:
        return 'one_matches'
    return 'unconfirmed'


def complete_rows(register, evidence, flags, tags=None):
    entries = {}
    for mic, isin, date, field, source, pos, state, _ in evidence:
        if source != 'register.json':
            continue
        row = register[pos]
        ident = (mic, isin, date, field)
        if ((row['mic'], row['isin']) != (mic, isin) or
                (date, field) not in FIELDS or ident in entries):
            raise ValueError('INVALID_REGISTER_LINK')
        entries[ident] = state
    for pos, row in enumerate(register):
        if row['complete'] is not True:
            continue
        key = row['mic'], row['isin']
        states = [entries.get((*key, date, field), 'missing') for date, field in FIELDS]
        concerns = sorted({flag for _, field in FIELDS for flag in flags.get((key, field), ())})
        yield (*key, pos, *states, classify(states), ','.join(concerns),
               ','.join(sorted((tags or {}).get(key, ()))))


def persist(root, manifest, rows):
    root = Path(root).resolve()
    if (not root.is_dir() or root.stat().st_uid != os.getuid() or
            root.stat().st_mode & 0o077 or root.is_relative_to(Path.cwd())
            or root in Path.cwd().parents):
        raise ValueError('PRIVATE_DIRECTORY')
    rows = sorted(rows)
    digest = hashlib.sha256(json.dumps([manifest, rows]).encode()).hexdigest()
    target = root / ('transfer-review-' + digest + '.sqlite')
    if not target.exists():
        fd, name = tempfile.mkstemp(dir=root)
        os.close(fd)
        try:
            db = sqlite3.connect(name)
            try:
                with db:
                    db.execute('CREATE TABLE origin(manifest TEXT PRIMARY KEY)')
                    db.execute('INSERT INTO origin VALUES (?)', (manifest,))
                    db.execute('''CREATE TABLE review(
                        mic TEXT, isin TEXT, source_row INTEGER UNIQUE NOT NULL,
                        close21 TEXT NOT NULL, open22 TEXT NOT NULL,
                        result TEXT NOT NULL, flags TEXT NOT NULL, diagnostics TEXT NOT NULL,
                        PRIMARY KEY(mic, isin)) WITHOUT ROWID''')
                    db.executemany('INSERT INTO review VALUES (?,?,?,?,?,?,?,?)', rows)
            finally:
                db.close()
            os.link(name, target)
        finally:
            os.unlink(name)
        directory = os.open(root, os.O_DIRECTORY)
        try:
            os.fsync(directory)
        finally:
            os.close(directory)
    stat = target.lstat()
    if (target.is_symlink() or not target.is_file() or stat.st_nlink != 1
            or stat.st_uid != os.getuid() or stat.st_mode & 0o077):
        raise ValueError('PRIVATE_LEDGER')
    db = sqlite3.connect(target.as_uri() + '?mode=ro&immutable=1', uri=True)
    try:
        db.execute('PRAGMA trusted_schema=OFF')
        if (db.execute('PRAGMA integrity_check').fetchall() != [('ok',)] or
                db.execute('SELECT * FROM origin').fetchall() != [(manifest,)] or
                db.execute('SELECT * FROM review ORDER BY mic,isin').fetchall() != rows):
            raise ValueError('LEDGER_CHANGED')
    finally:
        db.close()
    return target
