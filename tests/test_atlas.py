import json
from pathlib import Path
import shutil
import tempfile
import unittest
import atlas
import benchmark

class Atlas(unittest.TestCase):
    def test_citations_and_graph_links_resolve(self):
        p = atlas.projection()
        self.assertTrue(all(c["locator"] and c["source_url"].startswith("https://") for c in p["claims"]))
        self.assertTrue(all(d["simulation"] for d in p["decisions"]))
        self.assertEqual(atlas.projection(include_demo=False)["decisions"], [])
    def test_tampered_anchor_fails_to_validate(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp)
            shutil.copytree(atlas.ROOT/"evidence",root/"evidence")
            p=root/"evidence/claims/sqlite-avoids-table.md"
            p.write_text(p.read_text().replace("never needs to consult the original table","missing phrase"))
            with self.assertRaisesRegex(ValueError,"excerpt does not contain anchor"):
                atlas.projection(root)
    def test_radar_move_has_before_after_and_evidence(self):
        p=atlas.projection()
        start, moved=(d for d in p["decisions"] if d["entry"]=="sqlite-covering")
        self.assertEqual((start["ring"],moved["previous_ring"],moved["ring"]),("Assess","Assess","Trial"))
        self.assertTrue(moved["owner"] and moved["reason"] and moved["revisit"])
        self.assertIn(moved["run"],{r["id"] for r in p["runs"]})
    def test_reproduction(self):
        result=benchmark.run()
        self.assertEqual(result["status"],"Reproduced",result["metrics"])
        self.assertTrue(result["metrics"]["Identical returned rows"])
    def test_unsupported_decision_has_test_plan(self):
        p=atlas.projection()
        gap=next(x for x in p["hypotheses"] if x["entry"]=="sqlite-covering")
        self.assertIn("not performance",gap["gap"])
        self.assertIn("Read p95 latency",gap["metrics"])

if __name__=="__main__":
    unittest.main()
