"""Compile the pending-only candidate registry for the browser; never ingest URLs."""
import argparse
import hashlib
import json
from pathlib import Path
import re
from urllib.parse import urlsplit

ROOT=Path(__file__).resolve().parent
REGISTRY=ROOT/'evidence'/'source-candidates.json'
PROJECTION=ROOT/'web'/'source-candidates.js'
DOMAINS=('AI SDLC','AI experiences','AI payments','Tokenised assets','Digital wallets','Quantum for financial services')
KINDS={'Research','Standard','Benchmark','Guidance','Project'}

def validate(registry):
    assert registry['status']=='pending'
    assert registry['gathering_model']=='gpt-5.6-luna'
    rows=registry['records']
    assert len(rows)>0
    urls=set()
    for r in rows:
        for name in ('title','publisher','description'): assert isinstance(r[name],str) and r[name].strip(),r
        url=urlsplit(r['url'])
        assert url.scheme=='https' and url.hostname and not url.username and not url.password,r
        assert re.fullmatch(r'[a-z0-9.-]+',url.hostname),r
        assert r['url'] not in urls,r
        urls.add(r['url'])
        assert r['id']=='source:'+hashlib.sha256(r['url'].encode()).hexdigest()[:16],r
        assert r['status']=='pending' and r['kind'] in KINDS and r['domains'],r
        assert len(r['domains'])==len(set(r['domains'])) and set(r['domains'])<=set(DOMAINS),r
    assert {d for r in rows for d in r['domains']}==set(DOMAINS)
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
