import type { AdminBookingDto, BookingStatus } from '../../../../contracts/booking'
import type { UserDto, UserRole } from '../../../../contracts/user'

export type UserSortCategory = '' | 'logged-in' | 'role' | 'seat' | 'room' | 'status'

export interface EnrichedUser extends UserDto {
  roomName: string | null
  seatNumber: string | null
  bookingStatus: BookingStatus | null
}

const ROLE_ORDER: Record<UserRole, number> = {
  ADMIN: 0,
  SUPERVISOR: 1,
  CANDIDATE: 2,
}

const STATUS_ORDER: Record<BookingStatus, number> = {
  ACTIVE: 0,
  COMPLETE: 1,
  CANCELLED: 2,
}

export function enrichUsersWithBookings(
  users: UserDto[],
  bookings: AdminBookingDto[],
): EnrichedUser[] {
  const bookingByUser = new Map<number, AdminBookingDto>()

  for (const booking of bookings) {
    const existing = bookingByUser.get(booking.userId)
    if (!existing) {
      bookingByUser.set(booking.userId, booking)
      continue
    }
    const isNewActive = booking.status === 'ACTIVE' && existing.status !== 'ACTIVE'
    const samePriorityNewer =
      (booking.status === 'ACTIVE') === (existing.status === 'ACTIVE') &&
      booking.bookingDate > existing.bookingDate

    if (isNewActive || samePriorityNewer) {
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

export function sortUsers(users: EnrichedUser[], category: UserSortCategory): EnrichedUser[] {
  if (!category) {
    return users
  }

  return [...users].sort((a, b) => {
    switch (category) {
      case 'logged-in': {
        if (!a.lastLoginAt && !b.lastLoginAt) return 0
        if (!a.lastLoginAt) return 1
        if (!b.lastLoginAt) return -1
        return new Date(b.lastLoginAt).getTime() - new Date(a.lastLoginAt).getTime()
      }
      case 'role':
        return ROLE_ORDER[a.role] - ROLE_ORDER[b.role]
      case 'seat': {
        if (!a.seatNumber && !b.seatNumber) return 0
        if (!a.seatNumber) return 1
        if (!b.seatNumber) return -1
        return a.seatNumber.localeCompare(b.seatNumber, undefined, { numeric: true })
      }
      case 'room': {
        if (!a.roomName && !b.roomName) return 0
        if (!a.roomName) return 1
        if (!b.roomName) return -1
        return a.roomName.localeCompare(b.roomName, 'nb')
      }
      case 'status': {
        if (!a.bookingStatus && !b.bookingStatus) return 0
        if (!a.bookingStatus) return 1
        if (!b.bookingStatus) return -1
        return STATUS_ORDER[a.bookingStatus] - STATUS_ORDER[b.bookingStatus]
      }
    }
  })
}
