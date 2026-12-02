import { describe, expect, it, vi } from 'vitest'
import { fetchAllPages } from '../src/api/fetchAllPages'

const pageOf = (page: number, total: number) => ({
  items: [page],
  page,
  pageSize: 100,
  total,
})

describe('fetchAllPages', () => {
  it('requests every page at the maximum page size and flattens the items', async () => {
    const fetchPage = vi.fn((page: number) => Promise.resolve(pageOf(page, 250)))

    await expect(fetchAllPages(fetchPage)).resolves.toEqual([1, 2, 3])
    expect(fetchPage.mock.calls).toEqual([
      [1, 100],
      [2, 100],
      [3, 100],
    ])
  })

  it('makes a single request when everything fits on the first page', async () => {
    const fetchPage = vi.fn(() => Promise.resolve({ items: [], page: 1, pageSize: 100, total: 0 }))

    await expect(fetchAllPages(fetchPage)).resolves.toEqual([])
    expect(fetchPage).toHaveBeenCalledTimes(1)
  })
})
