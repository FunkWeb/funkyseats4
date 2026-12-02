import { useId, useState, type KeyboardEvent, type ReactNode } from 'react'
import { TextField } from './TextField'
import styles from './Searchbar.module.css'

const DEFAULT_MAX_SUGGESTIONS = 8

export interface SearchbarProps<T> {
  suggestions: T[]
  searchTerm: string
  onSearchTermChange: (value: string) => void
  onSelect?: (item: T) => void
  getKey: (item: T) => string | number
  getLabel: (item: T) => string
  renderSuggestion?: (item: T) => ReactNode
  label: string
  suggestionsLabel: string
  emptyMessage: string
  placeholder?: string
  helperText?: string
  disabled?: boolean
  maxSuggestions?: number
}

export function Searchbar<T>({
  suggestions,
  searchTerm,
  onSearchTermChange,
  onSelect,
  getKey,
  getLabel,
  renderSuggestion = getLabel,
  label,
  suggestionsLabel,
  emptyMessage,
  placeholder,
  helperText,
  disabled = false,
  maxSuggestions = DEFAULT_MAX_SUGGESTIONS,
}: SearchbarProps<T>) {
  const listboxId = useId()
  const [isOpen, setIsOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const visibleSuggestions = suggestions.slice(0, maxSuggestions)
  const activeSuggestion = isOpen ? visibleSuggestions[activeIndex] : undefined
  const isListVisible = isOpen && !disabled
  const optionId = (item: T) => `${listboxId}-${getKey(item)}`

  const closeSuggestions = () => {
    setActiveIndex(-1)
    setIsOpen(false)
  }

  const selectSuggestion = (item: T) => {
    onSearchTermChange(getLabel(item))
    onSelect?.(item)
    closeSuggestions()
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setIsOpen(true)
      setActiveIndex((index) => Math.min(index + 1, visibleSuggestions.length - 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex((index) => Math.max(index - 1, 0))
    } else if (event.key === 'Enter' && activeSuggestion) {
      event.preventDefault()
      selectSuggestion(activeSuggestion)
    } else if (event.key === 'Escape') {
      event.preventDefault()
      closeSuggestions()
    }
  }

  return (
    <div className={styles.searchbar}>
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
        aria-expanded={isListVisible}
        aria-controls={isListVisible ? listboxId : undefined}
        aria-activedescendant={activeSuggestion ? optionId(activeSuggestion) : undefined}
        onFocus={() => setIsOpen(true)}
        onBlur={closeSuggestions}
        onClick={() => setIsOpen(true)}
        onChange={(event) => {
          onSearchTermChange(event.target.value)
          setActiveIndex(-1)
          setIsOpen(true)
        }}
        onKeyDown={handleKeyDown}
      />
      {isListVisible && (
        <ul
          className={styles.suggestions}
          id={listboxId}
          role="listbox"
          aria-label={suggestionsLabel}
        >
          {visibleSuggestions.length > 0 ? (
            visibleSuggestions.map((item, index) => (
              <li
                className={index === activeIndex ? styles.active : undefined}
                id={optionId(item)}
                key={getKey(item)}
                role="option"
                aria-selected={index === activeIndex}
                onMouseDown={(event) => event.preventDefault()}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => selectSuggestion(item)}
              >
                {renderSuggestion(item)}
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
  )
}
