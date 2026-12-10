import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ReactNode } from 'react'
import type { RoomDto } from '../../contracts/room'
import type { SeatWithFeaturesDto } from '../../contracts/seat'
import type { UserDto } from '../../contracts/user'
import { getTodayIsoDate, shiftIsoDate } from '../src/utils/isoDate'
import { AdminBookingModal } from '../src/features/bookings/AdminBookingModal'

const mocks = vi.hoisted(() => ({
  useCandidates: vi.fn(),
  useRooms: vi.fn(),
  useRoomSeats: vi.fn(),
  useRoomBookings: vi.fn(),
  useCreateBookingForUser: vi.fn(),
  mutate: vi.fn(),
  reset: vi.fn(),
}))

vi.mock('../src/features/users/useUsers', () => ({ useCandidates: mocks.useCandidates }))
vi.mock('../src/features/rooms/useRooms', () => ({ useRooms: mocks.useRooms }))
vi.mock('../src/features/seats/useRoomSeats', () => ({ useRoomSeats: mocks.useRoomSeats }))
vi.mock('../src/features/bookings/useRoomBookings', () => ({
  useRoomBookings: mocks.useRoomBookings,
}))
vi.mock('../src/features/bookings/useCreateBookingForUser', () => ({
  useCreateBookingForUser: mocks.useCreateBookingForUser,
}))
vi.mock('../src/components/Modal', () => ({
  Modal: ({
    open,
    title,
    children,
    footer,
  }: {
    open: boolean
    title: string
    children?: ReactNode
    footer?: ReactNode
  }) =>
    open ? (
      <section role="dialog" aria-label={title}>
        <h2>{title}</h2>
        {children}
        {footer}
      </section>
    ) : null,
}))

const candidate: UserDto = {
  id: 7,
  name: 'Ada Candidate',
  email: 'ada@example.com',
  avatarPath: null,
  role: 'CANDIDATE',
  lastLoginAt: null,
  updatedAt: '2026-01-01T00:00:00.000Z',
  createdAt: '2026-01-01T00:00:00.000Z',
}

const room: RoomDto = {
  id: 3,
  slug: 'quiet-room',
  name: 'Quiet room',
  description: null,
  seatMapPath: null,
  maxDaysAhead: 7,
}

const seat: SeatWithFeaturesDto = {
  id: 12,
  roomId: room.id,
  seatNumber: 'A1',
  description: null,
  deletedAt: null,
  updatedAt: '2026-01-01T00:00:00.000Z',
  createdAt: '2026-01-01T00:00:00.000Z',
  features: [],
}

describe('AdminBookingModal', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  beforeEach(() => {
    vi.clearAllMocks()
    mocks.useCandidates.mockReturnValue({ data: [candidate], isSuccess: true })
    mocks.useRooms.mockReturnValue({ data: [room], isPending: false, isError: false })
    mocks.useRoomSeats.mockImplementation((roomId?: number) => ({
      data: roomId ? [seat] : undefined,
      isPending: false,
      isError: false,
    }))
    mocks.useRoomBookings.mockReturnValue({ data: [], isPending: false, isError: false })
    mocks.useCreateBookingForUser.mockReturnValue({
      mutate: mocks.mutate,
      reset: mocks.reset,
      isPending: false,
      isError: false,
    })
  })

  it('creates a booking for the selected candidate, room, seat, date, and period', async () => {
    const user = userEvent.setup()
    const onSuccess = vi.fn()
    mocks.mutate.mockImplementation((_variables, options) => options.onSuccess())

    render(<AdminBookingModal open onClose={vi.fn()} onSuccess={onSuccess} />)

    await user.type(screen.getByRole('combobox', { name: 'Søk kandidat' }), 'Ada')
    await user.click(screen.getByRole('option', { name: /Ada Candidate/ }))
    expect(screen.getByRole('combobox', { name: 'Søk kandidat' })).toHaveValue(candidate.name)
    expect(screen.getByText(`Valgt: ${candidate.name} (${candidate.email})`)).toBeInTheDocument()
    await user.selectOptions(screen.getByLabelText('Rom'), String(room.id))
    fireEvent.change(screen.getByLabelText(/Dato/), {
      target: { value: shiftIsoDate(getTodayIsoDate(), 1) },
    })
    await user.selectOptions(screen.getByLabelText('Plass'), String(seat.id))
    await user.click(screen.getByRole('radio', { name: 'Før lunsj' }))
    await user.click(screen.getByRole('button', { name: 'Opprett reservasjon' }))

    expect(mocks.mutate).toHaveBeenCalledWith(
      {
        userId: candidate.id,
        booking: {
          seatId: seat.id,
          bookingDate: shiftIsoDate(getTodayIsoDate(), 1),
          timePeriod: 'BEFORE_LUNCH',
        },
      },
      expect.objectContaining({ onSuccess: expect.any(Function) }),
    )
    expect(onSuccess).toHaveBeenCalledWith(candidate)
  })

  it('filters candidates by name or email', async () => {
    const user = userEvent.setup()
    render(<AdminBookingModal open onClose={vi.fn()} onSuccess={vi.fn()} />)

    await user.type(screen.getByLabelText('Søk kandidat'), 'ada@example.com')

    expect(screen.getByRole('option', { name: /Ada Candidate/ })).toBeInTheDocument()
  })

  it('disables periods that have ended today and prevents submitting without an available period', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2030-01-02T16:00:00.000Z'))

    render(<AdminBookingModal open onClose={vi.fn()} onSuccess={vi.fn()} />)
    fireEvent.change(screen.getByLabelText('Rom'), { target: { value: String(room.id) } })
    fireEvent.change(screen.getByLabelText('Plass'), { target: { value: String(seat.id) } })

    for (const label of ['Før lunsj', 'Etter lunsj', 'Hele dagen']) {
      expect(screen.getByRole('radio', { name: label })).toBeDisabled()
    }
    expect(screen.getAllByText('Tidsrommet er passert')).toHaveLength(3)
    expect(screen.getByRole('button', { name: 'Opprett reservasjon' })).toBeDisabled()
  })
})
