"""Extract only listing metadata from Borsa Italiana, without retaining quotes."""
import hashlib
import html
import json
import re
import sys


def extract(raw, isin):
    if not re.fullmatch('[A-Z]{2}[A-Z0-9]{9}[0-9]', isin):
        raise ValueError('ISIN')
    page = raw.decode('utf-8')
    fields = {}
    for label, key in [('Isin Code', 'isin'), ('Market/Segment', 'segment'),
                       ('Alphanumeric Code', 'symbol')]:
        values = re.findall(r'<strong>'+label+r'</strong>\s*</span>\s*</td>\s*<td>\s*<span[^>]*>([^<]+)</span>', page)
        if len(values) != 1 or not values[0].strip():
            raise ValueError(key)
        fields[key] = html.unescape(values[0]).strip()
    links = re.findall(r'href="https://www\.borsaitaliana\.it/borsa/azioni/scheda/'+isin+
                       r'-([A-Z0-9]{4})\.html\?lang=en"', page)
    if fields['isin'] != isin or len(set(links)) != 1:
        raise ValueError('LINK')
    return dict(**fields, mic=links[0], sha256=hashlib.sha256(raw).hexdigest())


if __name__ == '__main__':
    print(json.dumps(extract(sys.stdin.buffer.read(), sys.argv[1])))
