import { afterEach, describe, it, mock } from 'node:test'
import assert from 'node:assert/strict'
import { startCompleteBookingsJob } from '../../src/jobs/completeBookingsJob.js'

describe('startCompleteBookingsJob', () => {
  afterEach(() => {
    mock.timers.reset()
    mock.restoreAll()
  })

  it('runs immediately on start and again on each interval tick', async () => {
    mock.timers.enable({ apis: ['setInterval'] })
    const completePast = mock.fn(async () => 0)

    const timer = startCompleteBookingsJob({ completePast }, 1000)
    await Promise.resolve()
    assert.equal(completePast.mock.callCount(), 1)

    mock.timers.tick(1000)
    await Promise.resolve()
    assert.equal(completePast.mock.callCount(), 2)

    mock.timers.tick(2000)
    await Promise.resolve()
    assert.equal(completePast.mock.callCount(), 4)

    clearInterval(timer)
  })

  it('logs errors without crashing when completePast fails', async () => {
    mock.timers.enable({ apis: ['setInterval'] })
    const error = new Error('DB connection lost')
    const completePast = mock.fn(async () => {
      throw error
    })
    const errorLog = mock.method(console, 'error', () => {})

    const timer = startCompleteBookingsJob({ completePast }, 1000)
    await Promise.resolve()
    await Promise.resolve()

    assert.equal(completePast.mock.callCount(), 1)
    assert.equal(errorLog.mock.callCount(), 1)

    clearInterval(timer)
  })
})
