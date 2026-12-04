import { useQuery } from '@tanstack/react-query'
import { getCandidateBookings } from '../../api/bookingsApi'

export const candidateBookingsBaseQueryKey = ['bookings', 'candidate'] as const

export const candidateBookingsQueryKey = (userId: number, page: number) =>
  [...candidateBookingsBaseQueryKey, userId, page] as const

export function useCandidateBookings(userId: number, page: number) {
  return useQuery({
    queryKey: candidateBookingsQueryKey(userId, page),
    queryFn: () => getCandidateBookings(userId, page),
  })
}
