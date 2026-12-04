import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { BookingDto, NewBooking } from '../../../../contracts/booking'
import { createBookingForUser } from '../../api/bookingsApi'
import { allBookingsBaseQueryKey } from './useAllBookings'
import { candidateBookingsBaseQueryKey } from './useCandidateBookings'
import { roomBookingsQueryKey } from './useRoomBookings'

interface CreateBookingForUserVariables {
  userId: number
  booking: NewBooking
}

export function useCreateBookingForUser(roomId: number | undefined, date: string) {
  const queryClient = useQueryClient()

  return useMutation<BookingDto, Error, CreateBookingForUserVariables>({
    mutationFn: ({ userId, booking }) => createBookingForUser(userId, booking),
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: roomBookingsQueryKey(roomId, date) }),
        queryClient.invalidateQueries({ queryKey: allBookingsBaseQueryKey }),
        queryClient.invalidateQueries({ queryKey: candidateBookingsBaseQueryKey }),
      ]),
  })
}
