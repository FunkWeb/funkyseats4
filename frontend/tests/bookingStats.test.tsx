import { render, screen } from '@testing-library/react'
import type { UseQueryResult } from '@tanstack/react-query'
import { describe, expect, it } from 'vitest'
import type { BookingStatsDto } from '../../contracts/booking'
import { BookingStats } from '../src/features/bookings/BookingStats'

const stats: BookingStatsDto = {
  upcoming: 3,
  completed: 7,
  cancelled: 2,
  thisMonth: 4,
  favouriteRoom: { name: 'Quiet room', slug: 'quiet-room', count: 5 },
  favouriteSeat: { seatNumber: 'A1', roomName: 'Quiet room', count: 4 },
  byPeriod: { BEFORE_LUNCH: 1, AFTER_LUNCH: 2, ALL_DAY: 3 },
  perMonth: [{ month: '2030-01', count: 4 }],
}

const queryResult = (overrides: Partial<UseQueryResult<BookingStatsDto>>) =>
  ({ isPending: false, isError: false, ...overrides }) as UseQueryResult<BookingStatsDto>

describe('BookingStats', () => {
  it('shows the statistics from the given query', () => {
    render(<BookingStats statsQuery={queryResult({ data: stats })} />)

    expect(screen.getByText('Kommende').nextSibling).toHaveTextContent('3')
    expect(screen.getByText('Fullførte').nextSibling).toHaveTextContent('7')
    expect(screen.getByText('Sete A1 – Quiet room', { exact: false })).toBeInTheDocument()
  })

  it('shows a loading state while the query is pending', () => {
    render(<BookingStats statsQuery={queryResult({ isPending: true })} />)

    expect(screen.getByText('Laster statistikk')).toBeInTheDocument()
  })

  it('shows an error when the query fails', () => {
    render(<BookingStats statsQuery={queryResult({ isError: true })} />)

    expect(screen.getByText('Kunne ikke hente statistikk')).toBeInTheDocument()
  })
})
