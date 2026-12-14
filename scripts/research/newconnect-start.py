"""Offline NewConnect and Prague START diagnostics. Never writes prices."""
import hashlib
import html
import json
import math
import re
import sys
from collections import Counter, defaultdict
from datetime import date, timedelta
from pathlib import Path
from zipfile import BadZipFile


def valid(code):
    if not re.fullmatch('[A-Z]{2}[A-Z0-9]{9}[0-9]', code):
        return False
    digits = ''.join(str(int(c, 36)) for c in code)
    return sum(sum(map(int, str(int(n)*(1+i%2)))) for i, n in enumerate(digits[::-1])) % 10 == 0


def positive(n):
    return type(n) in (int, float) and math.isfinite(n) and n > 0


def classify(prices, trades, volume, value):
    if type(volume) not in (int, float) or not math.isfinite(volume) or volume < 0 or int(volume) != volume:
        return 'VOLUME_REVIEW'
    if trades == volume == value == 0:
        return 'ZERO_REPORTED'
    if not positive(trades) or int(trades) != trades or volume < trades:
        return 'TRADE_REVIEW'
    opening, low, high, last = prices
    if not all(map(positive, prices)) or not low <= min(opening, last) <= max(opening, last) <= high:
        return 'PRICE_REVIEW'
    if not positive(value) or not low*volume-.01 <= value <= high*volume+.01:
        return 'TURNOVER_REVIEW'
    return 'CHECKED'


def directory(raw):
    result = {}
    for block in raw.split('</tr>'):
        code = re.search(r'spolka\?isin=([A-Z0-9]+)"', block)
        ticker = re.search(r'<span class="grey">\(([^()]+)\)</span>', block)
        name = re.search(r'<strong class="name">\s*([^<]+)', block)
        if not code or not ticker or not name:
            continue
        if code[1] in result:
            raise ValueError('Duplicate issuer')
        result[code[1]] = (ticker[1], html.unescape(name[1]).strip())
    if not result:
        raise ValueError('Empty issuer list')
    return result


def screen(row, names, existing):
    code = row[8]
    if code not in names or not valid(code) or names[code][0] != row[11]:
        return 'IDENTITY_REVIEW'
    if code in existing:
        return 'KNOWN_ISIN'
    if not code.startswith('PL') or re.search(r'FUND|ETF|HOLDING|INVEST|SPAC\b|CAPITAL|ASSET|PORTFEL', names[code][1], re.I):
        return 'ISSUER_REVIEW'
    if row[6] not in ('C', 'F') or row[7] not in ('NA', 'NB', 'NF') or row[12] != 'PLN' or row[10]:
        return 'INSTRUMENT_REVIEW'
    return classify((row[16], row[17], row[18], row[13]), *row[23:26])


def warsaw(path, day, names, existing):
    if path.suffix == '.xls':
        import xlrd
        book = xlrd.open_workbook(str(path))
        stamp = book.sheet_by_name('indeksy').cell_value(4, 12)
        sheet = book.sheet_by_name('akcje')
        rows = [sheet.row_values(i) for i in range(sheet.nrows)]
        offset = 21
    else:
        from openpyxl import load_workbook
        book = load_workbook(path, read_only=True, data_only=True)
        try:
            stamp = book['indeksy']['M5'].value
            rows = list(book['akcje'].values)
        finally:
            book.close()
        offset = 23
    if stamp != day.strftime('%Y.%m.%d'):
        raise ValueError('SESSION_MISMATCH')
    if [rows[5][i] for i in (8, 11, 13, 16, 17, 18, offset, offset+1, offset+2)] != [
            'ISIN code', 'Ticker', 'Closing', 'Opening', 'Low', 'High', 'Number', 'Volume', 'Trading']:
        raise ValueError('UNKNOWN_HEADER')
    stocks = [list(r[:21])+[None,None]+list(r[offset:offset+3]) for r in rows[8:] if r[8]]
    counts = Counter(r[8] for r in stocks)
    if not stocks:
        raise ValueError('EMPTY_REPORT')
    return {r[8]: screen(r, names, existing) if counts[r[8]] == 1 else 'DUPLICATE' for r in stocks}


