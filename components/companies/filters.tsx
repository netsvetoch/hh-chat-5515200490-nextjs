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
