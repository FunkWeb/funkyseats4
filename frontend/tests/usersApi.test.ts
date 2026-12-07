import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { UserDto } from '../../contracts/user'

const mocks = vi.hoisted(() => ({ get: vi.fn() }))

vi.mock('../src/api/httpClient', () => ({
  get: mocks.get,
  patch: vi.fn(),
}))

import { getAllCandidates, getAllUsers } from '../src/api/usersApi'

function makeUser(id: number): UserDto {
  return {
    id,
    name: `User ${id}`,
    email: `user${id}@example.com`,
    avatarPath: null,
    role: 'CANDIDATE',
    lastLoginAt: null,
    updatedAt: '2026-01-01T00:00:00.000Z',
    createdAt: '2026-01-01T00:00:00.000Z',
  }
}

describe('getAllUsers', () => {
  beforeEach(() => vi.clearAllMocks())

  it('fetches all pages of users for the admin overview', async () => {
    mocks.get.mockImplementation((path: string) => {
      if (path === '/users?page=1&pageSize=100') {
        return Promise.resolve({
          items: [makeUser(1)],
          page: 1,
          pageSize: 100,
          total: 201,
        })
      }

      const page = Number(new URLSearchParams(path.split('?')[1]).get('page'))
      return Promise.resolve({
        items: [makeUser((page - 1) * 100 + 1)],
        page,
        pageSize: 100,
        total: 201,
      })
    })

    const users = await getAllUsers()

    expect(users.map(({ id }) => id)).toEqual([1, 101, 201])
    expect(mocks.get).toHaveBeenCalledTimes(3)
  })
})

describe('getAllCandidates', () => {
  beforeEach(() => vi.clearAllMocks())

  it('fetches all pages of candidates from the candidates endpoint', async () => {
    mocks.get.mockImplementation((path: string) => {
      const [pathname, query] = path.split('?')
      const page = Number(new URLSearchParams(query).get('page'))
      expect(pathname).toBe('/users/candidates')
      return Promise.resolve({ items: [makeUser(page)], page, pageSize: 100, total: 101 })
    })

    const candidates = await getAllCandidates()

    expect(candidates.map(({ id }) => id)).toEqual([1, 2])
    expect(mocks.get).toHaveBeenNthCalledWith(1, '/users/candidates?page=1&pageSize=100')
    expect(mocks.get).toHaveBeenNthCalledWith(2, '/users/candidates?page=2&pageSize=100')
  })
})
