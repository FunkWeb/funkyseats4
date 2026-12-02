import type { PaginatedResponse } from '../../../contracts/pagination'
import type { UpdateUserRoleRequest, UserDto } from '../../../contracts/user'
import { fetchAllPages } from './fetchAllPages'
import { get, patch } from './httpClient'

export function getUsers(page = 1, pageSize = 20): Promise<PaginatedResponse<UserDto>> {
  return get<PaginatedResponse<UserDto>>(`/users?page=${page}&pageSize=${pageSize}`)
}

export function getAllUsers(): Promise<UserDto[]> {
  return fetchAllPages(getUsers)
}

export async function getCandidates(): Promise<UserDto[]> {
  const users = await getAllUsers()
  return users.filter((user) => user.role === 'CANDIDATE')
}

export function updateUserRole(id: number, input: UpdateUserRoleRequest): Promise<void> {
  return patch<void>(`/users/${id}/role`, input)
}
