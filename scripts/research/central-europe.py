"""Read-only source diagnostics. Requires xlrd 2.0.1 for official GPW workbooks."""
import csv
import gzip
import hashlib
import io
import json
import math
import re
import sys
from collections import Counter, defaultdict
from datetime import date, datetime, timezone
from pathlib import Path


def classify(values):
    try:
        volume, trades = map(float, values[-2:])
    except (TypeError, ValueError):
        return 'VOLUME_UNVERIFIED'
    if not volume.is_integer() or volume < 0:
        return 'VOLUME_UNVERIFIED'
    if not trades.is_integer() or trades < 0:
        return 'TRADES_UNVERIFIED'
    if volume == trades == 0:
        return 'ZERO_REPORTED'
    if not volume or not trades:
        return 'CONFLICT'
    try:
        opening, high, low, close = map(float, values[:4])
    except (TypeError, ValueError):
        return 'PRICE_UNVERIFIED'
    if all(math.isfinite(x) and low <= x <= high for x in (opening, high, low, close)) and low > 0:
        return 'CHECKED'
    return 'PRICE_UNVERIFIED'


def london(html):
    days = {}
    for row in re.findall(r'<tr\b[^>]*>(.*?)</tr>', html, re.S):
        text = ' '.join(re.sub('<[^>]+>', ' ', row).split())
        match = re.search(r'\d{1,2} [A-Za-z]+ 202[67]', text)
        if not match:
            continue
        day = datetime.strptime(match[0], '%d %B %Y').date().isoformat()
        if day in days:
            raise ValueError('duplicate exception')
        if 'NON-trading day' in text:
            days[day] = 'CLOSED'
        elif '12:30' in text and 'half day' in text.lower():
            days[day] = 'HALF'
        else:
            raise ValueError(text[:100])
    if not days:
        raise ValueError('missing LSE exceptions')
    return days


