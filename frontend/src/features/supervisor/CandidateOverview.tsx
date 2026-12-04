import { useState } from 'react'
import type { MyBookingDto } from '../../../../contracts/booking'
import type { UserDto } from '../../../../contracts/user'
import { Button } from '../../components/Button'
import { Card } from '../../components/Card'
import { Modal } from '../../components/Modal'
import { Notice } from '../../components/Notice'
import { PaginationControls } from '../../components/PaginationControls'
import { Spinner } from '../../components/Spinner'
import { UserIdentity } from '../../components/UserIdentity'
import { AdminBookingModal } from '../bookings/AdminBookingModal'
import { BookingStats } from '../bookings/BookingStats'
import { CANCEL_ERROR_MESSAGE } from '../bookings/bookingLabels'
import { MyBookingList } from '../bookings/MyBookingList'
import { useCancelBooking } from '../bookings/useCancelBooking'
import { useCandidateBookings } from '../bookings/useCandidateBookings'
import { useCandidateBookingStats } from '../bookings/useCandidateBookingStats'
import { formatShortDate, getTodayIsoDate } from '../../utils/isoDate'
import styles from './CandidateOverview.module.css'

export interface CandidateOverviewProps {
  candidate: UserDto
  onChangeCandidate: () => void
}

export function CandidateOverview({ candidate, onChangeCandidate }: CandidateOverviewProps) {
  const [page, setPage] = useState(1)
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false)
  const [bookingSuccess, setBookingSuccess] = useState(false)
  const [bookingToCancel, setBookingToCancel] = useState<MyBookingDto | null>(null)
  const today = getTodayIsoDate()
  const statsQuery = useCandidateBookingStats(candidate.id)
  const bookingsQuery = useCandidateBookings(candidate.id, page)
  const cancelBooking = useCancelBooking()
  const bookings = bookingsQuery.data?.items ?? []
  const todayBookings = bookings.filter((booking) => booking.bookingDate === today)
  const otherBookings = bookings.filter((booking) => booking.bookingDate !== today)

  const listProps = {
    today,
    cancelDisabled: cancelBooking.isPending,
    onCancel: (booking: MyBookingDto) => {
      cancelBooking.reset()
      setBookingToCancel(booking)
    },
  }

  const closeCancelModal = () => setBookingToCancel(null)

  const confirmCancellation = () => {
    if (!bookingToCancel) return
    cancelBooking.mutate([bookingToCancel.id], { onSuccess: closeCancelModal })
  }

  return (
    <>
      <Card variant="muted" className={styles.identity}>
        <UserIdentity
          name={candidate.name}
          subtitle={candidate.email}
          avatarSrc={candidate.avatarPath ?? undefined}
          size="lg"
        />
        <div className={styles.actions}>
          <Button
            onClick={() => {
              setBookingSuccess(false)
              setIsBookingModalOpen(true)
            }}
          >
            Book plass
          </Button>
          <Button variant="outline" onClick={onChangeCandidate}>
            Bytt kandidat
          </Button>
        </div>
      </Card>

      {bookingSuccess && (
        <Notice
          className={styles.notice}
          variant="success"
          title="Reservasjon opprettet"
          description={`Reservasjonen for ${candidate.name} er opprettet.`}
          onClose={() => setBookingSuccess(false)}
        />
      )}

      <BookingStats statsQuery={statsQuery} />

      {bookingsQuery.isPending && <Spinner label="Laster reservasjoner" />}

      {bookingsQuery.isError && (
        <Notice
          variant="danger"
          title="Kunne ikke hente reservasjoner"
          description="Prøv igjen senere."
        />
      )}

      {bookingsQuery.isSuccess && bookings.length === 0 && (
        <Notice
          title="Ingen reservasjoner"
          description={`${candidate.name} har ingen reservasjoner.`}
        />
      )}

      {bookingsQuery.isSuccess && bookings.length > 0 && (
        <>
          <MyBookingList title="I dag" bookings={todayBookings} {...listProps} />
          <MyBookingList title="Andre reservasjoner" bookings={otherBookings} {...listProps} />
          <PaginationControls
            page={page}
            pageSize={bookingsQuery.data.pageSize}
            total={bookingsQuery.data.total}
            onPageChange={setPage}
          />
        </>
      )}

      <AdminBookingModal
        open={isBookingModalOpen}
        selectedCandidateId={String(candidate.id)}
        onClose={() => setIsBookingModalOpen(false)}
        onSuccess={() => {
          setIsBookingModalOpen(false)
          setBookingSuccess(true)
        }}
      />

      <Modal
        open={bookingToCancel !== null}
        title="Avbestill reservasjon"
        onClose={() => {
          if (!cancelBooking.isPending) closeCancelModal()
        }}
        footer={
          <>
            <Button variant="outline" onClick={closeCancelModal} disabled={cancelBooking.isPending}>
              Behold reservasjon
            </Button>
            <Button
              variant="danger"
              onClick={confirmCancellation}
              disabled={cancelBooking.isPending}
            >
              Avbestill
            </Button>
          </>
        }
      >
        {bookingToCancel && (
          <p>
            Vil du avbestille reservasjonen til {candidate.name} den{' '}
            {formatShortDate(bookingToCancel.bookingDate)}?
          </p>
        )}
        {cancelBooking.isError && (
          <Notice variant="danger" title="Avbestilling feilet" description={CANCEL_ERROR_MESSAGE} />
        )}
      </Modal>
    </>
  )
}
