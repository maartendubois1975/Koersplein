import contextlib
import datetime as dt
import io
import os
import runpy
import urllib.error
import urllib.request
from unittest.mock import patch

api = runpy.run_path('scripts/research/eod-sample.py')
day = dt.date(2026, 1, 2)
row = dict(date=str(day), open=13579, close=24680)
for symbol in api['REFERENCE']:
    assert 'both=1' in api['audit'](symbol, [row], dt.date.today())
for bad in ([], [row, row], [dict(date='2026-02-30')], [dict(date='2026-01-03')]):
    try:
        api['index'](bad, day)
    except ValueError:
        continue
    raise AssertionError()
assert api['compare']({day: dict(open=13579, close=42)}, {day: row}) == (
    'open_equal_common_expected=1/1/1 close_equal_common_expected=0/1/1')
assert not any(map(api['price'], [0, None, False, -1, '1']))
assert len(set(api['SYMBOLS'])) == len(api['SYMBOLS']) == 18
for case, count in [('empty', 0), ('401', 1), ('402', 1), ('429', 1), ('404', 18), ('bad', 18), ('ok', 22)]:
    def fetch(url, timeout):
        assert url.startswith(('https://eodhd.com/api/eod/', 'https://eodhd.com/api/real-time/'))
        if case.isdigit():
            raise urllib.error.HTTPError(url, int(case), 'hidden', {}, None)
        return io.BytesIO(b'hidden' if case == 'bad' else b'[{"date":"2026-01-02","open":13579,"close":24680}]')
    out = io.StringIO()
    with patch.dict(os.environ, TOKEN='hidden' if count else ''), patch.object(
            urllib.request.OpenerDirector, 'open', side_effect=fetch) as f, contextlib.redirect_stdout(out):
        try:
            api['main']()
        except SystemExit:
            assert case != 'ok'
        else:
            assert case == 'ok' and out.getvalue().count('both=1') == 18
        assert f.call_count == count
        assert all(s not in out.getvalue() for s in ('hidden', '13579', '24680'))
q = dict(code='MC.PA', timestamp=1767355200, open=13579, previousClose=24680)
history = {day: row, dt.date(2025, 12, 31): row}
assert api['snapshot']('MC.PA', q, history, day).count('equal') == 2
assert 'UNKNOWN' in api['snapshot']('KBC.BR', q, history, day)
assert 'unchecked' in api['snapshot']('MC.PA', q, {}, day)
assert 'different' in api['snapshot']('MC.PA', dict(q, open=7), history, day)
print('EOD diagnostic fixtures passed')
