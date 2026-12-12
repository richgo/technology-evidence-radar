---
type: "assumption"
id: "sqlite-plan-shape"
entry: "sqlite-covering"
title: "The hot query can use a covering plan"
statement: "The indexed query projects only columns present in the covering index under both trial configurations."
disconfirm: "Execution plans show table lookups for the measured covering-index queries."
basis: ["sqlite-avoids-table"]
status: "unvalidated"
---

# The hot query can use a covering plan

The indexed query projects only columns present in the covering index under both trial configurations.
