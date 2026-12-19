---
kind: log
---

Rate limits are token buckets shared per company, platform and connection; pace calls (under about 25 in any 10 seconds), on a 429 wait for Retry-After and retry reads only, and never auto-replay a write. Each check-in logs its call count to chronotek/logs/mcp-calls.jsonl; the "MCP calls" line appears in the check-in only if the owner wants it.
