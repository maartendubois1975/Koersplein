"""Extract only reference fields from the public NGM equities directory."""
import json
import hashlib
import subprocess
from datetime import datetime, timezone

URL = 'https://ngm-api-prod.vmate.se/instrument/list'


def collect():
    pages = []
    total = None
    for page in range(50):
        query = dict(page=page, size=30, market='equities', instrumentType='ALL')
        raw = subprocess.check_output(['curl', '--max-time', '30', '-fsS', '-H',
                                       'Content-Type: application/json', '--data',
                                       json.dumps(query), URL])
        response = json.loads(raw)
        if total is None:
            total = response['totalNumber']
        if not total or response['totalNumber'] != total or response['offset'] != 30 * page:
            raise ValueError('PAGE_CHANGED')
        if len(response['data']) != min(30, total - 30 * page):
            raise ValueError('PAGE_INCOMPLETE')
        rows = [{k: r[k] for k in ('insref', 'name', 'symbol', 'type', 'isin', 'marketSegment')}
                for r in response['data']]
        pages.append(dict(query=query, sha256=hashlib.sha256(raw).hexdigest(),
                          observed=datetime.now(timezone.utc).isoformat(), rows=rows))
        if (page + 1) * 30 >= total:
            return dict(url=URL, total=total, pages=pages)
    raise ValueError('TRUNCATED')


if __name__ == '__main__':
    print(json.dumps(collect()))
