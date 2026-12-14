"""Reconcile local exchange evidence. Never treat a trading venue as an issuer."""
import csv
import hashlib
import html
import io
import json
import re
import string
import subprocess
import sys
from collections import Counter, defaultdict
from datetime import datetime, timezone
from pathlib import Path

PROOF = Path('research/admission/2026-12-14')
ISO = 'https://www.iso20022.org/sites/default/files/ISO10383_MIC/ISO10383_MIC.csv'
TG = 'https://www.tradegatebsx.com/'
BX = 'https://www.bxswiss.com/instruments/downloadcsv'


def operator(rows, mic):
    row = rows.get(mic)
    if not row or row['STATUS'] != 'ACTIVE':
        return None
    parent = rows.get(row['OPERATING MIC'])
    if not parent or parent['STATUS'] != 'ACTIVE' or parent['OPRT/SGMT'] != 'OPRT':
        return None
    if parent['MIC'] != parent['OPERATING MIC']:
        return None
    if row['OPRT/SGMT'] != ('OPRT' if row == parent else 'SGMT'):
        return None
    return parent['MIC']


def holidays(raw):
    result = {}
    for tr in re.findall(r'<tr\b[^>]*>(.*?)</tr>', raw, re.S):
        text = ' '.join(html.unescape(re.sub('<[^>]+>', ' ', tr)).split())
        day = re.search(r'\d\d\.\d\d\.202[67]', text)
        if not day:
            continue
        key = datetime.strptime(day[0], '%d.%m.%Y').date().isoformat()
        hours = re.search(r'Handel von (\d\d:\d\d) bis (\d\d:\d\d) Uhr', text)
        if key in result or (not hours and 'handelsfrei' not in text):
            raise ValueError(text)
        result[key] = list(hours.groups()) if hours else 'CLOSED'
    if not result:
        raise ValueError('calendar missing')
    return result


def listed(row):
    return (row['InstrumentType'], row['BxListed'], row['DomesticForeign']) == ('Equity', 'BX Listed', 'Domestic')


