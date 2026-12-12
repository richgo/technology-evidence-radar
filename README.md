# Evidence Atlas

[![Watch the Evidence Atlas feature reel (46 seconds)](docs/media/evidence-atlas-feature-poster.jpg)](docs/media/evidence-atlas-feature-reel.mp4)

**[Watch the feature reel · 46 seconds](docs/media/evidence-atlas-feature-reel.mp4)** · [Download MP4](docs/media/evidence-atlas-feature-reel.mp4?raw=true)

See the 3D graph become a technology radar, trace a decision to its evidence, and turn a gap into a testable hypothesis. The reel also shows how to curate a new domain with suggested sources and bulk URL intake.

A private, standalone, Git-first prototype of an interactive technology radar. The included edition uses only public technology sources and synthetic benchmark data. It contains no colleague policies, customer data, or organisational recommendation. ForgeKit and SageKit are not dependencies.

## Run the demo

Requires Python 3.10+; no package install is needed for the demo.

```sh
python3 atlas.py build
python3 -m http.server 8000 --bind 127.0.0.1 --directory web
```

Open http://127.0.0.1:8000. The site is a read-only projection. It does not make any writes or send queries outside the browser.

## Open the Atlas

Extract the **entire repository ZIP**, then open `web/index.html` in a browser.
Do not launch it from inside the ZIP viewer. No server, key or CDN is required.

The 3D graph stays on screen while you open Radar, Lineage, Evidence, Lab,
Sources or Ask from the tool rail. Drag to orbit, zoom or select a node to
inspect its edges. The Evidence panel can locate a result in the same graph
without resetting the camera or replacing the page.

Open **Radar** to reuse the same graph canvas as a top-down disc. Filter by
domain sector or recommendation ring; click plotted nodes or their accessible
list entries to inspect them. Pending documents occupy a separate **Not
assessed** track and never inherit an adoption recommendation. In Curated demo
mode, changing editions repositions technology nodes according to the dated
decision records. **Expand disk** hides the filters without leaving Radar.
Select **Atlas** to return to the spatial view.

### Data modes

- **Source candidates** is the default. There are 81 unique real, public
  primary artifacts across AI SDLC, AI experiences, AI payments, tokenised
  assets, digital wallets and quantum for financial services. Source nodes link
  to their original artifacts. Domain and publisher nodes are navigation
  groupings. Edges are provenance or classification, not verified claims.
  All records are pending review. GPT-5.6 Luna gathered the candidates and
  checked artifact identity and scope; the approved feed registry is unchanged.
- **Curated demo** preserves the separate historical OKF examples and the real
  SQLite reproduction, with example radar decisions clearly labelled.
- **Stress test** is a separate synthetic 6,152-node / 10,012-edge rendering
  fixture. It supplies no research findings, hypotheses for admission, or
  recommendations. The real-source graph is not yet a thousands-node corpus.

Review the queued sources in `evidence/source-candidates.json`. The generated
`web/source-candidates.js` is metadata only, reproducible via
`python3 build_candidates.py`. Nothing downloads or ingests those sources
automatically. To expand the real corpus, review institutions or feeds first,
then add more distinct primary artifacts without duplicating them as filler.

### Edit sources and rerun ingestion

Open **Sources** to add, amend, or remove a candidate. A change validates the
registry and rebuilds the graph projection, leaving a run in the panel history.
A failed ingestion preserves the previous graph. The browser keeps the local
registry and drafts when its storage is available. Use **Export registry**
before moving the extracted folder or switching browsers.

The local pipeline ingests **metadata**, not the contents of unapproved URLs.
Adding a record does not approve it; removing it takes its node and edges out
of the local graph without rewriting historical drafts. Export the registry
for a Git PR and regenerate the checked-in projection with
`python3 build_candidates.py`. CI checks the projection; the reviewed approved
feed/citation pipeline remains separate.

### Start a new domain

From **Sources → New domain**, work through the questions about the decision,
boundaries, region and horizon, eligible sources, assumptions and an
observable research signal. Vague or overlapping scopes prompt a follow-up.
Choose from real sources already in the registry, add structured nominations,
or paste one HTTPS URL per line. Optionally use tab-separated rows in this
order: title, URL, publisher, kind, description. URL-only records remain
**Unclassified** until reviewed. Existing URLs are linked without duplicating
their identity.

Review the whole brief before **Approve brief & curate**. Approval starts one
candidate ingestion transaction, not feed approval. The local preview scopes
and indexes nominated and existing matched records but does not search the
open web. The saved brief keeps assumptions distinct from the research
question; the Lab still requires a strict HDD record before saving an
untested hypothesis. Export the registry to retain domain briefs in Git.

