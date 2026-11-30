import { afterEach, describe, it, mock } from 'node:test'
import assert from 'node:assert/strict'
import {
  msUntilNextPeriodEnd,
  startCompleteBookingsJob,
} from '../../src/jobs/completeBookingsJob.js'

const HOUR_MS = 60 * 60 * 1000

const flushPromises = () => new Promise(setImmediate)

describe('msUntilNextPeriodEnd', () => {
  const cases: [string, string, number][] = [
    ['before lunch in winter', '2030-01-02T10:00:00Z', 1 * HOUR_MS],
    ['after lunch in winter', '2030-01-02T11:30:00Z', 4.5 * HOUR_MS],
    ['at end of day in winter', '2030-01-02T16:00:00Z', 19 * HOUR_MS],
    ['before lunch in summer', '2030-07-01T09:00:00Z', 1 * HOUR_MS],
    ['across the switch to summer time', '2030-03-30T16:00:00Z', 18 * HOUR_MS],
  ]

  for (const [label, now, expected] of cases) {
    it(`waits until the next period end ${label}`, () => {
      assert.equal(msUntilNextPeriodEnd(new Date(now)), expected)
    })
  }
})

describe('startCompleteBookingsJob', () => {
  afterEach(() => {
    mock.timers.reset()
    mock.restoreAll()
  })

  it('runs immediately on start and again at each scheduled period end', async () => {
    mock.timers.enable({ apis: ['setTimeout'] })
    const completePast = mock.fn(async () => 0)

    const stop = startCompleteBookingsJob({ completePast }, () => 1000)
    await flushPromises()
    assert.equal(completePast.mock.callCount(), 1)

    mock.timers.tick(999)
    assert.equal(completePast.mock.callCount(), 1)

    mock.timers.tick(1)
    assert.equal(completePast.mock.callCount(), 2)

    mock.timers.tick(1000)
    assert.equal(completePast.mock.callCount(), 3)

    stop()
    mock.timers.tick(1000)
    assert.equal(completePast.mock.callCount(), 3)
  })

  it('logs errors and keeps scheduling when completePast fails', async () => {
    mock.timers.enable({ apis: ['setTimeout'] })
    const completePast = mock.fn(async () => {
      throw new Error('DB connection lost')
    })
    const errorLog = mock.method(console, 'error', () => {})

    const stop = startCompleteBookingsJob({ completePast }, () => 1000)
    await flushPromises()
    assert.equal(errorLog.mock.callCount(), 1)

    mock.timers.tick(1000)
    await flushPromises()
    assert.equal(completePast.mock.callCount(), 2)
    assert.equal(errorLog.mock.callCount(), 2)

    stop()
  })
})
