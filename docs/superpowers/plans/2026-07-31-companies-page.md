# Companies Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Server-rendered `/companies` page listing Supabase companies with name search, city filter, and 50-per-page pagination.

**Architecture:** Next.js App Router Server Component reads `searchParams`, queries Supabase on the server via `@supabase/supabase-js`, renders a GET filter form + shadcn table. No client-side data fetching. Secrets only in local `.env`; repo has `.env.example` placeholders.

**Tech Stack:** Next.js 16.2.6, React 19, TypeScript, Tailwind 4, shadcn/ui (base-nova), `@supabase/supabase-js`, pnpm.

**Spec:** `docs/superpowers/specs/2026-07-31-companies-page-design.md`

## Global Constraints

- Data must load on the server only (Server Component); no browser Supabase client for this feature
- Never commit real API keys; `.env*` stays gitignored except `.env.example`
- Page size fixed at 50; URL params: `q`, `city`, `page`
- Columns: name, city, category, rating, reviews_count, address, site, phone
- UI copy in Russian (page title «Компании», filters, empty/error states)
- `searchParams` is a **Promise** in Next.js 16 — always `await searchParams`
- Follow existing code style (no unnecessary comments)
- Verify with `pnpm typecheck` and `pnpm lint` before claiming done
- Do not enable RLS unless the user explicitly asks

## File structure

| Path | Responsibility |
|------|----------------|
| `.env.example` | Placeholder env var names |
| `.gitignore` | Allow committing `.env.example` |
| `lib/supabase/server.ts` | Create server-only Supabase client from env |
| `lib/companies/params.ts` | Pure parse of `q` / `city` / `page` |
| `lib/companies/params.test.ts` | Unit tests for params parser |
| `lib/companies/queries.ts` | `getCities`, `getCompanies` against Supabase |
| `components/companies/filters.tsx` | GET form (search + city select) |
| `components/companies/table.tsx` | Companies table markup |
| `components/companies/pagination.tsx` | Prev/next links preserving query |
| `app/companies/page.tsx` | Server page wiring |
| `app/page.tsx` | Link to `/companies` |
| `package.json` | Add `@supabase/supabase-js`; optional test script |
| `components/ui/input.tsx`, `table.tsx` | shadcn primitives (via CLI) |

---

### Task 1: Env template, gitignore, Supabase dependency

**Files:**
- Create: `.env.example`
- Modify: `.gitignore`
- Modify: `package.json` (via pnpm)

**Interfaces:**
- Produces: env names `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`

- [ ] **Step 1: Fix `.gitignore` so `.env.example` can be committed**

Replace the env section in `.gitignore`:

```gitignore
# env files (can opt-in for committing if needed)
.env*
!.env.example
```

- [ ] **Step 2: Create `.env.example`**

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

- [ ] **Step 3: Install Supabase client**

Run:

```bash
pnpm add @supabase/supabase-js
```

Expected: package added to `dependencies` in `package.json`.

- [ ] **Step 4: Create local `.env.local` for development (do not commit)**

Create `.env.local` with real values from Supabase project `hh-chat-5515200490` (Dashboard → Settings → API, or MCP `get_project_url` / `get_publishable_keys`). Never stage this file.

```env
NEXT_PUBLIC_SUPABASE_URL=https://ttacqbtybykpviivrdmv.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon-or-publishable-key>
```

- [ ] **Step 5: Commit**

```bash
git add .gitignore .env.example package.json pnpm-lock.yaml
git commit -m "chore: add Supabase env template and dependency"
```

Verify `.env.local` is **not** in `git status`.

---

### Task 2: Parse companies search params (TDD)

**Files:**
- Create: `lib/companies/params.ts`
- Create: `lib/companies/params.test.ts`
- Modify: `package.json` (test script)

**Interfaces:**
- Produces:

```ts
export const PAGE_SIZE = 50

export type CompaniesSearchParams = {
  q: string
  cityId: number | null
  page: number
}

export function parseCompaniesSearchParams(
  input: Record<string, string | string[] | undefined>
): CompaniesSearchParams
```

Rules:
- `q`: first string value, trimmed; missing → `""`
- `city`: parse as positive integer; invalid/empty → `null` (stored as `cityId`)
- `page`: parse as integer ≥ 1; invalid → `1`
- If a param is `string[]`, use the first element

- [ ] **Step 1: Add test script**

In `package.json` scripts:

```json
"test": "node --experimental-strip-types --test lib/**/*.test.ts"
```

