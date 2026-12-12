"""Validate the reviewed OKF subset and build a reproducible, read-only projection."""
import argparse
import json
import re
import sys
from datetime import date
from pathlib import Path
from urllib.parse import urlparse

from hdd import validate_assumption, validate_hypothesis

ROOT = Path(__file__).resolve().parent
REPOSITORY = "https://github.com/richgo/technology-evidence-radar"
RINGS = {"Adopt", "Trial", "Assess", "Discount"}
FIELDS = {
    "source": ("title", "url", "locator", "excerpt", "source_kind"),
    "entry": ("title","domain","use_case","maturity","strength","summary","claims"),
    "claim": ("title","statement","scope","entry","tags","sources"),
    "decision": ("entry","ring","previous_ring","date","owner","reason","revisit","run","simulation"),
    "assumption": ("title","entry","statement","disconfirm","status","basis"),
    "hypothesis": ("title","entry","gap","plan","metrics","assumptions","hdd","status"),
    "edition": ("label","as_of"),
}
ID = re.compile(r"[a-z0-9]+(?:-[a-z0-9]+)*\Z")
def check(condition, explanation):
    if not condition:
        raise ValueError(explanation)

def read_record(p):
    parts=p.read_text(encoding="utf-8").split("---\n",2)
    check(len(parts)==3 and not parts[0], f"{p}: expected OKF frontmatter")
    def unique(pairs):
        result={}
        for k,v in pairs:
            check(k not in result,f"{p}: duplicate field {k}")
            result[k]=v
        return result
    fields=unique([tuple(line.split(": ",1)) for line in parts[1].splitlines()])
    record={k:json.loads(v,object_pairs_hook=unique) for k,v in fields.items()}
    kind=record.get("type")
    check(kind in FIELDS and record.get("id")==p.stem and ID.fullmatch(p.stem),
          f"{p}: invalid type or ID")
    for field in FIELDS[kind]:
        check(field in record and (record[field] not in ("",[]) or field in ("claims","basis")),
              f"{p}: missing {field}")
    return record,parts[2]

def normalize(s):
    return " ".join(s.casefold().split())

def projection(root=ROOT, include_demo=True):
    ev=root/"evidence"
    policy=json.loads((ev/"feeds.json").read_text())
    by={k:{} for k in FIELDS}
    bodies={}
    for path in sorted(ev.glob("*/*.md")):
        item,body=read_record(path)
        group=by[item["type"]]
        check(item["id"] not in group,f"Duplicate record {item['id']}")
        group[item["id"]]=item
        bodies[item["id"]]=body
    check(any(by["edition"].values()),"No editions found")
    for source in by["source"].values():
        url=urlparse(source["url"])
        origin=f"{url.scheme}://{url.netloc}"
        check(url.scheme=="https" and not url.username and any(
            origin==f["origin"] and any(
                url.path.startswith(prefix) if prefix.endswith("/") else url.path==prefix
                for prefix in f["path_prefixes"]) for f in policy["approved_feeds"]),
            f"Unapproved source: {source['id']}")
    claim_view=[]
    for claim in by["claim"].values():
        cid=claim["id"]
        check(claim["entry"] in by["entry"],f"{cid}: unknown entry")
        check(set(claim["tags"]) <= set(policy["canonical_tags"]),f"{cid}: route proposed tags to curator")
        check(len(claim["sources"])==1,f"{cid}: first pilot only accepts one source per atomic claim; PR for synthesis")
        link=claim["sources"][0]
        src=re.fullmatch(r"\.\./sources/([a-z0-9-]+)\.md",link["resource"])
        check(src and src[1] in by["source"],f"{cid}: missing source record")
        source=by["source"][src[1]]
        check(re.fullmatch(r"[a-z0-9-]+",link["id"]) and f"[^{link['id']}]" in bodies[cid],f"{cid}: missing footnote")
        check(normalize(link["x-anchor"]) in normalize(source["excerpt"]),f"{cid}: excerpt does not contain anchor")
        claim_view.append({**claim,"source_url":source["url"],"source_title":source["title"],
                            "locator":source["locator"],"excerpt":source["excerpt"],
                            "status":"Citation anchor checked"})
    for entry in by["entry"].values():
        check(all(claim in by["claim"] and by["claim"][claim]["entry"]==entry["id"]
                  for claim in entry["claims"]),f"{entry['id']}: broken claim link")
    for a in by["assumption"].values():
        validate_assumption(a,by["entry"],by["claim"])
    for h in by["hypothesis"].values():
        check(h["entry"] in by["entry"],f"{h['id']}: unknown entry")
        validate_hypothesis(h,by["assumption"])
    runs={}
    for p in sorted((ev/"results").glob("*.json")):
        run=json.loads(p.read_text())
        check(run["id"]==p.stem and p.stem not in runs,f"{p}: unexpected run identity")
        runs[p.stem]=run
    history={}
    decisions=[]
    for d in sorted(by["decision"].values(),key=lambda x:(date.fromisoformat(x["date"]),x["id"])):
        check(isinstance(d["simulation"],bool),f"{d['id']}: simulation must be boolean")
        if not include_demo and d["simulation"]:
            continue
        check(d["entry"] in by["entry"] and d["ring"] in RINGS,f"{d['id']}: invalid entry or ring")
        check(d["previous_ring"]==history.get(d["entry"]),f"{d['id']}: previous ring is stale")
        check(d["ring"]!=d["previous_ring"],f"{d['id']}: decision does not change ring")
        check(d["run"] is None or d["run"] in runs,f"{d['id']}: missing run")
        if d["ring"]=="Adopt" and not d["simulation"]:
            check(bool(d.get("pr") and re.fullmatch(re.escape(REPOSITORY)+r"/pull/[1-9][0-9]*",d["pr"])),
                  f"{d['id']}: Adopt needs a same-repo PR link")
        history[d["entry"]]=d["ring"]
        decisions.append(d)
    editions=sorted(by["edition"].values(),key=lambda x:date.fromisoformat(x["as_of"]))
    return {"repositoryUrl":REPOSITORY,"entries":[a for a in by["entry"].values() if include_demo or a["id"] in history],
            "claims":claim_view,"decisions":decisions,"runs":list(runs.values()),
            "assumptions":list(by["assumption"].values()),"hypotheses":list(by["hypothesis"].values()),"editions":editions,
            "sourcePolicy":policy,"publication":"public-source-demo" if include_demo else "non-demo-local-projection"}

def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument("command",choices=("validate","build"))
    cli.add_argument("--without-demo-decisions",action="store_true")
    args=cli.parse_args()
    try:
        data=projection(include_demo=not args.without_demo_decisions)
    except (ValueError,KeyError,TypeError) as exc:
        print(f"Review required: {exc}",file=sys.stderr)
        return 1
    if args.command=="build":
        js=json.dumps(data,ensure_ascii=True,indent=2)
        (ROOT/"web/data.json").write_text(js+"\n")
        (ROOT/"web/data.js").write_text("window.ATLAS_DATA = "+js+";\n")
    print(f"Validated {len(data['claims'])} claims, {len(data['decisions'])} decisions and {len(data['runs'])} runs.")
    return 0
if __name__=="__main__":
    raise SystemExit(main())
