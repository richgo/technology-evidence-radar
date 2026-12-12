---
type: "assumption"
id: "sqlite-representative-replay"
entry: "sqlite-covering"
title: "Synthetic replay represents the target query mix"
statement: "The synthetic workload captures the selectivity and read/write mix that matter for the target use case."
disconfirm: "The target workload has a materially different selectivity or read/write ratio from the pinned fixture."
basis: []
status: "unvalidated"
---

# Synthetic replay represents the target query mix

The synthetic workload captures the selectivity and read/write mix that matter for the target use case.
