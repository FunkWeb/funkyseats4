import type { UserDto } from './user.js'

export const BOOKING_STATUSES = ['ACTIVE', 'COMPLETE', 'CANCELLED'] as const

export type BookingStatus = (typeof BOOKING_STATUSES)[number]

export const TIME_PERIODS = ['BEFORE_LUNCH', 'AFTER_LUNCH', 'ALL_DAY'] as const

export type TimePeriod = (typeof TIME_PERIODS)[number]

export const LUNCH_TIME = '12:00'
export const END_OF_DAY_TIME = '17:00'

export const TIME_PERIOD_END_TIMES: Record<TimePeriod, string> = {
  BEFORE_LUNCH: LUNCH_TIME,
  AFTER_LUNCH: END_OF_DAY_TIME,
  ALL_DAY: END_OF_DAY_TIME,
}

export function hasPeriodEnded(
  bookingDate: string,
  officeNow: { date: string; time: string },
  period: TimePeriod,
): boolean {
  return bookingDate === officeNow.date && TIME_PERIOD_END_TIMES[period] <= officeNow.time
}

export function periodsOverlap(a: TimePeriod, b: TimePeriod): boolean {
  return a === b || a === 'ALL_DAY' || b === 'ALL_DAY'
}

export interface BookingDto {
  id: number
  seatId: number
  userId: number
  status: BookingStatus
  bookingDate: string
  timePeriod: TimePeriod
}

export interface RoomBookingDto extends BookingDto {
  user: Pick<UserDto, 'name' | 'avatarPath'>
}

export type MyBookingDto = BookingDto & {
  roomName: string
  roomSlug: string
  seatNumber: string
}

export type AdminBookingDto = MyBookingDto & {
  user: Pick<UserDto, 'id' | 'name' | 'email' | 'avatarPath'>
}

export type NewBooking = Pick<BookingDto, 'seatId' | 'bookingDate' | 'timePeriod'>

export interface BookingStatsDto {
  upcoming: number
  completed: number
  cancelled: number
  thisMonth: number
  favouriteRoom: { name: string; slug: string; count: number } | null
  favouriteSeat: { seatNumber: string; roomName: string; count: number } | null
  byPeriod: Record<TimePeriod, number>
  perMonth: { month: string; count: number }[]
}
export interface BookingFilters {
  fromDate?: string
  roomId?: number
  userId?: number
  status?: BookingStatus
}
