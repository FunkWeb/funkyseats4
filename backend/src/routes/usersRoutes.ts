import { Router, type RequestHandler } from 'express'
import { BOOKING_MANAGER_ROLES } from '../../../contracts/user.js'
import { requireRole } from '../auth/requireRole.js'
import type { UsersService } from '../services/usersService.js'
import { parseId, parsePagination } from '../validation/parsers.js'
import { parseUpdateUserRole } from '../validation/userRequests.js'

export interface UsersRoutesDeps {
  usersService: Pick<UsersService, 'findAll' | 'findCandidates' | 'updateRole'>
  requireAuth: RequestHandler
}

export const createUsersRoutes = ({ usersService, requireAuth }: UsersRoutesDeps) => {
  const router = Router()
  router.use(requireAuth)

  router.get('/candidates', requireRole(...BOOKING_MANAGER_ROLES), async (req, res) => {
    res.json(await usersService.findCandidates(parsePagination(req.query)))
  })

  router.get('/', requireRole('ADMIN'), async (req, res) => {
    res.json(await usersService.findAll(parsePagination(req.query)))
  })

  router.patch('/:id/role', requireRole('ADMIN'), async (req, res) => {
    await usersService.updateRole(parseId(req.params.id, 'id'), parseUpdateUserRole(req.body))
    res.sendStatus(204)
  })

  return router
}
