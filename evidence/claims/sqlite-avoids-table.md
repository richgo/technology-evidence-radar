---
type: "claim"
id: "sqlite-avoids-table"
title: "A covering index can avoid a table lookup"
statement: "SQLite can answer a matching query from a covering index rather than opening the table for the projected value."
scope: "This is about query plan shape for an index containing the filters and projected columns. It is not a tail-latency or storage claim."
entry: "sqlite-covering"
tags: ["query-plans", "indexing"]
sources: [{"id": "primary", "resource": "../sources/sqlite-query-planner.md", "x-anchor": "never needs to consult the original table"}]
---

# A covering index can avoid a table lookup

SQLite can answer a matching query from a covering index rather than opening the table for the projected value. [^primary]

[^primary]: See the linked source and cited passage.
