"""Select only identity and sector columns. Never return turnover or price data."""
from hashlib import sha256
import json
from pathlib import Path
import sys
import openpyxl

path = Path(sys.argv[1])
if sha256(path.read_bytes()).hexdigest() != '141cc89d1d8e51d2a55ec34fc8025b0ce29e16cdbab7b5d1a3e5cb481b0ca84c':
    raise ValueError('LSE_TRADING_HASH')
book = openpyxl.load_workbook(path, read_only=True)
result = {}
for key, title, header, stamp, count in [
    ('month', 'Trading Summary Factsheet', 6, 'For the month of November 2026', 1423),
    ('year', 'Trading Summary Factsheet (YTD)', 5, 'For the period 02 January 2026 to 30 November 2026', 1725)
]:
    rows = list(book[title].iter_rows(min_col=2, max_col=8, values_only=True))
    if rows[3][0] != stamp or rows[header] != (
        'Market', 'Issuer Legal Name', 'Instrument Name', 'ISIN', 'TIDM',
        'Country of Incorporation', 'ICB Sector Name'
    ) or len(rows) != header + 1 + count:
        raise ValueError('LSE_TRADING_SCOPE')
    result[key] = [dict(market=r[0], issuer=r[1], isin=r[3], symbol=r[4], sector=r[6])
                   for r in rows[header+1:]]
book.close()
json.dump(result, sys.stdout)
