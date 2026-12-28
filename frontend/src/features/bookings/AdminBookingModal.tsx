import { useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  hasPeriodEnded,
  periodsOverlap,
  TIME_PERIODS,
  type TimePeriod,
} from '../../../../contracts/booking'
import type { UserDto } from '../../../../contracts/user'
import { Button } from '../../components/Button'
import { Modal } from '../../components/Modal'
import { Notice } from '../../components/Notice'
import { Select } from '../../components/Select'
import { TextField } from '../../components/TextField'
import { TimeSlotPicker } from '../../components/TimeSlotPicker'
import { useCreateBookingForUser } from './useCreateBookingForUser'
import { useRoomBookings } from './useRoomBookings'
import { useRoomSeats } from '../seats/useRoomSeats'
import { PERIOD_LABELS } from './bookingLabels'
import { useRooms } from '../rooms/useRooms'
import { filterUsers } from '../users/filterUsers'
import { UserSearchbar } from '../users/UserSearchbar'
import { useCandidates } from '../users/useUsers'
import { getLastBookableDate, getOfficeDateTime, getTodayIsoDate } from '../../utils/isoDate'
import styles from './AdminBookingModal.module.css'

export interface AdminBookingModalProps {
  open: boolean
  selectedCandidateId?: string
  onClose: () => void
  onSuccess: (candidate: UserDto) => void
}

