"""Replay historical workbooks against a pinned directory, without retaining prices."""
import hashlib
import json
import runpy
import sys
from collections import Counter, defaultdict
from datetime import date, timedelta
from pathlib import Path

nc = runpy.run_path(str(Path(__file__).with_name('newconnect-start.py')))
previous = Path('research/admission/2026-12-14/newconnect-start.json')


def build(root, year):
    if year not in range(2022, 2026):
        raise ValueError('Unsupported year')
    proof = json.loads(previous.read_bytes())
    raw = (root/'reg').read_bytes()
    if hashlib.sha256(raw).hexdigest() != proof['sources']['reg']['sha256']:
        raise ValueError('Directory mismatch')
    names = nc['directory'](raw.decode())
    plan = json.loads(Path('data/europe-admission-plan.json').read_bytes())
    existing = {s['isin'] for m in plan['markets']
                for s in json.loads(Path(m['inventoryFile']).read_bytes())['shares']}
    sessions, missing, counts = [], [], Counter()
    groups = defaultdict(lambda: defaultdict(list))
    day = date(year, 1, 1)
    while day.year == year:
        if day.weekday() < 5:
            path = root / day.strftime('%Y%m%d.xls')
            if not path.exists() or not path.read_bytes().startswith(bytes.fromhex('d0cf11e0')):
                missing.append(day.isoformat())
            else:
                results = nc['warsaw'](path, day, names, existing)
                index = len(sessions)
                sessions.append([day.isoformat(), hashlib.sha256(path.read_bytes()).hexdigest()])
                counts.update(results.values())
                for code, status in results.items():
                    groups[status][code].append(index)
        day += timedelta(days=1)
    if not sessions:
        raise ValueError('No reports')
    checked = set(groups['CHECKED'])
    return dict(mic='XNCO', year=year, directory=str(previous), sessions=sessions,
                url='https://newconnect.pl/pub/NEWCONNECT/statystyki/statystyki_dzienne/NC_YYYYMMDD.xls',
                missingWeekdays=missing, counts=counts, byStatusAndIsin=groups,
                alsoChecked2026=sorted(checked.intersection(proof['XNCO']['checked'])),
                mode='RESEARCH_ONLY', admitted=0, archived=0, confirmedNoTrade=0,
                scope='Zero-based session indices. Current directory match only. No historical membership inferred.',
                next='Check archived issuer and share class, calendar, primary venue, official close and storage, commercial and transfer rights. Review non-CHECKED groups separately.')


if __name__ == '__main__':
    print(json.dumps(build(Path(sys.argv[1]), int(sys.argv[2])), sort_keys=True, separators=(',', ':')))
