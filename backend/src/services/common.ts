import type { PaginatedResponse, Pagination } from '../../../contracts/pagination.js'
import type { Page } from '../database/paginate.js'
import { NotFoundError } from '../errors/appErrors.js'
import type { UploadStorage } from '../storage/uploadStorage.js'

export const removeUnusedUpload = async (
  storage: Pick<UploadStorage, 'remove'>,
  publicPath: string | null,
  isInUse: (publicPath: string) => Promise<boolean>,
) => {
  if (!publicPath) return
  try {
    if (await isInUse(publicPath)) return
    await storage.remove(publicPath)
  } catch (error) {
    console.error(`Failed to remove upload ${publicPath}`, error)
  }
}

export const findOrThrow = async <T>(lookup: Promise<T | null>, resource: string): Promise<T> => {
  const found = await lookup
  if (found === null) throw new NotFoundError(resource)
  return found
}

export const toPaginatedResponse = async <T, R>(
  page: Promise<Page<T>>,
  pagination: Pagination,
  toDto: (item: T) => R,
): Promise<PaginatedResponse<R>> => {
  const { items, total } = await page
  return { ...pagination, items: items.map(toDto), total }
}

const OFFICE_TIME_ZONE = 'Europe/Oslo'

export interface OfficeDateTime {
  date: string
  time: string
}

const officeDateTimeFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: OFFICE_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
})

export const nowInOffice = (instant = new Date()): OfficeDateTime => {
  const parts = Object.fromEntries(
    officeDateTimeFormat.formatToParts(instant).map(({ type, value }) => [type, value]),
  )
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    time: `${parts.hour}:${parts.minute}:${parts.second}`,
  }
}

const officeOffsetMs = (instant: Date) => {
  const { date, time } = nowInOffice(instant)
  const wholeSeconds = Math.floor(instant.getTime() / 1000) * 1000
  return Date.parse(`${date}T${time}Z`) - wholeSeconds
}

export const officeTimeToInstant = (date: string, time: string): Date => {
  const wallClockAsUtc = Date.parse(`${date}T${time}:00Z`)
  return new Date(wallClockAsUtc - officeOffsetMs(new Date(wallClockAsUtc)))
}

export const addDays = (isoDate: string, days: number) => {
  const date = new Date(`${isoDate}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}
