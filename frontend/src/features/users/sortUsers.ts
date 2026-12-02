import { BOOKING_STATUSES, type BookingStatus } from '../../../../contracts/booking'
import type { UserRole } from '../../../../contracts/user'
import type { EnrichedUser } from './enrichUsersWithBookings'

export type UserSortCategory = '' | 'logged-in' | 'role' | 'seat' | 'room' | 'status'

const ROLE_ORDER: Record<UserRole, number> = {
  ADMIN: 0,
  SUPERVISOR: 1,
  CANDIDATE: 2,
}

const statusRank = (status: BookingStatus) => BOOKING_STATUSES.indexOf(status)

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
    nullsLast<BookingStatus>((a, b) => statusRank(a) - statusRank(b)),
  ),
}

export function sortUsers(users: EnrichedUser[], category: UserSortCategory): EnrichedUser[] {
  return category ? [...users].sort(COMPARATORS[category]) : users
}
