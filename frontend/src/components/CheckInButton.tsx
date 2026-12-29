import React, { useEffect, useState } from 'react'
import styles from './CheckInButton.module.css'

interface CheckInButtonProps {
  userName?: string
}

export function CheckInButton({ userName = 'Ukjent bruker' }: CheckInButtonProps) {
  const [isActiveTime, setIsActiveTime] = useState(false)
  const [lastCheckIn, setLastCheckIn] = useState<string | null>(null)

  useEffect(() => {
    const checkTimeWindow = () => {
      const now = new Date()
      const totalMinutes = now.getHours() * 60 + now.getMinutes()

      const startMinutes = 8 * 60 + 30 // 08:30
      const endMinutes = 15 * 60 + 30 // 15:30

      setIsActiveTime(totalMinutes >= startMinutes && totalMinutes <= endMinutes)
    }

    checkTimeWindow()
    const interval = setInterval(checkTimeWindow, 60 * 1000) // Sjekk hvert minutt
    return () => clearInterval(interval)
  }, [])

  const handleCheckIn = () => {
    if (!isActiveTime) return

    const timestamp = new Date().toISOString()
    const entry = { user: userName, timestamp }

    const existing = JSON.parse(localStorage.getItem('checkIns') || '[]')
    existing.push(entry)
    localStorage.setItem('checkIns', JSON.stringify(existing))

    setLastCheckIn(
      new Date(timestamp).toLocaleTimeString('no-NO', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    )

    console.log('Checked in:', entry)
  }

  return (
    <div className={styles.container}>
      <button
        onClick={handleCheckIn}
        disabled={!isActiveTime}
        title={
          isActiveTime ? 'Klikk for å sjekke inn' : 'Check in er kun aktiv mellom 08:30 og 15:30'
        }
        className={styles.button}
      >
        {lastCheckIn ? `Checked in (${lastCheckIn})` : 'Check in'}
      </button>
    </div>
  )
}