def prague(raw, catalog):
    if '14. 12. 2026' not in raw or 'Description of the Start Market' not in raw:
        raise ValueError('Unexpected START page')
    result = {}
    for block in raw.split('</tr>'):
        link = re.search(r'/en/detail/([A-Z0-9]{12})"', block)
        if not link:
            continue
        code = link[1]
        if code in result:
            raise ValueError('Duplicate START row')
        shares = [s for s in catalog if s['isin'] == code and s['segment']=='Start Market' and s['currency']=='CZK']
        cells = re.findall(r'<td sort-by="([^"]*)"', block)
        if len(shares)!=1 or not valid(code) or not re.search(r'class="isin">\s*'+code+r'\s*</div>', block):
            result[code] = 'REGISTER_REVIEW'
        elif len(cells)<5 or not cells[4].isdigit() or 'pcs' not in block:
            result[code] = 'VOLUME_REVIEW'
        elif int(cells[4]) == 0:
            result[code] = 'ZERO_REPORTED'
        elif 'CZK' in block and positive(float(cells[0])) and cells[2] and positive(float(cells[2])):
            result[code] = 'DELAYED_OPEN_LAST_ONLY'
        else:
            result[code] = 'PRICE_REVIEW'
    if not result:
        raise ValueError('Missing START table')
    return result


def build(root):
    sources = {}
    def record(path, url):
        raw = path.read_bytes()
        sources[path.name] = dict(url=url, sha256=hashlib.sha256(raw).hexdigest())
        return raw

    base = 'https://newconnect.pl/'
    names = directory(record(root/'reg', base+'ajaxindex.php').decode())
    sources['reg']['post'] = (root/'body').read_text()
    existing = {s['isin'] for m in json.load(open('data/europe-admission-plan.json'))['markets']
                for s in json.load(open(m['inventoryFile']))['shares']}
    checks = defaultdict(list)
    repairs = defaultdict(Counter)
    reports = {}
    for path in sorted(root.glob('2026????.xls*')):
        day = date.fromisoformat(path.stem)
        record(path, base+'pub/NEWCONNECT/statystyki/statystyki_dzienne/NC_'+path.name)
        if day.weekday()>=5 or day>date(2026,12,14):
            raise ValueError('Unexpected date')
        if not path.read_bytes().startswith((b'PK',bytes.fromhex('d0cf11e0'))):
            del sources[path.name]
            continue
        if str(day) in reports:
            raise ValueError('Duplicate day')
        try:
            statuses = warsaw(path, day, names, existing)
        except (BadZipFile, ValueError, KeyError) as error:
            sources[path.name]["blocked"] = str(error)
            continue
        reports[str(day)] = dict(Counter(statuses.values()))
        for code, status in statuses.items():
            if status=='CHECKED':
                checks[code].append(str(day))
            elif status!='ZERO_REPORTED':
                repairs[code][status]+=1
    missing = [str(d) for i in range(348) if (d := date(2026, 1, 1)+timedelta(days=i)).weekday()<5 and str(d) not in reports]
    cz = record(root/'cz','https://www.pse.cz/en/market-data/shares/start-market').decode()
    return dict(mode='RESEARCH_ONLY', admitted=0, archived=0, confirmedNoTrade=0,
                XNCO=dict(missingWeekdays=missing, registerRows=len(names), reports=reports, checked=checks, repairs=repairs),
                STRT=prague(cz,json.load(open('data/euronext-prague.json'))['shares']), sources=sources,
                next='Confirm share class vs rights, primary listing and operations. Resolve identity before price exceptions. Verify calendar, official close, storage, commercial use and transfer. Prague page is delayed. Missing days unknown.')


if __name__ == '__main__':
    print(json.dumps(build(Path(sys.argv[1])),sort_keys=True,indent=2))
