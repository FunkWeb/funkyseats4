import type { SeatWithFeaturesDto } from '../../../../contracts/seat'
import { Button } from '../../components/Button'
import { Modal } from '../../components/Modal'
import { Notice } from '../../components/Notice'
import { Spinner } from '../../components/Spinner'
import { getErrorStatus } from '../../utils/errorStatus'
import { useFeatures } from '../features/useFeatures'
import { SeatForm } from './SeatForm'
import { useSaveSeat } from './useRoomSeats'

export type SeatFormMode =
  { type: 'create'; roomId: number } | { type: 'edit'; seat: SeatWithFeaturesDto; roomId: number }

export interface SeatFormModalProps {
  mode: SeatFormMode | null
  onClose: () => void
}

const formId = 'seat-form'

function getNorwegianSubmitError(error: unknown): string {
  const status = getErrorStatus(error)

  if (status === 400) return 'Ugyldige data. Kontroller feltene og prøv igjen.'
  if (status === 401) return 'Økten er utløpt. Logg inn på nytt.'
  if (status === 403) return 'Du har ikke tilgang til å lagre plasser.'
  if (status === 404)
    return 'Rommet eller en funksjon finnes ikke lenger. Oppdater siden og prøv igjen.'
  if (status === 409) return 'Plassnummeret er allerede i bruk. Velg et annet plassnummer.'
  if (status === 429) return 'For mange forespørsler. Prøv igjen senere.'

  return 'Kunne ikke lagre plassen. Prøv igjen.'
}

export function SeatFormModal({ mode, onClose }: SeatFormModalProps) {
  const seat = mode?.type === 'edit' ? mode.seat : undefined
  const featuresQuery = useFeatures()
  const saveMutation = useSaveSeat()

  function handleClose() {
    saveMutation.reset()
    onClose()
  }

  const isFeatureLoading = featuresQuery.isPending
  const hasFeatureError = featuresQuery.isError

  return (
    <Modal
      open={mode !== null}
      title={seat ? 'Rediger plass' : 'Legg til plass'}
      onClose={handleClose}
      footer={
        <>
          <Button
            type="submit"
            form={formId}
            disabled={saveMutation.isPending || isFeatureLoading || hasFeatureError}
          >
            {saveMutation.isPending ? 'Lagrer…' : 'Lagre'}
          </Button>
          <Button variant="outline" onClick={handleClose}>
            Avbryt
          </Button>
        </>
      }
    >
      {isFeatureLoading && <Spinner label="Laster funksjoner" />}
      {hasFeatureError && (
        <Notice
          variant="danger"
          title="Kunne ikke hente funksjoner"
          description="Prøv igjen senere."
        />
      )}
      {saveMutation.isError && (
        <Notice
          variant="danger"
          title={
            getErrorStatus(saveMutation.error) === 409
              ? 'Plassnummeret er allerede i bruk'
              : 'Det oppstod en feil'
          }
          description={getNorwegianSubmitError(saveMutation.error)}
        />
      )}
      {mode && featuresQuery.isSuccess && (
        <SeatForm
          key={seat?.id ?? 'new'}
          id={formId}
          seat={seat}
          features={featuresQuery.data}
          onSubmit={(values) =>
            saveMutation.mutate(
              { roomId: mode.roomId, seat, ...values },
              { onSuccess: handleClose },
            )
          }
        />
      )}
    </Modal>
  )
}
