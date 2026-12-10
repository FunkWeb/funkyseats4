import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router'
import type { MyBookingDto } from '../../contracts/booking'
import type { UserDto } from '../../contracts/user'
import SupervisorPage from '../src/pages/SupervisorPage'

const mocks = vi.hoisted(() => ({
  useCandidates: vi.fn(),
  useCandidateBookings: vi.fn(),
  useCandidateBookingStats: vi.fn(),
  cancelBooking: vi.fn(),
  bookingModal: vi.fn(),
}))

vi.mock('../src/features/users/useUsers', () => ({ useCandidates: mocks.useCandidates }))
vi.mock('../src/features/bookings/useCandidateBookings', () => ({
  useCandidateBookings: mocks.useCandidateBookings,
}))
vi.mock('../src/features/bookings/useCandidateBookingStats', () => ({
  useCandidateBookingStats: mocks.useCandidateBookingStats,
}))
vi.mock('../src/features/bookings/useCancelBooking', () => ({
  useCancelBooking: () => ({
    mutate: mocks.cancelBooking,
    reset: vi.fn(),
    isPending: false,
    isError: false,
  }),
}))
vi.mock('../src/features/bookings/AdminBookingModal', () => ({
  AdminBookingModal: (props: { open: boolean; selectedCandidateId?: string }) => {
    mocks.bookingModal(props)
    return props.open ? <div role="dialog" aria-label="Opprett reservasjon for kandidat" /> : null
  },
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
        {children}
        {footer}
      </section>
    ) : null,
}))

const makeCandidate = (id: number, name: string): UserDto => ({
  id,
  name,
  email: `${name.split(' ')[0].toLowerCase()}@example.com`,
  avatarPath: null,
  role: 'CANDIDATE',
  lastLoginAt: null,
  updatedAt: '2026-01-01T00:00:00.000Z',
  createdAt: '2026-01-01T00:00:00.000Z',
})

const ada = makeCandidate(7, 'Ada Candidate')
const bo = makeCandidate(8, 'Bo Candidate')

const booking: MyBookingDto = {
  id: 41,
  userId: ada.id,
  seatId: 12,
  status: 'ACTIVE',
  bookingDate: '2099-05-01',
  timePeriod: 'ALL_DAY',
  roomName: 'Quiet room',
  roomSlug: 'quiet-room',
  seatNumber: 'A1',
}

const renderPage = () =>
  render(
    <MemoryRouter>
      <SupervisorPage />
    </MemoryRouter>,
  )

const selectCandidate = async (user: ReturnType<typeof userEvent.setup>, name: string) => {
  await user.type(screen.getByRole('combobox', { name: 'Søk kandidat' }), name)
  await user.click(screen.getByRole('option', { name: new RegExp(name) }))
}

describe('SupervisorPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.useCandidates.mockReturnValue({ data: [ada, bo], isPending: false, isError: false })
    mocks.useCandidateBookingStats.mockReturnValue({ isPending: true, isError: false })
    mocks.useCandidateBookings.mockImplementation((userId: number) => ({
      isPending: false,
      isError: false,
      isSuccess: true,
      data: {
        page: 1,
        pageSize: 20,
        total: userId === ada.id ? 1 : 0,
        items: userId === ada.id ? [booking] : [],
      },
    }))
  })

  it('asks for a candidate before one is selected', () => {
    renderPage()

    expect(screen.getByText('Ingen kandidat valgt')).toBeInTheDocument()
    expect(mocks.useCandidateBookings).not.toHaveBeenCalled()
  })

  it("shows the selected candidate's bookings and stats", async () => {
    const user = userEvent.setup()
    renderPage()

    await selectCandidate(user, 'Ada')

    expect(screen.getByText(ada.email)).toBeInTheDocument()
    expect(screen.getByText('Quiet room')).toBeInTheDocument()
    expect(mocks.useCandidateBookings).toHaveBeenCalledWith(ada.id, 1)
    expect(mocks.useCandidateBookingStats).toHaveBeenCalledWith(ada.id)
  })

  it('cancels a booking for the candidate after confirming', async () => {
    const user = userEvent.setup()
    renderPage()

    await selectCandidate(user, 'Ada')
    await user.click(screen.getByRole('button', { name: 'Avbestill' }))
    const dialog = screen.getByRole('dialog', { name: 'Avbestill reservasjon' })
    expect(dialog).toHaveTextContent('Vil du avbestille reservasjonen til Ada Candidate')
    await user.click(screen.getAllByRole('button', { name: 'Avbestill' }).at(-1)!)

    expect(mocks.cancelBooking).toHaveBeenCalledWith(
      [booking.id],
      expect.objectContaining({ onSuccess: expect.any(Function) }),
    )
  })

  it('opens the booking modal with the candidate already selected', async () => {
    const user = userEvent.setup()
    renderPage()

    await selectCandidate(user, 'Ada')
    await user.click(screen.getByRole('button', { name: 'Book plass' }))

    expect(
      screen.getByRole('dialog', { name: 'Opprett reservasjon for kandidat' }),
    ).toBeInTheDocument()
    expect(mocks.bookingModal).toHaveBeenLastCalledWith(
      expect.objectContaining({ open: true, selectedCandidateId: String(ada.id) }),
    )
  })

  it('clears the selection when changing candidate', async () => {
    const user = userEvent.setup()
    renderPage()

    await selectCandidate(user, 'Ada')
    await user.click(screen.getByRole('button', { name: 'Bytt kandidat' }))

    expect(screen.getByText('Ingen kandidat valgt')).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'Søk kandidat' })).toHaveValue('')
  })

  it('shows an empty state for a candidate without bookings', async () => {
    const user = userEvent.setup()
    renderPage()

    await selectCandidate(user, 'Bo')

    expect(screen.getByText('Bo Candidate har ingen reservasjoner.')).toBeInTheDocument()
  })
})
