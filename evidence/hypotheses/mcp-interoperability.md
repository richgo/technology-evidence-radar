---
type: "hypothesis"
id: "mcp-interoperability"
title: "A pinned set of clients can use the same remote MCP server consistently"
entry: "mcp-streamable"
gap: "The protocol specification does not establish conformance for a particular client/server combination."
plan: "Test the same version-pinned, public-tool fixture on an approved isolated client/server matrix, recording successful operations and expected failures."
metrics: ["Conformance cases passed", "Per-client failure categories"]
status: "draft"
assumptions: ["mcp-fixture-representative"]
hdd: {"version": "hdd/v1", "capability": "Use the same pinned Streamable HTTP server and public test fixture with three pinned clients.", "outcome": "Each client can complete the specified cross-client workflows consistently.", "baseline": "Compare each candidate client with the reference client against the same server revision and fixtures.", "signal": {"metric": "Required matrix cases passing", "unit": "percent", "operator": ">=", "threshold": 100, "sample": "At least 10 scored conformance cases for each of three clients", "window": "One isolated matrix run across the pinned versions"}, "guardrail": "Count pass only when expected failure cases are handled without unexpected successes or incorrect side effects.", "disconfirm": "Any required case failing for any pinned client disconfirms the proposed interoperability scope."}
---

# A pinned set of clients can use the same remote MCP server consistently

Pre-registered success and disconfirmation criteria are proposed; no result is recorded.
