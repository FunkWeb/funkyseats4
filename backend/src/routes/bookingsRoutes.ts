import { Router, type RequestHandler } from 'express'
import { currentUser } from '../auth/requireAuth.js'
import { requireRole } from '../auth/requireRole.js'
import type { BookingsService } from '../services/bookingsService.js'
import { parseAdminBookingFilters, parseNewBooking } from '../validation/bookingRequests.js'
import { parseId, parsePagination } from '../validation/parsers.js'
import { BOOKING_MANAGER_ROLES } from '../../../contracts/user.js'

export interface BookingsRoutesDeps {
  bookingsService: Pick<
    BookingsService,
    | 'create'
    | 'createForUser'
    | 'cancel'
    | 'findForUser'
    | 'getStatsForUser'
    | 'findForCandidate'
    | 'getStatsForCandidate'
    | 'findAll'
  >
  requireAuth: RequestHandler
}

export const createBookingsRoutes = ({ bookingsService, requireAuth }: BookingsRoutesDeps) => {
  const router = Router()
  router.use(requireAuth)

  router.get('/me/stats', async (req, res) => {
    res.json(await bookingsService.getStatsForUser(currentUser(req).id))
  })

  router.get('/me', async (req, res) => {
    res.json(await bookingsService.findForUser(currentUser(req).id, parsePagination(req.query)))
  })

  router.get('/users/:userId/stats', requireRole(...BOOKING_MANAGER_ROLES), async (req, res) => {
    res.json(await bookingsService.getStatsForCandidate(parseId(req.params.userId, 'userId')))
  })

  router.get('/users/:userId', requireRole(...BOOKING_MANAGER_ROLES), async (req, res) => {
    res.json(
      await bookingsService.findForCandidate(
        parseId(req.params.userId, 'userId'),
        parsePagination(req.query),
      ),
    )
  })

  router.get('/', requireRole(...BOOKING_MANAGER_ROLES), async (req, res) => {
    res.json(
      await bookingsService.findAll(
        parseAdminBookingFilters(req.query),
        parsePagination(req.query),
      ),
    )
  })

  router.post('/', async (req, res) => {
    const booking = await bookingsService.create(currentUser(req).id, parseNewBooking(req.body))
    res.status(201).json(booking)
  })

  router.post('/for-user/:userId', requireRole(...BOOKING_MANAGER_ROLES), async (req, res) => {
    const booking = await bookingsService.createForUser(
      parseId(req.params.userId, 'userId'),
      parseNewBooking(req.body),
    )
    res.status(201).json(booking)
  })

  router.post('/:id/cancel', async (req, res) => {
    await bookingsService.cancel(currentUser(req), parseId(req.params.id, 'id'))
    res.sendStatus(204)
  })

  return router
}
