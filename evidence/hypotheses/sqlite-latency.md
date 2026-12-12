---
type: "hypothesis"
id: "sqlite-latency"
title: "Covering indexes lower read p95 without exceeding write and storage budgets"
entry: "sqlite-covering"
gap: "The isolated run reproduces plan shape, not performance on a representative read/write workload."
plan: "Pre-register thresholds. Compare narrow and covering indexes on identical synthetic tables using the same query and replayed write mix. Repeat with warm and cold caches; report uncertainty and reject the hypothesis if any budget is missed."
metrics: ["Read p95 latency", "Write throughput", "Database size"]
---


