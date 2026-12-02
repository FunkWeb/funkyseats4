import { describe, expect, it } from 'vitest'
import { enrichUsersWithBookings } from '../src/features/users/enrichUsersWithBookings'
import { sortUsers } from '../src/features/users/sortUsers'
import type { UserDto } from '../../contracts/user'
import type { AdminBookingDto } from '../../contracts/booking'

const mockUsers: UserDto[] = [
  {
    id: 1,
    name: 'Alice',
    email: 'alice@example.com',
    avatarPath: null,
    role: 'CANDIDATE',
    lastLoginAt: '2026-11-01T10:00:00Z',
    updatedAt: '2026-11-01T10:00:00Z',
    createdAt: '2026-10-01T10:00:00Z',
  },
  {
    id: 2,
    name: 'Bob',
    email: 'bob@example.com',
    avatarPath: null,
    role: 'ADMIN',
    lastLoginAt: '2026-12-01T10:00:00Z',
    updatedAt: '2026-12-01T10:00:00Z',
    createdAt: '2026-10-01T10:00:00Z',
  },
]

const mockBookings: AdminBookingDto[] = [
  {
    id: 10,
    seatId: 5,
    userId: 1,
    status: 'ACTIVE',
    bookingDate: '2026-12-02',
    timePeriod: 'ALL_DAY',
    roomName: 'Rom B',
    roomSlug: 'rom-b',
    seatNumber: '12',
    user: { id: 1, name: 'Alice', email: 'alice@example.com', avatarPath: null },
  },
  {
    id: 11,
    seatId: 2,
    userId: 2,
    status: 'COMPLETE',
    bookingDate: '2026-11-15',
    timePeriod: 'ALL_DAY',
    roomName: 'Rom A',
    roomSlug: 'rom-a',
    seatNumber: '2',
    user: { id: 2, name: 'Bob', email: 'bob@example.com', avatarPath: null },
  },
]

describe('sortUsers', () => {
  const enriched = enrichUsersWithBookings(mockUsers, mockBookings)

  it('keeps original order when unsorted', () => {
    expect(sortUsers(enriched, '').map((u) => u.name)).toEqual(['Alice', 'Bob'])
  })

  it('sorts by logged-in descending', () => {
    expect(sortUsers(enriched, 'logged-in').map((u) => u.name)).toEqual(['Bob', 'Alice'])
  })

  it('sorts by role', () => {
    expect(sortUsers(enriched, 'role').map((u) => u.name)).toEqual(['Bob', 'Alice'])
  })

  it('sorts by seat numerically', () => {
    expect(sortUsers(enriched, 'seat').map((u) => u.name)).toEqual(['Bob', 'Alice'])
  })

  it('sorts by room alphabetically', () => {
    expect(sortUsers(enriched, 'room').map((u) => u.name)).toEqual(['Bob', 'Alice'])
  })

  it('sorts by status', () => {
    expect(sortUsers(enriched, 'status').map((u) => u.name)).toEqual(['Alice', 'Bob'])
  })

  it('puts users without a booking or login last', () => {
    const carol: UserDto = { ...mockUsers[0], id: 3, name: 'Carol', lastLoginAt: null }
    const withCarol = enrichUsersWithBookings([carol, ...mockUsers], mockBookings)

    for (const category of ['logged-in', 'seat', 'room', 'status'] as const) {
      expect(sortUsers(withCarol, category).at(-1)?.name).toBe('Carol')
    }
  })
})
