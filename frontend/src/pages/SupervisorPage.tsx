import { useState } from 'react'
import type { UserDto } from '../../../contracts/user'
import { Notice } from '../components/Notice'
import { PageHeader } from '../components/PageHeader'
import { CandidateOverview } from '../features/supervisor/CandidateOverview'
import { filterUsers } from '../features/users/filterUsers'
import { UserSearchbar } from '../features/users/UserSearchbar'
import { useCandidates } from '../features/users/useUsers'
import styles from './SupervisorPage.module.css'

export default function SupervisorPage() {
  const [searchTerm, setSearchTerm] = useState('')
  const [candidate, setCandidate] = useState<UserDto | null>(null)
  const candidates = useCandidates()

  const clearCandidate = () => {
    setSearchTerm('')
    setCandidate(null)
  }

  return (
    <>
      <PageHeader title="Veileder" />

      <div className={styles.search}>
        {candidates.isError && (
          <Notice
            variant="danger"
            title="Kunne ikke hente kandidater"
            description="Prøv igjen senere."
          />
        )}

        <UserSearchbar
          suggestions={filterUsers(candidates.data ?? [], searchTerm)}
          searchTerm={searchTerm}
          onSearchTermChange={(value) => {
            setSearchTerm(value)
            setCandidate(null)
          }}
          onSelect={setCandidate}
          label="Søk kandidat"
          placeholder={candidates.isPending ? 'Henter kandidater …' : 'Navn eller e-postadresse'}
          emptyMessage="Ingen kandidater samsvarer med søket."
          disabled={candidates.isPending || candidates.isError}
        />
      </div>

      {candidate ? (
        <CandidateOverview
          key={candidate.id}
          candidate={candidate}
          onChangeCandidate={clearCandidate}
        />
      ) : (
        <Notice
          className={styles.hint}
          title="Ingen kandidat valgt"
          description="Søk etter en kandidat for å se statistikk og reservasjoner."
        />
      )}
    </>
  )
}