def build(folder, t7):
    sources = []
    def capture(path, url, encoding='utf-8-sig'):
        raw = path.read_bytes()
        sources.append(dict(file=path.name, url=url, sha256=hashlib.sha256(raw).hexdigest(),
                            observedAt=datetime.fromtimestamp(path.stat().st_mtime, timezone.utc).isoformat()))
        return raw.decode(encoding)

    ref = json.loads((PROOF/'europe-reference.json').read_text())
    iso = list(csv.DictReader(io.StringIO(capture(folder/'iso', ISO))))
    rows = {r['MIC']: r for r in iso}
    if len(iso) != len(rows):
        raise ValueError('duplicate MIC')
    venues = {}
    for lead in ref['leads']:
        mic = operator(rows, lead['mic'])
        if not mic:
            raise ValueError(lead)
        venues[mic] = dict(name=rows[mic]['MARKET NAME-INSTITUTION DESCRIPTION'],
                           segments=[], references=defaultdict(list), status='REFERENCE_ONLY')
    for mic in sorted(rows):
        parent = operator(rows, mic)
        if parent in venues and parent != mic:
            venues[parent]['segments'].append(mic)
    capture(t7, ref['source'])
    if sources[-1]['sha256'] != ref['sha256']:
        raise ValueError('T7 snapshot mismatch')
    script = """
import {reference} from './scripts/research/europe-reference.mjs';
import {validIsin} from './scripts/research/nordic-main.mjs';
import {approvedCompanyUniverse} from './scripts/history/company-register.mjs';
import {readFileSync as read} from 'node:fs';
const index=reference(read(process.argv[1],'utf8'),process.argv[2]);
const known=(await approvedCompanyUniverse()).flatMap(m=>m.shares);
const approved=known.map(s=>s.isin);
for(const m of JSON.parse(read('data/europe-admission-plan.json')).markets)
  known.push(...JSON.parse(read(m.inventoryFile)).shares);
console.log(JSON.stringify({approved,known:known.map(s=>s.isin),refs:[...index].filter(([id,v])=>validIsin(id)&&v.length===1).map(([id,v])=>[id,v[0].primary])}));
"""
    info = json.loads(subprocess.check_output(['node','--input-type=module','-e',script,str(t7),ref['observedAt'][:10]]))
    known = set(info['known'])
    for isin, primary in info['refs']:
        mic = operator(rows, primary)
        if mic in venues:
            venues[mic]['references'][primary].append(isin)
    trade = venues['TGAT']
    trade['exceptionsBerlinTime'] = holidays(capture(folder/'cal', TG+'handelskalender.php'))
    names = defaultdict(set)
    for letter in string.digits+string.ascii_uppercase:
        raw = capture(folder/letter, TG+'indizes.php?buchstabe='+letter)
        pairs = re.findall(r'<a id="name_\d+" href="orderbuch\.php\?isin=([A-Z0-9]{12})"[^>]*>(.*?)</a>', raw, re.S)
        if not pairs or 'menu_de_shares' not in raw:
            raise ValueError(letter)
        for isin, name in pairs:
            names[isin].add(html.unescape(re.sub('<[^>]+>', '', name)).strip())
    trade['observedIsins'] = len(names)
    trade['localMatches'] = sorted({i for ids in trade['references'].values() for i in ids} & set(names))
    trade['status'] = 'PARTIAL'
    trade['inventoryOverlap'] = len(set(names) & known)
    bx = venues['XBRN']
    bx['status'] = 'PARTIAL'
    local = [r for r in csv.DictReader(io.StringIO(capture(folder/'bern', BX, 'cp1252'),newline=''),delimiter=';') if listed(r)]
    bx['localEquities'] = sorted(r['Isin'] for r in local)
    bx['localMatches'] = sorted({i for ids in bx['references'].values() for i in ids} & set(bx['localEquities']))
    def key(name):
        return re.sub(r'\s*\([A-Z]\)$', '', name.upper().strip())
    classes = Counter(key(r['Name']) for r in local)
    repairs = []
    for mic, market in venues.items():
        refs = {i for ids in market['references'].values() for i in ids}
        market['overlap'] = sorted(refs & known)
        market['newReferences'] = sorted(refs - known)
        market['approvedOverlap'] = sorted(refs.intersection(info['approved']))
        if mic not in ('TGAT','XBRN'):
            market['next'] = 'Obtain local ordinary-share register before selection'
            continue
        market['review'] = []
        for isin in sorted(refs | (set(bx['localEquities']) if mic=='XBRN' else set())):
            flags = []
            if isin in known:
                flags.append('EXISTING_INVENTORY')
            if isin not in refs:
                flags.append('PRIMARY_UNCONFIRMED')
            if mic == 'XBRN':
                labels = [r['Name'] for r in local if r['Isin']==isin]
            else:
                labels = sorted(names.get(isin, []))
            if len(labels)!=1:
                flags.append('LOCAL_IDENTITY')
            elif mic=='XBRN' and classes[key(labels[0])]>1:
                flags.append('SHARE_CLASSES')
            elif re.search(r'\b(fund|etf|etn|spac|holdings?|capital|investment|private equity|trust|certificate|warrant)\b', labels[0], re.I):
                flags.append('VEHICLE_REVIEW')
            if flags:
                repairs.append([mic,isin,flags])
            else:
                market['review'].append(isin)
        market['next'] = 'Verify issuer activity, unique primary listing and daily data rights'
    return dict(venues=venues,sources=sources,repairs=repairs,admitted=0,archiveAllowed=False,
                publication=False,rights='Commercial use, retention and transfer unresolved. No quotes imported.')


if __name__ == '__main__':
    print(json.dumps(build(Path(sys.argv[1]),Path(sys.argv[2])),ensure_ascii=False))
