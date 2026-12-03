import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { UserDto } from '../../contracts/user'
import AdminUsersPage from '../src/pages/admin/AdminUsersPage'

const mocks = vi.hoisted(() => ({
  useAuth: vi.fn(),
  useUsers: vi.fn(),
}))

vi.mock('../src/features/auth/useAuth', () => ({ useAuth: mocks.useAuth }))
vi.mock('../src/features/users/useUsers', () => ({ useUsers: mocks.useUsers }))
vi.mock('../src/features/bookings/useAllBookings', () => ({
  useAllBookingsUnpaged: () => ({ data: [] }),
}))
vi.mock('../src/features/users/ChangeRoleModal', () => ({ ChangeRoleModal: () => null }))

const users: UserDto[] = [
  {
    id: 1,
    name: 'Alice Example',
    email: 'alice@example.com',
    avatarPath: null,
    role: 'CANDIDATE',
    lastLoginAt: null,
    updatedAt: '2026-01-01T00:00:00.000Z',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 2,
    name: 'Bob Example',
    email: 'bob@example.com',
    avatarPath: null,
    role: 'SUPERVISOR',
    lastLoginAt: null,
    updatedAt: '2026-01-01T00:00:00.000Z',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
]

describe('admin user search', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.useAuth.mockReturnValue({ user: { id: 99 } })
    mocks.useUsers.mockReturnValue({ data: users, isPending: false, isError: false })
  })

  it('shows name suggestions when the search field is clicked and filters the table on selection', async () => {
    const user = userEvent.setup()
    render(<AdminUsersPage />)

    const search = screen.getByRole('combobox', { name: 'Søk etter navn' })
    await user.click(search)

    expect(screen.getByRole('listbox', { name: 'Navneforslag' })).toBeInTheDocument()
    await user.type(search, 'Alice')
    await user.keyboard('{ArrowDown}{Enter}')

    expect(search).toHaveValue('Alice Example')
    expect(screen.getByText('Alice Example')).toBeInTheDocument()
    expect(screen.queryByText('Bob Example')).not.toBeInTheDocument()
  })

  it('filters users by category', async () => {
    const user = userEvent.setup()
    render(<AdminUsersPage />)

    await user.selectOptions(screen.getByLabelText('Kategori'), 'SUPERVISOR')

    expect(screen.getByText('Bob Example')).toBeInTheDocument()
    expect(screen.queryByText('Alice Example')).not.toBeInTheDocument()
  })
})
