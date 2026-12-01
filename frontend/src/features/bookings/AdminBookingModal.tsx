import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { periodsOverlap, TIME_PERIODS, type TimePeriod } from '../../../../contracts/booking'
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
import { useRooms } from '../rooms/useRooms'
import { useCandidates } from '../users/useUsers'
import { getLastBookableDate, getTodayIsoDate } from '../../utils/isoDate'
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

  const selectedSeatId = seatId ? Number(seatId) : undefined
  const availablePeriods = useMemo(() => {
    if (selectedSeatId === undefined) return []
    const activeBookings = roomBookings.data ?? []
    return TIME_PERIODS.filter(
      (period) =>
        !activeBookings.some(
          (booking) =>
            booking.seatId === selectedSeatId && periodsOverlap(booking.timePeriod, period),
        ),
    )
  }, [roomBookings.data, selectedSeatId])

  const availableSeats = useMemo(
    () =>
      (seats.data ?? []).filter((seat) => {
        const seatBookings = (roomBookings.data ?? []).filter(
          (booking) => booking.seatId === seat.id,
        )
        return timePeriod
          ? !seatBookings.some((booking) => periodsOverlap(booking.timePeriod, timePeriod))
          : TIME_PERIODS.some(
              (period) =>
                !seatBookings.some((booking) => periodsOverlap(booking.timePeriod, period)),
            )
      }),
    [roomBookings.data, seats.data, timePeriod],
  )

  const filteredCandidates = (candidates.data ?? []).filter((candidate) => {
    const search = candidateSearch.trim().toLocaleLowerCase()
    return (
      !search ||
      candidate.name.toLocaleLowerCase().includes(search) ||
      candidate.email.toLocaleLowerCase().includes(search)
    )
  })

  const handleCandidateChange = (id: string) => {
    const candidate = candidates.data?.find((item) => String(item.id) === id)
    setCandidateId(id)
    setCandidateSearch(candidate?.name ?? '')
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const candidate = candidates.data?.find((item) => String(item.id) === candidateId)
    if (!candidate || !selectedSeatId || !timePeriod) return

    createBooking.mutate(
      {
        userId: candidate.id,
        booking: { seatId: selectedSeatId, bookingDate: date, timePeriod },
      },
      { onSuccess: () => onSuccess(candidate) },
    )
  }

  const selectedRoom = rooms.data?.find((room) => String(room.id) === roomId)
  const isPending = candidates.isPending || rooms.isPending || createBooking.isPending
  const canSubmit =
    Boolean(candidateId && selectedRoomId && selectedSeatId && timePeriod) &&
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

        <TextField
          label="Søk kandidat"
          type="search"
          value={candidateSearch}
          onChange={(event) => {
            setCandidateSearch(event.target.value)
            setCandidateId('')
          }}
          placeholder="Navn eller e-postadresse"
          disabled={candidates.isPending || candidates.isError}
        />
        <Select
          label="Kandidat"
          options={filteredCandidates.map((candidate) => ({
            label: `${candidate.name} (${candidate.email})`,
            value: String(candidate.id),
          }))}
          value={candidateId || null}
          placeholder={candidates.isPending ? 'Henter kandidater …' : 'Velg kandidat'}
          disabled={candidates.isPending || candidates.isError || filteredCandidates.length === 0}
          onChange={handleCandidateChange}
        />
        {candidates.isSuccess && filteredCandidates.length === 0 && (
          <p className={styles.helper}>Ingen kandidater samsvarer med søket.</p>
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
          options={availableSeats.map((seat) => ({
            label: `Plass ${seat.seatNumber}`,
            value: String(seat.id),
          }))}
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
            roomBookings.isError ||
            availableSeats.length === 0
          }
          onChange={(value) => {
            setSeatId(value)
            setTimePeriod(null)
          }}
        />

        <TimeSlotPicker
          value={timePeriod}
          availablePeriods={availablePeriods}
          disabled={!selectedSeatId || roomBookings.isPending || roomBookings.isError}
          onChange={setTimePeriod}
        />
      </form>
    </Modal>
  )
}
