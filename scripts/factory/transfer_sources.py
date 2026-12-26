"""Price-free diagnostics for supplied evidence. Never convert or promote fields."""
from collections import defaultdict
from decimal import Decimal

TARGET = {'2026-12-21': ('close', 'slot'), '2026-12-22': ('open', 'open')}


def compare(row, date, bar, instrument):
    if date not in TARGET or bar.get('date') != date:
        return 'session_review'
    if any(not row.get(k) or row[k] != instrument.get(k) for k in ('mic', 'isin')):
        return 'listing_review'
    if not instrument.get('symbol'):
        return 'missing_symbol'
    if row['symbol'] != instrument['symbol']:
        return 'symbol_review'
    field, original = TARGET[date]
    if not bar.get(field) or not row.get(original):
        return 'missing_value'
    a, b = Decimal(str(row[original])), Decimal(str(bar[field]))
    if not a.is_finite() or not b.is_finite() or min(a,b) <= 0:
        return 'invalid_value'
    if not row.get('currency') or row['currency'] != instrument.get('currency'):
        return 'unit_review'
    if a == b:
        return 'equal'
    if a == b * 100:
        return 'register_100x'
    if b == a * 100:
        return 'source_100x'
    return 'difference'


def volume_state(bar):
    """A zero quantity does not prove absence of trades."""
    volume, trades = bar.get('volume'), bar.get('trades')
    if volume is None:
        return 'volume_missing'
    if type(volume) not in (int, float) or not 0 <= volume < float('inf'):
        return 'volume_invalid'
    if trades is not None and (type(trades) is not int or trades < 0):
        return 'trade_count_invalid'
    if volume == 0:
        return 'zero_with_trades' if trades else 'volume_zero'
    if trades == 0:
        return 'positive_without_trades'
    return 'positive_volume'


def review_candidates(candidates, flags):
    # Allow independently labelled references only when volume evidence clashes.
    if flags.intersection({'volume_conflict', 'zero_volume'}):
        return [x for x in candidates if x[3] in ('prior', 'zero_volume', 'reference')]
    return candidates


def diagnostics(register, cache, originals):
    tags = defaultdict(set)
    for packet in cache.values():
        for item in packet['arr']:
            instrument = item['instrument']
            key = instrument.get('mic'), instrument.get('isin')
            row = register.get(key)
            if not row or row['complete'] is not True:
                continue
            for bar in item.get('bars') or []:
                date = bar.get('date')
                if date not in TARGET:
                    continue
                field = TARGET[date][0]
                prefix = 'cache_' + field + '_'
                state = compare(row, date, bar, instrument)
                tags[key].add(prefix + state)
                if date in (item.get('conflictDates') or []):
                    tags[key].add(prefix + 'conflict')
                    continue
                if state != 'equal':
                    continue
                volume = volume_state(bar)
                if volume == 'positive_volume' and item.get('eodVerified') is True:
                    volume = 'eod_hint_positive_volume'
                tags[key].add(prefix + volume)
    for source in originals:
        key = source['mic'], source['isin']
        row = register.get(key)
        date = source['date']
        if not row or row['complete'] is not True or date not in TARGET:
            continue
        instrument = dict(source, symbol=source.get('ticker') or source.get('symbol'))
        state = compare(row, date, source, instrument)
        tags[key].add('file_' + TARGET[date][0] + '_' + state)
    return tags