export function AdminBookingModal({
  open,
  selectedCandidateId,
  onClose,
  onSuccess,
}: AdminBookingModalProps) {
  const today = getTodayIsoDate()
  const officeNow = getOfficeDateTime()
  const [candidateId, setCandidateId] = useState(selectedCandidateId ?? '')
  const [candidateSearch, setCandidateSearch] = useState('')
  const [roomId, setRoomId] = useState('')
  const [seatId, setSeatId] = useState('')
  const [date, setDate] = useState(today)
  const [timePeriod, setTimePeriod] = useState<TimePeriod | null>(null)

  const rooms = useRooms()
  const candidates = useCandidates(open)
  const selectedRoomId = roomId ? Number(roomId) : undefined
  const seats = useRoomSeats(selectedRoomId)
  const roomBookings = useRoomBookings(selectedRoomId, date)
  const createBooking = useCreateBookingForUser(selectedRoomId, date)
  const resetBooking = createBooking.reset

  useEffect(() => {
    if (!open) return
    setCandidateId(selectedCandidateId ?? '')
    setCandidateSearch('')
    setRoomId('')
    setSeatId('')
    setDate(getTodayIsoDate())
    setTimePeriod(null)
    resetBooking()
  }, [open, selectedCandidateId, resetBooking])

  useEffect(() => {
    if (!open || roomId) return
    const firstRoom = rooms.data?.[0]
    if (firstRoom) {
      setRoomId(String(firstRoom.id))
      setSeatId('')
      setTimePeriod(null)
    }
  }, [open, roomId, rooms.data])

  const selectedSeatId = seatId ? Number(seatId) : undefined
  const isPeriodEnded = (period: TimePeriod) => hasPeriodEnded(date, officeNow, period)
  const bookablePeriods = useMemo(
    () => TIME_PERIODS.filter((period) => !hasPeriodEnded(date, officeNow, period)),
    [date, officeNow.date, officeNow.time],
  )
  const selectedTimePeriod = timePeriod !== null && !isPeriodEnded(timePeriod) ? timePeriod : null
  const activeBookings = useMemo(
    () => (roomBookings.data ?? []).filter((booking) => booking.status === 'ACTIVE'),
    [roomBookings.data],
  )
  const availablePeriods = useMemo(() => {
    if (selectedSeatId === undefined) return []
    return bookablePeriods.filter(
      (period) =>
        !activeBookings.some(
          (booking) =>
            booking.seatId === selectedSeatId && periodsOverlap(booking.timePeriod, period),
        ),
    )
  }, [activeBookings, bookablePeriods, selectedSeatId])

  const availableSeats = useMemo(() => {
    return (seats.data ?? []).filter((seat) => {
      const seatBookings = activeBookings.filter((booking) => booking.seatId === seat.id)
      return selectedTimePeriod
        ? !seatBookings.some((booking) => periodsOverlap(booking.timePeriod, selectedTimePeriod))
        : bookablePeriods.some(
            (period) => !seatBookings.some((booking) => periodsOverlap(booking.timePeriod, period)),
          )
    })
  }, [activeBookings, bookablePeriods, seats.data, selectedTimePeriod])
  const sortedSeats = [...(seats.data ?? [])].sort((a, b) =>
    a.seatNumber.localeCompare(b.seatNumber, undefined, { numeric: true }),
  )
  const availableSeatIds = new Set(availableSeats.map((seat) => seat.id))

  const selectedCandidate = candidates.data?.find((item) => String(item.id) === candidateId)

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!selectedCandidate || !selectedSeatId || !timePeriod) return

    createBooking.mutate(
      {
        userId: selectedCandidate.id,
        booking: { seatId: selectedSeatId, bookingDate: date, timePeriod },
      },
      { onSuccess: () => onSuccess(selectedCandidate) },
    )
  }

  const selectedRoom = rooms.data?.find((room) => String(room.id) === roomId)
  const isPending = candidates.isPending || rooms.isPending || createBooking.isPending
  const canSubmit =
    Boolean(
      candidateId &&
      selectedRoomId &&
      selectedSeatId &&
      timePeriod &&
      availablePeriods.includes(timePeriod),
    ) &&
    !isPending &&
    !seats.isError &&
    !roomBookings.isError

  return (
    <Modal
      open={open}
      title="Opprett reservasjon for kandidat"
      onClose={() => {
        if (!createBooking.isPending) onClose()
      }}
      className={styles.modal}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={createBooking.isPending}>
            Avbryt
          </Button>
          <Button type="submit" form="admin-booking-form" disabled={!canSubmit}>
            {createBooking.isPending ? 'Oppretter …' : 'Opprett reservasjon'}
          </Button>
        </>
      }
    >
      <form id="admin-booking-form" className={styles.form} onSubmit={handleSubmit}>
        {candidates.isError && (
          <Notice
            variant="danger"
            title="Kunne ikke hente kandidater"
            description="Prøv igjen senere."
          />
        )}
        {rooms.isError && (
          <Notice variant="danger" title="Kunne ikke hente rom" description="Prøv igjen senere." />
        )}
        {seats.isError && (
          <Notice
            variant="danger"
            title="Kunne ikke hente plasser"
            description="Prøv igjen senere."
          />
        )}
        {roomBookings.isError && (
          <Notice
            variant="danger"
            title="Kunne ikke kontrollere tilgjengelighet"
            description="Prøv igjen senere."
          />
        )}
        {createBooking.isError && (
          <Notice
            variant="danger"
            title="Reservasjonen kunne ikke opprettes"
            description="Kontroller at plassen fortsatt er ledig, og prøv igjen."
          />
        )}

        {selectedCandidateId === undefined && (
          <UserSearchbar
            suggestions={filterUsers(candidates.data ?? [], candidateSearch)}
            searchTerm={candidateSearch}
            onSearchTermChange={(value) => {
              setCandidateSearch(value)
              setCandidateId('')
            }}
            onSelect={(candidate) => setCandidateId(String(candidate.id))}
            label="Søk kandidat"
            placeholder={candidates.isPending ? 'Henter kandidater …' : 'Navn eller e-postadresse'}
            helperText={
              selectedCandidate
                ? `Valgt: ${selectedCandidate.name} (${selectedCandidate.email})`
                : undefined
            }
            emptyMessage="Ingen kandidater samsvarer med søket."
            disabled={candidates.isPending || candidates.isError}
          />
        )}

        <Select
          label="Rom"
          options={(rooms.data ?? []).map((room) => ({
            label: room.name,
            value: String(room.id),
          }))}
          value={roomId || null}
          placeholder="Velg rom"
          disabled={rooms.isPending || rooms.isError}
          onChange={(value) => {
            setRoomId(value)
            setSeatId('')
            setTimePeriod(null)
          }}
        />

        <TextField
          label="Dato"
          type="date"
          value={date}
          min={today}
          max={selectedRoom ? getLastBookableDate(today, selectedRoom.maxDaysAhead) : undefined}
          disabled={!selectedRoom}
          required
          onChange={(event) => {
            setDate(event.target.value)
            setSeatId('')
            setTimePeriod(null)
          }}
        />

        <Select
          label="Plass"
          options={sortedSeats.map((seat) => {
            const seatBookings = activeBookings.filter((booking) => booking.seatId === seat.id)
            const hasAllDayBooking = seatBookings.some(
              (booking) => booking.timePeriod === 'ALL_DAY',
            )
            const takenPeriods = hasAllDayBooking
              ? (['ALL_DAY'] as const)
              : [...new Set(seatBookings.map((booking) => booking.timePeriod))]
            const status = takenPeriods.length
              ? ` (Opptatt ${takenPeriods.map((period) => PERIOD_LABELS[period].toLowerCase()).join(', ')})`
              : ' (Ledig)'

            return {
              label: `Plass ${seat.seatNumber}${status}`,
              value: String(seat.id),
              disabled: !availableSeatIds.has(seat.id),
            }
          })}
          value={seatId || null}
          placeholder={
            !selectedRoomId
              ? 'Velg rom først'
              : seats.isPending || roomBookings.isPending
                ? 'Kontrollerer tilgjengelighet …'
                : availableSeats.length
                  ? 'Velg plass'
                  : 'Ingen ledige plasser'
          }
          disabled={
            !selectedRoomId ||
            seats.isPending ||
            seats.isError ||
            roomBookings.isPending ||
            roomBookings.isError
          }
          onChange={(value) => {
            setSeatId(value)
            setTimePeriod(null)
          }}
        />

        <TimeSlotPicker
          value={
            selectedTimePeriod && availablePeriods.includes(selectedTimePeriod)
              ? selectedTimePeriod
              : null
          }
          availablePeriods={availablePeriods}
          unavailableReason={(period) =>
            isPeriodEnded(period) ? 'Tidsrommet er passert' : undefined
          }
          disabled={!selectedSeatId || roomBookings.isPending || roomBookings.isError}
          onChange={setTimePeriod}
        />
      </form>
    </Modal>
  )
}
