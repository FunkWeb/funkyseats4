import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { UserDto, UserRole } from '../../../../contracts/user'
import { getAllUsers, updateUserRole } from '../../api/usersApi'

export const usersQueryKey = ['users'] as const

export interface UpdateUserRoleVariables {
  id: number
  role: UserRole
}

const usersQuery = queryOptions({ queryKey: usersQueryKey, queryFn: getAllUsers })

const selectCandidates = (users: UserDto[]) => users.filter((user) => user.role === 'CANDIDATE')

export function useUsers() {
  return useQuery(usersQuery)
}

export function useCandidates(enabled = true) {
  return useQuery({ ...usersQuery, select: selectCandidates, enabled })
}

export function useUpdateUserRole() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, role }: UpdateUserRoleVariables) => updateUserRole(id, { role }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: usersQueryKey }),
  })
}
