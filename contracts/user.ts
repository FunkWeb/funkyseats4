export const USER_ROLES = ['CANDIDATE', 'SUPERVISOR', 'ADMIN'] as const

export type UserRole = (typeof USER_ROLES)[number]

export const BOOKING_MANAGER_ROLES = ['ADMIN', 'SUPERVISOR'] as const satisfies readonly UserRole[]

export interface UserDto {
  id: number
  name: string
  email: string
  avatarPath: string | null
  role: UserRole
  lastLoginAt: string | null
  updatedAt: string
  createdAt: string
}

export interface UpdateUserRoleRequest {
  role: UserRole
}

export type BookingActor = Pick<UserDto, 'id' | 'role'>
