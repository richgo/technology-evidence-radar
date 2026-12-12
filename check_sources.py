"""Optional network verification of manually curated excerpts; never runs source code."""
import concurrent.futures
import functools
import json
from html.parser import HTMLParser
from urllib.parse import urldefrag, urlparse
from urllib.request import HTTPRedirectHandler, Request, build_opener
from atlas import ROOT, normalize, projection, read_record

LIMIT = 2_000_000

def allow(url, feeds):
    x=urlparse(url)
    return x.scheme=="https" and not x.username and not x.password and any(
        f"{x.scheme}://{x.netloc}" == feed["origin"] and any(
            (x.path.startswith(p) if p.endswith("/") else x.path==p)
            for p in feed["path_prefixes"]) for feed in feeds)

class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs):
        return None

class VisibleText(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.ignored=0
        self.pieces=[]
    def handle_starttag(self,tag,attrs):
        if tag in {"script","style","template","noscript"}:
            self.ignored+=1
    def handle_endtag(self,tag):
        if tag in {"script","style","template","noscript"} and self.ignored:
            self.ignored-=1
    def handle_data(self,data):
        if not self.ignored:
            self.pieces.append(data)

def verify(record, feeds):
    address=urldefrag(record["url"]).url
    if not allow(address,feeds):
        return record["id"],"review: unapproved origin or path"
    try:
        with build_opener(NoRedirect).open(Request(address,headers={"User-Agent":"EvidenceAtlas/0.1 source check"}),timeout=8) as response:
            payload=response.read(LIMIT+1)
            if len(payload)>LIMIT:
                return record["id"],"review: source exceeds download limit"
            content=payload.decode(response.headers.get_content_charset() or "utf-8")
            if "html" in response.headers.get_content_type():
                handler=VisibleText()
                handler.feed(content)
                content=" ".join(handler.pieces)
            if normalize(record["excerpt"]) in normalize(content):
                return record["id"],"live excerpt matched"
            return record["id"],"review: excerpt not found, check source revision"
    except (OSError,ValueError,LookupError) as exc:
        return record["id"],f"review: {exc}"

if __name__=="__main__":
    projection()
    ev=ROOT/"evidence"
    feeds=json.loads((ev/"feeds.json").read_text())["approved_feeds"]
    records=[read_record(p)[0] for p in sorted((ev/"sources").glob("*.md"))]
    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
        verdicts=list(pool.map(functools.partial(verify,feeds=feeds),records))
    for item,verdict in verdicts: print(f"{item}: {verdict}")
    raise SystemExit(any(v!="live excerpt matched" for _,v in verdicts))
