import type { PaginatedResponse } from '../../../contracts/pagination'
import type { UpdateUserRoleRequest, UserDto } from '../../../contracts/user'
import { get, patch } from './httpClient'

export function getUsers(page = 1, pageSize = 20): Promise<PaginatedResponse<UserDto>> {
  return get<PaginatedResponse<UserDto>>(`/users?page=${page}&pageSize=${pageSize}`)
}

export async function getCandidates(): Promise<UserDto[]> {
  const pageSize = 100
  const firstPage = await getUsers(1, pageSize)
  const pages = [firstPage]

  for (let page = 2; (page - 1) * pageSize < firstPage.total; page += 1) {
    pages.push(await getUsers(page, pageSize))
  }

  return pages.flatMap(({ items }) => items).filter((user) => user.role === 'CANDIDATE')
}

export function updateUserRole(id: number, input: UpdateUserRoleRequest): Promise<void> {
  return patch<void>(`/users/${id}/role`, input)
}
