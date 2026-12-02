import { describe, expect, it } from 'vitest'
import type { AdminBookingDto, BookingStatus } from '../../contracts/booking'
import type { UserDto } from '../../contracts/user'
import { enrichUsersWithBookings } from '../src/features/users/enrichUsersWithBookings'

const user: UserDto = {
  id: 1,
  name: 'Alice',
  email: 'alice@example.com',
  avatarPath: null,
  role: 'CANDIDATE',
  lastLoginAt: null,
  updatedAt: '2026-10-01T10:00:00Z',
  createdAt: '2026-10-01T10:00:00Z',
}

const makeBooking = (
  id: number,
  status: BookingStatus,
  bookingDate: string,
  seatNumber: string,
): AdminBookingDto => ({
  id,
  seatId: id,
  userId: user.id,
  status,
  bookingDate,
  timePeriod: 'ALL_DAY',
  roomName: 'Rom A',
  roomSlug: 'rom-a',
  seatNumber,
  user: { id: user.id, name: user.name, email: user.email, avatarPath: null },
})

const seatFor = (bookings: AdminBookingDto[]) =>
  enrichUsersWithBookings([user], bookings)[0].seatNumber

describe('enrichUsersWithBookings', () => {
  it('leaves booking fields empty for users without bookings', () => {
    expect(enrichUsersWithBookings([user], [])[0]).toMatchObject({
      roomName: null,
      seatNumber: null,
      bookingStatus: null,
    })
  })

  it('prefers an active booking over a newer inactive one', () => {
    const active = makeBooking(1, 'ACTIVE', '2026-12-01', 'active')
    const newerComplete = makeBooking(2, 'COMPLETE', '2026-12-10', 'complete')

    expect(seatFor([active, newerComplete])).toBe('active')
    expect(seatFor([newerComplete, active])).toBe('active')
  })

  it('picks the newest booking when none or several are active', () => {
    const older = makeBooking(1, 'COMPLETE', '2026-11-01', 'older')
    const newer = makeBooking(2, 'CANCELLED', '2026-11-20', 'newer')
    const olderActive = makeBooking(3, 'ACTIVE', '2026-12-03', 'older active')
    const newerActive = makeBooking(4, 'ACTIVE', '2026-12-05', 'newer active')

    expect(seatFor([newer, older])).toBe('newer')
    expect(seatFor([olderActive, newerActive])).toBe('newer active')
  })
})
