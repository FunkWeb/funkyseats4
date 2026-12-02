import { useId, useMemo, useState, type KeyboardEvent } from 'react'
import { USER_ROLES, type UserDto, type UserRole } from '../../../contracts/user'
import { Select } from './Select'
import { TextField } from './TextField'
import { filterUsers } from '../features/users/filterUsers'
import { ROLE_LABELS, ROLE_OPTIONS } from '../features/users/roleLabels'
import styles from './Searchbar.module.css'

export interface SearchbarProps {
  users: UserDto[]
  searchTerm: string
  onSearchTermChange: (value: string) => void
  onSelect?: (user: UserDto) => void
  category?: UserRole | ''
  onCategoryChange?: (value: UserRole | '') => void
  label?: string
  placeholder?: string
  helperText?: string
  emptyMessage?: string
  disabled?: boolean
}

const MAX_SUGGESTIONS = 8

export function Searchbar({
  users,
  searchTerm,
  onSearchTermChange,
  onSelect,
  category = '',
  onCategoryChange,
  label = 'Søk etter navn',
  placeholder = 'Skriv eller velg et navn',
  helperText,
  emptyMessage = 'Ingen brukere funnet.',
  disabled = false,
}: SearchbarProps) {
  const listboxId = useId()
  const [isOpen, setIsOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const suggestions = useMemo(
    () => filterUsers(users, searchTerm, category).slice(0, MAX_SUGGESTIONS),
    [category, searchTerm, users],
  )

  const selectSuggestion = (user: UserDto) => {
    onSearchTermChange(user.name)
    onSelect?.(user)
    setActiveIndex(-1)
    setIsOpen(false)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setIsOpen(true)
      setActiveIndex((index) => Math.min(index + 1, suggestions.length - 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex((index) => Math.max(index - 1, 0))
    } else if (event.key === 'Enter' && isOpen && activeIndex >= 0) {
      event.preventDefault()
      const user = suggestions[activeIndex]
      if (user) selectSuggestion(user)
    } else if (event.key === 'Escape') {
      event.preventDefault()
      setIsOpen(false)
      setActiveIndex(-1)
    }
  }

  const handleCategoryChange = (value: string) => {
    onCategoryChange?.(USER_ROLES.find((role) => role === value) ?? '')
    setActiveIndex(-1)
    setIsOpen(false)
  }

  return (
    <div
      className={
        onCategoryChange ? `${styles.searchbar} ${styles.withCategory}` : styles.searchbar
      }
    >
      <div className={styles.search}>
        <TextField
          label={label}
          type="search"
          value={searchTerm}
          autoComplete="off"
          placeholder={placeholder}
          helperText={helperText}
          disabled={disabled}
          role="combobox"
          aria-haspopup="listbox"
          aria-autocomplete="list"
          aria-expanded={isOpen}
          aria-controls={isOpen ? listboxId : undefined}
          aria-activedescendant={
            isOpen && activeIndex >= 0 && suggestions[activeIndex]
              ? `${listboxId}-${suggestions[activeIndex].id}`
              : undefined
          }
          onFocus={() => setIsOpen(true)}
          onBlur={() => {
            setIsOpen(false)
            setActiveIndex(-1)
          }}
          onClick={() => setIsOpen(true)}
          onChange={(event) => {
            onSearchTermChange(event.target.value)
            setActiveIndex(-1)
            setIsOpen(true)
          }}
          onKeyDown={handleKeyDown}
        />
        {isOpen && !disabled && (
          <ul
            className={styles.suggestions}
            id={listboxId}
            role="listbox"
            aria-label="Navneforslag"
          >
            {suggestions.length > 0 ? (
              suggestions.map((user, index) => (
                <li
                  className={index === activeIndex ? styles.active : undefined}
                  id={`${listboxId}-${user.id}`}
                  key={user.id}
                  role="option"
                  aria-selected={index === activeIndex}
                  onMouseDown={(event) => event.preventDefault()}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => selectSuggestion(user)}
                >
                  <span>{user.name}</span>
                  <small>
                    {user.email} · {ROLE_LABELS[user.role]}
                  </small>
                </li>
              ))
            ) : (
              <li className={styles.empty} role="option" aria-disabled="true">
                {emptyMessage}
              </li>
            )}
          </ul>
        )}
      </div>

      {onCategoryChange && (
        <Select
          label="Kategori"
          options={[{ label: 'Alle kategorier', value: '' }, ...ROLE_OPTIONS]}
          value={category}
          disabled={disabled}
          onChange={handleCategoryChange}
        />
      )}
    </div>
  )
}
