# Features Index

Each feature has its own file in `docs/features/`. Status is one of:
**Planned**, **In Progress**, **Completed**.

| Feature | File | Status |
|---------|------|--------|
| Article Ingestion | [article-ingestion.md](./article-ingestion.md) | Completed |
| Reader UI | [reader-ui.md](./reader-ui.md) | Completed |
| Authentication | [authentication.md](./authentication.md) | Completed |
| AI Provider Abstraction | [ai-provider-abstraction.md](./ai-provider-abstraction.md) | Completed |
| Article Summary | [article-summary.md](./article-summary.md) | Completed (reader UI now via the LangGraph insights panel) |
| Reading-Behavior Memory | [reading-behavior-memory.md](./reading-behavior-memory.md) | Completed |
| Recommendation Engine | [recommendation-engine.md](./recommendation-engine.md) | Completed |
| RSS Support | [rss-support.md](./rss-support.md) | Completed |
| LangGraph Workflows | [langgraph-workflows.md](./langgraph-workflows.md) | Completed |
| Library Power Tools | [library-power-tools.md](./library-power-tools.md) | Completed |
| Ambient AI | [ambient-ai.md](./ambient-ai.md) | Completed |
| Reading Studio | [reading-studio.md](./reading-studio.md) | Completed |
| Account & Discovery | [account-and-discovery.md](./account-and-discovery.md) | Completed (OAuth deferred) |
| Ask Your Reading (RAG) | [ask-your-reading.md](./ask-your-reading.md) | Completed |
| Dashboard | [dashboard.md](./dashboard.md) | Completed |

> When you start a new feature: create its file from the template in `AGENTS.md`,
> add a row here, then implement. Update both after implementation.

## Backlog (proposed, not yet built)

The prioritized list of future features — article management (delete/archive/
star), library search & filters, semantic search / "Related articles",
auto-enrichment, reader settings (dark mode, fonts), highlights & notes,
quick-save & feeds polish, daily digest, account/settings & OAuth, scale/quality
(pagination, job queue, pgvector, rate limiting), RAG "chat with your library",
and an overview/dashboard — is tracked in **[../backlog.md](../backlog.md)**
(grouped into suggested Slices 8–12). Give each its own feature file here when it
gets built.
