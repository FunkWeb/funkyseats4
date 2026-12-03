import { Navigate, createBrowserRouter } from 'react-router'
import ProtectedRoute from './features/auth/ProtectedRoute'
import AppLayout from './layouts/AppLayout'
import LoginPage from './pages/LoginPage'
import NotFoundPage from './pages/NotFoundPage'
import ProfilePage from './pages/ProfilePage'
import RoomSelectionPage from './pages/RoomSelectionPage'
import SeatViewPage from './pages/SeatViewPage'
import AdminBookingsPage from './pages/admin/AdminBookingsPage'
import AdminFeaturesPage from './pages/admin/AdminFeaturesPage'
import AdminRoomsPage from './pages/admin/AdminRoomsPage'
import AdminSeatsPage from './pages/admin/AdminSeatsPage'
import AdminUsersPage from './pages/admin/AdminUsersPage'
import { BOOKING_MANAGER_ROLES } from '../../contracts/user'

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { index: true, element: <Navigate to="rooms" replace /> },
          { path: 'rooms', element: <RoomSelectionPage /> },
          { path: 'rooms/:slug', element: <SeatViewPage /> },
          { path: 'profile', element: <ProfilePage /> },
          {
            path: 'admin',
            children: [
              { index: true, element: <Navigate to="rooms" replace /> },
              {
                element: <ProtectedRoute roles={['ADMIN']} />,
                children: [
                  { path: 'rooms', element: <AdminRoomsPage /> },
                  { path: 'seats', element: <AdminSeatsPage /> },
                  { path: 'features', element: <AdminFeaturesPage /> },
                  { path: 'users', element: <AdminUsersPage /> },
                ],
              },
              {
                element: <ProtectedRoute roles={BOOKING_MANAGER_ROLES} />,
                children: [{ path: 'bookings', element: <AdminBookingsPage /> }],
              },
            ],
          },
        ],
      },
    ],
  },
  { path: '*', element: <NotFoundPage /> },
])
