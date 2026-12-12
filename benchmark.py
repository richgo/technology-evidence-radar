"""Approved, isolated fixture: no network, subprocesses, private data or credentials."""
import json
from pathlib import Path
import sqlite3

ROOT = Path(__file__).resolve().parent
QUERY = "SELECT price FROM fruit WHERE name = ? AND state = ? ORDER BY price"
PAIRS = ("Orange", "CA")

def run():
    with sqlite3.connect(":memory:") as cx:
        cx.executescript("CREATE TABLE fruit(name TEXT, state TEXT, price INTEGER);"
                         "CREATE INDEX fruit_narrow ON fruit(name,state);")
        cx.executemany("INSERT INTO fruit VALUES (?,?,?)",
                      ((("Orange","Apple","Pear")[i%3], ("CA","NY","WA","TX")[i%4], 100+i%73)
                       for i in range(2400)))
        def collect():
            return ([x[3] for x in cx.execute("EXPLAIN QUERY PLAN "+QUERY, PAIRS)],
                    list(cx.execute(QUERY, PAIRS)))
        before, original = collect()
        cx.executescript("DROP INDEX fruit_narrow;"
                         "CREATE INDEX fruit_covering ON fruit(name,state,price);")
        after, changed = collect()
        noncovering = any("USING INDEX fruit_narrow" in x for x in before)
        covering = any("USING COVERING INDEX fruit_covering" in x for x in after)
        same = bool(original) and original == changed
        passed = noncovering and covering and same
        return {"id":"sqlite-plan-reproduction","title":"SQLite covering-index reproduction",
                "status":"Reproduced" if passed else "Not reproduced",
                "summary":"Test of query plan shape and result equality. It does not measure performance.",
                "metrics":{"SQLite version":sqlite3.sqlite_version, "Baseline plan":"; ".join(before),
                           "Covering plan":"; ".join(after), "Identical returned rows":same,
                           "Rows returned":len(changed), "Rows seeded":2400},
                "recorded_on":"2026-12-12","independent_replication":False}

if __name__ == "__main__":
    result = run()
    print(json.dumps(result,ensure_ascii=False,indent=2))
    if "--record" in __import__("sys").argv:
        (ROOT/"evidence/results/sqlite-plan-reproduction.json").write_text(
            json.dumps(result,ensure_ascii=False,indent=2)+"\n")
    raise SystemExit(0 if result["status"] == "Reproduced" else 1)
