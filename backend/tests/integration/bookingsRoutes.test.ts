import { after, before, beforeEach, describe, it } from 'node:test'
import assert from 'node:assert/strict'
import type { Server } from 'node:http'
import express, { type RequestHandler } from 'express'
import type { BookingFilters } from '../../../contracts/booking.js'
import type { Pagination } from '../../../contracts/pagination.js'
import { NotFoundError, UnauthorizedError } from '../../src/errors/appErrors.js'
import { errorHandler } from '../../src/errors/errorHandler.js'
import { createBookingsRoutes, type BookingsRoutesDeps } from '../../src/routes/bookingsRoutes.js'

describe('bookingsRoutes admin bookings', () => {
  let server: Server
  let baseUrl: string
  let loggedIn = true
  let currentRole: 'ADMIN' | 'CANDIDATE' | 'SUPERVISOR' = 'ADMIN'
  const requests: { filters: BookingFilters; pagination: Pagination }[] = []
  const cancellations: { actorId: number; role: string; bookingId: number }[] = []
  const candidateRequests: { method: string; userId: number; pagination?: Pagination }[] = []
  const NON_CANDIDATE_ID = 404
  const createdForUsers: {
    userId: number
    booking: { seatId: number; bookingDate: string; timePeriod: string }
  }[] = []

  const bookingsService: BookingsRoutesDeps['bookingsService'] = {
    create: async () => {
      throw new Error('not used')
    },
    createForUser: async (userId, booking) => {
      createdForUsers.push({ userId, booking })
      return { id: 17, userId, ...booking, status: 'ACTIVE' }
    },
    cancel: async (actor, bookingId) => {
      cancellations.push({ actorId: actor.id, role: actor.role, bookingId })
    },
    findForUser: async () => {
      throw new Error('not used')
    },
    getStatsForUser: async () => {
      throw new Error('not used')
    },
    findForCandidate: async (userId, pagination) => {
      if (userId === NON_CANDIDATE_ID) throw new NotFoundError('Candidate')
      candidateRequests.push({ method: 'findForCandidate', userId, pagination })
      return { ...pagination, total: 0, items: [] }
    },
    getStatsForCandidate: async (userId) => {
      if (userId === NON_CANDIDATE_ID) throw new NotFoundError('Candidate')
      candidateRequests.push({ method: 'getStatsForCandidate', userId })
      return {
        upcoming: 0,
        completed: 0,
        cancelled: 0,
        thisMonth: 0,
        favouriteRoom: null,
        favouriteSeat: null,
        byPeriod: { BEFORE_LUNCH: 0, AFTER_LUNCH: 0, ALL_DAY: 0 },
        perMonth: [],
      }
    },
    findAll: async (filters, pagination) => {
      requests.push({ filters, pagination })
      return { ...pagination, total: 0, items: [] }
    },
  }

  const requireAuth: RequestHandler = (req, _res, next) => {
    if (!loggedIn) return next(new UnauthorizedError())
    req.user = {
      id: 9,
      name: 'Test User',
      email: 'test@example.com',
      avatarPath: null,
      role: currentRole,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      lastLoginAt: null,
    }
    next()
  }

  before(async () => {
    const app = express()
    app.use(express.json())
    app.use('/bookings', createBookingsRoutes({ bookingsService, requireAuth }))
    app.use(errorHandler)
    await new Promise<void>((resolve) => {
      server = app.listen(0, () => {
        const address = server.address()
        if (address && typeof address === 'object') baseUrl = `http://127.0.0.1:${address.port}`
        resolve()
      })
    })
  })

  beforeEach(() => {
    loggedIn = true
    currentRole = 'ADMIN'
    requests.length = 0
    cancellations.length = 0
    candidateRequests.length = 0
    createdForUsers.length = 0
  })

  after(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()))
    })
  })

  it('lists bookings for admins and parses pagination and all filters', async () => {
    const response = await fetch(
      `${baseUrl}/bookings?fromDate=2030-01-02&roomId=2&userId=9&status=ACTIVE&page=3&pageSize=10`,
    )

    assert.equal(response.status, 200)
    assert.deepEqual(await response.json(), { page: 3, pageSize: 10, total: 0, items: [] })
    assert.deepEqual(requests, [
      {
        filters: { fromDate: '2030-01-02', roomId: 2, userId: 9, status: 'ACTIVE' },
        pagination: { page: 3, pageSize: 10 },
      },
    ])
  })

  it('rejects CANDIDATE users with 403', async () => {
    currentRole = 'CANDIDATE'
    const response = await fetch(`${baseUrl}/bookings`)
    assert.equal(response.status, 403)
    assert.deepEqual(requests, [])
  })

  it('allows SUPERVISOR users to list bookings', async () => {
    currentRole = 'SUPERVISOR'
    const response = await fetch(`${baseUrl}/bookings`)
    assert.equal(response.status, 200)
  })

  it('rejects unauthenticated requests with 401', async () => {
    loggedIn = false
    const response = await fetch(`${baseUrl}/bookings`)
    assert.equal(response.status, 401)
    assert.deepEqual(requests, [])
  })

  for (const query of [
    'fromDate=2030-02-30',
    'fromDate=2030-99-99',
    'roomId=0',
    'roomId=abc',
    'userId=-1',
    'status=UNKNOWN',
  ]) {
    it(`rejects invalid filter ${query} with 400`, async () => {
      const response = await fetch(`${baseUrl}/bookings?${query}`)
      assert.equal(response.status, 400)
      assert.deepEqual(requests, [])
    })
  }

  it('passes the authenticated user to cancellation', async () => {
    const response = await fetch(`${baseUrl}/bookings/17/cancel`, { method: 'POST' })
    assert.equal(response.status, 204)
    assert.deepEqual(cancellations, [{ actorId: 9, role: 'ADMIN', bookingId: 17 }])
  })

  it('allows admins to create a booking for a target candidate', async () => {
    const response = await fetch(`${baseUrl}/bookings/for-user/42`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        seatId: 6,
        bookingDate: '2030-01-02',
        timePeriod: 'AFTER_LUNCH',
      }),
    })

    assert.equal(response.status, 201)
    assert.deepEqual(createdForUsers, [
      {
        userId: 42,
        booking: {
          seatId: 6,
          bookingDate: '2030-01-02',
          timePeriod: 'AFTER_LUNCH',
        },
      },
    ])
    assert.deepEqual(await response.json(), {
      id: 17,
      userId: 42,
      seatId: 6,
      bookingDate: '2030-01-02',
      timePeriod: 'AFTER_LUNCH',
      status: 'ACTIVE',
    })
  })

  it('rejects non-admin users from creating a booking for a candidate', async () => {
    currentRole = 'CANDIDATE'
    const response = await fetch(`${baseUrl}/bookings/for-user/42`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        seatId: 6,
        bookingDate: '2030-01-02',
        timePeriod: 'AFTER_LUNCH',
      }),
    })

    assert.equal(response.status, 403)
    assert.deepEqual(createdForUsers, [])
  })

  it('allows supervisors to create a booking for a target candidate', async () => {
    currentRole = 'SUPERVISOR'
    const response = await fetch(`${baseUrl}/bookings/for-user/42`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        seatId: 6,
        bookingDate: '2030-01-02',
        timePeriod: 'AFTER_LUNCH',
      }),
    })

    assert.equal(response.status, 201)
  })

  for (const role of ['ADMIN', 'SUPERVISOR'] as const) {
    it(`lets ${role} users view a candidate's bookings and stats`, async () => {
      currentRole = role

      const bookingsResponse = await fetch(`${baseUrl}/bookings/users/42?page=2&pageSize=10`)
      const statsResponse = await fetch(`${baseUrl}/bookings/users/42/stats`)

      assert.equal(bookingsResponse.status, 200)
      assert.equal(statsResponse.status, 200)
      assert.deepEqual(candidateRequests, [
        { method: 'findForCandidate', userId: 42, pagination: { page: 2, pageSize: 10 } },
        { method: 'getStatsForCandidate', userId: 42 },
      ])
    })
  }

  for (const path of ['/bookings/users/42', '/bookings/users/42/stats']) {
    it(`rejects CANDIDATE users from GET ${path} with 403`, async () => {
      currentRole = 'CANDIDATE'
      const response = await fetch(`${baseUrl}${path}`)
      assert.equal(response.status, 403)
      assert.deepEqual(candidateRequests, [])
    })
  }

  for (const path of ['/bookings/users/abc', '/bookings/users/0/stats']) {
    it(`rejects an invalid user id in GET ${path} with 400`, async () => {
      const response = await fetch(`${baseUrl}${path}`)
      assert.equal(response.status, 400)
      assert.deepEqual(candidateRequests, [])
    })
  }

  for (const path of [
    `/bookings/users/${NON_CANDIDATE_ID}`,
    `/bookings/users/${NON_CANDIDATE_ID}/stats`,
  ]) {
    it(`returns 404 from GET ${path} when the user is not a candidate`, async () => {
      const response = await fetch(`${baseUrl}${path}`)
      assert.equal(response.status, 404)
    })
  }
})