For enterprise hosting, the separate `curate({brief, records, mode})`
provider can be pointed at authorised primary catalog connectors.
`adapters/domain-catalog.mjs` shows this interface with limits and an exact
origin allowlist. The app does not ship a live catalog connection.

### Provider boundary

Ingestion calls a narrow `review({records, operation, revision, mode})`
interface. The default is deterministic and offline. A server host can inject
a different implementation; the browser does not load a vendor SDK or carry
credentials. `adapters/copilot-sdk.mjs` is an optional [Copilot SDK adapter](https://github.com/microsoft/copilot-sdk/blob/main/nodejs/README.md)
for an authenticated host client and an explicit model ID. The host must
authorise metadata transfer; built-in tools and tool permissions are denied.
Provider suggestions cannot set approval, change source identities, or supply
hypothesis outcomes. Tests exercise the SDK shape with a fake client, not a
live Copilot session.

### Assumptions and strict HDD

An assumption is a separate record with an identity, a status, an applicability
scope, what would disconfirm it and, when available, links to evidential claims.
A hypothesis must reference at least one relevant assumption. The 3D graph and
Lineage panel show the direction: **assumption → feeds hypothesis**.

The strict `hdd/v1` contract follows the
[Thoughtworks HDD structure](https://www.thoughtworks.com/en-gb/insights/articles/how-implement-hypothesis-driven-development):
capability, expected outcome and a measurable success signal. Atlas also
requires the baseline, comparison operator and numeric threshold, unit,
sample, measurement window, guardrail, disconfirmation rule and isolated
test plan. `python3 atlas.py validate` rejects malformed records, placeholders,
and missing or unrelated assumptions. The Lab, Evidence panel or a source/claim inspector lets you draft directly from
selected records. At least one evidence link and one active assumption are
required. Saved local drafts retain a source metadata snapshot and registry
revision. Saving a draft does not approve or run the experiment. A repository reviewer must still review a proposed record.

## Three Curated demo acceptance journeys

1. **Find an evidence gap.** Ask whether SQLite covering indexes improve p95 latency. The indexed evidence establishes query plan shape, not workload performance. Open the linked hypothesis and inspect the proposed paired workload, write and storage guardrails.
2. **Reproduce a finding.** Run `python3 benchmark.py`. The public [SQLite planner docs](https://sqlite.org/queryplanner.html#covidx) describe an index-only path. The fixture compares narrow versus covering indexes on the same in-memory database. It must show a covering plan in the latter case and identical returned rows. It does not establish a speedup. `--record` explicitly refreshes the checked-in result.
3. **Explain a change.** In Curated demo, open the Radar panel, select SQLite covering indexes and switch from Baseline to Reproduction edition. The illustrative Assess → Trial recommendation opens the evidence, measured result and reversal criteria. The underlying benchmark is real; the radar decision is simulated. A failed benchmark is not evidence for promotion.

## Inspect the process

- `evidence/feeds.json` contains the curator-owned feed allowlist and vocabulary. Repository-hosted Markdown records use a restricted OKF profile: YAML fields with JSON-compatible inline values. Source records retain a limited excerpt, precise locator and original URL, not mirrored documents. Claims use OKF source footnotes and explicit applicability.
- `python3 atlas.py validate` checks approved sources, exact excerpt anchors, taxonomy, links and decision continuity. `python3 check_sources.py` can re-check the public excerpts over HTTPS; its network failures and mismatches require review. These tests are **not** semantic verification or independent replication. There is no unattended discovery or extraction worker in this release.
- `python3 -m unittest discover -s tests -v` runs the test suite. `python3 atlas.py build` rebuilds the committed snapshots. `--without-demo-decisions` excludes the simulated radar decisions but is **not** an externally approved export.
- A radar entry separates market maturity, evidence strength and the recommendation for the specified use case. The proposal UI prepares an editable Markdown draft; it does not commit anything or open a PR on the reader’s behalf. Open a branch and PR to review the new decision record, include the PR URL for Adopt, and rebuild the snapshots. Protect `main` with required reviews, status checks and no direct writes before using this for real decisions.
- For a group-wide rollout, host the approved read-only snapshot behind the group identity provider. Keep private editorial Git and artifacts separate. Make the decision trail, benchmark plans and approved results accessible to group readers without requiring Git access. External publication requires its own permission and explicit export review. This prototype does not deploy, provision SSO, or claim enterprise-ready controls.

## Suggested operating policy

Approve publishers or feeds, not individual documents. Keep an agent's extraction and a pipeline's citation check distinct from human judgement and reproducibility. Pass routine deterministic checks automatically where the operating policy permits; send conflicting claims, incomplete scopes, retractions, unknown tags and risky interpretations to a PR. Approve each automated benchmark and its isolation, inputs, limits, and scoring before executing it. Never turn a benchmark failure into an Adopt decision.
