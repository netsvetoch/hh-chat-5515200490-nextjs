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
      : !companiesResult.ok
        ? companiesResult.error
        : "Unknown error"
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
