import type { AdminBookingDto, BookingStatus } from '../../../../contracts/booking'
import type { UserDto } from '../../../../contracts/user'

export interface EnrichedUser extends UserDto {
  roomName: string | null
  seatNumber: string | null
  bookingStatus: BookingStatus | null
}

const isActive = (booking: AdminBookingDto) => booking.status === 'ACTIVE'

const isPreferredBooking = (candidate: AdminBookingDto, current: AdminBookingDto) =>
  isActive(candidate) !== isActive(current)
    ? isActive(candidate)
    : candidate.bookingDate > current.bookingDate

export function enrichUsersWithBookings(
  users: UserDto[],
  bookings: AdminBookingDto[],
): EnrichedUser[] {
  const bookingByUser = new Map<number, AdminBookingDto>()

  for (const booking of bookings) {
    const current = bookingByUser.get(booking.userId)
    if (!current || isPreferredBooking(booking, current)) {
      bookingByUser.set(booking.userId, booking)
    }
  }

  return users.map((user) => {
    const booking = bookingByUser.get(user.id)
    return {
      ...user,
      roomName: booking?.roomName ?? null,
      seatNumber: booking?.seatNumber ?? null,
      bookingStatus: booking?.status ?? null,
    }
  })
}