(If Node version rejects strip-types on path globs, use: `"test": "node --experimental-strip-types --test lib/companies/params.test.ts"`.)

- [ ] **Step 2: Write failing tests**

Create `lib/companies/params.test.ts`:

```ts
import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { PAGE_SIZE, parseCompaniesSearchParams } from "./params.ts"

describe("parseCompaniesSearchParams", () => {
  it("returns defaults for empty input", () => {
    assert.deepEqual(parseCompaniesSearchParams({}), {
      q: "",
      cityId: null,
      page: 1,
    })
  })

  it("trims q and parses city and page", () => {
    assert.deepEqual(
      parseCompaniesSearchParams({ q: "  acme ", city: "3", page: "2" }),
      { q: "acme", cityId: 3, page: 2 }
    )
  })

  it("rejects invalid city and page", () => {
    assert.deepEqual(
      parseCompaniesSearchParams({ city: "x", page: "0" }),
      { q: "", cityId: null, page: 1 }
    )
    assert.deepEqual(
      parseCompaniesSearchParams({ city: "-1", page: "-5" }),
      { q: "", cityId: null, page: 1 }
    )
  })

  it("uses first value when param is an array", () => {
    assert.deepEqual(
      parseCompaniesSearchParams({ q: ["a", "b"], city: ["7"], page: ["3"] }),
      { q: "a", cityId: 7, page: 3 }
    )
  })

  it("exports PAGE_SIZE 50", () => {
    assert.equal(PAGE_SIZE, 50)
  })
})
```

- [ ] **Step 3: Run tests — expect FAIL**

```bash
pnpm test
```

Expected: FAIL (module `./params.ts` not found or export missing).

- [ ] **Step 4: Implement `lib/companies/params.ts`**

```ts
export const PAGE_SIZE = 50

export type CompaniesSearchParams = {
  q: string
  cityId: number | null
  page: number
}

function firstString(
  value: string | string[] | undefined
): string | undefined {
  if (Array.isArray(value)) return value[0]
  return value
}

export function parseCompaniesSearchParams(
  input: Record<string, string | string[] | undefined>
): CompaniesSearchParams {
  const q = (firstString(input.q) ?? "").trim()

  const cityRaw = firstString(input.city)
  const cityParsed = cityRaw ? Number.parseInt(cityRaw, 10) : NaN
  const cityId =
    Number.isFinite(cityParsed) && cityParsed > 0 ? cityParsed : null

  const pageRaw = firstString(input.page)
  const pageParsed = pageRaw ? Number.parseInt(pageRaw, 10) : NaN
  const page =
    Number.isFinite(pageParsed) && pageParsed >= 1 ? pageParsed : 1

  return { q, cityId, page }
}
```

- [ ] **Step 5: Run tests — expect PASS**

```bash
pnpm test
```

Expected: all tests pass.

- [ ] **Step 6: Commit**

```bash
git add lib/companies/params.ts lib/companies/params.test.ts package.json
git commit -m "feat: parse companies search params"
```

---

### Task 3: Supabase server client + company queries

**Files:**
- Create: `lib/supabase/server.ts`
- Create: `lib/companies/queries.ts`

**Interfaces:**
- Consumes: env vars; `CompaniesSearchParams`, `PAGE_SIZE` from `lib/companies/params.ts`
- Produces:

```ts
// lib/supabase/server.ts
export function createServerSupabaseClient(): SupabaseClient

// lib/companies/queries.ts
export type City = { id: number; name: string }

export type CompanyRow = {
  id: string
  name: string
  address: string | null
  rating: number | null
  reviews_count: number
  site: string | null
  phone: string | null
  city_name: string
  category_name: string
}

export type CompaniesResult =
  | { ok: true; rows: CompanyRow[]; total: number }
  | { ok: false; error: string }

export type CitiesResult =
  | { ok: true; cities: City[] }
  | { ok: false; error: string }

export async function getCities(): Promise<CitiesResult>
export async function getCompanies(
  params: CompaniesSearchParams
): Promise<CompaniesResult>
```

- [ ] **Step 1: Implement `lib/supabase/server.ts`**

```ts
import { createClient, type SupabaseClient } from "@supabase/supabase-js"

export function createServerSupabaseClient(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!url || !anonKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY"
    )
  }

  return createClient(url, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  })
}
```

- [ ] **Step 2: Implement `lib/companies/queries.ts`**

