"""Read only the two dated LSE reference sheets. No market prices."""
import hashlib
import json
from pathlib import Path
import sys
import openpyxl


def sheet(path, name, header, sha):
    if hashlib.sha256(Path(path).read_bytes()).hexdigest() != sha:
        raise ValueError('LSE_SOURCE_CHANGED')
    book = openpyxl.load_workbook(path, read_only=True)
    try:
        rows = list(book[name].values)
        if 'As at 30 November 2026' not in rows[3]:
            raise ValueError('LSE_DATE')
        return [dict(zip(rows[header], row)) for row in rows[header+1:] if any(row)]
    finally:
        book.close()


companies = sheet(sys.argv[1], 'Companies', 6,
                  '0f98a0f6f29d37353b4d5d038802248876f4028ed3ea105ee5f16186561cd086')
shares = sheet(sys.argv[2], '1.1 Shares', 8,
               '71f80b52b93cacda1a99b6f2e79f9a06116dbc743f8f227a2fb17b79621018c3')
if len(shares) != 1530 or len(companies) != 1497 or any(r['MiFIR Identifier Code'] != 'SHRS' for r in shares):
    raise ValueError('LSE_SCOPE')
json.dump({'companies': companies, 'shares': shares}, sys.stdout, default=lambda value: value.strftime("%d/%m/%Y"))
