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
