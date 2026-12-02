import { describe, expect, it } from 'vitest'
import { filterUsers } from '../src/features/users/filterUsers'
import type { UserDto } from '../../contracts/user'

const createUser = (id: number, name: string, role: UserDto['role']): UserDto => ({
  id,
  name,
  email: `${name.toLowerCase().replace(' ', '.')}@example.com`,
  avatarPath: null,
  role,
  lastLoginAt: null,
  updatedAt: '2026-10-01T10:00:00Z',
  createdAt: '2026-10-01T10:00:00Z',
})

const mockUsers: UserDto[] = [
  createUser(1, 'Alice Hansen', 'CANDIDATE'),
  createUser(2, 'Bob Olsen', 'ADMIN'),
  createUser(3, 'Alina Berg', 'SUPERVISOR'),
]

const names = (users: UserDto[]) => users.map((user) => user.name)

describe('filterUsers', () => {
  it('returns all users when search term and category are empty', () => {
    expect(filterUsers(mockUsers, '', '')).toEqual(mockUsers)
  })

  it('matches names case-insensitively and ignores surrounding whitespace', () => {
    expect(names(filterUsers(mockUsers, '  ALI ', ''))).toEqual(['Alice Hansen', 'Alina Berg'])
  })

  it('matches email addresses', () => {
    expect(names(filterUsers(mockUsers, 'bob.olsen@', ''))).toEqual(['Bob Olsen'])
  })

  it('filters by role', () => {
    expect(names(filterUsers(mockUsers, '', 'ADMIN'))).toEqual(['Bob Olsen'])
  })

  it('combines search term and role', () => {
    expect(names(filterUsers(mockUsers, 'ali', 'SUPERVISOR'))).toEqual(['Alina Berg'])
  })

  it('returns an empty list when nothing matches', () => {
    expect(filterUsers(mockUsers, 'zzz', '')).toEqual([])
  })
})
