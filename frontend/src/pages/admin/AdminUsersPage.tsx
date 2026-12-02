import { useState } from 'react'
import { USER_ROLES, type UserRole } from '../../../../contracts/user'
import { DataTable, type Column } from '../../components/DataTable'
import { Notice } from '../../components/Notice'
import { PageHeader } from '../../components/PageHeader'
import { SectionHeader } from '../../components/SectionHeader'
import { Select } from '../../components/Select'
import { UserIdentity } from '../../components/UserIdentity'
import { useAuth } from '../../features/auth/useAuth'
import { STATUS_LABELS } from '../../features/bookings/bookingLabels'
import { useAllBookingsUnpaged } from '../../features/bookings/useAllBookings'
import { ChangeRoleModal, type PendingRoleChange } from '../../features/users/ChangeRoleModal'
import { filterUsers } from '../../features/users/filterUsers'
import { ROLE_OPTIONS } from '../../features/users/roleLabels'
import {
  enrichUsersWithBookings,
  type EnrichedUser,
} from '../../features/users/enrichUsersWithBookings'
import { sortUsers, type UserSortCategory } from '../../features/users/sortUsers'
import { UserSearchbar } from '../../features/users/UserSearchbar'
import { useUsers } from '../../features/users/useUsers'
import styles from './AdminUsersPage.module.css'

const ROLE_FILTER_OPTIONS = [{ label: 'Alle kategorier', value: '' }, ...ROLE_OPTIONS]

const SORT_OPTIONS: { label: string; value: UserSortCategory }[] = [
  { label: 'Ingen sortering', value: '' },
  { label: 'Sist innlogget', value: 'logged-in' },
  { label: 'Rolle', value: 'role' },
  { label: 'Plass', value: 'seat' },
  { label: 'Rom', value: 'room' },
  { label: 'Status', value: 'status' },
]

function formatLastLogin(lastLoginAt: string | null): string {
  if (!lastLoginAt) {
    return '—'
  }
  return new Date(lastLoginAt).toLocaleDateString('nb-NO', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth()
  const { data, isPending, isError } = useUsers()
  const bookingsQuery = useAllBookingsUnpaged()
  const [pendingChange, setPendingChange] = useState<PendingRoleChange | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [category, setCategory] = useState<UserRole | ''>('')
  const [sortBy, setSortBy] = useState<UserSortCategory>('')
  const users = data ?? []
  const filteredUsers = filterUsers(users, searchTerm, category)

  const enrichedUsers = enrichUsersWithBookings(filteredUsers, bookingsQuery.data ?? [])
  const sortedUsers = sortUsers(enrichedUsers, sortBy)

  const columns: Column<EnrichedUser>[] = [
    {
      key: 'user',
      header: 'Bruker',
      render: (row) => (
        <UserIdentity
          name={row.name}
          subtitle={row.email}
          avatarSrc={row.avatarPath ?? undefined}
        />
      ),
    },
    {
      key: 'role',
      header: 'Rolle',
      render: (row) => (
        <Select
          className={styles.roleSelect}
          label={`Rolle for ${row.name}`}
          options={ROLE_OPTIONS}
          value={row.role}
          disabled={currentUser?.id === row.id}
          onChange={(value) => {
            const nextRole = value as UserRole
            if (nextRole !== row.role) {
              setPendingChange({ user: row, role: nextRole })
            }
          }}
        />
      ),
    },
    {
      key: 'roomName',
      header: 'Rom',
      render: (row) => row.roomName ?? '—',
    },
    {
      key: 'seatNumber',
      header: 'Plass',
      render: (row) => row.seatNumber ?? '—',
    },
    {
      key: 'bookingStatus',
      header: 'Status',
      render: (row) => (row.bookingStatus ? STATUS_LABELS[row.bookingStatus] : '—'),
    },
    {
      key: 'lastLoginAt',
      header: 'Sist innlogget',
      render: (row) => formatLastLogin(row.lastLoginAt),
    },
  ]

  return (
    <>
      <PageHeader title="Administrasjon" />

      <section className={styles.section} aria-label="Brukere">
        <SectionHeader title="Brukere" />
        <div className={styles.filters}>
          <UserSearchbar
            suggestions={filteredUsers}
            searchTerm={searchTerm}
            onSearchTermChange={setSearchTerm}
          />
          <Select
            label="Kategori"
            options={ROLE_FILTER_OPTIONS}
            value={category}
            onChange={(value) => setCategory(USER_ROLES.find((role) => role === value) ?? '')}
          />
        </div>

        <div className={styles.controls}>
          <Select
            className={styles.sortSelect}
            label="Sorter etter"
            options={SORT_OPTIONS}
            value={sortBy}
            onChange={(value) => setSortBy(value as UserSortCategory)}
          />
        </div>

        {isError ? (
          <Notice
            variant="danger"
            title="Kunne ikke hente brukere"
            description="Prøv igjen senere."
          />
        ) : (
          <DataTable
            columns={columns}
            data={sortedUsers}
            getRowKey={(row) => String(row.id)}
            isLoading={isPending}
            emptyMessage="Ingen brukere funnet."
          />
        )}
      </section>

      <ChangeRoleModal change={pendingChange} onClose={() => setPendingChange(null)} />
    </>
  )
}