def report(folder):
    import xlrd
    sources, repairs, markets = [], [], {}
    inventories = {}
    for city in ['london', 'zurich', 'warsaw', 'prague']:
        catalog = json.loads(Path(f'data/euronext-{city}.json').read_text())
        inventories[catalog['shares'][0]['mic']] = {s['isin']: s for s in catalog['shares']}

    def capture(name, url):
        path = folder / name
        raw = path.read_bytes()
        if name.endswith('.gz'):
            raw = gzip.decompress(raw)
        sources.append(dict(file=name, url=url, sha256=hashlib.sha256(raw).hexdigest(),
                            observedAt=datetime.fromtimestamp(path.stat().st_mtime, timezone.utc).isoformat()))
        return raw

    def summarize(mic, rows):
        series = defaultdict(dict)
        dates = set()
        for isin, day, currency, values in rows:
            if date.fromisoformat(day).weekday() >= 5:
                raise ValueError(day)
            dates.add(day)
            share = inventories[mic].get(isin)
            if not share:
                continue
            status = classify(values) if share['currency'] == currency else 'CURRENCY_REVIEW'
            series[isin][day] = 'DUPLICATE' if day in series[isin] else status
        ordered = sorted(dates)
        totals, history = Counter(), {}
        for isin in inventories[mic]:
            found = series.get(isin, {})
            if not found:
                repairs.append([mic, isin, 'NO_ELIGIBLE_SERIES'])
                continue
            valid = []
            issues = defaultdict(list)
            for i, day in enumerate(ordered):
                status = found.get(day, 'MISSING')
                totals[status] += 1
                if status == 'CHECKED':
                    valid.append(day)
                else:
                    issues[status].append(i)
            history[isin] = [len(valid), min(valid, default=None), max(valid, default=None)]
            if issues:
                repairs.append([mic, isin, issues])
        markets[mic] = dict(observedDates=ordered, counts=totals, history=history)

    issuers = defaultdict(set)

    def swiss():
        for month in range(1, 12):
            period = f'2026{month:02}'
            name = f'six{month:02}.gz' if month < 9 else f'f{month-8}'
            url = 'https://www.six-group.com/dam/download/market-data/statistics/monthly-report/mtd/2026/monthly-trade-data-'+period+'.csv'
            raw = capture(name, url)
            rows = csv.DictReader(io.StringIO(raw.decode('utf-8-sig')), delimiter=';')
            rows.fieldnames = ['ISIN' if k == 'Isin' else k for k in rows.fieldnames]
            for r in rows:
                if r['Six Product Segment Desc'] not in ('Blue Chip Shares', 'Mid & Small Cap Shares', 'Sparks Shares'):
                    continue
                if r['Instrument Sub Type'] not in ('Registered Share', 'Bearer Share') or r['Trading Currency Code'] != 'CHF':
                    continue
                day = r['Trade Date']
                if not day.replace('-', '').startswith(period):
                    raise ValueError(day)
                issuers[r['ISIN']].add(r['Issuer'].strip())
                yield r['ISIN'], day, 'CHF', [r[k] for k in ('Opening Price Chf', 'Daily High Price Chf',
                    'Daily Low Price Chf', 'Closing Price Chf', 'Daily Volume', 'Number Of Trades')]

    def polish():
        for d in ['03','04','07','08','09','10','11']:
            raw = capture('f4' if d == '11' else 'gpw'+d,
                          'https://www.gpw.pl/archiwum-notowan?fetch=1&type=10&instrument=&date='+d+'-12-2026')
            sheet = xlrd.open_workbook(file_contents=raw).sheet_by_index(0)
            if sheet.row_values(0)[:11] != ['Data','Nazwa','ISIN','Waluta','Kurs otwarcia','Kurs max',
                    'Kurs min','Kurs zamknięcia','Zmiana','Wolumen','Liczba Transakcji']:
                raise ValueError('GPW schema')
            for i in range(1, sheet.nrows):
                row = sheet.row_values(i)
                if row[0] != '2026-12-'+d:
                    raise ValueError(row[0])
                yield row[2], row[0], row[3], row[4:8]+row[9:11]

    summarize('XSWX', swiss())
    markets['XSWX']['issuerLabels'] = {k: next(iter(v)) for k,v in issuers.items()
        if len(v)==1 and k in inventories['XSWX']}
    summarize('XWAR', polish())
    matched = []
    for segment in ['prime','standard','start']:
        raw = capture('f5' if segment == 'prime' else segment,
                      'https://www.pse.cz/en/market-data/shares/'+segment+'-market').decode()
        pairs = re.findall(r'data-title="([^"]+)">\s*<a href="/en/detail/([A-Z0-9]{12})">\s*([^<]+)</a>', raw)
        if not pairs:
            raise ValueError(segment)
        for symbol, isin, label in pairs:
            s = inventories['XPRA'].get(isin)
            if s and symbol == label.strip() and s['segment'].lower() == segment+' market':
                matched.append(isin)
            else:
                repairs.append(['XPRA',isin,'IDENTITY_REVIEW'])
    markets['XPRA'] = dict(isinSegmentMatches=sorted(set(matched)), tickerVerified=False)
    for isin in inventories['XPRA'].keys()-set(matched):
        repairs.append(['XPRA',isin,'NOT_MATCHED'])
    exceptions = london(capture('f6','https://www.londonstockexchange.com/equities-trading/business-days').decode())
    markets['XLON'] = dict(exceptions=exceptions)
    return dict(sources=sources, markets=markets, repairs=sorted(repairs,key=lambda x:x[:2]),
                publication=False, archiveAllowed=False, admitted=0,
                interpretation='Observed dates only. Missing does not imply no trade. Repair indices are zero-based.',
                next='Verify active issuer, primary listing, session status and commercial storage and transfer rights.')


if __name__ == '__main__':
    print(json.dumps(report(Path(sys.argv[1])), ensure_ascii=False))
