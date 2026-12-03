import type { UserDto, UserRole } from '../../../../contracts/user'
import { Button } from '../../components/Button'
import { Modal } from '../../components/Modal'
import { Notice } from '../../components/Notice'
import { getErrorStatus } from '../../utils/errorStatus'
import { ROLE_LABELS } from './roleLabels'
import { useUpdateUserRole } from './useUsers'

export interface PendingRoleChange {
  user: UserDto
  role: UserRole
}

export interface ChangeRoleModalProps {
  change: PendingRoleChange | null
  onClose: () => void
}

function getNorwegianRoleError(error: unknown): string {
  const status = getErrorStatus(error)

  if (status === 401) return 'Økten er utløpt. Logg inn på nytt.'
  if (status === 403) return 'Du har ikke tilgang til å endre brukerroller.'
  if (status === 404) return 'Brukeren finnes ikke lenger. Oppdater siden og prøv igjen.'
  if (status === 400) return 'Ugyldig rolle. Oppdater siden og prøv igjen.'
  if (status === 429) return 'For mange forespørsler. Prøv igjen senere.'

  return 'Kunne ikke oppdatere brukerrollen. Prøv igjen.'
}

export function ChangeRoleModal({ change, onClose }: ChangeRoleModalProps) {
  const updateRoleMutation = useUpdateUserRole()

  function handleClose() {
    updateRoleMutation.reset()
    onClose()
  }

  function handleConfirm() {
    if (!change) return
    updateRoleMutation.mutate({ id: change.user.id, role: change.role }, { onSuccess: handleClose })
  }

  return (
    <Modal
      open={change !== null}
      title="Endre rolle?"
      onClose={handleClose}
      footer={
        <>
          <Button disabled={updateRoleMutation.isPending} onClick={handleConfirm}>
            {updateRoleMutation.isPending ? 'Lagrer…' : 'Endre rolle'}
          </Button>
          <Button variant="outline" disabled={updateRoleMutation.isPending} onClick={handleClose}>
            Avbryt
          </Button>
        </>
      }
    >
      {change && (
        <p>
          Er du sikker på at du vil endre rollen til <strong>{change.user.name}</strong> fra{' '}
          <strong>{ROLE_LABELS[change.user.role]}</strong> til{' '}
          <strong>{ROLE_LABELS[change.role]}</strong>?
        </p>
      )}
      {updateRoleMutation.isError && (
        <Notice
          variant="danger"
          title="Kunne ikke endre rolle"
          description={getNorwegianRoleError(updateRoleMutation.error)}
        />
      )}
    </Modal>
  )
}
