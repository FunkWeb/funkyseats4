import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { UserRole } from '../../../../contracts/user'
import { getAllCandidates, getAllUsers, updateUserRole } from '../../api/usersApi'

export const usersQueryKey = ['users'] as const
export const candidatesQueryKey = [...usersQueryKey, 'candidates'] as const

export interface UpdateUserRoleVariables {
  id: number
  role: UserRole
}

const usersQuery = queryOptions({ queryKey: usersQueryKey, queryFn: getAllUsers })

export function useUsers() {
  return useQuery(usersQuery)
}

export function useCandidates(enabled = true) {
  return useQuery({ queryKey: candidatesQueryKey, queryFn: getAllCandidates, enabled })
}

export function useUpdateUserRole() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, role }: UpdateUserRoleVariables) => updateUserRole(id, { role }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: usersQueryKey }),
  })
}
