import type { BookingsService } from '../services/bookingsService.js'

const ONE_HOUR_MS = 60 * 60 * 1000

export const startCompleteBookingsJob = (
  service: Pick<BookingsService, 'completePast'>,
  intervalMs = ONE_HOUR_MS,
): NodeJS.Timeout => {
  const run = async () => {
    try {
      const count = await service.completePast()
      if (count > 0) {
        console.log(`Marked ${count} past booking(s) as COMPLETE`)
      }
    } catch (error) {
      console.error('Failed to complete past bookings:', error)
    }
  }

  void run()

  const timer = setInterval(() => {
    void run()
  }, intervalMs)

  timer.unref()
  return timer
}
