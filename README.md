# Evidence Atlas

A private, standalone, Git-first prototype of an interactive technology radar. The included edition uses only public technology sources and synthetic benchmark data. It contains no colleague policies, customer data, or organisational recommendation. ForgeKit and SageKit are not dependencies.

## Run the demo

Requires Python 3.10+; no package install is needed for the demo.

```sh
python3 atlas.py build
python3 -m http.server 8000 --bind 127.0.0.1 --directory web
```

Open http://127.0.0.1:8000. The site is a read-only projection. It does not make any writes or send queries outside the browser.

## Explore the 3D Atlas

For the GitHub ZIP, extract the **entire archive** before opening
`web/index.html` in a browser. Do not launch it from inside the ZIP viewer.

The default **3D Atlas** opens a deterministic synthetic load test: **6,152
nodes and 10,012 typed edges across eight technology domains**. Drag to orbit,
zoom in, and select a node to inspect its edges. Search for **Streaming agent
interfaces** and follow a link to model serving, observability or evaluation,
or isolate its neighbourhood to make individual connections easier to read.
The fictional records have no meaningful research findings or recommendations.

Switch to **Curated** to explore the original source-backed graph. To start
from a specific technology, use **Explore in 3D** on its radar card.
**Graph tree** retains the accessible two-dimensional lineage view, including
edition controls. The 3D Curated mode shares the selected radar edition.
Dates constrain decisions and linked runs; citations and tags are taken from
the current snapshot. The preview runs offline from local assets and makes
no calls to an LLM, graph database, or external CDN.

`web/space-data.js` builds the stress fixture in memory and adapts the real OKF
projection for the viewer. Nodes have stable identifiers, typed records and
XYZ positions; edges have source, target and relation labels. Positions are
visual layout, not similarity scores. This fixture measures browsing and
rendering at thousands of nodes; it does not validate corpus quality or
enterprise deployment. Run `node --test tests/space-data.cjs` to check fixture
integrity and isolation from the curated corpus.

## Three acceptance journeys

1. **Find an evidence gap.** Ask whether SQLite covering indexes improve p95 latency. The indexed evidence establishes query plan shape, not workload performance. Open the linked hypothesis and inspect the proposed paired workload, write and storage guardrails.
2. **Reproduce a finding.** Run `python3 benchmark.py`. The public [SQLite planner docs](https://sqlite.org/queryplanner.html#covidx) describe an index-only path. The fixture compares narrow versus covering indexes on the same in-memory database. It must show a covering plan in the latter case and identical returned rows. It does not establish a speedup. `--record` explicitly refreshes the checked-in result.
3. **Explain a change.** Select SQLite covering indexes and switch from Baseline to Reproduction edition. The illustrative Assess → Trial recommendation opens the evidence, measured result and reversal criteria. The underlying benchmark is real; the radar decision is simulated. A failed benchmark is not evidence for promotion.

## Inspect the process

- `evidence/feeds.json` contains the curator-owned feed allowlist and vocabulary. Repository-hosted Markdown records use a restricted OKF profile: YAML fields with JSON-compatible inline values. Source records retain a limited excerpt, precise locator and original URL, not mirrored documents. Claims use OKF source footnotes and explicit applicability.
- `python3 atlas.py validate` checks approved sources, exact excerpt anchors, taxonomy, links and decision continuity. `python3 check_sources.py` can re-check the public excerpts over HTTPS; its network failures and mismatches require review. These tests are **not** semantic verification or independent replication. There is no unattended discovery or extraction worker in this release.
- `python3 -m unittest discover -s tests -v` runs the test suite. `python3 atlas.py build` rebuilds the committed snapshots. `--without-demo-decisions` excludes the simulated radar decisions but is **not** an externally approved export.
- A radar entry separates market maturity, evidence strength and the recommendation for the specified use case. The proposal UI prepares an editable Markdown draft; it does not commit anything or open a PR on the reader’s behalf. Open a branch and PR to review the new decision record, include the PR URL for Adopt, and rebuild the snapshots. Protect `main` with required reviews, status checks and no direct writes before using this for real decisions.
- For a group-wide rollout, host the approved read-only snapshot behind the group identity provider. Keep private editorial Git and artifacts separate. Make the decision trail, benchmark plans and approved results accessible to group readers without requiring Git access. External publication requires its own permission and explicit export review. This prototype does not deploy, provision SSO, or claim enterprise-ready controls.

## Suggested operating policy

Approve publishers or feeds, not individual documents. Keep an agent's extraction and a pipeline's citation check distinct from human judgement and reproducibility. Pass routine deterministic checks automatically where the operating policy permits; send conflicting claims, incomplete scopes, retractions, unknown tags and risky interpretations to a PR. Approve each automated benchmark and its isolation, inputs, limits, and scoring before executing it. Never turn a benchmark failure into an Adopt decision.