```ts
import { PAGE_SIZE, type CompaniesSearchParams } from "@/lib/companies/params"
import { createServerSupabaseClient } from "@/lib/supabase/server"

export type City = { id: number; name: string }

export type CompanyRow = {
  id: string
  name: string
  address: string | null
  rating: number | null
  reviews_count: number
  site: string | null
  phone: string | null
  city_name: string
  category_name: string
}

export type CompaniesResult =
  | { ok: true; rows: CompanyRow[]; total: number }
  | { ok: false; error: string }

export type CitiesResult =
  | { ok: true; cities: City[] }
  | { ok: false; error: string }

type CompanyQueryRow = {
  id: string
  name: string
  address: string | null
  rating: number | null
  reviews_count: number
  site: string | null
  phone: string | null
  cities: { name: string } | { name: string }[] | null
  categories: { name: string } | { name: string }[] | null
}

function relationName(
  value: { name: string } | { name: string }[] | null
): string {
  if (!value) return "—"
  if (Array.isArray(value)) return value[0]?.name ?? "—"
  return value.name
}

export async function getCities(): Promise<CitiesResult> {
  try {
    const supabase = createServerSupabaseClient()
    const { data, error } = await supabase
      .from("cities")
      .select("id, name")
      .order("name", { ascending: true })

    if (error) return { ok: false, error: error.message }
    return { ok: true, cities: (data ?? []) as City[] }
  } catch (e) {
    const message = e instanceof Error ? e.message : "Unknown error"
    return { ok: false, error: message }
  }
}

export async function getCompanies(
  params: CompaniesSearchParams
): Promise<CompaniesResult> {
  try {
    const supabase = createServerSupabaseClient()
    const from = (params.page - 1) * PAGE_SIZE
    const to = from + PAGE_SIZE - 1

    let query = supabase
      .from("companies")
      .select(
        "id, name, address, rating, reviews_count, site, phone, cities(name), categories(name)",
        { count: "exact" }
      )
      .order("name", { ascending: true })
      .range(from, to)

    if (params.q) {
      query = query.ilike("name", `%${params.q}%`)
    }
    if (params.cityId !== null) {
      query = query.eq("city_id", params.cityId)
    }

    const { data, error, count } = await query

    if (error) return { ok: false, error: error.message }

    const rows: CompanyRow[] = ((data ?? []) as CompanyQueryRow[]).map(
      (row) => ({
        id: row.id,
        name: row.name,
        address: row.address,
        rating: row.rating,
        reviews_count: row.reviews_count,
        site: row.site,
        phone: row.phone,
        city_name: relationName(row.cities),
        category_name: relationName(row.categories),
      })
    )

    return { ok: true, rows, total: count ?? rows.length }
  } catch (e) {
    const message = e instanceof Error ? e.message : "Unknown error"
    return { ok: false, error: message }
  }
}
```

- [ ] **Step 3: Smoke-check queries (optional but recommended)**

With `.env.local` loaded, run a one-off check (Node or temporary script). Minimal approach — start dev server later in Task 5. At minimum run:

```bash
pnpm typecheck
```

Expected: no errors related to new files.

- [ ] **Step 4: Commit**

```bash
git add lib/supabase/server.ts lib/companies/queries.ts
git commit -m "feat: server Supabase client and company queries"
```

---

### Task 4: UI primitives + companies components

**Files:**
- Create via CLI: `components/ui/input.tsx`, `components/ui/table.tsx`
- Create: `components/companies/filters.tsx`
- Create: `components/companies/table.tsx`
- Create: `components/companies/pagination.tsx`

**Interfaces:**
- Consumes: `City`, `CompanyRow` from `lib/companies/queries.ts`; `CompaniesSearchParams`, `PAGE_SIZE` from params
- Produces: presentational Server Components (no `"use client"` required if using native form controls)

- [ ] **Step 1: Add shadcn Input and Table**

```bash
pnpm dlx shadcn@latest add input table --yes
```

Expected: files under `components/ui/`.

- [ ] **Step 2: Create `components/companies/filters.tsx`**

Use a plain HTML GET form so city filter works without client JS. Style select with Tailwind to match inputs.

