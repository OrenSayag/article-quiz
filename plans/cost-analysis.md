# Cost Analysis — Plan

Track per-user and system-wide costs for external API calls (Anthropic, Jina Reader) so the operator can understand spend and set limits.

---

## Current API Call Sites

| Service | Location | Trigger | Model / Endpoint |
|---|---|---|---|
| Anthropic | `claude-client.ts` → `generateQuizQuestions()` | URL added / retry / regenerate | `claude-sonnet-4-20250514`, max 4096 tokens |
| Anthropic | `deep-explain.ts` → `deepExplain()` | User clicks "Explain" on wrong answer | `claude-sonnet-4-20250514`, max 1024 tokens |
| Jina Reader | `jina-reader.ts` → `fetchArticle()` | URL added / retry / regenerate | `r.jina.ai/{url}` |

The Anthropic SDK already returns `usage.input_tokens` and `usage.output_tokens` in every message response. We just need to capture them.

---

## Database

### New Table: `api_usage_logs`

```sql
CREATE TABLE api_usage_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  service TEXT NOT NULL,            -- 'anthropic' | 'jina'
  operation TEXT NOT NULL,          -- 'quiz_generation' | 'deep_explanation' | 'article_fetch'
  model TEXT,                       -- 'claude-sonnet-4-20250514' | null for Jina
  input_tokens INT,                -- from Anthropic response.usage
  output_tokens INT,               -- from Anthropic response.usage
  cost_usd NUMERIC(10,6) NOT NULL, -- computed at log time from token counts + pricing
  collection_id UUID REFERENCES collections(id) ON DELETE SET NULL,
  collection_url_id UUID REFERENCES collection_urls(id) ON DELETE SET NULL,
  duration_ms INT,                 -- wall-clock time of the API call
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_api_usage_user_id ON api_usage_logs(user_id);
CREATE INDEX idx_api_usage_created_at ON api_usage_logs(created_at);
CREATE INDEX idx_api_usage_service ON api_usage_logs(service);
```

### Why log-time cost, not query-time cost

Prices change. Recording `cost_usd` at log time means historical data stays accurate — the cost reflects what was actually paid, not a retroactive recalculation.

---

## Pricing Config

```typescript
// services/pricing.ts
export const PRICING = {
  anthropic: {
    'claude-sonnet-4-20250514': {
      inputPerMillion: 3.00,   // $/1M input tokens
      outputPerMillion: 15.00, // $/1M output tokens
    },
  },
  jina: {
    perRequest: 0.0002, // ~$0.02 per 100 requests (Reader API)
  },
} as const;

export function calculateAnthropicCost(
  model: string,
  inputTokens: number,
  outputTokens: number,
): number;

export function calculateJinaCost(): number;
```

Update this when models or pricing change. Single source of truth.

---

## Instrumentation

### Approach: Wrapper Functions

Wrap each API call site to capture usage metadata and log it. No changes to business logic.

#### `claude-client.ts` — `generateQuizQuestions()`

After `anthropic.messages.create()` returns:
- Read `message.usage.input_tokens` and `message.usage.output_tokens`
- Calculate cost from pricing config
- Measure duration with `performance.now()` delta
- Insert `api_usage_logs` row with `operation: 'quiz_generation'`

#### `deep-explain.ts` — `deepExplain()`

Same pattern:
- Read `message.usage.input_tokens` and `message.usage.output_tokens`
- Log with `operation: 'deep_explanation'`

#### `jina-reader.ts` — `fetchArticle()`

Jina doesn't return token counts:
- Log with `operation: 'article_fetch'`, `input_tokens: null`, `output_tokens: null`
- Flat `cost_usd` from `PRICING.jina.perRequest`
- Measure duration

### Logging Should Be Fire-and-Forget

Usage logging must not fail the parent operation. Wrap the DB insert in try/catch and log errors, but never throw.

```typescript
try {
  await db.insert(apiUsageLogs).values({ ... });
} catch (err) {
  logger.error({ err }, 'Failed to log API usage');
}
```

---

## API Endpoints

### Admin / Owner Stats

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/usage/summary` | Required | Aggregated costs for the authenticated user |
| GET | `/api/usage/breakdown` | Required | Per-service, per-operation breakdown |
| GET | `/api/usage/daily` | Required | Daily cost time series (for charts) |

### Response Shapes

#### `GET /api/usage/summary?period=30d`

```json
{
  "period": "30d",
  "totalCostUsd": 1.284,
  "totalRequests": 247,
  "byService": {
    "anthropic": { "costUsd": 1.234, "requests": 197 },
    "jina": { "costUsd": 0.050, "requests": 50 }
  }
}
```

#### `GET /api/usage/breakdown?period=30d`

```json
{
  "period": "30d",
  "breakdown": [
    {
      "service": "anthropic",
      "operation": "quiz_generation",
      "requests": 150,
      "totalInputTokens": 1200000,
      "totalOutputTokens": 450000,
      "costUsd": 1.05
    },
    {
      "service": "anthropic",
      "operation": "deep_explanation",
      "requests": 47,
      "totalInputTokens": 94000,
      "totalOutputTokens": 48000,
      "costUsd": 0.184
    },
    {
      "service": "jina",
      "operation": "article_fetch",
      "requests": 50,
      "totalInputTokens": null,
      "totalOutputTokens": null,
      "costUsd": 0.050
    }
  ]
}
```

#### `GET /api/usage/daily?period=30d&service=anthropic`

```json
{
  "period": "30d",
  "service": "anthropic",
  "daily": [
    { "date": "2026-03-28", "costUsd": 0.042, "requests": 8 },
    { "date": "2026-03-29", "costUsd": 0.031, "requests": 5 }
  ]
}
```

### Period Parameter

`period` accepts: `7d`, `30d`, `90d`, `all`. Default: `30d`.

---

## Frontend

### Usage Page (`/settings/usage` or `/usage`)

Minimal dashboard showing:

1. **Summary cards** — Total cost (period), request count, avg cost per quiz generated
2. **Service breakdown table** — rows per operation, columns: requests, tokens, cost
3. **Daily cost chart** — simple bar/line chart (reuse `recharts` from Phase 4 history)
4. **Period selector** — 7d / 30d / 90d / All

No per-collection or per-URL cost drill-down for MVP — the `collection_id` and `collection_url_id` columns are logged for future use.

---

## Optional: User Cost Limits

Not MVP, but the schema supports it. Future addition:

```sql
ALTER TABLE users ADD COLUMN monthly_cost_limit_usd NUMERIC(10,2);
```

Check before each API call:
```sql
SELECT SUM(cost_usd) FROM api_usage_logs
WHERE user_id = :id AND created_at >= date_trunc('month', now());
```

If over limit, reject with 429 and a clear error message.

---

## Implementation Order

1. DB migration: `api_usage_logs` table + Drizzle schema
2. `services/pricing.ts` — pricing constants + cost calculation functions
3. Instrument `claude-client.ts` — log after `generateQuizQuestions()`
4. Instrument `deep-explain.ts` — log after `deepExplain()`
5. Instrument `jina-reader.ts` — log after `fetchArticle()`
6. Usage API endpoints: summary, breakdown, daily
7. Frontend usage page

Steps 3-5 are independent and can be done in parallel.

---

## What This Doesn't Cover

- **Vercel compute costs** (function invocations, bandwidth) — tracked by Vercel dashboard, not in-app
- **Database costs** — tracked by provider (Neon)
- **Real-time cost alerts** — future feature, requires background job checking thresholds
- **Multi-user admin view** — single-user view only for now; admin aggregation is a future concern
