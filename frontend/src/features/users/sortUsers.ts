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

type Comparator<T> = (a: T, b: T) => number

const nullsLast =
  <T>(compare: Comparator<T>): Comparator<T | null> =>
  (a, b) => {
    if (a === null) return b === null ? 0 : 1
    if (b === null) return -1
    return compare(a, b)
  }

const by =
  <K>(select: (user: EnrichedUser) => K, compare: Comparator<K>): Comparator<EnrichedUser> =>
  (a, b) =>
    compare(select(a), select(b))

const COMPARATORS: Record<Exclude<UserSortCategory, ''>, Comparator<EnrichedUser>> = {
  'logged-in': by(
    (user) => user.lastLoginAt,
    nullsLast<string>((a, b) => Date.parse(b) - Date.parse(a)),
  ),
  role: by(
    (user) => user.role,
    (a, b) => ROLE_ORDER[a] - ROLE_ORDER[b],
  ),
  seat: by(
    (user) => user.seatNumber,
    nullsLast<string>((a, b) => a.localeCompare(b, undefined, { numeric: true })),
  ),
  room: by(
    (user) => user.roomName,
    nullsLast<string>((a, b) => a.localeCompare(b, 'nb')),
  ),
  status: by(
    (user) => user.bookingStatus,
    nullsLast<BookingStatus>((a, b) => STATUS_ORDER[a] - STATUS_ORDER[b]),
  ),
}

export function sortUsers(users: EnrichedUser[], category: UserSortCategory): EnrichedUser[] {
  return category ? [...users].sort(COMPARATORS[category]) : users
}
