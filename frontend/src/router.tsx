import { Navigate, createBrowserRouter } from 'react-router'
import ProtectedRoute from './features/auth/ProtectedRoute'
import AppLayout from './layouts/AppLayout'
import LoginPage from './pages/LoginPage'
import NotFoundPage from './pages/NotFoundPage'
import ProfilePage from './pages/ProfilePage'
import RoomSelectionPage from './pages/RoomSelectionPage'
import SeatViewPage from './pages/SeatViewPage'
import SupervisorPage from './pages/SupervisorPage'
import AdminBookingsPage from './pages/admin/AdminBookingsPage'
import AdminFeaturesPage from './pages/admin/AdminFeaturesPage'
import AdminRoomsPage from './pages/admin/AdminRoomsPage'
import AdminSeatsPage from './pages/admin/AdminSeatsPage'
import AdminUsersPage from './pages/admin/AdminUsersPage'
import FaqPage from './pages/FaqPage'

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
          { path: 'faq', element: <FaqPage /> },
          { path: 'profile', element: <ProfilePage /> },
          {
            path: 'supervisor',
            element: <ProtectedRoute roles={['SUPERVISOR']} />,
            children: [{ index: true, element: <SupervisorPage /> }],
          },
          {
            path: 'admin',
            element: <ProtectedRoute roles={['ADMIN']} />,
            children: [
              { index: true, element: <Navigate to="rooms" replace /> },
              { path: 'rooms', element: <AdminRoomsPage /> },
              { path: 'seats', element: <AdminSeatsPage /> },
              { path: 'features', element: <AdminFeaturesPage /> },
              { path: 'users', element: <AdminUsersPage /> },
              { path: 'bookings', element: <AdminBookingsPage /> },
            ],
          },
        ],
      },
    ],
  },
  { path: '*', element: <NotFoundPage /> },
])
