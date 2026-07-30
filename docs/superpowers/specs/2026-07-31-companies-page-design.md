# Companies page (`/companies`) — Design

## Goal

Server-rendered page listing companies from Supabase Postgres with name search and city filter. No secrets in the repository.

## Context

- **App:** Next.js 16 + React 19 + shadcn/ui (fresh template)
- **Supabase project:** `hh-chat-5515200490` (`ttacqbtybykpviivrdmv`)
- **Tables:** `companies` (~994 rows), `cities`, `categories`
- **Company fields used:** `id`, `name`, `category_id`, `city_id`, `address`, `rating`, `reviews_count`, `site`, `phone`
- **RLS:** currently disabled on all three tables (known risk; out of scope for this feature unless explicitly enabled later)

## Decisions

| Topic | Choice |
|--------|--------|
| Data loading | Server Component + `searchParams` |
| Filters in URL | `q`, `city`, `page` |
| Pagination | 50 per page |
| Columns | name, city, category, rating, reviews, address, site, phone |
| Client data fetch | None for the list |
| Secrets | Only `.env` locally; `.env.example` with empty placeholders |

## Architecture

```
app/companies/page.tsx          # async Server Component
components/companies/           # filters form, table, pagination (as needed)
lib/supabase/server.ts          # server-only Supabase client
lib/companies.ts                # query helpers (list + cities)
.env.example                    # NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY
```

### Data flow

1. User opens `/companies` or submits GET form with `q` / `city` / `page`.
2. Server Component reads `searchParams`.
3. Server calls Supabase (join cities + categories), applies `ilike` on `name`, equality on `city_id`, `range` for page 50, order by `name`.
4. Renders table + pagination links preserving query string.

### Supabase client

- Use `@supabase/supabase-js` (or `@supabase/ssr` if cookie session is needed later) **only in server modules**.
- Env vars:
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- Do not commit real keys. Do not put service role in `NEXT_PUBLIC_*`.
- Prefer server-only usage of the client for this page even with the anon key.

### Query contract

- **List companies**
  - Select: company fields + `cities(name)`, `categories(name)`
  - Filter: `name ilike %q%` if `q` non-empty; `city_id = city` if `city` set
  - Order: `name` ascending
  - Pagination: page size 50, `page` 1-based; use `count: 'exact'` for total
- **Cities for filter:** `select id, name from cities order by name`

### URL params

| Param | Meaning | Default |
|--------|---------|---------|
| `q` | Name search substring | empty |
| `city` | `cities.id` | empty (all) |
| `page` | 1-based page index | `1` |

Invalid `page` (non-positive / NaN) → treat as `1`.

## UI

- Page title: «Компании»
- GET form: text input (name), select (city, option «Все города»), submit «Найти»
- Table columns: Название, Город, Категория, Рейтинг, Отзывы, Адрес, Сайт, Телефон
- `site`: external link when present (`target="_blank"` + `rel="noopener noreferrer"`)
- Empty state when no rows match
- Pagination: prev/next (and optional page indicator «N / M» or total count); links keep `q` and `city`
- Use existing shadcn primitives (`Button`, add `Table` / `Input` / `Select` as needed)

## Error handling

- Missing env: clear message that configuration is required (no crash without explanation)
- Supabase error: user-visible short error; log details server-side only
- Do not expose stack traces or keys in the UI

## Security notes

1. **No secrets in git** — `.gitignore` already covers `.env*`; keep only `.env.example` with placeholder names.
2. **RLS disabled** — tables are fully open to anyone with the anon key. Acceptable for private/dev MVP only. Recommended follow-up (not part of this delivery unless requested):

   ```sql
   ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
   ALTER TABLE public.cities ENABLE ROW LEVEL SECURITY;
   ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;
   -- then add SELECT policies for anon/authenticated as needed
   ```

3. Server Component path avoids shipping query logic and accidental service-role usage to the browser.

## Out of scope

- Create/update/delete companies
- Auth
- Category filter
- Client-side live search / infinite scroll
- Enabling RLS policies (documented only)
- Sorting by arbitrary columns
- Company detail page

## Success criteria

- `/companies` loads companies from Supabase on the server
- Search by name and filter by city work via URL/query
- Pagination 50 works
- Extended columns visible
- Repository has `.env.example` and no real credentials
- `pnpm lint` / `pnpm typecheck` pass after implementation
