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

    if (error) {
      console.error("getCities failed", error)
      return { ok: false, error: error.message }
    }
    return { ok: true, cities: (data ?? []) as City[] }
  } catch (e) {
    console.error("getCities failed", e)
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

    if (error) {
      console.error("getCompanies failed", error)
      return { ok: false, error: error.message }
    }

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
    console.error("getCompanies failed", e)
    const message = e instanceof Error ? e.message : "Unknown error"
    return { ok: false, error: message }
  }
}
