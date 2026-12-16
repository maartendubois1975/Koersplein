"""Read only pinned ESMA deltas. Preserve changes, including terminations."""
import hashlib
import json
import re
import sys
import xml.etree.ElementTree as ET
from pathlib import Path
from zipfile import ZipFile


def changes(stream, day, wanted, issuers=None):
    pending = b''
    while chunk := stream.read(1024 * 1024):
        *parts, pending = (pending + chunk).split(b'</FinInstrm>')
        for part in parts:
            if b'<FinInstrm>' not in part:
                raise ValueError('RECORD')
            body = part.split(b'<FinInstrm>', 1)[1]
            identifier = re.search(rb'<Id>([A-Z0-9]{12})</Id>', body)
            if not identifier:
                raise ValueError('ISIN')
            isin = identifier[1].decode()
            if issuers is not None:
                issuer = re.search(rb'<Issr>([A-Z0-9]{20})</Issr>', body)
                if not issuer or issuer[1].decode() not in issuers or b'<ClssfctnTp>ES' not in body:
                    continue
            elif isin not in wanted:
                continue
            row = ET.fromstring(body)
            venue = row.find('TradgVnRltdAttrbts')
            if row.findtext('FinInstrmGnlAttrbts/Id') != isin or venue is None:
                raise ValueError('IDENTITY')
            yield dict(day=day, kind=row.tag, isin=isin, mic=venue.findtext('Id'),
                       lei=row.findtext('Issr'), requested=venue.findtext('IssrReq'),
                       start=venue.findtext('FrstTradDt', '')[:10],
                       end=venue.findtext('TermntnDt', '')[:10],
                       relevant=row.findtext('TechAttrbts/RlvntTradgVn'))
    if b'<FinInstrm>' in pending or b'</BizData>' not in pending:
        raise ValueError('INCOMPLETE')


def collect(folder, wanted, issuers=None):
    manifest = json.loads(Path('research/admission/2026-12-16/firds-deltas.json').read_text())
    expected = [f'DLTINS_202612{day}_{i:02}of{n:02}.zip'
                for day, n in [(13, 1), (14, 1), (15, 5), (16, 4)] for i in range(1, n+1)]
    if [r['file'] for r in manifest] != expected:
        raise ValueError('PARTS')
    for item in manifest:
        path = Path(folder) / item['file']
        raw = path.read_bytes()
        if hashlib.sha256(raw).hexdigest() != item['sha256'] or hashlib.md5(raw).hexdigest() != item['md5']:
            raise ValueError('HASH')
        with ZipFile(path) as archive:
            with archive.open(path.stem+'.xml') as stream:
                yield from changes(stream, item['published'][:10], wanted, issuers)


if __name__ == '__main__':
    keys = set(json.load(sys.stdin))
    if sys.argv[2:] == ['--issuers']:
        if not keys or not all(re.fullmatch('[A-Z0-9]{18}[0-9]{2}', k) for k in keys):
            raise ValueError('ISSUER')
        print(json.dumps(list(collect(sys.argv[1], set(), keys))))
    elif len(sys.argv) == 2:
        print(json.dumps(list(collect(sys.argv[1], keys))))
    else:
        raise ValueError('MODE')