```tsx
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { City } from "@/lib/companies/queries"

type CompaniesFiltersProps = {
  q: string
  cityId: number | null
  cities: City[]
}

export function CompaniesFilters({ q, cityId, cities }: CompaniesFiltersProps) {
  return (
    <form method="get" className="flex flex-col gap-3 sm:flex-row sm:items-end">
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <label htmlFor="q" className="text-sm font-medium">
          Название
        </label>
        <Input
          id="q"
          name="q"
          type="search"
          placeholder="Поиск по названию"
          defaultValue={q}
        />
      </div>
      <div className="flex w-full flex-col gap-1.5 sm:w-56">
        <label htmlFor="city" className="text-sm font-medium">
          Город
        </label>
        <select
          id="city"
          name="city"
          defaultValue={cityId ?? ""}
          className="border-input bg-background h-8 w-full rounded-lg border px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <option value="">Все города</option>
          {cities.map((city) => (
            <option key={city.id} value={city.id}>
              {city.name}
            </option>
          ))}
        </select>
      </div>
      <Button type="submit">Найти</Button>
    </form>
  )
}
```

- [ ] **Step 3: Create `components/companies/table.tsx`**

```tsx
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { CompanyRow } from "@/lib/companies/queries"

type CompaniesTableProps = {
  rows: CompanyRow[]
}

export function CompaniesTable({ rows }: CompaniesTableProps) {
  if (rows.length === 0) {
    return (
      <p className="text-muted-foreground text-sm">
        Компании не найдены. Измените фильтры и попробуйте снова.
      </p>
    )
  }

  return (
    <div className="overflow-x-auto rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Название</TableHead>
            <TableHead>Город</TableHead>
            <TableHead>Категория</TableHead>
            <TableHead>Рейтинг</TableHead>
            <TableHead>Отзывы</TableHead>
            <TableHead>Адрес</TableHead>
            <TableHead>Сайт</TableHead>
            <TableHead>Телефон</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.id}>
              <TableCell className="font-medium">{row.name}</TableCell>
              <TableCell>{row.city_name}</TableCell>
              <TableCell>{row.category_name}</TableCell>
              <TableCell>
                {row.rating != null ? Number(row.rating).toFixed(1) : "—"}
              </TableCell>
              <TableCell>{row.reviews_count}</TableCell>
              <TableCell className="max-w-48 truncate">
                {row.address ?? "—"}
              </TableCell>
              <TableCell>
                {row.site ? (
                  <a
                    href={row.site.startsWith("http") ? row.site : `https://${row.site}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary underline-offset-4 hover:underline"
                  >
                    Сайт
                  </a>
                ) : (
                  "—"
                )}
              </TableCell>
              <TableCell>{row.phone ?? "—"}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
```

- [ ] **Step 4: Create `components/companies/pagination.tsx`**

```tsx
import Link from "next/link"
import { buttonVariants } from "@/components/ui/button"
import { PAGE_SIZE } from "@/lib/companies/params"
import { cn } from "@/lib/utils"

type CompaniesPaginationProps = {
  q: string
  cityId: number | null
  page: number
  total: number
}

function hrefFor(page: number, q: string, cityId: number | null): string {
  const params = new URLSearchParams()
  if (q) params.set("q", q)
  if (cityId != null) params.set("city", String(cityId))
  if (page > 1) params.set("page", String(page))
  const qs = params.toString()
  return qs ? `/companies?${qs}` : "/companies"
}

export function CompaniesPagination({
  q,
  cityId,
  page,
  total,
}: CompaniesPaginationProps) {
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  if (total === 0) return null

  const hasPrev = page > 1
  const hasNext = page < totalPages

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-muted-foreground text-sm">
        Страница {page} из {totalPages} · всего {total}
      </p>
      <div className="flex gap-2">
        {hasPrev ? (
          <Link
            href={hrefFor(page - 1, q, cityId)}
            className={cn(buttonVariants({ variant: "outline" }))}
          >
            Назад
          </Link>
        ) : (
          <span
            className={cn(
              buttonVariants({ variant: "outline" }),
              "pointer-events-none opacity-50"
            )}
          >
            Назад
          </span>
        )}
        {hasNext ? (
          <Link
            href={hrefFor(page + 1, q, cityId)}
            className={cn(buttonVariants({ variant: "outline" }))}
          >
            Вперёд
          </Link>
        ) : (
          <span
            className={cn(
              buttonVariants({ variant: "outline" }),
              "pointer-events-none opacity-50"
            )}
          >
            Вперёд
          </span>
        )}
      </div>
    </div>
  )
}
```

Note: `buttonVariants` must be exported from `components/ui/button.tsx`. If it is not exported, export it (it already exists in the file as a const — add to exports if needed).

- [ ] **Step 5: Typecheck**

```bash
pnpm typecheck
```

Expected: pass.

- [ ] **Step 6: Commit**

```bash
git add components/ui/input.tsx components/ui/table.tsx components/companies components/ui/button.tsx
git commit -m "feat: companies filters, table, and pagination UI"
```

---

### Task 5: `/companies` page + home link

**Files:**
- Create: `app/companies/page.tsx`
- Modify: `app/page.tsx`

**Interfaces:**
- Consumes: `parseCompaniesSearchParams`, `getCities`, `getCompanies`, UI components

- [ ] **Step 1: Create `app/companies/page.tsx`**

```tsx
import { CompaniesFilters } from "@/components/companies/filters"
import { CompaniesPagination } from "@/components/companies/pagination"
import { CompaniesTable } from "@/components/companies/table"
import { parseCompaniesSearchParams } from "@/lib/companies/params"
import { getCities, getCompanies } from "@/lib/companies/queries"

