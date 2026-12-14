"""Screen public BVM equity registers and daily XLS reports offline (xlrd)."""
import hashlib
import html
import json
import math
import re
import sys
import unicodedata
from collections import Counter
from datetime import datetime
from pathlib import Path
from urllib.parse import quote

BASE = 'https://www.bvm.md'
HEADER = ['ISIN', 'SecurityName', 'Shares', 'Volume', 'MinPrice', 'MaxPrice', 'MidPrice', 'NominalPrice']


def valid(code):
    if not re.fullmatch(r'MD[A-Z0-9]{9}\d', code):
        return False
    digits = ''.join(str(int(c, 36)) for c in code)
    total = sum(sum(map(int, str(int(d)*(1+i%2)))) for i, d in enumerate(reversed(digits)))
    return total % 10 == 0


def key(name):
    latin = unicodedata.normalize('NFKD', name.upper()).encode('ascii', 'ignore').decode()
    stripped = re.sub(r'^SA\s+|\s+S\.A\.$', '', latin.strip())
    return re.sub('[^A-Z0-9]', '', stripped)


def register(page, rejected):
    table = page.split('<table id="rm_emitents"', 1)[1].split('</table>', 1)[0]
    records = {}
    for row in re.findall(r'<tr[^>]*>(.*?)</tr>', table, re.S):
        cells = re.findall(r'<td[^>]*>(.*?)</td>', re.sub('<!--.*?-->', '', row, flags=re.S), re.S)
        if not cells:
            continue
        _, raw, code, nominal, issued = cells
        code = code.strip()
        name = html.unescape(re.sub('<[^>]+>', '', raw)).strip()
        if not valid(code):
            rejected.append(code)
            continue
        if code in records or not key(name):
            raise ValueError('Ambiguous BVM register')
        records[code] = (name, float(nominal), int(issued))
    if not records:
        raise ValueError('Empty BVM register')
    return records


def check(row, registry):
    code, name, shares, turnover, low, high, mid, nominal, issued, _, trades = row
    if not valid(code) or code not in registry:
        return 'unmatched'
    issuer, face, count = registry[code]
    if 'provizori' in issuer.lower() or key(name) != key(issuer) or (nominal, issued) != (face, count):
        return 'identityReview'
    if any(type(n) not in (int, float) or not math.isfinite(n) or n <= 0
           for n in (shares, trades, turnover, low, high, mid)):
        return 'unconfirmed'
    if (int(shares) != shares or int(trades) != trades or not trades <= shares <= count
            or not low <= mid <= high or not low*shares-.005 <= turnover <= high*shares+.005):
        return 'inconsistent'
    return 'rangeAndSharesOnly'


def screen(rows, segment, date, registry):
    if [v for v in rows[1] if v] != [date.strftime('%d/%m/%Y')+' '+segment]:
        raise ValueError('Wrong session or segment')
    if 'Market Trades' not in str(rows[4]) or 'Buy and Sell interactive' not in str(rows[7]) or 'Obligatiuni' in str(rows[7]) or rows[8][:8] != HEADER:
        raise ValueError('Unexpected trading section')
    result = Counter()
    active = True
    matched = []
    counts = Counter(r[0] for r in rows[9:] if str(r[0]).startswith('MD'))
    for r in rows[9:]:
        if not str(r[0]).startswith('MD'):
            active = False
            continue
        if not active:
            result['outsideInteractiveShares'] += 1
            continue
        status = check(r, registry) if counts[r[0]] == 1 else 'ambiguous'
        result[status] += 1
        if status == 'rangeAndSharesOnly':
            matched.append(r[0])
    return dict(counts=dict(result), matched=matched)


def build(root):
    import xlrd
    sources = {}

    def read(path):
        filename = path.split('/')[-1]
        data = (root/filename).read_bytes()
        sources[filename] = dict(url=BASE+quote(path), sha256=hashlib.sha256(data).hexdigest())
        return data

    rejected = {"PR": [], "MTF": []}
    registers = {s: register(read("/ro/Shares_"+s).decode(), rejected[s]) for s in rejected}
    index = read('/ro/info').decode()
    sessions = {}
    pattern = r'href="(/fckeditorfiles/statiatica saptamin/(?:statist mtc/)?Statistica_zilnic_(PR|MTF)_(\d\d_\d\d_2026)\.xls)">([\d/]+)</a>'
    for path, segment, stamp, label in re.findall(pattern, index):
        day = datetime.strptime(stamp, '%d_%m_%Y').date()
        if day.strftime('%d/%m/%Y') != label or day.weekday() > 4:
            raise ValueError('Unexpected index date')
        session = f'{segment}-{day}'
        if session in sessions:
            raise ValueError('Duplicate session')
        sheet = xlrd.open_workbook(file_contents=read(path)).sheet_by_index(0)
        sessions[session] = screen([sheet.row_values(i) for i in range(sheet.nrows)], segment, day, registers[segment])
    if not sessions:
        raise ValueError('No daily reports')
    return dict(mic='XMOL', mode='RESEARCH_ONLY', admitted=0, archived=0, confirmedNoTrade=0,
                invalidISIN=rejected, sources=sources, sessions=sessions, registerRows={s: len(r) for s, r in registers.items()},
                restrictions='Primary listing, operations, calendar, storage, commercial reuse and transfer unverified.',
                repairs={'XMOL': 'Obtain official opens and closes. Exclude auctions and offers. Missing reports are unknown.',
                         'XALS': 'https://www.alse.al/ and https://amf.gov.al/ blocked HTTP 403. Retry official equity register.',
                         'XTIR': 'ISO register lacks website. Confirm operating venue with Albanian regulator.'})


if __name__ == '__main__':
    print(json.dumps(build(Path(sys.argv[1])), indent=2, sort_keys=True))
