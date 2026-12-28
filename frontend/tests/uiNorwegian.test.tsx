import { render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { RoomDto } from '../../contracts/room'
import type { SeatWithFeaturesDto } from '../../contracts/seat'
import type { UserDto } from '../../contracts/user'
import { HttpError } from '../src/api/errors'
import { FormActions } from '../src/components/FormActions'
import { Spinner } from '../src/components/Spinner'
import { TileCard, type TileCardState } from '../src/components/TileCard'
import { ChangeRoleModal } from '../src/features/users/ChangeRoleModal'
import { DeleteRoomModal } from '../src/features/rooms/DeleteRoomModal'
import { RoomFormModal } from '../src/features/rooms/RoomFormModal'
import { DeleteSeatModal } from '../src/features/seats/DeleteSeatModal'
import { SeatFormModal } from '../src/features/seats/SeatFormModal'
import FaqPage from '../src/pages/FaqPage'

const mocks = vi.hoisted(() => ({
  useUpdateUserRole: vi.fn(),
  useDeleteRoom: vi.fn(),
  useSaveRoom: vi.fn(),
  useDeleteSeat: vi.fn(),
  useSaveSeat: vi.fn(),
  useFeatures: vi.fn(),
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
    children: ReactNode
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

vi.mock('../src/features/users/useUsers', () => ({
  useUpdateUserRole: mocks.useUpdateUserRole,
}))

vi.mock('../src/features/rooms/useRooms', () => ({
  useDeleteRoom: mocks.useDeleteRoom,
  useSaveRoom: mocks.useSaveRoom,
}))

vi.mock('../src/features/seats/useRoomSeats', () => ({
  useDeleteSeat: mocks.useDeleteSeat,
  useSaveSeat: mocks.useSaveSeat,
}))

vi.mock('../src/features/features/useFeatures', () => ({
  useFeatures: mocks.useFeatures,
}))

const user: UserDto = {
  id: 1,
  name: 'Testbruker',
  email: 'test@example.com',
  avatarPath: null,
  role: 'CANDIDATE',
  lastLoginAt: null,
  updatedAt: '2026-01-01T00:00:00.000Z',
  createdAt: '2026-01-01T00:00:00.000Z',
}

const room: RoomDto = {
  id: 2,
  slug: 'stillerom',
  name: 'Stillerom',
  description: null,
  seatMapPath: null,
  maxDaysAhead: 7,
}

const seat: SeatWithFeaturesDto = {
  id: 3,
  roomId: room.id,
  seatNumber: 'A1',
  description: null,
  deletedAt: null,
  updatedAt: '2026-01-01T00:00:00.000Z',
  createdAt: '2026-01-01T00:00:00.000Z',
  features: [],
}

function mutationState(error: Error | null) {
  return {
    error,
    isError: error !== null,
    isPending: false,
    reset: vi.fn(),
    mutate: vi.fn(),
  }
}

describe('Norwegian UI text', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.useUpdateUserRole.mockReturnValue(mutationState(null))
    mocks.useDeleteRoom.mockReturnValue(mutationState(null))
    mocks.useSaveRoom.mockReturnValue(mutationState(null))
    mocks.useDeleteSeat.mockReturnValue(mutationState(null))
    mocks.useSaveSeat.mockReturnValue(mutationState(null))
    mocks.useFeatures.mockReturnValue({
      isPending: false,
      isError: false,
      isSuccess: true,
      data: [],
    })
  })

  it('directs technical issues to Drift in the FAQ', () => {
    render(<FaqPage />)

    expect(screen.getByText('Ta kontakt med Drift')).toBeInTheDocument()
  })

  it('explains how to find seats with a PC in the FAQ', () => {
    render(<FaqPage />)

    expect(
      screen.getByText('Ja, de ledige plassene markert med en type PC eller nettleser har PC.'),
    ).toBeInTheDocument()
  })

  it('uses Norwegian accessible defaults and action labels', () => {
    const { rerender } = render(<Spinner />)
    expect(screen.getByRole('status')).toHaveTextContent('Laster')

    rerender(<FormActions isDirty isSaving onCancel={vi.fn()} />)
    expect(screen.getByRole('button', { name: 'Lagrer…' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Avbryt' })).toBeInTheDocument()

    rerender(<FormActions isDirty onCancel={vi.fn()} />)
    expect(screen.getByRole('button', { name: 'Lagre' })).toBeInTheDocument()
  })

  it.each([
    ['available', 'Ledig'],
    ['selected', 'Valgt'],
    ['booked', 'Opptatt'],
    ['unavailable', 'Utilgjengelig'],
  ] as const satisfies readonly (readonly [TileCardState, string])[])(
    'labels a %s seat in Norwegian',
    (state, label) => {
      render(<TileCard seat={seat} state={state} onSelect={vi.fn()} />)
      expect(screen.getByRole('button')).toHaveAttribute('aria-label', `Plass A1, ${label}`)
    },
  )

  it('translates role update errors instead of showing the backend message', () => {
    mocks.useUpdateUserRole.mockReturnValue(mutationState(new HttpError('Insufficient role', 403)))

    render(<ChangeRoleModal change={{ user, role: 'ADMIN' }} onClose={vi.fn()} />)

    expect(screen.getByText('Du har ikke tilgang til å endre brukerroller.')).toBeInTheDocument()
    expect(screen.queryByText('Insufficient role')).not.toBeInTheDocument()
  })

  it('translates room deletion errors instead of showing the backend message', () => {
    mocks.useDeleteRoom.mockReturnValue(mutationState(new HttpError('Room not found', 404)))

    render(<DeleteRoomModal room={room} onClose={vi.fn()} />)

    expect(
      screen.getByText('Rommet finnes ikke lenger. Oppdater siden og prøv igjen.'),
    ).toBeInTheDocument()
    expect(screen.queryByText('Room not found')).not.toBeInTheDocument()
  })

  it('translates seat deletion errors instead of showing the backend message', () => {
    mocks.useDeleteSeat.mockReturnValue(
      mutationState(new HttpError('Seat is already booked for that period', 500)),
    )

    render(<DeleteSeatModal seat={{ seat, roomId: room.id }} onClose={vi.fn()} />)

    expect(screen.getByText('Kunne ikke slette plassen. Prøv igjen.')).toBeInTheDocument()
    expect(screen.queryByText('Seat is already booked for that period')).not.toBeInTheDocument()
  })

  it('uses a Norwegian fallback for seat form errors', () => {
    mocks.useSaveSeat.mockReturnValue(mutationState(new HttpError('Internal server error', 500)))

    render(<SeatFormModal mode={{ type: 'create', roomId: room.id }} onClose={vi.fn()} />)

    expect(screen.getByText('Kunne ikke lagre plassen. Prøv igjen.')).toBeInTheDocument()
    expect(screen.queryByText('Internal server error')).not.toBeInTheDocument()
  })

  it('translates unmapped room form errors instead of showing the backend message', () => {
    mocks.useSaveRoom.mockReturnValue(mutationState(new HttpError('Insufficient role', 403)))

    render(<RoomFormModal mode={{ type: 'create' }} onClose={vi.fn()} />)

    expect(screen.getByText('Du har ikke tilgang til å lagre rom.')).toBeInTheDocument()
    expect(screen.queryByText('Insufficient role')).not.toBeInTheDocument()
  })
})
