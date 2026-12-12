---
type: "hypothesis"
id: "sqlite-latency"
title: "Covering indexes lower read p95 without exceeding write and storage budgets"
entry: "sqlite-covering"
gap: "The isolated run reproduces plan shape, not performance on a representative read/write workload."
plan: "Pre-register thresholds. Compare narrow and covering indexes on identical synthetic tables using the same query and replayed write mix. Repeat with warm and cold caches; report uncertainty and reject the hypothesis if any budget is missed."
metrics: ["Read p95 latency", "Write throughput", "Database size"]
status: "draft"
assumptions: ["sqlite-representative-replay", "sqlite-plan-shape"]
hdd: {"version": "hdd/v1", "capability": "Use a covering index instead of the narrow index on the pinned embedded read workload.", "outcome": "Lower read latency without exceeding write or storage budgets.", "baseline": "Use the narrow index on identical data and replay the same query and write mix.", "signal": {"metric": "Read p95 latency reduction", "unit": "percent", "operator": ">=", "threshold": 10, "sample": "At least 30 paired replays over warm and cold caches", "window": "One isolated run with identical timed replay windows"}, "guardrail": "Reject if write throughput drops more than 5 percent or database size grows more than 15 percent.", "disconfirm": "A reduction below 10 percent or any breached write or storage guardrail disconfirms the proposal for this fixture."}
---

# Covering indexes lower read p95 without exceeding write and storage budgets

Pre-registered success and disconfirmation criteria are proposed; no result is recorded.
