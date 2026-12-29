import React, { useEffect, useState } from 'react'
import styles from './CheckInButton.module.css'

interface CheckInButtonProps {
  userName?: string
}

export interface CheckInEntry {
  user: string
  date: string
  timestamp: string
}

function getTodayDateString() {
  return new Date().toISOString().split('T')[0]
}

export function CheckInButton({ userName = 'Ukjent bruker' }: CheckInButtonProps) {
  const [hasCheckedInToday, setHasCheckedInToday] = useState(false)

  useEffect(() => {
    const today = getTodayDateString()
    const existing: CheckInEntry[] = JSON.parse(localStorage.getItem('checkIns') || '[]')

    const alreadyCheckedIn = existing.some(
      (entry) => entry.user === userName && entry.date === today,
    )
    setHasCheckedInToday(alreadyCheckedIn)
  }, [userName])

  const handleCheckIn = () => {
    if (hasCheckedInToday) return

    const today = getTodayDateString()
    const timestamp = new Date().toISOString()
    const entry: CheckInEntry = { user: userName, date: today, timestamp }

    const existing: CheckInEntry[] = JSON.parse(localStorage.getItem('checkIns') || '[]')
    existing.push(entry)
    localStorage.setItem('checkIns', JSON.stringify(existing))

    setHasCheckedInToday(true)
    console.log('Checked in:', entry)
  }

  return (
    <div className={styles.container}>
      <button
        onClick={handleCheckIn}
        disabled={hasCheckedInToday}
        title={
          hasCheckedInToday
            ? 'Du har allerede sjekket inn i dag'
            : 'Klikk for å sjekke inn for i dag'
        }
        className={styles.button}
      >
        {hasCheckedInToday ? 'Sjekket inn i dag' : 'Sjekk inn'}
      </button>
    </div>
  )
}
