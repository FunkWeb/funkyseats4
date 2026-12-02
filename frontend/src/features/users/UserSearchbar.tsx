import type { UserDto } from '../../../../contracts/user'
import { Searchbar, type SearchbarProps } from '../../components/Searchbar'
import { ROLE_LABELS } from './roleLabels'
import styles from './UserSearchbar.module.css'

type UserSearchbarProps = Omit<
  SearchbarProps<UserDto>,
  'getKey' | 'getLabel' | 'renderSuggestion' | 'label' | 'suggestionsLabel' | 'emptyMessage'
> &
  Partial<Pick<SearchbarProps<UserDto>, 'label' | 'suggestionsLabel' | 'emptyMessage'>>

const getUserKey = (user: UserDto) => user.id
const getUserName = (user: UserDto) => user.name

function UserSuggestion({ user }: { user: UserDto }) {
  return (
    <>
      <span>{user.name}</span>
      <small className={styles.details}>
        {user.email} · {ROLE_LABELS[user.role]}
      </small>
    </>
  )
}

export function UserSearchbar({
  label = 'Søk etter navn',
  placeholder = 'Skriv eller velg et navn',
  suggestionsLabel = 'Navneforslag',
  emptyMessage = 'Ingen brukere funnet.',
  ...props
}: UserSearchbarProps) {
  return (
    <Searchbar
      {...props}
      getKey={getUserKey}
      getLabel={getUserName}
      renderSuggestion={(user) => <UserSuggestion user={user} />}
      label={label}
      placeholder={placeholder}
      suggestionsLabel={suggestionsLabel}
      emptyMessage={emptyMessage}
    />
  )
}
