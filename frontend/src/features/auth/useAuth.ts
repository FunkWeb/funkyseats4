import { hashKey, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { BOOKING_MANAGER_ROLES, type UserDto, type UserRole } from '../../../../contracts/user'
import { getMe, logout as logoutRequest } from '../../api/authApi'
import { authQueryKey } from '../../api/queryClient'

export { authQueryKey }

const authQueryHash = hashKey(authQueryKey)

export interface UseAuthResult {
  user: UserDto | null | undefined
  isPending: boolean
  isError: boolean
  isAdmin: boolean
  canManageBookings: boolean
  logout: () => void
  isLoggingOut: boolean
}

export function useAuth(): UseAuthResult {
  const queryClient = useQueryClient()

  const {
    data: user,
    isPending,
    isError,
  } = useQuery({
    queryKey: authQueryKey,
    queryFn: getMe,
    staleTime: Infinity,
  })

  const { mutate: logout, isPending: isLoggingOut } = useMutation({
    mutationFn: logoutRequest,
    onSuccess: () => {
      queryClient.setQueryData(authQueryKey, null)
      queryClient.removeQueries({ predicate: (query) => query.queryHash !== authQueryHash })
    },
  })

  return {
    user,
    isPending,
    isError,
    isAdmin: user?.role === 'ADMIN',
    canManageBookings: Boolean(
      user && (BOOKING_MANAGER_ROLES as readonly UserRole[]).includes(user.role),
    ),
    logout: () => logout(),
    isLoggingOut,
  }
}
