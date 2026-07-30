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
