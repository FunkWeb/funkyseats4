import type { RoomDto } from '../../../../contracts/room'
import { Button } from '../../components/Button'
import { Modal } from '../../components/Modal'
import { Notice } from '../../components/Notice'
import { getErrorStatus } from '../../utils/errorStatus'
import { useDeleteRoom } from './useRooms'

export interface DeleteRoomModalProps {
  room: RoomDto | null
  onClose: () => void
}

function getNorwegianDeleteError(error: unknown): string {
  const status = getErrorStatus(error)

  if (status === 401) return 'Økten er utløpt. Logg inn på nytt.'
  if (status === 403) return 'Du har ikke tilgang til å slette rom.'
  if (status === 404) return 'Rommet finnes ikke lenger. Oppdater siden og prøv igjen.'
  if (status === 429) return 'For mange forespørsler. Prøv igjen senere.'

  return 'Kunne ikke slette rommet. Prøv igjen.'
}

export function DeleteRoomModal({ room, onClose }: DeleteRoomModalProps) {
  const deleteMutation = useDeleteRoom()

  function handleClose() {
    deleteMutation.reset()
    onClose()
  }

  return (
    <Modal
      open={room !== null}
      title="Slett rom?"
      onClose={handleClose}
      footer={
        <>
          <Button
            variant="danger"
            disabled={deleteMutation.isPending}
            onClick={() => room && deleteMutation.mutate(room.id, { onSuccess: handleClose })}
          >
            {deleteMutation.isPending ? 'Sletter…' : 'Slett rom'}
          </Button>
          <Button variant="outline" disabled={deleteMutation.isPending} onClick={handleClose}>
            Avbryt
          </Button>
        </>
      }
    >
      <p>
        Er du sikker på at du vil slette rommet <strong>{room?.name}</strong>?
      </p>
      {deleteMutation.isError && (
        <Notice
          variant="danger"
          title="Det oppstod en feil"
          description={getNorwegianDeleteError(deleteMutation.error)}
        />
      )}
    </Modal>
  )
}
