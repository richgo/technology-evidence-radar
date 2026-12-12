window.ATLAS_DATA = {
  "repositoryUrl": "https://github.com/richgo/technology-evidence-radar",
  "entries": [
    {
      "type": "entry",
      "id": "mcp-streamable",
      "title": "MCP Streamable HTTP",
      "domain": "Agent protocols",
      "use_case": "Connect remote tools to agent clients",
      "maturity": "Versioned specification",
      "strength": "Specification only",
      "summary": "A defined remote transport is not the same thing as verified interoperability between the clients you need.",
      "claims": [
        "mcp-transports"
      ]
    },
    {
      "type": "entry",
      "id": "otel-tracing",
      "title": "OpenTelemetry tracing",
      "domain": "Observability",
      "use_case": "Understand request paths across services",
      "maturity": "Established specification",
      "strength": "Primary documentation",
      "summary": "Trace a request across components. Evaluate instrumentation coverage and sampling costs for your workload.",
      "claims": [
        "otel-trace"
      ]
    },
    {
      "type": "entry",
      "id": "sqlite-covering",
      "title": "SQLite covering indexes",
      "domain": "Data systems",
      "use_case": "Read-heavy embedded workloads",
      "maturity": "Established implementation",
      "strength": "Documented + reproduced",
      "summary": "A query can read its projected values directly from the index. Whether that helps your workload is a separate question.",
      "claims": [
        "sqlite-avoids-table"
      ]
    }
  ],
  "claims": [
    {
      "type": "claim",
      "id": "mcp-transports",
      "title": "MCP defines two standard transports",
      "statement": "The cited MCP revision specifies stdio and Streamable HTTP as its two standard transports.",
      "scope": "Protocol definition only. It does not establish cross-vendor interoperability or operational readiness.",
      "entry": "mcp-streamable",
      "tags": [
        "agent-protocols",
        "interoperability"
      ],
      "sources": [
        {
          "id": "primary",
          "resource": "../sources/mcp-transport.md",
          "x-anchor": "two standard transport mechanisms"
        }
      ],
      "source_url": "https://modelcontextprotocol.io/specification/2025-11-25/basic/transports",
      "source_title": "MCP 2025-11-25: Transports",
      "locator": "Base Protocol / Transports",
      "excerpt": "The protocol currently defines two standard transport mechanisms for client-server communication",
      "status": "Citation anchor checked"
    },
    {
      "type": "claim",
      "id": "otel-trace",
      "title": "A trace follows a request",
      "statement": "An OpenTelemetry trace describes a request\u2019s path through an application.",
      "scope": "A definition, not a finding about throughput, cost or adoption.",
      "entry": "otel-tracing",
      "tags": [
        "distributed-tracing"
      ],
      "sources": [
        {
          "id": "primary",
          "resource": "../sources/otel-signals.md",
          "x-anchor": "path of a request through your application"
        }
      ],
      "source_url": "https://opentelemetry.io/docs/concepts/signals/",
      "source_title": "OpenTelemetry: Signals",
      "locator": "Traces",
      "excerpt": "The path of a request through your application.",
      "status": "Citation anchor checked"
    },
    {
      "type": "claim",
      "id": "sqlite-avoids-table",
      "title": "A covering index can avoid a table lookup",
      "statement": "SQLite can answer a matching query from a covering index rather than opening the table for the projected value.",
      "scope": "This is about query plan shape for an index containing the filters and projected columns. It is not a tail-latency or storage claim.",
      "entry": "sqlite-covering",
      "tags": [
        "query-plans",
        "indexing"
      ],
      "sources": [
        {
          "id": "primary",
          "resource": "../sources/sqlite-query-planner.md",
          "x-anchor": "never needs to consult the original table"
        }
      ],
      "source_url": "https://sqlite.org/queryplanner.html#covidx",
      "source_title": "SQLite: Query Planning",
      "locator": "\u00a71.7 Covering Indexes",
      "excerpt": "SQLite never needs to consult the original table in order to find the price.",
      "status": "Citation anchor checked"
    }
  ],
  "decisions": [
    {
      "type": "decision",
      "id": "mcp-assess",
      "entry": "mcp-streamable",
      "ring": "Assess",
      "previous_ring": null,
      "date": "2026-12-01",
      "owner": "Demo editorial record",
      "reason": "A versioned transport exists; this evidence set has no client/server interoperability results.",
      "revisit": "Run a version-pinned interoperability matrix across intended clients.",
      "run": null,
      "simulation": true
    },
    {
      "type": "decision",
      "id": "otel-trial",
      "entry": "otel-tracing",
      "ring": "Trial",
      "previous_ring": null,
      "date": "2026-12-01",
      "owner": "Demo editorial record",
      "reason": "The documented trace model makes this a plausible trial candidate for cross-service debugging. This is an illustrative placement, not an organisational recommendation.",
      "revisit": "Recheck after a small instrumented workload measures coverage and sampling overhead.",
      "run": null,
      "simulation": true
    },
    {
      "type": "decision",
      "id": "sqlite-assess",
      "entry": "sqlite-covering",
      "ring": "Assess",
      "previous_ring": null,
      "date": "2026-12-01",
      "owner": "Demo editorial record",
      "reason": "SQLite documents an index-only query plan; the initial edition has no local reproduction.",
      "revisit": "Reproduce the plan with a fixed indexed query and identical returned rows.",
      "run": null,
      "simulation": true
    },
    {
      "type": "decision",
      "id": "sqlite-trial",
      "entry": "sqlite-covering",
      "ring": "Trial",
      "previous_ring": "Assess",
      "date": "2026-12-12",
      "owner": "Demo editorial record",
      "reason": "The isolated SQLite run returned identical rows and switched from a non-covering to a covering plan. That supports a workload trial, not a latency claim or broad adoption.",
      "revisit": "Move back if the target read/write workload misses its pre-agreed latency or write/storage budgets.",
      "run": "sqlite-plan-reproduction",
      "simulation": true
    }
  ],
  "runs": [
    {
      "id": "sqlite-plan-reproduction",
      "title": "SQLite covering-index reproduction",
      "status": "Reproduced",
      "summary": "Test of query plan shape and result equality. It does not measure performance.",
      "metrics": {
        "SQLite version": "3.53.1",
        "Baseline plan": "SEARCH fruit USING INDEX fruit_narrow (name=? AND state=?); USE TEMP B-TREE FOR ORDER BY",
        "Covering plan": "SEARCH fruit USING COVERING INDEX fruit_covering (name=? AND state=?)",
        "Identical returned rows": true,
        "Rows returned": 200,
        "Rows seeded": 2400
      },
      "recorded_on": "2026-12-12",
      "independent_replication": false
    }
  ],
  "hypotheses": [
    {
      "type": "hypothesis",
      "id": "mcp-interoperability",
      "title": "A pinned set of clients can use the same remote MCP server consistently",
      "entry": "mcp-streamable",
      "gap": "The protocol specification does not establish conformance for a particular client/server combination.",
      "plan": "Test the same version-pinned, public-tool fixture on an approved isolated client/server matrix, recording successful operations and expected failures.",
      "metrics": [
        "Conformance cases passed",
        "Per-client failure categories"
      ]
    },
    {
      "type": "hypothesis",
      "id": "sqlite-latency",
      "title": "Covering indexes lower read p95 without exceeding write and storage budgets",
      "entry": "sqlite-covering",
      "gap": "The isolated run reproduces plan shape, not performance on a representative read/write workload.",
      "plan": "Pre-register thresholds. Compare narrow and covering indexes on identical synthetic tables using the same query and replayed write mix. Repeat with warm and cold caches; report uncertainty and reject the hypothesis if any budget is missed.",
      "metrics": [
        "Read p95 latency",
        "Write throughput",
        "Database size"
      ]
    }
  ],
  "editions": [
    {
      "type": "edition",
      "id": "baseline",
      "label": "Baseline",
      "as_of": "2026-12-01"
    },
    {
      "type": "edition",
      "id": "current",
      "label": "Reproduction edition",
      "as_of": "2026-12-12"
    }
  ],
  "sourcePolicy": {
    "approved_feeds": [
      {
        "publisher": "SQLite",
        "origin": "https://sqlite.org",
        "path_prefixes": [
          "/queryplanner.html",
          "/eqp.html"
        ]
      },
      {
        "publisher": "OpenTelemetry",
        "origin": "https://opentelemetry.io",
        "path_prefixes": [
          "/docs/concepts/"
        ]
      },
      {
        "publisher": "Model Context Protocol",
        "origin": "https://modelcontextprotocol.io",
        "path_prefixes": [
          "/specification/"
        ]
      }
    ],
    "canonical_tags": [
      "query-plans",
      "indexing",
      "distributed-tracing",
      "agent-protocols",
      "interoperability"
    ]
  },
  "publication": "public-source-demo"
};
