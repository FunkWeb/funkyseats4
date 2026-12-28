import type { ReactNode } from 'react'
import styles from './FaqItem.module.css'

export interface FaqItemProps {
  question: string
  children: ReactNode
}

export function FaqItem({ question, children }: FaqItemProps) {
  return (
    <details className={styles.item}>
      <summary className={styles.question}>{question}</summary>
      <p className={styles.answer}>{children}</p>
    </details>
  )
}
