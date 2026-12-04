import type {
  AdminBookingDto,
  BookingDto,
  BookingStatsDto,
  BookingFilters,
  MyBookingDto,
  NewBooking,
  RoomBookingDto,
} from '../../../contracts/booking'
import type { PaginatedResponse } from '../../../contracts/pagination'
import { fetchAllPages } from './fetchAllPages'
import { get, post } from './httpClient'

export function getMyBookingStats(): Promise<BookingStatsDto> {
  return get<BookingStatsDto>('/bookings/me/stats')
}

export function getMyBookings(page: number): Promise<PaginatedResponse<MyBookingDto>> {
  return get<PaginatedResponse<MyBookingDto>>(`/bookings/me?page=${page}`)
}

export function getCandidateBookingStats(userId: number): Promise<BookingStatsDto> {
  return get<BookingStatsDto>(`/bookings/users/${userId}/stats`)
}

export function getCandidateBookings(
  userId: number,
  page: number,
): Promise<PaginatedResponse<MyBookingDto>> {
  return get<PaginatedResponse<MyBookingDto>>(`/bookings/users/${userId}?page=${page}`)
}

export function getAllBookings(
  filters: BookingFilters,
  page: number,
  pageSize?: number,
): Promise<PaginatedResponse<AdminBookingDto>> {
  const params = new URLSearchParams({ page: String(page) })
  if (pageSize !== undefined) params.set('pageSize', String(pageSize))
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined) params.set(key, String(value))
  }
  return get<PaginatedResponse<AdminBookingDto>>(`/bookings?${params}`)
}

export function getAllBookingsUnpaged(filters: BookingFilters = {}): Promise<AdminBookingDto[]> {
  return fetchAllPages((page, pageSize) => getAllBookings(filters, page, pageSize))
}

export function getRoomBookings(roomId: number, date: string): Promise<RoomBookingDto[]> {
  return get<RoomBookingDto[]>(`/rooms/${roomId}/bookings?date=${encodeURIComponent(date)}`)
}

export function createBooking(input: NewBooking): Promise<BookingDto> {
  return post<BookingDto>('/bookings', input)
}

export function createBookingForUser(userId: number, input: NewBooking): Promise<BookingDto> {
  return post<BookingDto>(`/bookings/for-user/${userId}`, input)
}

export function cancelBooking(id: number): Promise<void> {
  return post<void>(`/bookings/${id}/cancel`)
}
