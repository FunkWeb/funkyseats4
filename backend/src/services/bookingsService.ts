import {
  hasPeriodEnded,
  periodsOverlap,
  TIME_PERIODS,
  type AdminBookingDto,
  type BookingDto,
  type BookingStatsDto,
  type BookingFilters,
  type MyBookingDto,
  type NewBooking,
  type RoomBookingDto,
  type TimePeriod,
} from '../../../contracts/booking.js'
import type { PaginatedResponse, Pagination } from '../../../contracts/pagination.js'
import { isBookingManager, type BookingActor } from '../../../contracts/user.js'
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '../errors/appErrors.js'
import type { BookingsRepository } from '../repositories/bookingsRepository.js'
import type { RoomsRepository } from '../repositories/roomsRepository.js'
import type { SeatsRepository } from '../repositories/seatsRepository.js'
import type { UsersRepository } from '../repositories/usersRepository.js'
import {
  toAdminBookingDto,
  toBookingDto,
  toMyBookingDto,
  toRoomBookingDto,
} from './bookingMappers.js'
import {
  addDays,
  findOrThrow,
  nowInOffice,
  toPaginatedResponse,
  type OfficeDateTime,
} from './common.js'

export interface BookingsServiceDeps {
  bookings: Pick<
    BookingsRepository,
    | 'findAll'
    | 'findById'
    | 'findByUserId'
    | 'findActiveByRoomAndDate'
    | 'updateStatus'
    | 'withSeatAndUserLock'
    | 'getStatsByUserId'
    | 'completePastBookings'
  >
  seats: Pick<SeatsRepository, 'findById'>
  rooms: Pick<RoomsRepository, 'findById'>
  users: Pick<UsersRepository, 'findById'>
  now?: () => OfficeDateTime
}

const isActive = (booking: BookingDto) => booking.status === 'ACTIVE'

const periodsEndedBy = (officeNow: OfficeDateTime) =>
  TIME_PERIODS.filter((period) => hasPeriodEnded(officeNow.date, officeNow, period))

const hasActiveOverlap = (existing: BookingDto[], requested: TimePeriod) =>
  existing.some((booking) => isActive(booking) && periodsOverlap(booking.timePeriod, requested))

const assertWithinBookingWindow = (bookingDate: string, today: string, maxDaysAhead: number) => {
  const lastBookableDate = addDays(today, maxDaysAhead)
  if (bookingDate < today || bookingDate > lastBookableDate) {
    throw new ValidationError(`Bookings must be between ${today} and ${lastBookableDate}`)
  }
}

export const createBookingsService = ({
  bookings,
  seats,
  rooms,
  users,
  now = nowInOffice,
}: BookingsServiceDeps) => {
  const today = () => now().date
  const findRoom = (roomId: number) => findOrThrow(rooms.findById(roomId), 'Room')

  const create = async (userId: number, request: NewBooking): Promise<BookingDto> => {
    const { seatId, bookingDate, timePeriod } = request
    const seat = await findOrThrow(seats.findById(seatId), 'Seat')
    const room = await findRoom(seat.roomId)
    const officeNow = now()

    assertWithinBookingWindow(bookingDate, officeNow.date, room.maxDaysAhead)
    if (hasPeriodEnded(bookingDate, officeNow, timePeriod)) {
      throw new ValidationError('The requested booking period has ended')
    }

    return bookings.withSeatAndUserLock(seatId, userId, async (locked) => {
      if (hasActiveOverlap(await locked.findBySeatAndDate(seatId, bookingDate), timePeriod)) {
        throw new ConflictError('Seat is already booked for that period')
      }

      if (hasActiveOverlap(await locked.findByUserIdAndDate(userId, bookingDate), timePeriod)) {
        throw new ConflictError('You already have a booking for that period')
      }

      return toBookingDto(await locked.create({ ...request, userId }))
    })
  }

  const createForUser = async (userId: number, request: NewBooking): Promise<BookingDto> => {
    const user = await findOrThrow(users.findById(userId), 'User')
    if (user.role !== 'CANDIDATE') {
      throw new ValidationError('Bookings can only be created for candidates')
    }
    return create(userId, request)
  }

  const cancel = async (actor: BookingActor, bookingId: number): Promise<void> => {
    const booking = await findOrThrow(bookings.findById(bookingId), 'Booking')

    if (!isBookingManager(actor.role) && booking.userId !== actor.id) {
      throw new ForbiddenError('You can only cancel your own bookings')
    }

    if (!isActive(booking)) throw new ConflictError('Only active bookings can be cancelled')
    await bookings.updateStatus(bookingId, 'CANCELLED')
  }

  const findForUser = (
    userId: number,
    pagination: Pagination,
  ): Promise<PaginatedResponse<MyBookingDto>> =>
    toPaginatedResponse(bookings.findByUserId(userId, pagination), pagination, toMyBookingDto)

  const findAll = (
    filters: BookingFilters,
    pagination: Pagination,
  ): Promise<PaginatedResponse<AdminBookingDto>> =>
    toPaginatedResponse(bookings.findAll(filters, pagination), pagination, toAdminBookingDto)

  const findForRoomOnDate = async (roomId: number, date: string): Promise<RoomBookingDto[]> => {
    await findRoom(roomId)
    const roomBookings = await bookings.findActiveByRoomAndDate(roomId, date)
    return roomBookings.map(toRoomBookingDto)
  }

  const getStatsForUser = (userId: number): Promise<BookingStatsDto> =>
    bookings.getStatsByUserId(userId, today())

  const ensureCandidate = async (userId: number): Promise<void> => {
    const user = await users.findById(userId)
    if (user?.role !== 'CANDIDATE') throw new NotFoundError('Candidate')
  }

  const findForCandidate = async (
    userId: number,
    pagination: Pagination,
  ): Promise<PaginatedResponse<MyBookingDto>> => {
    await ensureCandidate(userId)
    return findForUser(userId, pagination)
  }

  const getStatsForCandidate = async (userId: number): Promise<BookingStatsDto> => {
    await ensureCandidate(userId)
    return getStatsForUser(userId)
  }

  const completePast = (): Promise<number> => {
    const officeNow = now()
    return bookings.completePastBookings(officeNow.date, periodsEndedBy(officeNow))
  }

  return {
    create,
    createForUser,
    cancel,
    findForUser,
    findAll,
    findForRoomOnDate,
    getStatsForUser,
    findForCandidate,
    getStatsForCandidate,
    completePast,
  }
}

export type BookingsService = ReturnType<typeof createBookingsService>
