import type { PaginatedResponse } from '../../../contracts/pagination'
import type { UpdateUserRoleRequest, UserDto } from '../../../contracts/user'
import { get, patch } from './httpClient'

export function getUsers(page = 1, pageSize = 20): Promise<PaginatedResponse<UserDto>> {
  return get<PaginatedResponse<UserDto>>(`/users?page=${page}&pageSize=${pageSize}`)
}

export async function getAllUsers(): Promise<UserDto[]> {
  const pageSize = 100
  const firstPage = await getUsers(1, pageSize)
  const pageCount = Math.ceil(firstPage.total / pageSize)
  const remainingPages = await Promise.all(
    Array.from({ length: Math.max(0, pageCount - 1) }, (_, index) => getUsers(index + 2, pageSize)),
  )

  return [firstPage, ...remainingPages].flatMap(({ items }) => items)
}

export async function getCandidates(): Promise<UserDto[]> {
  const users = await getAllUsers()
  return users.filter((user) => user.role === 'CANDIDATE')
}

export function updateUserRole(id: number, input: UpdateUserRoleRequest): Promise<void> {
  return patch<void>(`/users/${id}/role`, input)
}
