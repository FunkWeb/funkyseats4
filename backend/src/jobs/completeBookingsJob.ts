import { TIME_PERIOD_END_TIMES } from '../../../contracts/booking.js'
import type { BookingsService } from '../services/bookingsService.js'
import { addDays, nowInOffice, officeTimeToInstant } from '../services/common.js'

const PERIOD_END_TIMES = [...new Set(Object.values(TIME_PERIOD_END_TIMES))].sort()

export const msUntilNextPeriodEnd = (now = new Date()): number => {
  const today = nowInOffice(now).date
  const upcomingEnds = [today, addDays(today, 1)]
    .flatMap((date) => PERIOD_END_TIMES.map((time) => officeTimeToInstant(date, time)))
    .filter((instant) => instant > now)
  return upcomingEnds[0].getTime() - now.getTime()
}

export const startCompleteBookingsJob = (
  service: Pick<BookingsService, 'completePast'>,
  delayUntilNextRun: () => number = msUntilNextPeriodEnd,
): (() => void) => {
  let timer: NodeJS.Timeout | undefined

  const run = async () => {
    try {
      const count = await service.completePast()
      if (count > 0) {
        console.log(`Marked ${count} booking(s) as COMPLETE`)
      }
    } catch (error) {
      console.error('Failed to complete past bookings:', error)
    }
  }

  const scheduleNext = () => {
    timer = setTimeout(() => {
      void run()
      scheduleNext()
    }, delayUntilNextRun())
    timer.unref()
  }

  void run()
  scheduleNext()

  return () => clearTimeout(timer)
}
