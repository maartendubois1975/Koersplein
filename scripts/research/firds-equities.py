"""Stream the pinned ESMA equity snapshot. Output contains no prices."""
import hashlib
import json
import sys
import xml.etree.ElementTree as ET
from zipfile import ZipFile
from pathlib import Path

DAY = '2026-12-12'
HASHES = ['e9d2fbbd45781320e42de83b5009d078ecff5b202e47e24f9fef0f04bb62ba93',
          'e0b424e0e896b6ddec1d51a3983f669814cd2c90c3f89e13ba65353401e6b99a']


def records(stream):
    # RefData boundaries are fixed by the two checked files.
    pending = b''
    while chunk := stream.read(1024 * 1024):
        *parts, pending = (pending + chunk).split(b'</RefData>')
        for part in parts:
            if b'<ClssfctnTp>ES' not in part:
                continue
            row = ET.fromstring(part[part.index(b'<RefData>'):] + b'</RefData>')
            general = row.find('FinInstrmGnlAttrbts')
            venue = row.find('TradgVnRltdAttrbts')
            period = row.find('TechAttrbts/PblctnPrd')
            start = venue.findtext('FrstTradDt', '')[:10]
            end = venue.findtext('TermntnDt', '')[:10]
            if not start or start > DAY or (end and end <= DAY):
                continue
            if period.findtext('FrDt', '9999') > DAY or period.findtext('ToDt', '9999') <= DAY:
                continue
            yield [venue.findtext('Id'), general.findtext('Id'), row.findtext('Issr'),
                   general.findtext('FullNm'), general.findtext('NtnlCcy'), start,
                   venue.findtext('IssrReq') == 'true']
    if b'<RefData>' in pending or b'</BizData>' not in pending:
        raise ValueError('INCOMPLETE')


def collect(folder):
    for i, expected in enumerate(HASHES, 1):
        file = Path(folder) / f'{i}.zip'
        if hashlib.sha256(file.read_bytes()).hexdigest() != expected:
            raise ValueError('HASH')
        with ZipFile(file) as archive:
            with archive.open(f'FULINS_E_20261212_0{i}of02.xml') as stream:
                yield from records(stream)


if __name__ == '__main__':
    for item in collect(sys.argv[1]):
        print(json.dumps(item, ensure_ascii=False))
