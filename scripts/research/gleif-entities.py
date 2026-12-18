"""Filter the GLEIF Golden Copy in memory without extracting the full CSV."""
import csv
import hashlib
import io
import json
import sys
from pathlib import Path
from zipfile import ZipFile

FIELDS = {
    'lei': 'LEI',
    'name': 'Entity.LegalName',
    'jurisdiction': 'Entity.LegalJurisdiction',
    'category': 'Entity.EntityCategory',
    'status': 'Entity.EntityStatus',
    'expiration': 'Entity.EntityExpirationDate',
    'authority': 'Entity.RegistrationAuthority.RegistrationAuthorityID',
    'number': 'Entity.RegistrationAuthority.RegistrationAuthorityEntityID',
    'registration': 'Registration.RegistrationStatus',
    'validation': 'Registration.ValidationSources',
    'updated': 'Registration.LastUpdateDate',
    'renewal': 'Registration.NextRenewalDate'
}


def select(stream, wanted, expected):
    reader = csv.reader(stream, strict=True)
    columns = next(reader)
    if len(set(columns)) != len(columns):
        raise ValueError('DUPLICATE_COLUMN')
    indices = {key: columns.index(name) for key, name in FIELDS.items()}
    selected = {}
    count = 0
    for row in reader:
        count += 1
        if len(row) != len(columns):
            raise ValueError('ROW_WIDTH')
        lei = row[indices['lei']]
        if lei not in wanted:
            continue
        if lei in selected:
            raise ValueError('DUPLICATE_LEI')
        selected[lei] = {key: row[index] for key, index in indices.items()}
    if count != expected:
        raise ValueError('INCOMPLETE')
    return selected


if __name__ == '__main__':
    day = sys.argv[2] if len(sys.argv) > 2 else '2026-12-16'
    sha, stamp, count = {
        '2026-12-16': ('1c22fa9c90e52e8c00e80cba82eed2f741d63a8e8c236757109060280c2fe627', '20261216-1600', 3530253),
        '2026-12-18': ('3b5f13783371bff9ec944fb47faeb788768cb682995bd6b0b5d2860bd8e48c04', '20261218-0000', 3532420),
    }[day]
    wanted = set(json.load(sys.stdin))
    with Path(sys.argv[1]).open('rb') as raw:
        if hashlib.file_digest(raw, 'sha256').hexdigest() != sha:
            raise ValueError('SOURCE_CHANGED')
        raw.seek(0)
        with ZipFile(raw) as archive:
            if archive.namelist() != [f'{stamp}-gleif-goldencopy-lei2-golden-copy.csv']:
                raise ValueError('MEMBER')
            with archive.open(archive.namelist()[0]) as data:
                text = io.TextIOWrapper(data, encoding='utf-8-sig', newline='')
                print(json.dumps(select(text, wanted, count)))
