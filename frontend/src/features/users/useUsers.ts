import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { UserRole } from '../../../../contracts/user'
import { getCandidates, getUsers, updateUserRole } from '../../api/usersApi'

export const usersQueryKey = ['users'] as const
export const candidatesQueryKey = ['users', 'candidates'] as const

export interface UpdateUserRoleVariables {
  id: number
  role: UserRole
}

export function useUsers() {
  return useQuery({ queryKey: usersQueryKey, queryFn: () => getUsers() })
}

export function useCandidates(enabled = true) {
  return useQuery({
    queryKey: candidatesQueryKey,
    queryFn: getCandidates,
    enabled,
  })
}

export function useUpdateUserRole() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, role }: UpdateUserRoleVariables) => updateUserRole(id, { role }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: usersQueryKey }),
  })
}
