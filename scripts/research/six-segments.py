"""Extract dated reference metadata only from the previously checked SIX files."""
import csv
from datetime import date
import gzip
import hashlib
import io
import json
from pathlib import Path
import sys


def extract(folder):
    sources = json.loads(Path('research/admission/2026-12-14/central-europe.json').read_text())['sources']
    observations = []
    for month in range(1, 12):
        period = f'2026{month:02}'
        url = 'https://www.six-group.com/dam/download/market-data/statistics/monthly-report/mtd/2026/monthly-trade-data-' + period + '.csv'
        source, = [s for s in sources if s['url'] == url]
        path = folder / source['file']
        raw = gzip.decompress(path.read_bytes()) if path.suffix == '.gz' else path.read_bytes()
        if hashlib.sha256(raw).hexdigest() != source['sha256']:
            raise ValueError('SIX_HASH_' + period)
        rows = csv.DictReader(io.StringIO(raw.decode('utf-8-sig')), delimiter=';')
        rows.fieldnames = ['ISIN' if k == 'Isin' else k for k in rows.fieldnames]
        if len(set(rows.fieldnames)) != len(rows.fieldnames):
            raise ValueError('DUPLICATE_COLUMN')
        for row in rows:
            if row['Instrument Sub Type'] not in ('Registered Share', 'Bearer Share'):
                continue
            day = row['Trade Date']
            if date.fromisoformat(day).isoformat() != day or day.replace('-', '')[:6] != period:
                raise ValueError('SIX_DATE')
            observations.append([row[k].strip() for k in (
                'ISIN', 'Trading Currency Code', 'Trade Date', 'Six Product Segment Desc',
                'Valor Number', 'Issuer', 'Instrument Sub Type')])
    return observations


if __name__ == '__main__':
    json.dump(extract(Path(sys.argv[1])), sys.stdout, ensure_ascii=False)
