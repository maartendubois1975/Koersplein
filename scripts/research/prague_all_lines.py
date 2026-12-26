"""Reconcile current PSE membership to the delayed price list, without retaining quotes."""
import sys, json, io, zipfile, subprocess
from collections import Counter
from datetime import date, datetime
from pathlib import Path
from prague_daily import parse, compare, source, review, require, bic_status
from prague_universe import table, ROOT, GROUPS, digest

def reconcile(pages, raw, day, now):
    require(set(pages) == set(GROUPS['shares']))
    catalog = json.loads(Path('data/euronext-prague.json').read_bytes())['shares']
    known = {s['isin'] for s in catalog}
    outside = {'BO': [], 'AK': []}
    report = review(raw, day, now, catalog, outside)
    seen, segments = set(), {}
    with zipfile.ZipFile(io.BytesIO(raw)) as archive:
        bo, ak = [parse(archive.read(f'{k}{day:%y%m%d}.csv'), k, day, set(), {'BO': [], 'AK': []})
                  for k in ('BO', 'AK')]
    for name, page in pages.items():
        ids = table(page)
        require(not seen.intersection(ids))
        seen.update(ids)
        states = Counter(compare(bo.get(i), ak.get(i), day) for i in ids)
        identity = Counter(bic_status(bo.get(i), ak.get(i)) for i in ids)
        segments[name] = dict(lines=len(ids), catalogOverlap=len(ids & known),
                              checks=states, identity=identity, sha256=digest(page))
    return dict(session=str(day), source=report['source'], sha256=report['sha256'],
                segments=segments, total=len(seen), absentFromCatalog=len(seen-known),
                absentFromCurrentLists=len(known-seen), outsideLists=len((bo.keys() | ak.keys())-seen),
                membershipAsOf=now.date().isoformat(), officialPairsArchived=0,
                historicalMembershipConfirmed=False, publicationApproved=False, modelInput=False)

def fetch(url, limit):
    return subprocess.check_output(['curl','-fsS','--max-time','25','--max-filesize',str(limit),url],
                                   stderr=subprocess.DEVNULL)

if __name__ == '__main__':
    try:
        day = date.fromisoformat(sys.argv[1])
        require(day >= date(2026,12,21))
        subprocess.run(['node','--input-type=module','-e',
            "import {sessionCalendar,latestClosedSession} from './scripts/history/trading-calendar.mjs';const d=process.argv[1];if(!sessionCalendar('XPRA',d).open||d>latestClosedSession('XPRA'))process.exit(1)",str(day)],check=True)
        url = source(day, datetime.now().astimezone())
        require(url and digest(fetch('https://ftp.pse.cz/readmeen.htm',100000)) ==
                '1bad756350280ecc3d2d3f728a4c0e2ba46f5d37abc3a51a1e835cd1e9e9284b')
        raw = fetch(url,4000000)
        pages = {name:fetch(ROOT+'shares/'+name,8000000) for name in GROUPS['shares']}
        print(json.dumps(reconcile(pages, raw, day, datetime.now().astimezone())))
    except Exception:
        sys.exit('PSE_COMPARISON_REJECTED')
