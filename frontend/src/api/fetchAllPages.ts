import type { PaginatedResponse } from '../../../contracts/pagination'

const MAX_PAGE_SIZE = 100

export async function fetchAllPages<T>(
  fetchPage: (page: number, pageSize: number) => Promise<PaginatedResponse<T>>,
): Promise<T[]> {
  const firstPage = await fetchPage(1, MAX_PAGE_SIZE)
  const pageCount = Math.ceil(firstPage.total / MAX_PAGE_SIZE)
  const remainingPages = await Promise.all(
    Array.from({ length: Math.max(0, pageCount - 1) }, (_, index) =>
      fetchPage(index + 2, MAX_PAGE_SIZE),
    ),
  )

  return [firstPage, ...remainingPages].flatMap(({ items }) => items)
}
