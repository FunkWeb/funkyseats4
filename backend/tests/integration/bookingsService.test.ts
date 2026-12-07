import { before, beforeEach, describe, it } from 'node:test'
import assert from 'node:assert/strict'
import type { BookingStatus, NewBooking, TimePeriod } from '../../../contracts/booking.js'
import type { BookingActor } from '../../../contracts/user.js'
import {
  type AppError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '../../src/errors/appErrors.js'
import {
  createBookingsRepository,
  type BookingsRepository,
} from '../../src/repositories/bookingsRepository.js'
import { createRoomsRepository } from '../../src/repositories/roomsRepository.js'
import { createSeatsRepository } from '../../src/repositories/seatsRepository.js'
import { createUsersRepository } from '../../src/repositories/usersRepository.js'
import { createBookingsService, type BookingsService } from '../../src/services/bookingsService.js'
import { addDays } from '../../src/services/common.js'
import { useMigratedTestDatabase } from '../testDatabase.js'
import { createFixtures, type Fixtures } from '../testFixtures.js'

const TODAY = '2030-01-02'
const MORNING = '08:00:00'
const MAX_DAYS_AHEAD = 3
const UNKNOWN_ID = 0

const windowCases: [string, string, boolean][] = [
  ['yesterday', addDays(TODAY, -1), false],
  ['today', TODAY, true],
  ['the last bookable day', addDays(TODAY, MAX_DAYS_AHEAD), true],
  ['the day after the window', addDays(TODAY, MAX_DAYS_AHEAD + 1), false],
]

const overlapCases: [TimePeriod, TimePeriod, boolean][] = [
  ['BEFORE_LUNCH', 'BEFORE_LUNCH', true],
  ['BEFORE_LUNCH', 'AFTER_LUNCH', false],
  ['BEFORE_LUNCH', 'ALL_DAY', true],
  ['AFTER_LUNCH', 'BEFORE_LUNCH', false],
  ['AFTER_LUNCH', 'AFTER_LUNCH', true],
  ['AFTER_LUNCH', 'ALL_DAY', true],
  ['ALL_DAY', 'BEFORE_LUNCH', true],
  ['ALL_DAY', 'AFTER_LUNCH', true],
  ['ALL_DAY', 'ALL_DAY', true],
]

const unbookableStatuses: BookingStatus[] = ['CANCELLED', 'COMPLETE']

describe('bookingsService', () => {
  const db = useMigratedTestDatabase()
  let fixtures: Fixtures
  let bookings: BookingsRepository
  let service: BookingsService
  let alice: number
  let bob: number
  let roomId: number
  let seatA: number
  let seatB: number
  let otherRoomSeat: number
  let deletedSeat: number
  let seatInDeletedRoom: number
  let seats: ReturnType<typeof createSeatsRepository>
  let currentTime: string

  const book = (userId: number, overrides: Partial<NewBooking> = {}) =>
    service.create(userId, {
      seatId: seatA,
      bookingDate: TODAY,
      timePeriod: 'BEFORE_LUNCH',
      ...overrides,
    })

  const statusesOf = async (userId: number) =>
    (await bookings.findByUserId(userId, { page: 1, pageSize: 100 })).items.map(
      ({ status }) => status,
    )

  const candidate = (id: number): BookingActor => ({ id, role: 'CANDIDATE' })
  const admin = (id: number): BookingActor => ({ id, role: 'ADMIN' })
  const supervisor = (id: number): BookingActor => ({ id, role: 'SUPERVISOR' })

  const assertBookingRejected = async (
    userId: number,
    overrides: Partial<NewBooking>,
    error: typeof AppError,
  ) => {
    await assert.rejects(book(userId, overrides), error)
    assert.deepEqual(await statusesOf(userId), [])
  }

  before(() => {
    fixtures = createFixtures(db())
    bookings = createBookingsRepository(db())
    seats = createSeatsRepository(db())
    service = createBookingsService({
      bookings,
      seats,
      rooms: createRoomsRepository(db()),
      users: createUsersRepository(db()),
      now: () => ({ date: TODAY, time: currentTime }),
    })
  })

  beforeEach(async () => {
    currentTime = MORNING
    ;({ alice, bob, roomId, seatA, seatB } = await fixtures.seedFreshOffice(MAX_DAYS_AHEAD))
    const otherRoomId = await fixtures.storeRoom('other-room', MAX_DAYS_AHEAD)
    otherRoomSeat = await fixtures.storeSeat(otherRoomId, 'B1')
    deletedSeat = await fixtures.storeSeat(roomId, 'A3')
    const deletedRoom = await fixtures.storeRoom('deleted-room')
    seatInDeletedRoom = await fixtures.storeSeat(deletedRoom, 'D1')
    await fixtures.deleteRoom(deletedRoom)
  })

  it('create returns an ACTIVE booking for the requesting user', async () => {
    assert.partialDeepStrictEqual(await book(alice), {
      seatId: seatA,
      userId: alice,
      bookingDate: TODAY,
      timePeriod: 'BEFORE_LUNCH',
      status: 'ACTIVE',
    })
  })

  for (const [label, bookingDate, allowed] of windowCases) {
    it(`create ${allowed ? 'accepts' : 'rejects'} a booking for ${label}`, async () => {
      if (allowed)
        assert.partialDeepStrictEqual(await book(alice, { bookingDate }), { bookingDate })
      else await assertBookingRejected(alice, { bookingDate }, ValidationError)
    })
  }

  it('create accepts periods before their exact end time and on future dates', async () => {
    currentTime = '11:59:59'
    assert.partialDeepStrictEqual(await book(alice), { timePeriod: 'BEFORE_LUNCH' })

    currentTime = '12:00:00'
    assert.partialDeepStrictEqual(await book(bob, { timePeriod: 'AFTER_LUNCH' }), {
      timePeriod: 'AFTER_LUNCH',
    })

    currentTime = '17:00:00'
    assert.partialDeepStrictEqual(
      await book(alice, { bookingDate: addDays(TODAY, 1), timePeriod: 'ALL_DAY' }),
      { bookingDate: addDays(TODAY, 1), timePeriod: 'ALL_DAY' },
    )
  })

  it('create rejects BEFORE_LUNCH at 12:00 and accepts it before the boundary', async () => {
    currentTime = '11:59:59'
    await book(alice)

    currentTime = '12:00:00'
    await assertBookingRejected(bob, {}, ValidationError)
  })

  it('create rejects AFTER_LUNCH and ALL_DAY at 17:00', async () => {
    currentTime = '16:59:59'
    assert.partialDeepStrictEqual(await book(alice, { timePeriod: 'AFTER_LUNCH' }), {
      timePeriod: 'AFTER_LUNCH',
    })
    assert.partialDeepStrictEqual(await book(bob, { seatId: seatB, timePeriod: 'ALL_DAY' }), {
      timePeriod: 'ALL_DAY',
    })

    currentTime = '17:00:00'
    await assert.rejects(book(alice, { seatId: seatB, timePeriod: 'AFTER_LUNCH' }), ValidationError)
    await assert.rejects(book(bob, { timePeriod: 'ALL_DAY' }), ValidationError)
    assert.equal((await bookings.findBySeatAndDate(seatA, TODAY)).length, 1)
    assert.equal((await bookings.findBySeatAndDate(seatB, TODAY)).length, 1)
  })

  it('create rejects an unknown seat', async () => {
    await assertBookingRejected(alice, { seatId: UNKNOWN_ID }, NotFoundError)
  })

  it('create rejects a seat whose room has been deleted', async () => {
    await assertBookingRejected(alice, { seatId: seatInDeletedRoom }, NotFoundError)
  })

  it('createForUser creates a booking for a candidate', async () => {
    assert.partialDeepStrictEqual(
      await service.createForUser(alice, {
        seatId: seatA,
        bookingDate: TODAY,
        timePeriod: 'BEFORE_LUNCH',
      }),
      { userId: alice, seatId: seatA, status: 'ACTIVE' },
    )
  })

  it('createForUser rejects a period that has ended', async () => {
    currentTime = '12:00:00'
    await assert.rejects(
      service.createForUser(alice, {
        seatId: seatA,
        bookingDate: TODAY,
        timePeriod: 'BEFORE_LUNCH',
      }),
      ValidationError,
    )
    assert.deepEqual(await statusesOf(alice), [])
  })

  it('createForUser rejects a missing user', async () => {
    await assert.rejects(
      service.createForUser(UNKNOWN_ID, {
        seatId: seatA,
        bookingDate: TODAY,
        timePeriod: 'BEFORE_LUNCH',
      }),
      NotFoundError,
    )
  })

  it('createForUser rejects a non-candidate user', async () => {
    const supervisor = await createUsersRepository(db()).create({
      googleId: 'google-supervisor',
      name: 'supervisor',
      email: 'supervisor@example.com',
      avatarPath: null,
      role: 'SUPERVISOR',
    })
    await assert.rejects(
      service.createForUser(supervisor, {
        seatId: seatA,
        bookingDate: TODAY,
        timePeriod: 'BEFORE_LUNCH',
      }),
      ValidationError,
    )
    assert.deepEqual(await statusesOf(supervisor), [])
  })

  for (const [existing, requested, conflicts] of overlapCases) {
    const outcome = conflicts ? 'rejects' : 'allows'
    it(`create ${outcome} ${requested} when ${existing} is already booked`, async () => {
      await book(alice, { timePeriod: existing })
      if (conflicts) await assertBookingRejected(bob, { timePeriod: requested }, ConflictError)
      else
        assert.partialDeepStrictEqual(await book(bob, { timePeriod: requested }), {
          userId: bob,
          timePeriod: requested,
        })
    })
  }

  it('create lets only one of several simultaneous bookings for the same slot through', async () => {
    const attempts = await Promise.allSettled(
      Array.from({ length: 8 }, (_, index) => book(index % 2 === 0 ? alice : bob)),
    )
    const rejected = attempts.filter((attempt) => attempt.status === 'rejected')

    assert.equal(attempts.length - rejected.length, 1)
    assert.ok(rejected.every((attempt) => attempt.reason instanceof ConflictError))
    assert.equal((await bookings.findBySeatAndDate(seatA, TODAY)).length, 1)
  })

  it('create allows the same period on another seat or another date', async () => {
    await book(alice)
    await book(bob, { seatId: seatB })
    await book(bob, { bookingDate: addDays(TODAY, 1) })
    assert.deepEqual(await statusesOf(bob), ['ACTIVE', 'ACTIVE'])
  })

  for (const [existing, requested, conflicts] of overlapCases) {
    const outcome = conflicts ? 'rejects' : 'allows'
    it(`create ${outcome} a second seat for ${requested} when the user holds ${existing}`, async () => {
      await book(alice, { timePeriod: existing })
      const second = book(alice, { seatId: seatB, timePeriod: requested })
      if (conflicts) await assert.rejects(second, ConflictError)
      else await second
      assert.equal((await statusesOf(alice)).length, conflicts ? 1 : 2)
    })
  }

  it('create lets only one of simultaneous bookings by one user on two seats through', async () => {
    const attempts = await Promise.allSettled(
      Array.from({ length: 8 }, (_, index) =>
        book(alice, { seatId: index % 2 === 0 ? seatA : seatB }),
      ),
    )
    const rejected = attempts.filter((attempt) => attempt.status === 'rejected')

    assert.equal(attempts.length - rejected.length, 1)
    assert.ok(rejected.every((attempt) => attempt.reason instanceof ConflictError))
    assert.deepEqual(await statusesOf(alice), ['ACTIVE'])
  })

  for (const status of unbookableStatuses) {
    it(`create allows a second seat once the user's first booking is ${status}`, async () => {
      const first = await book(alice)
      await bookings.updateStatus(first.id, status)
      assert.partialDeepStrictEqual(await book(alice, { seatId: seatB }), { status: 'ACTIVE' })
    })
  }

  for (const status of unbookableStatuses) {
    it(`create allows rebooking a slot whose booking is ${status}`, async () => {
      const first = await book(alice)
      await bookings.updateStatus(first.id, status)
      assert.partialDeepStrictEqual(await book(bob), { userId: bob, status: 'ACTIVE' })
    })
  }

  it('cancel lets the owner cancel an active booking and frees the slot', async () => {
    const booking = await book(alice)
    await service.cancel(candidate(alice), booking.id)

    assert.deepEqual(await statusesOf(alice), ['CANCELLED'])
    assert.partialDeepStrictEqual(await book(bob), { status: 'ACTIVE' })
  })

  it("cancel rejects cancelling another user's booking", async () => {
    const booking = await book(alice)

    await assert.rejects(service.cancel(candidate(bob), booking.id), ForbiddenError)
    assert.deepEqual(await statusesOf(alice), ['ACTIVE'])
  })

  it("cancel lets an admin cancel another user's active booking", async () => {
    const booking = await book(alice)
    await service.cancel(admin(bob), booking.id)

    assert.deepEqual(await statusesOf(alice), ['CANCELLED'])
  })

  it("cancel lets a supervisor cancel another user's active booking", async () => {
    const booking = await book(alice)
    await service.cancel(supervisor(bob), booking.id)

    assert.deepEqual(await statusesOf(alice), ['CANCELLED'])
  })

  for (const status of unbookableStatuses) {
    it(`cancel rejects a booking that is already ${status}`, async () => {
      const booking = await book(alice)
      await bookings.updateStatus(booking.id, status)

      await assert.rejects(service.cancel(candidate(alice), booking.id), ConflictError)
      await assert.rejects(service.cancel(admin(bob), booking.id), ConflictError)
      assert.deepEqual(await statusesOf(alice), [status])
    })
  }

  it('cancel rejects an unknown booking', async () => {
    await assert.rejects(service.cancel(candidate(alice), UNKNOWN_ID), NotFoundError)
  })

  it('findForRoomOnDate returns only active bookings on active seats in the requested room and date', async () => {
    const cancelled = await book(alice)
    await service.cancel(candidate(alice), cancelled.id)
    const active = await book(bob)
    const completed = await book(alice, { seatId: seatB, timePeriod: 'AFTER_LUNCH' })
    await bookings.updateStatus(completed.id, 'COMPLETE')
    await book(alice, { seatId: deletedSeat })
    await seats.delete(deletedSeat)
    await book(bob, { seatId: otherRoomSeat, timePeriod: 'AFTER_LUNCH' })
    await book(alice, { seatId: seatB, bookingDate: addDays(TODAY, 1) })

    assert.deepEqual(await service.findForRoomOnDate(roomId, TODAY), [
      {
        id: active.id,
        seatId: seatA,
        userId: bob,
        status: 'ACTIVE',
        bookingDate: TODAY,
        timePeriod: 'BEFORE_LUNCH',
        user: { name: 'bob', avatarPath: null },
      },
    ])
  })

  it('findForRoomOnDate returns an empty list when the room has no bookings on that date', async () => {
    assert.deepEqual(await service.findForRoomOnDate(roomId, TODAY), [])
  })

  it('findForRoomOnDate rejects an unknown room', async () => {
    await assert.rejects(service.findForRoomOnDate(UNKNOWN_ID, TODAY), NotFoundError)
  })

  it('findForUser returns paginated bookings with room and seat details', async () => {
    await book(alice)
    await book(bob, { seatId: seatB, timePeriod: 'AFTER_LUNCH' })

    assert.partialDeepStrictEqual(await service.findForUser(alice, { page: 1, pageSize: 20 }), {
      page: 1,
      pageSize: 20,
      total: 1,
      items: [
        {
          userId: alice,
          roomName: 'room-a',
          roomSlug: 'room-a',
          seatNumber: 'A1',
        },
      ],
    })
  })

  it('findForCandidate returns the same bookings as findForUser for a candidate', async () => {
    await book(alice)
    await book(bob, { seatId: seatB, timePeriod: 'AFTER_LUNCH' })
    const pagination = { page: 1, pageSize: 20 }

    assert.deepEqual(
      await service.findForCandidate(alice, pagination),
      await service.findForUser(alice, pagination),
    )
  })

  it('getStatsForCandidate returns the same statistics as getStatsForUser for a candidate', async () => {
    await book(alice)

    assert.deepEqual(
      await service.getStatsForCandidate(alice),
      await service.getStatsForUser(alice),
    )
  })

  it('findForCandidate and getStatsForCandidate reject a non-candidate user', async () => {
    await createUsersRepository(db()).updateRole(bob, 'SUPERVISOR')

    await assert.rejects(service.findForCandidate(bob, { page: 1, pageSize: 20 }), NotFoundError)
    await assert.rejects(service.getStatsForCandidate(bob), NotFoundError)
  })

  it('findForCandidate and getStatsForCandidate reject an unknown user', async () => {
    await assert.rejects(
      service.findForCandidate(UNKNOWN_ID, { page: 1, pageSize: 20 }),
      NotFoundError,
    )
    await assert.rejects(service.getStatsForCandidate(UNKNOWN_ID), NotFoundError)
  })

  it('getStatsForUser returns booking statistics for the requested user', async () => {
    await book(alice)
    await book(bob, { seatId: seatB, timePeriod: 'AFTER_LUNCH' })

    const expectedMonths = Array.from({ length: 6 }, (_, i) => {
      const [year, month] = TODAY.slice(0, 7).split('-').map(Number)
      const d = new Date(Date.UTC(year, month - 1 - (5 - i), 1))
      const ym = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`
      return {
        month: ym,
        count: ym === TODAY.slice(0, 7) ? 1 : 0,
      }
    })

    assert.deepEqual(await service.getStatsForUser(alice), {
      upcoming: 1,
      completed: 0,
      cancelled: 0,
      thisMonth: 1,
      favouriteRoom: {
        name: 'room-a',
        slug: 'room-a',
        count: 1,
      },
      favouriteSeat: {
        seatNumber: 'A1',
        roomName: 'room-a',
        count: 1,
      },
      byPeriod: {
        BEFORE_LUNCH: 1,
        AFTER_LUNCH: 0,
        ALL_DAY: 0,
      },
      perMonth: expectedMonths,
    })
  })
  it('findAll returns paginated bookings with user details', async () => {
    await book(alice)
    await book(bob, { seatId: seatB, timePeriod: 'AFTER_LUNCH' })

    assert.partialDeepStrictEqual(await service.findAll({}, { page: 1, pageSize: 20 }), {
      page: 1,
      pageSize: 20,
      total: 2,
      items: [
        {
          user: {
            id: bob,
            name: 'bob',
            email: 'bob@example.com',
            avatarPath: null,
          },
        },
        {
          user: {
            id: alice,
            name: 'alice',
            email: 'alice@example.com',
            avatarPath: null,
          },
        },
      ],
    })
  })

  it('completePast marks past ACTIVE bookings as COMPLETE, blocks cancellation and preserves stats', async () => {
    const yesterday = addDays(TODAY, -1)
    const pastBooking = await bookings.create({
      seatId: seatA,
      userId: alice,
      bookingDate: yesterday,
      timePeriod: 'BEFORE_LUNCH',
    })
    const todayBooking = await book(alice, { seatId: seatB })

    const statsBefore = await service.getStatsForUser(alice)
    const completedCount = await service.completePast()

    assert.equal(completedCount, 1)
    assert.equal((await bookings.findById(pastBooking.id))?.status, 'COMPLETE')
    assert.equal((await bookings.findById(todayBooking.id))?.status, 'ACTIVE')
    await assert.rejects(service.cancel(candidate(alice), pastBooking.id), ConflictError)
    assert.deepEqual(await service.getStatsForUser(alice), statsBefore)
  })

  it('completePast completes BEFORE_LUNCH bookings for today once lunch starts', async () => {
    const beforeLunch = await book(alice)
    const afterLunch = await book(alice, { timePeriod: 'AFTER_LUNCH' })
    const allDay = await book(bob, { seatId: seatB, timePeriod: 'ALL_DAY' })

    currentTime = '11:59:59'
    assert.equal(await service.completePast(), 0)

    currentTime = '12:00:00'
    assert.equal(await service.completePast(), 1)
    assert.equal((await bookings.findById(beforeLunch.id))?.status, 'COMPLETE')
    assert.equal((await bookings.findById(afterLunch.id))?.status, 'ACTIVE')
    assert.equal((await bookings.findById(allDay.id))?.status, 'ACTIVE')
    assert.partialDeepStrictEqual(await service.getStatsForUser(alice), {
      upcoming: 1,
      completed: 1,
    })
  })

  it('completePast completes AFTER_LUNCH and ALL_DAY bookings for today at the end of the day', async () => {
    await book(alice)
    const afterLunch = await book(alice, { timePeriod: 'AFTER_LUNCH' })
    const allDay = await book(bob, { seatId: seatB, timePeriod: 'ALL_DAY' })
    const tomorrow = await book(alice, { bookingDate: addDays(TODAY, 1) })

    currentTime = '16:59:59'
    assert.equal(await service.completePast(), 1)

    currentTime = '17:00:00'
    assert.equal(await service.completePast(), 2)
    assert.equal((await bookings.findById(afterLunch.id))?.status, 'COMPLETE')
    assert.equal((await bookings.findById(allDay.id))?.status, 'COMPLETE')
    assert.equal((await bookings.findById(tomorrow.id))?.status, 'ACTIVE')
  })
})
