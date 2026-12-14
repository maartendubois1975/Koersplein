"""Offline venue reconciliation. No orders, price imports or publication."""
import csv
import gzip
import hashlib
import html
import io
import json
import re
import sys
from collections import Counter, defaultdict
from datetime import date, datetime, timezone
from pathlib import Path

PROOF = Path('research/admission/2026-12-14')
FRA = 'https://www.cashmarket.deutsche-boerse.com/resource/blob/2289108/22e9c620ee0128ee6243d78bf9b7f67d/data/t7-xfra-BF-allTradableInstruments.csv'
NGM = 'https://www.ngm.se/en/our-companies-eng'


def clean(value):
    return ' '.join(html.unescape(re.sub('<[^>]+>', ' ', value)).split())


def swedish_days(page):
    days = {}
    for table in re.findall('<table.*?</table>', page, re.S):
        if not clean(table).startswith('Date Description Sweden Finland Norway Denmark'):
            continue
        for tr in re.findall('<tr.*?</tr>', table, re.S):
            cells = [clean(x) for x in re.findall('<td.*?>(.*?)</td>', tr, re.S)]
            if not cells or not cells[0].startswith(('2026-', '2027-')):
                continue
            d = date.fromisoformat(cells[0]).isoformat()
            if len(cells) != 6 or d in days or cells[2] not in ('Closed', 'Half day', ''):
                raise ValueError('calendar schema '+d)
            if cells[2]:
                days[d] = cells[2]
    if not days:
        raise ValueError('empty calendar')
    return days


def active(row, day):
    if (row['MIC Code'], row['Instrument Type'], row['Currency']) != ('XFRA','CS','EUR'):
        return False
    if row['Instrument Status'] != 'Active' or row['Product Status'] != 'Active':
        return False
    if row['DisableOnBookTrading'] != 'N' or not row['Mnemonic'].strip():
        return False
    start, end = row['First Trading Date'], row['Last Trading Date']
    return bool(start and date.fromisoformat(start) <= day and (not end or day <= date.fromisoformat(end)))


def parse_fra(raw, day, venues):
    lines = io.StringIO(raw.decode('latin1'))
    if next(lines).strip() != 'Market:;XFRA' or next(lines).strip() != day.strftime('Date Last Update:;%d.%m.%Y'):
        raise ValueError('wrong venue or date')
    index = defaultdict(list)
    for row in csv.DictReader(lines, delimiter=';'):
        if active(row, day):
            index[row['ISIN']].append(row)
    results = {}
    for mic, source in venues.items():
        matches, held = [], []
        for segment, ids in source['references'].items():
            for isin in ids:
                found = index.get(isin, [])
                if len(found)!=1:
                    held.append([isin,'AMBIGUOUS' if found else 'NO_ACTIVE_MATCH'])
                elif found[0]['Primary Market MIC Code'] != segment:
                    held.append([isin,'PRIMARY_CONFLICT'])
                else:
                    matches.append(isin)
        results[mic] = dict(matches=sorted(matches), repairs=held,
                            newMatches=sorted(set(matches).intersection(source['newReferences'])))
    return results


def screen(records):
    names = Counter(clean(name).casefold() for name, link in records)
    review, held = [], []
    for name, link in records:
        if name and link and '?CompanyId=' in link:
            held.append([name,'NO_INSTRUMENT_ID'])
        elif not name or not link or names[clean(name).casefold()] != 1:
            held.append([name,'DUPLICATE_OR_INCOMPLETE'])
        elif re.search(r'\b(?:fund|etf|etn|holding|holdings|spac|investment|ventures|capital|warrant|acquisition)\b',name,re.I):
            held.append([name,'VEHICLE_REVIEW'])
        else:
            review.append([name, link])
    return dict(review=review, repairs=held, identity='DIRECTORY_ONLY')


def build(folder):
    sources = []
    def get(file, url):
        path = folder / file
        raw = path.read_bytes()
        if file.endswith('.gz'):
            raw = gzip.decompress(raw)
        sources.append(dict(file=file, url=url, sha256=hashlib.sha256(raw).hexdigest(),
                            observedAt=datetime.fromtimestamp(path.stat().st_mtime, timezone.utc).isoformat()))
        return raw

    venues = json.loads((PROOF/'regional-venues.json').read_text())['venues']
    raw = get('fra.gz',FRA)
    comparisons = parse_fra(raw, date.fromisoformat(sources[-1]['observedAt'][:10]), venues)
    spot = get('f5','https://spotlightstockmarket.com/en/market-overview/our-companies/').decode()
    data = [json.loads(x) for x in re.findall(r'data-initial>(.*?)</script>',spot,re.S) if '"industry"' in x]
    if len(data)!=1:
        raise ValueError('Spotlight directory')
    rows = [(x['heading'],x['url']) for x in data[0]['results']]
    if not rows or any(not re.fullmatch(r'/en/companies/irabout\?(?:InstrumentId=XSAT[A-Z0-9]+|CompanyId=[0-9]+)',url) for _,url in rows):
        raise ValueError('Spotlight instrument')
    ngm = []
    for i in range(1,8):
        page = get('f6' if i==1 else 'ng'+str(i), NGM+('' if i==1 else '?page='+str(i))).decode()
        links = re.findall(r'<h2 class="h5">\s*<a href="([^"]+)">(.*?)</a>\s*</h2>',page,re.S)
        if not links or len(links)!=page.count('<h2 class="h5">') or ('" class="next"' in page)!=(i<7):
            raise ValueError('NGM page '+str(i))
        ngm.extend((clean(name),html.unescape(url)) for url,name in links)
    cal=swedish_days(get('ngcal','https://www.ngm.se/en/tradinghours-and-holidays').decode())
    return dict(sources=sources, frankfurtComparisons=comparisons, XSAT=screen(rows), XNGM=screen(ngm),
                exceptionsSweden=cal, XHAN=dict(status='BLOCKED',url='https://www.boerse-hannover.de/aktien/',http=403),
                admitted=0, archiveAllowed=False, publication=False,
                next='Verify issuer activity, exact local ISIN and primary listing. Resolve daily data, storage, commercial and transfer rights.')


if __name__ == '__main__':
    print(json.dumps(build(Path(sys.argv[1])),ensure_ascii=False))