export const metadata = {
  title: "Компании",
}

type PageProps = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}

export default async function CompaniesPage({ searchParams }: PageProps) {
  const raw = await searchParams
  const params = parseCompaniesSearchParams(raw)

  const [citiesResult, companiesResult] = await Promise.all([
    getCities(),
    getCompanies(params),
  ])

  if (!citiesResult.ok || !companiesResult.ok) {
    const message = !citiesResult.ok
      ? citiesResult.error
      : companiesResult.error
    return (
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-4 p-6">
        <h1 className="text-xl font-medium">Компании</h1>
        <p className="text-destructive text-sm" role="alert">
          Не удалось загрузить данные: {message}
        </p>
      </main>
    )
  }

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-medium">Компании</h1>
        <p className="text-muted-foreground text-sm">
          Поиск по названию и фильтр по городу
        </p>
      </div>

      <CompaniesFilters
        q={params.q}
        cityId={params.cityId}
        cities={citiesResult.cities}
      />

      <CompaniesTable rows={companiesResult.rows} />

      <CompaniesPagination
        q={params.q}
        cityId={params.cityId}
        page={params.page}
        total={companiesResult.total}
      />
    </main>
  )
}
```

- [ ] **Step 2: Add link on home page**

Update `app/page.tsx` to include a link to companies (keep existing content minimal):

```tsx
import Link from "next/link"
import { Button } from "@/components/ui/button"

export default function Page() {
  return (
    <div className="flex min-h-svh p-6">
      <div className="flex max-w-md min-w-0 flex-col gap-4 text-sm leading-loose">
        <div>
          <h1 className="font-medium">Project ready!</h1>
          <p>You may now add components and start building.</p>
          <Button nativeButton={false} render={<Link href="/companies" />} className="mt-2">
            Компании
          </Button>
        </div>
        <div className="font-mono text-xs text-muted-foreground">
          (Press <kbd>d</kbd> to toggle dark mode)
        </div>
      </div>
    </div>
  )
}
```

If `Button` + `render`/`nativeButton` API fails typecheck, use a plain Link styled with `buttonVariants` instead:

```tsx
import Link from "next/link"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

// ...
<Link href="/companies" className={cn(buttonVariants(), "mt-2 w-fit")}>
  Компании
</Link>
```

Prefer the Link + `buttonVariants` approach if unsure about Base UI Button API.

- [ ] **Step 3: Run lint and typecheck**

```bash
pnpm typecheck && pnpm lint && pnpm test
```

Expected: all pass.

- [ ] **Step 4: Manual verification**

```bash
pnpm dev
```

Open:
1. `http://localhost:3000/companies` — table with up to 50 rows, city dropdown populated
2. Search `q` — filters by name
3. Select a city — filters by city
4. Pagination — next/prev preserve filters
5. Missing env — temporarily rename `.env.local` and confirm error message (optional)

- [ ] **Step 5: Commit**

```bash
git add app/companies/page.tsx app/page.tsx
git commit -m "feat: add /companies page with search and city filter"
```

---

## Spec coverage checklist

| Spec requirement | Task |
|------------------|------|
| Route `/companies` | 5 |
| Table from Postgres | 3, 4, 5 |
| Search by name | 2, 3, 5 |
| Filter by city | 2, 3, 4, 5 |
| Server-side data | 3, 5 |
| Extended columns | 4 |
| Pagination 50 | 2, 3, 4 |
| `.env.example` only secrets template | 1 |
| No secrets in repo | 1 |
| Error handling | 3, 5 |
| Empty state | 4 |

## Self-review notes

- No TBD/placeholder steps
- `searchParams` typed as Promise (Next 16)
- Native `<select>` used in GET form (shadcn Select is client-oriented and awkward for progressive GET)
- `.gitignore` exception for `.env.example` required because pattern is `.env*`
- RLS remains disabled (documented in spec; not implemented)
