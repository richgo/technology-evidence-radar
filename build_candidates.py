"""Compile the pending-only candidate registry for the browser; never ingest URLs."""
import argparse
import json
from pathlib import Path
import re
from urllib.parse import parse_qsl, urlsplit

ROOT=Path(__file__).resolve().parent
REGISTRY=ROOT/'evidence'/'source-candidates.json'
PROJECTION=ROOT/'web'/'source-candidates.js'
DOMAINS=('AI SDLC','AI experiences','AI payments','Tokenised assets','Digital wallets','Quantum for financial services')
KINDS={'Research','Standard','Benchmark','Guidance','Project','Unclassified'}

def validate(registry):
    assert registry['status']=='pending'
    assert registry['gathering_model']=='gpt-5.6-luna'
    definitions=registry.get('domainDefinitions',[])
    assert isinstance(definitions,list) and len(definitions)<=1000
    known=set(DOMAINS)
    ids_for_domains=set()
    for domain in definitions:
        key=domain.get('id','')
        assert re.fullmatch(r'custom-[a-z0-9-]{1,65}',key) and key not in ids_for_domains,domain
        ids_for_domains.add(key)
        name=domain.get('name','')
        assert isinstance(name,str) and 3<=len(name)<=70 and name.casefold() not in {x.casefold() for x in known},domain
        assert domain.get('status')=='candidate' and re.fullmatch(r'#[a-f0-9]{6}',domain.get('color',''),re.I),domain
        brief=domain.get('brief',{})
        assert isinstance(brief,dict) and brief.get('name')==name,domain
        for field in ('purpose','inScope','outOfScope','regionHorizon','sourcePolicy','researchQuestion','successSignal'):
            assert isinstance(brief.get(field),str) and brief[field].strip(),domain
        assert isinstance(brief.get('assumptions'),list) and brief['assumptions'],domain
        known.add(name)
    rows=registry['records']
    assert isinstance(rows,list) and len(rows)<=20000
    urls=set()
    ids=set()
    for r in rows:
        for name in ('title','publisher','description'): assert isinstance(r[name],str) and r[name].strip(),r
        url=urlsplit(r['url'])
        assert url.scheme=='https' and url.hostname and not url.username and not url.password,r
        assert re.fullmatch(r'[a-z0-9.-]+',url.hostname),r
        assert not url.port and '.' in url.hostname and re.search(r'\.[a-z]{2,}$',url.hostname),r
        assert not re.search(r'\.(localhost|local|internal|invalid|test|example)$',url.hostname),r
        key=(url.hostname.lower(),url.path.rstrip('/') or '/',tuple(sorted(parse_qsl(url.query,keep_blank_values=True))))
        assert key not in urls,r
        urls.add(key)
        assert re.fullmatch(r'source:[a-f0-9]{16,32}',r['id']) and r['id'] not in ids,r
        ids.add(r['id'])
        assert r['status']=='pending' and r['kind'] in KINDS and r['domains'],r
        assert len(r['domains'])==len(set(r['domains'])) and set(r['domains'])<=known,r
    return rows

def build(check=False):
    registry=json.loads(REGISTRY.read_text(encoding='utf-8'))
    rows=validate(registry)
    data='window.ATLAS_SOURCE_CANDIDATES = '+json.dumps(registry,indent=2,ensure_ascii=True)+';\n'
    if check:
        assert PROJECTION.read_text(encoding='utf-8')==data, 'Candidate projection is out of date'
    else:
        PROJECTION.write_text(data,encoding='utf-8',newline='\n')
    print(f'{len(rows)} unique source candidates; approval status: pending')

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--check',action='store_true')
    build(p.parse_args().check)
