import io
import zipfile
from datetime import datetime, date
from prague_daily import review, source

day = date(2026, 12, 18)
now = datetime.fromisoformat("2026-12-18T18:15:00+00:00")
assert source(day, now.replace(minute=14)) is None
assert source(day, now).endswith("/results.ak/pl261218.zip")
shares = [dict(isin="CZ0000000000", mic="XPRA", currency="CZK")]


def test(name="BO261218.csv", session="2026/12/18", price="1.00", volume="1", duplicate=False,
         low="1.00", high="2.00", ak_high=None):
    data = io.BytesIO()
    base = "CZ0000000000,Test,BIC," + session
    bo = base + f",1.00,2.00,{low},{high},{volume},2.00,1\n"
    ak = base + f",2.00,0,0,0,0,{volume},2.00,{session},A,A,A,{low},{ak_high or high},{price},1\n"
    with zipfile.ZipFile(data, "w") as archive:
        archive.writestr(name, bo * (2 if duplicate else 1))
        archive.writestr("AK261218.csv", ak)
    return review(data.getvalue(), day, now, shares)["counts"]


assert test() == {"MATCH_PENDING_ADMISSION": 1}
assert test(price="3.00") == {"CONFLICT": 1}
assert test(volume="0") == {"ZERO_VOLUME_REVIEW": 1}
for params in [dict(session="2026/12/17"), dict(name="RE.zip"), dict(duplicate=True),
               dict(name="Results.old"), dict(price="NaN")]:
    try:
        test(**params)
    except ValueError:
        continue
    raise AssertionError("Invalid input accepted")

# A shared incorrect range cannot validate an otherwise matching pair.
for patch in [dict(low="1.01"), dict(high="1.99"), dict(low=".00"),
              dict(low="3.00", high="1.00"), dict(ak_high="2.01")]:
    assert test(**patch) == {"CONFLICT": 1}
assert test(low=".99", high="2.01") == {"MATCH_PENDING_ADMISSION": 1}

from prague_daily import bic_status, compare, verified_extension

bar = ((1, 2, 1, 2, 10), 'CODE', 1)
for code, expected in [('', 'BIC_MISSING'), ('OTHER', 'BIC_MISMATCH')]:
    other = (bar[0], code, '2026/12/18')
    assert bic_status(bar, other) == bic_status(other, bar) == expected
    assert compare(bar, other, day) == 'CONFLICT'
assert bic_status(None, bar) == 'ROW_MISSING'
assert bic_status(bar, bar) == 'BIC_PRESENT_BOTH'
try:
    verified_extension(b'[]')
except ValueError:
    pass
else:
    raise AssertionError('Unpinned metadata accepted')

packet = io.BytesIO()
with zipfile.ZipFile(packet, 'w') as archive:
    archive.writestr('BO261218.csv', 'CZ0000000000,Test,,2026/12/18,1.00,2.00,1.00,2.00,1,2.00,1\n')
    archive.writestr('AK261218.csv', 'CZ0000000000,Test,,2026/12/18,2.00,0,0,0,0,1,2.00,2026/12/18,A,A,A,1.00,2.00,1.00,1\n')
ext = {'segments': {'Free Market': ['CZ0000000000', 'CZ0000000001']}}
review(packet.getvalue(), day, now, [], {'BO': [], 'AK': []}, ext)
assert ext['checks']['Free Market'] == dict(lines=2, missingBoth=1,
    outcomes={'CONFLICT': 1, 'MISSING_ROW': 1}, identity={'BIC_MISSING': 1, 'ROW_MISSING': 1})
