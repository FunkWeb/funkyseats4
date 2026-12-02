import type { UserDto, UserRole } from '../../../../contracts/user'

export function filterUsers<T extends UserDto>(
  users: T[],
  searchTerm: string,
  category: UserRole | '' = '',
): T[] {
  const normalizedSearch = searchTerm.trim().toLocaleLowerCase()

  return users.filter(
    (user) =>
      (!category || user.role === category) &&
      (!normalizedSearch ||
        user.name.toLocaleLowerCase().includes(normalizedSearch) ||
        user.email.toLocaleLowerCase().includes(normalizedSearch)),
  )
}
