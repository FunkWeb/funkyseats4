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

export function getCandidates(page = 1, pageSize = 20): Promise<PaginatedResponse<UserDto>> {
  return get<PaginatedResponse<UserDto>>(`/users/candidates?page=${page}&pageSize=${pageSize}`)
}

export function getAllCandidates(): Promise<UserDto[]> {
  return fetchAllPages(getCandidates)
}

export function updateUserRole(id: number, input: UpdateUserRoleRequest): Promise<void> {
  return patch<void>(`/users/${id}/role`, input)
}
