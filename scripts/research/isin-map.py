"""Stream a pinned GLEIF/ANNA file. Retain only requested identifier pairs."""
import hashlib
import json
import sys
from pathlib import Path
from zipfile import ZipFile

SHA = '8faedded5d184bacd56aed993783235e558eb041337d252460b3a59c7cc3202b'
MEMBER = 'lei-isin-20261216T081509.csv'


def extract(path, wanted, day):
    if day == '2026-12-15':
        sha = '643c22f59e7e8db7aedc91456bfbc345c7ffa17c93a03f64a4fb8edf6506211d'
        member = 'lei-isin-20261215T081510.csv'
    elif day == '2026-12-17':
        sha = 'd0e5c855a455224eae00858c2c06f3008de862b338860253ca3010bf4717afa1'
        member = 'lei-isin-20261217T081512.csv'
    elif day == '2026-12-16':
        sha, member = SHA, MEMBER
    else:
        raise ValueError('DAY')
    with Path(path).open('rb') as raw:
        if hashlib.file_digest(raw, 'sha256').hexdigest() != sha:
            raise ValueError('MAPPING_HASH')
        raw.seek(0)
        with ZipFile(raw) as archive:
            if archive.namelist() != [member]:
                raise ValueError('MEMBER')
            with archive.open(member) as rows:
                if next(rows).strip() != b'LEI,ISIN':
                    raise ValueError('COLUMNS')
                for row in rows:
                    lei, isin = row.rstrip().split(b',')
                    if isin in wanted:
                        yield [isin.decode('ascii'), lei.decode('ascii')]


if __name__ == '__main__':
    keys = {value.encode('ascii') for value in json.load(sys.stdin)}
    print(json.dumps(list(extract(sys.argv[1], keys, sys.argv[2]))))
