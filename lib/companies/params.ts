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
