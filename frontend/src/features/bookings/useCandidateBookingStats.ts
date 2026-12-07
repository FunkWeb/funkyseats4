import { useQuery } from '@tanstack/react-query'
import { getCandidateBookingStats } from '../../api/bookingsApi'
import { candidateBookingsBaseQueryKey } from './useCandidateBookings'

export const candidateBookingStatsQueryKey = (userId: number) =>
  [...candidateBookingsBaseQueryKey, userId, 'stats'] as const

export function useCandidateBookingStats(userId: number) {
  return useQuery({
    queryKey: candidateBookingStatsQueryKey(userId),
    queryFn: () => getCandidateBookingStats(userId),
  })
}
