import { useQuery } from '@tanstack/react-query'
import type { BookingFilters } from '../../../../contracts/booking'
import { getAllBookings, getAllBookingsUnpaged } from '../../api/bookingsApi'

export const allBookingsBaseQueryKey = ['bookings', 'all'] as const

export const allBookingsQueryKey = (filters: BookingFilters, page: number) =>
  [...allBookingsBaseQueryKey, filters, page] as const

export function useAllBookings(filters: BookingFilters, page: number) {
  return useQuery({
    queryKey: allBookingsQueryKey(filters, page),
    queryFn: () => getAllBookings(filters, page),
  })
}

export function useAllBookingsUnpaged(filters: BookingFilters = {}) {
  return useQuery({
    queryKey: [...allBookingsBaseQueryKey, filters, 'unpaged'] as const,
    queryFn: () => getAllBookingsUnpaged(filters),
  })
}
