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
                volume = bar.get('volume')
                if type(volume) not in (int, float) or not 0 < volume < float('inf'):
                    tags[key].add(prefix + 'volume_review')
                elif item.get('eodVerified') is True:
                    tags[key].add(prefix + 'eod_hint_positive_volume')
                else:
                    tags[key].add(prefix + 'positive_volume')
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
