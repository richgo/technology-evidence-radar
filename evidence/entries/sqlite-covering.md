---
type: "entry"
id: "sqlite-covering"
title: "SQLite covering indexes"
domain: "Data systems"
use_case: "Read-heavy embedded workloads"
maturity: "Established implementation"
strength: "Documented + reproduced"
summary: "A query can read its projected values directly from the index. Whether that helps your workload is a separate question."
claims: ["sqlite-avoids-table"]
---

# SQLite covering indexes

A query can read its projected values directly from the index. Whether that helps your workload is a separate question.
