"""Price-free comparison with PSE instrument tables. No collection or storage."""
from collections import Counter, defaultdict
from datetime import date
import hashlib
import json
import re
from pathlib import Path
from prague_daily import review, require, source

ROOT = 'https://www.pse.cz/en/market-data/'
GROUPS = {
    'shares': ['prime-market', 'standard-market', 'start-market', 'free-market'],
    'debt-securities': ['corporate-sector', 'financial-sector', 'other-debt-securities', 'public-sector'],
    'investment-funds': ['etfs', 'foreign-investment-funds', 'qualified-investors-funds'],
    'structured-products': ['certificates', 'warrants']
}
PATHS = [group + '/' + segment for group, segments in GROUPS.items() for segment in segments]


def digest(raw):
    return hashlib.sha256(raw).hexdigest()


def table(raw):
    require(0 < len(raw) <= 8000000)
    tables = re.findall(r'<table\b[^>]*>(.*?)</table>', raw.decode('utf8'), re.S | re.I)
    require(len(tables) == 1)
    ids = []
    for row in re.findall(r'<tr\b[^>]*>(.*?)</tr>', tables[0], re.S | re.I):
        if not re.search(r'<td\b', row, re.I):
            continue
        links = re.findall(r'/detail/([A-Z]{2}[A-Z0-9]{9}\d)\b', row)
        require(len(links) == 1)
        ids.append(links[0])
    require(ids and len(set(ids)) == len(ids))
    return set(ids)


def group_rows(ids, index):
    def group(key):
        paths = index.get(key, [])
        if not paths:
            return 'UNRESOLVED'
        return paths[0] if len(paths) == 1 else 'MULTIPLE'
    return dict(sorted(Counter(group(key) for key in ids).items()))


def bind(details, index, catalog):
    known = {s['isin'] for s in catalog}
    tickers, hashes, ids = set(), set(), set()
    lines = []
    for item in details:
        isin, path, fields = item['isin'], item['path'], item['fields']
        require(path in ('shares/start-market', 'shares/free-market'))
        segment = path.split('/')[1].replace('-', ' ').title()
        require(index.get(isin) == [path] and isin not in known and isin not in ids)
        require(fields['Market Segment'] == segment and fields['Trading Currency'] == 'CZK')
        require(fields['Type Of Security'] == 'Shares')
        ticker = fields['Ticker Xetra®']
        require(re.fullmatch('[A-Z0-9.-]{1,12}', ticker) and ticker not in tickers)
        require(re.fullmatch('[a-f0-9]{64}', item['sha256']) and item['sha256'] not in hashes)
        ids.add(isin)
        tickers.add(ticker)
        hashes.add(item['sha256'])
        lines.append(dict(mic='XPRA', isin=isin, segment=segment, currency='CZK', xetra=ticker))
    return lines


def compare(pages, packages, now, details=()):
    index = defaultdict(list)
    result = dict(tables={}, sessions={}, storedPairs=0, publicationApproved=False, modelInput=False)
    for path in PATHS:
        if path not in pages:
            continue
        data = pages[path]
        ids = table(data)
        for key in ids:
            index[key].append(path)
        result['tables'][path] = dict(source=ROOT+path, sha256=digest(data), lines=len(ids))
    result['missingTables'] = sorted(set(PATHS)-pages.keys())
    window = json.loads(Path('research/admission/2026-12-19/prague-window.json').read_text())
    raw = Path('data/euronext-prague.json').read_bytes()
    require(digest(raw) == window['inventorySha256'])
    shares = json.loads(raw)['shares']
    result['catalog'] = group_rows([s['isin'] for s in shares], index)
    extra = bind(details, index, shares)
    result['detailCount'] = len(extra)
    result['detailsSha256'] = digest(json.dumps(details, sort_keys=True).encode())
    result['observedAt'] = now.isoformat()
    for item in window['sources']:
        day = date.fromisoformat(item['session'])
        data = packages[item['session']]
        require(source(day, now) == item['source'] and digest(data) == item['sha256'])
        outside = {'BO': [], 'AK': []}
        review(data, day, now, shares, outside)
        bo, ak = set(outside['BO']), set(outside['AK'])
        require(bo == ak)
        checks = review(data, day, now, extra)['listings']
        segments = defaultdict(Counter)
        for line in extra:
            segments[line['segment']][checks[line['isin']]] += 1
        result['sessions'][str(day)] = dict(source=item['source'], sha256=item['sha256'],
                                          extra=len(bo), segmentChecks=segments, groups=group_rows(bo, index))
    return result


if __name__ == '__main__':
    import sys
    from datetime import datetime
    try:
        folder = Path(sys.argv[1])
        pages = {p: (folder / (p + '.html')).read_bytes() for p in PATHS}
        packages = {d: (folder / ('pl' + d.replace('-', '')[2:] + '.zip')).read_bytes()
                    for d in ('2026-12-17', '2026-12-18')}
        details = json.loads(Path(sys.argv[2]).read_bytes())
        print(json.dumps(compare(pages, packages, datetime.now().astimezone(), details), indent=2))
    except Exception:
        sys.exit('XPRA_UNIVERSE_INVALID')
