"""Private, read-only field reconciliation for the December transfer.
Run from repo root. Index points into verified input files, never feeds daily_prices.
"""
import csv, hashlib, io, json, os, re, subprocess, sys, zipfile
from collections import Counter, defaultdict
from decimal import Decimal
from pathlib import Path

DATES = {'2026-12-21':'close','2026-12-22':'open'}

def positive(v):
    if v in (None,''): return False
    n = Decimal(str(v))
    return n.is_finite() and n > 0

def key(r):
    return r['mic'], r['isin']

def matches(s,r):
    return (s and s['symbol']==r.get('symbol',r.get('ticker')) and
            bool(re.fullmatch('[A-Z]{3}',r.get('currency') or '')) and
            (not s.get('currency') or s['currency']==r['currency']))

def review(root, *, ledger=False):
    if (root.stat().st_mode & 0o077 or root.stat().st_uid!=os.getuid()
            or root.is_relative_to(Path.cwd()) or root in Path.cwd().parents):
        raise ValueError('PRIVATE_DIRECTORY')
    files = {}
    manifest = (root/'manifest.json').read_bytes()
    if hashlib.sha256(manifest).hexdigest()!='7b5574393c6931314b6f0e7b5e34fba413e43471e63528f50dd44a417919d6c1':
        raise ValueError('UNKNOWN_TRANSFER')
    for item in json.loads(manifest)['files']:
        name=item['path']
        p=root/name
        if not p.resolve().is_relative_to(root) or p.resolve()!=p or name in files:
            raise ValueError('PATH')
        raw=p.read_bytes()
        if len(raw)!=item['bytes'] or hashlib.sha256(raw).hexdigest()!=item['sha256']:
            raise ValueError('MANIFEST')
        files[name]=raw
    def rows(name):
        return csv.DictReader(io.StringIO(files['werkdata/'+name+'.csv'].decode('utf-8-sig')))
    catalog={}
    parents={}
    for path in sorted(Path('data').glob('euronext-*.json')):
        if path.stem.endswith('-approved'): continue
        market=json.loads(path.read_bytes())
        for s in market.get('shares',[]):
            mic=s.get('mic') or s.get('primaryMic') or market['mic']
            k=mic,s['isin']
            if k in catalog: raise ValueError('DUPLICATE')
            catalog[k]=s
            parents[mic]=market['mic']
    js="""import {checkEurope} from './scripts/research/europe-pair-check.mjs';
    console.log(JSON.stringify((await checkEurope(new Date('2026-12-22T22:59:59Z'))).details))"""
    checked=json.loads(subprocess.check_output(['node','--input-type=module','-e',js]))
    unmatched=Counter()
    archive=Counter()
    verified=defaultdict(set)
    actual={}
    status={}
    for r in checked:
        k=tuple(r['listing'].split(':'))
        date=r['date']
        f=DATES[date]
        if r['status']=='VERIFIED': verified[r['market'],k].add(f)
        if k not in catalog or catalog[k]['symbol']!=r['symbol']:
            unmatched[r['market']]+=1
            continue
        if (k,f) in status: raise ValueError('ARCHIVE_CONTEXT')
        status[k,f]=r['status']
        if r['status']=='VERIFIED':
            a=json.loads(Path('data/history',r['listing']+'.json').read_bytes())
            actual[k,f]=(a['instrument']['currency'],next(b[f] for b in a['bars'] if b['date']==date))
    index=[]
    flags=defaultdict(set)
    refs=defaultdict(list)
    register={}
    def add(r,date,f,value,source,pos,kind,delay=False):
        if not positive(value): return
        k=key(r)
        reason=kind
        if not matches(catalog.get(k),r) or (register.get(k,{}).get('currency') and
                register[k]['currency']!=r.get('currency')):
            reason='identity_or_unit_review'
        elif DATES.get(date)!=f:
            reason='other_field'
        elif kind in ('last_transaction','volume_review','cache_review'):
            reason=kind
        elif (k,f) in actual:
            cur,v=actual[k,f]
            if cur!=r['currency']: reason='unit_review'
            elif kind in ('reference','zero_volume'): reason='protected'
            elif Decimal(str(value))!=Decimal(str(v)):
                flags[k,f].add('conflict')
                reason='conflict'
            else: reason='existing'
        elif status.get((k,f)) in ('NO_TRADES','NOT_LISTED') and kind not in ('prior','reference','zero_volume'):
            reason='trade_review'
        if kind=='zero_volume' and reason=='zero_volume':
            flags[k,f].add('zero_volume')
        if reason in ('prior','reference','zero_volume','candidate','snapshot','positive_volume','exact'):
            refs[k,f].append((r['currency'],Decimal(str(value)),delay,reason,len(index)))
        index.append([*k,date,f,source,pos,reason,bool(delay)])
    for i,r in enumerate(json.loads(files['werkdata/register.json'])):
        k=key(r)
        if k in register: raise ValueError('REGISTER')
        register[k]=r
        for date,f in DATES.items():
            if r['conflict']: flags[k,f].add('conflict')
            add(r,date,f,r['slot' if f=='close' else 'open'],'register.json',i,'snapshot')
    for name in ['koersplein_kandidaten_na_six','koersplein_resterende_dagvelden','zurich_six_koersen_geactualiseerd','zurich_alle_actieve_noteringen_status']:
        for i,r in enumerate(rows(name)):
            if 'target_date' in r:
                if r['other_source_disagreement']=='true': flags[key(r),r['target_field']].add('conflict')
                add(r,r['target_date'],r['target_field'],r['working_reference_value'],name,i,
                    'candidate' if r['method'].startswith('target_day') else 'reference',r['lookahead']=='true')
            elif 'slot21_trade' in r:
                for date,f in DATES.items():
                    prefix='slot21' if f=='close' else 'open22'
                    val=r[prefix+'_six_reported'] or r[prefix+'_secondary_reported']
                    add(r,date,f,val,name,i,'zero_volume' if r['volume'+date[-2:]]=='0' else 'reference')
            else:
                for f in ('open','close'):
                    kind='candidate'
                    if 'volume' in r:
                        kind='positive_volume' if positive(r['volume']) else ('zero_volume' if r['volume']=='0' else 'volume_review')
                    elif r['status']=='candidate_last_transaction': kind='last_transaction'
                    add(r,r['date'],f,r[f],name,i,kind)
    from transfer_sources import volume_state, review_candidates, compare
    # Nested cache observations are evidence only, even when eodVerified is true.
    cache=json.loads(files['werkdata/cache(1).json'])
    for i,packet in enumerate(cache.values()):
        for j,r in enumerate(packet['arr']):
            for b,bar in enumerate(r.get('bars') or []):
                date=bar.get('date')
                if date not in DATES: continue
                f=DATES[date]
                volume=volume_state(bar)
                instrument=r['instrument']
                k=key(instrument)
                if (volume in ('zero_with_trades','positive_without_trades') and
                        k in register and matches(catalog.get(k),instrument) and
                        compare(register[k],date,bar,instrument)=='equal'):
                    flags[k,f].add('volume_conflict')
                kind='cache_review' if date in (r.get('conflictDates') or []) or volume!='positive_volume' else 'candidate'
                add(r['instrument'],date,f,bar.get(f),'cache(1).json',[i,j,b],kind)
    # A previous verified close is a reference only, including for no-trade sessions.
    previous=json.loads(subprocess.check_output(['node','--input-type=module','-e',
        js.replace('2026-12-22','2026-12-18')]))
    for r in sorted(previous+checked,key=lambda x:x['date'],reverse=True):
        if r['status']!='VERIFIED': continue
        k=tuple(r['listing'].split(':'))
        if k not in catalog or catalog[k]['symbol']!=r['symbol']: continue
        a=json.loads(Path('data/history',r['listing']+'.json').read_bytes())
        v=next(b['close'] for b in a['bars'] if b['date']==r['date'])
        for date,f in DATES.items():
            if date>r['date'] and (k,f) not in actual:
                add(dict(mic=k[0],isin=k[1],symbol=r['symbol'],currency=a['instrument']['currency']),
                    date,f,v,'archive_close',r['date'],'prior')
    for name,raw in files.items():
        if not name.startswith('historische_rondes/'): continue
        with zipfile.ZipFile(io.BytesIO(raw)) as z:
            for n in z.namelist():
                if not (n=='koerskandidaten-exact.json' or 'exact-importformaat' in n or 'officieel-geen-handel' in n): continue
                for i,r in enumerate(json.loads(z.read(n))):
                    s=r.get('instrument',r)
                    f=r.get('targetField',r.get('field'))
                    date=r.get('date') or r['bars'][0]['date']
                    if 'geen-handel' in n:
                        flags[key(s),f].add('no_trade_review')
                    else:
                        add(s,date,f,r.get('targetValue',r.get('value')),name+'!'+n,i,'exact')
    result=defaultdict(Counter)
    repair=[]
    selected=[]
    incomplete={key(r) for r in rows('koersplein_nog_zonder_volledig_koerspaar')}
    recovered=Counter()
    for k,s in sorted(catalog.items()):
        c=result[parents[k[0]]]
        c['lines']+=1
        real=0
        units=set()
        filled=0
        for date,f in DATES.items():
            if (k,f) in actual:
                real+=1
                filled+=1
                units.add(actual[k,f][0])
                continue
            candidates=refs[k,f]
            direct={(u,v) for u,v,_,kind,_ in candidates if kind not in ('prior','zero_volume','reference')}
            candidates=review_candidates(candidates,flags[k,f])
            if len(direct)>1: flags[k,f].add('conflict')
            if flags[k,f]: c['flagged_fields']+=1
            if candidates and not (flags[k,f]-{'zero_volume','volume_conflict'}) and status.get((k,f))!='NOT_LISTED':
                u,_,_,_,pos=min(candidates,key=lambda x:(x[2],['positive_volume','exact','snapshot','candidate','prior','zero_volume','reference'].index(x[3])))
                units.add(u)
                filled+=1
                selected.append(pos)
            repair.append([*k,date,f,status.get((k,f),'NO_ARCHIVE'),sorted(flags[k,f]),len(candidates)])
        if k in incomplete:
            recovered['verified' if real==2 else 'work' if filled==2 and len(units)==1 else 'open']+=1
        c['verified']+=real==2
        c['work_including_verified']+=filled==2 and len(units)==1
    for (m,k),fields in verified.items(): archive[m]+=len(fields)==2
    if ledger:
        from transfer_ledger import complete_rows, persist
        from transfer_sources import diagnostics
        originals=(row for name in ('london_koersen_aangevuld_v2','frankfurt_koersen_compleet')
                   for row in csv.DictReader(io.StringIO(
                       files['bronbestanden/'+name+'.csv'].decode('utf-8-sig'))))
        tags=diagnostics(register, cache, originals)
        rows=list(complete_rows(list(register.values()), index, flags, tags))
        if len(rows)!=5588:
            raise ValueError('COMPLETE_COUNT')
        persist(root, hashlib.sha256(manifest).hexdigest(), rows)
    return dict(manifest=hashlib.sha256(manifest).hexdigest(),markets=result,recovered=recovered,unmatched=unmatched,archive=archive,
                unbound=len(set(register)-set(catalog)),classification=Counter(x[6] for x in index),
                usage='REVIEW_ONLY_NO_RIGHTS_ASSUMED',evidence=index,selection=selected,repair=repair)

if __name__=='__main__':
    os.umask(0o077)
    root=Path(sys.argv[1]).resolve()
    data=review(root, ledger='--ledger' in sys.argv[2:])
    raw=json.dumps(data,sort_keys=True).encode()
    file=root/('review-'+hashlib.sha256(raw).hexdigest()+'.json')
    if file.exists():
        if file.read_bytes()!=raw: raise ValueError('INDEX_CHANGED')
    else:
        with file.open('xb') as out: out.write(raw)
    print(file.name)
