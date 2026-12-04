import { after, before, beforeEach, describe, it } from 'node:test'
import assert from 'node:assert/strict'
import type { Server } from 'node:http'
import express, { type RequestHandler } from 'express'
import type { UserRole } from '../../../contracts/user.js'
import { UnauthorizedError } from '../../src/errors/appErrors.js'
import { errorHandler } from '../../src/errors/errorHandler.js'
import { createUsersRoutes, type UsersRoutesDeps } from '../../src/routes/usersRoutes.js'

describe('usersRoutes roles', () => {
  let server: Server
  let baseUrl: string
  let loggedIn = true
  let currentRole: UserRole = 'ADMIN'
  const calls: string[] = []

  const usersService: UsersRoutesDeps['usersService'] = {
    findAll: async (pagination) => {
      calls.push('findAll')
      return { ...pagination, total: 0, items: [] }
    },
    findCandidates: async (pagination) => {
      calls.push('findCandidates')
      return { ...pagination, total: 0, items: [] }
    },
    updateRole: async () => {
      calls.push('updateRole')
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

  const updateRole = () =>
    fetch(`${baseUrl}/users/42/role`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ role: 'ADMIN' }),
    })

  before(async () => {
    const app = express()
    app.use(express.json())
    app.use('/users', createUsersRoutes({ usersService, requireAuth }))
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
    calls.length = 0
  })

  after(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()))
    })
  })

  for (const role of ['ADMIN', 'SUPERVISOR'] as const) {
    it(`lists candidates for ${role} users`, async () => {
      currentRole = role
      const response = await fetch(`${baseUrl}/users/candidates`)

      assert.equal(response.status, 200)
      assert.deepEqual(calls, ['findCandidates'])
    })
  }

  it('rejects CANDIDATE users listing candidates with 403', async () => {
    currentRole = 'CANDIDATE'
    const response = await fetch(`${baseUrl}/users/candidates`)

    assert.equal(response.status, 403)
    assert.deepEqual(calls, [])
  })

  it('rejects unauthenticated requests for candidates with 401', async () => {
    loggedIn = false
    const response = await fetch(`${baseUrl}/users/candidates`)

    assert.equal(response.status, 401)
    assert.deepEqual(calls, [])
  })

  it('lists all users and updates roles for admins', async () => {
    assert.equal((await fetch(`${baseUrl}/users`)).status, 200)
    assert.equal((await updateRole()).status, 204)
    assert.deepEqual(calls, ['findAll', 'updateRole'])
  })

  for (const role of ['CANDIDATE', 'SUPERVISOR'] as const) {
    it(`rejects ${role} users listing all users or updating roles with 403`, async () => {
      currentRole = role

      assert.equal((await fetch(`${baseUrl}/users`)).status, 403)
      assert.equal((await updateRole()).status, 403)
      assert.deepEqual(calls, [])
    })
  }
})
