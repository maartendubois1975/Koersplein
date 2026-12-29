"""One-off diagnostic. No retained quotes, prices, URLs or response text."""
import datetime as dt
import json
import os
import urllib.error
import urllib.parse
import urllib.request
from decimal import Decimal
from pathlib import Path

# Symbols probe access only. Provider suffixes are not proof of venue.
REFERENCE = {
    'ASML.AS': 'XAMS:NL0010273215',
    'MC.PA': 'XPAR:FR0000121014',
    'KBC.BR': 'XBRU:BE0003565737',
    'EDP.LS': 'XLIS:PTEDP0AM0009',
    'RYA.IR': 'XMSM:IE00BYTBXV33',
}
SYMBOLS = (*REFERENCE, 'ISP.MI', 'HSBA.LSE', 'SAP.XETRA', 'NESN.SW',
           'SAN.MC', 'ERIC-B.ST', 'NOVO-B.CO', 'NOKIA.HE', 'OTE.AT',
           'OMV.VI', 'OTP.BUD', 'TLV.RO', 'HT.ZSE')


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def price(value):
    return type(value) in (Decimal, int) and Decimal(value).is_finite() and value > 0


def index(rows, today):
    if not isinstance(rows, list) or not rows:
        raise ValueError()
    result = {}
    previous = dt.date.min
    for row in rows:
        day = dt.date.fromisoformat(row['date'])
        if day.isoformat() != row['date'] or not previous < day <= today:
            raise ValueError()
        result[day] = row
        previous = day
    return result


def compare(rows, reference):
    stats = []
    for field in ('open', 'close'):
        valid = {d for d in reference if price(reference[d].get(field))}
        common = [d for d in valid if price(rows.get(d, {}).get(field))]
        same = sum(rows[d][field] == reference[d][field] for d in common)
        stats.append(f'{field}_equal_common_expected={same}/{len(common)}/{len(valid)}')
    return ' '.join(stats)


def audit(symbol, rows, today):
    records = index(rows, today)
    counts = [sum(price(r.get(k)) for r in rows) for k in ('open', 'close')]
    both = sum(price(r.get('open')) and price(r.get('close')) for r in rows)
    zero = sum(r.get('volume') == 0 for r in rows)
    summary = (f'rows={len(rows)} open={counts[0]} close={counts[1]} both={both} '
               f'zero_volume={zero} first={min(records)} last={max(records)}')
    if symbol in REFERENCE:
        key = REFERENCE[symbol]
        source = json.loads(Path('data/history', key + '.json').read_bytes(), parse_float=Decimal)
        i = source['instrument']
        if (i['mic'] + ':' + i['isin'], i['symbol'], i['currency']) != (key, symbol.split('.')[0], 'EUR'):
            raise ValueError()
        summary += ' ' + compare(records, index(source['bars'], today))
    return summary


def snapshot(symbol, quote, records, today):
    if quote.get('code') != symbol or type(quote.get('timestamp')) != int:
        return 'IDENTITY_OR_TIME_UNKNOWN'
    # All four probes trade in continental Europe during the UTC calendar day.
    day = dt.datetime.fromtimestamp(quote['timestamp'], dt.timezone.utc).date()
    if day > today:
        return 'FUTURE'
    earlier = [d for d in records if d < day]
    prior = max(earlier, default=None)

    def check(field, date, key):
        value = quote.get(field)
        expected = records.get(date, {}).get(key)
        if not price(value):
            return 'missing'
        if not price(expected):
            return 'present_unchecked'
        return 'equal' if value == expected else 'different'

    opening = check('open', day, 'open')
    previous = check('previousClose', prior, 'close')
    return f'date={day} open={opening} earlier_row={prior} previousClose={previous}'


def main():
    token = os.environ.pop('TOKEN', '').strip()
    if not token or token == 'demo':
        raise SystemExit('SECRET_UNAVAILABLE')
    client = urllib.request.build_opener(NoRedirect)
    query = urllib.parse.urlencode(dict(api_token=token, fmt='json', period='d'))
    today = dt.datetime.now(dt.timezone.utc).date()
    ok = False
    for symbol in SYMBOLS:
        try:
            with client.open('https://eodhd.com/api/eod/' + symbol + '?' + query, timeout=10) as response:
                rows = json.loads(response.read(4000000), parse_float=Decimal)
                result = audit(symbol, rows, today)
        except urllib.error.HTTPError as error:
            result = 'HTTP_' + str(error.code)
        except Exception:
            result = 'REQUEST_OR_FORMAT_ERROR'
        print('EOD_AUDIT', symbol, result)
        ok |= result.startswith('rows=')
        if result in ('HTTP_401', 'HTTP_429', 'HTTP_402'):
            break
        if symbol in ('ASML.AS', 'MC.PA', 'KBC.BR', 'EDP.LS') and result.startswith('rows='):
            try:
                params = urllib.parse.urlencode(dict(api_token=token, fmt='json'))
                url = 'https://eodhd.com/api/real-time/' + symbol + '?' + params
                with client.open(url, timeout=10) as response:
                    quote = json.loads(response.read(65536), parse_float=Decimal)
                    status = snapshot(symbol, quote, index(rows, today), today)
            except urllib.error.HTTPError as error:
                status = 'HTTP_' + str(error.code)
            except Exception:
                status = 'REQUEST_OR_FORMAT_ERROR'
            print('DELAY_CHECK', symbol, status)
            if status in ('HTTP_401', 'HTTP_429', 'HTTP_402'):
                break
    if not ok:
        raise SystemExit('NO_USABLE_RESPONSE')


if __name__ == '__main__':
    main()
