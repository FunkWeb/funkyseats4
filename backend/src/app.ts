import path from 'node:path'
import express from 'express'
import cookieParser from 'cookie-parser'
import { config } from './config/index.js'
import { pool } from './database/connectionPool.js'
import { createUsersRepository } from './repositories/usersRepository.js'
import { createBookingsRepository } from './repositories/bookingsRepository.js'
import { createSeatsRepository } from './repositories/seatsRepository.js'
import { createRoomsRepository } from './repositories/roomsRepository.js'
import { createFeaturesRepository } from './repositories/featuresRepository.js'
import { createAuthService } from './services/authService.js'
import { createBookingsService } from './services/bookingsService.js'
import { createFeaturesService } from './services/featuresService.js'
import { createRoomsService } from './services/roomsService.js'
import { createSeatsService } from './services/seatsService.js'
import { createUsersService } from './services/usersService.js'
import { createIconStorage, createSeatMapStorage } from './storage/uploadStorage.js'
import { buildGoogleAuthUrl, fetchGoogleProfile } from './auth/googleOAuth.js'
import { createAuthRoutes } from './routes/authRoutes.js'
import { createDevAuthRoutes } from './routes/devAuthRoutes.js'
import { createBookingsRoutes } from './routes/bookingsRoutes.js'
import { createFeaturesRoutes } from './routes/featuresRoutes.js'
import { createRoomsRoutes } from './routes/roomsRoutes.js'
import { createSeatsRoutes } from './routes/seatsRoutes.js'
import { createUsersRoutes } from './routes/usersRoutes.js'
import { errorHandler } from './errors/errorHandler.js'
import { createSession } from './auth/session.js'
import { createRequireAuth } from './auth/requireAuth.js'
import { requireRole } from './auth/requireRole.js'
import { authLimiter, createApiLimiter } from './middleware/rateLimit.js'
import { createRequireSameOrigin } from './middleware/requireSameOrigin.js'
import { securityHeaders } from './middleware/securityHeaders.js'
import { serveUploadedIcons } from './middleware/serveUploadedIcons.js'
import { serveUploadedSeatMaps } from './middleware/serveUploadedSeatMaps.js'

export const app = express()

app.set('trust proxy', 2)
app.disable('x-powered-by')
app.use(securityHeaders)
app.use(cookieParser())
app.use(createRequireSameOrigin(new URL(config.frontendUrl).origin))
app.use(express.json())

app.get('/health', (_req, res) => {
  res.json({ ok: true })
})

const users = createUsersRepository(pool)
const seats = createSeatsRepository(pool)
const rooms = createRoomsRepository(pool)
const features = createFeaturesRepository(pool)

const session = createSession({ ...config.session, secure: config.isProduction })
const requireAuth = createRequireAuth({ session, users })
const apiLimiter = createApiLimiter(session.readUserId)

const authService = createAuthService({ users, fetchGoogleProfile })
export const bookingsService = createBookingsService({
  bookings: createBookingsRepository(pool),
  seats,
  rooms,
  users,
})
const roomsService = createRoomsService({
  rooms,
  seatMapStorage: createSeatMapStorage(config.uploadsDir),
})
const seatsService = createSeatsService({ db: pool, seats, rooms, features })
const featuresService = createFeaturesService({
  features,
  iconStorage: createIconStorage(config.uploadsDir),
})
const usersService = createUsersService({ users })

app.use('/auth/google', authLimiter)

app.use(
  '/auth',
  apiLimiter,
  createAuthRoutes({
    googleOAuth: { getAuthorizationUrl: buildGoogleAuthUrl },
    authService,
    session,
    requireAuth,
    frontendUrl: config.frontendUrl,
    callbackPath: new URL(config.google.callbackUrl).pathname,
  }),
)

if (config.devLogin) {
  app.use('/auth', apiLimiter, createDevAuthRoutes({ users, session }))
}

app.use('/icons', serveUploadedIcons(config.uploadsDir))
app.use('/icons', serveUploadedIcons(path.resolve('backend/assets')))
app.use('/seat-maps', serveUploadedSeatMaps(config.uploadsDir))

app.use('/features', apiLimiter, createFeaturesRoutes({ featuresService, requireAuth }))

app.use('/bookings', apiLimiter, createBookingsRoutes({ bookingsService, requireAuth }))
app.use(
  '/rooms',
  apiLimiter,
  createRoomsRoutes({ bookingsService, roomsService, seatsService, requireAuth }),
)
app.use('/users', apiLimiter, createUsersRoutes({ usersService, requireAuth }))
app.use('/seats', apiLimiter, createSeatsRoutes({ seatsService, requireAuth, requireRole }))

app.use(errorHandler)
