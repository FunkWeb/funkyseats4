import type { ReactNode } from 'react'
import type { FeatureDto } from '../../../contracts/feature'
import { MAX_SEAT_ICONS } from '../../../contracts/seat'
import type { UserDto } from '../../../contracts/user'
import { Card } from './Card'
import { FeatureIcons } from './FeatureIcons'
import { UserIdentity } from './UserIdentity'
import { classNames } from '../utils/classNames'
import styles from './SeatCard.module.css'

export interface SeatCardProps {
  seatName: string
  features: Pick<FeatureDto, 'id' | 'name' | 'iconPath' | 'category'>[]
  occupant?: Pick<UserDto, 'name' | 'avatarPath'>
  occupantDetail?: string
  freeLabel?: string
  muted?: boolean
  error?: string
  periodControl?: ReactNode
  actions?: ReactNode
  className?: string
}

export function SeatCard({
  seatName,
  features,
  occupant,
  occupantDetail,
  freeLabel = 'Ledig',
  muted = false,
  error,
  periodControl,
  actions,
  className,
}: SeatCardProps) {
  const osFeatures = features.filter((feature) => feature.category === 'OS')
  const otherFeatures = features.filter((feature) => feature.category !== 'OS')
  const visibleOsFeatures = osFeatures.slice(0, MAX_SEAT_ICONS)
  const remainingIconSlots = Math.max(MAX_SEAT_ICONS - visibleOsFeatures.length, 0)

  return (
    <Card variant={muted ? 'muted' : 'default'} className={classNames(styles.seatCard, className)}>
      <div className={styles.header}>
        {occupant ? (
          <UserIdentity
            size="sm"
            name={occupant.name}
            subtitle={occupantDetail}
            avatarSrc={occupant.avatarPath ?? undefined}
          />
        ) : (
          <span className={classNames(styles.freeLabel, muted && styles.freeLabelMuted)}>
            {freeLabel}
          </span>
        )}
      </div>

      <div className={styles.titleRow}>
        <h3 className={styles.title}>{seatName}</h3>
        {visibleOsFeatures.length > 0 && (
          <div className={styles.os}>
            <span className={styles.osLabel}>OS:</span>
            <FeatureIcons
              features={visibleOsFeatures}
              hideLabels
              maxVisible={MAX_SEAT_ICONS}
              className={styles.features}
            />
          </div>
        )}
      </div>

      {otherFeatures.length > 0 && remainingIconSlots > 0 && (
        <FeatureIcons
          features={otherFeatures}
          hideLabels
          maxVisible={remainingIconSlots}
          className={styles.features}
        />
      )}

      {(periodControl || error || actions) && (
        <div className={styles.footer}>
          {periodControl}
          {error && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}
          {actions && (
            <div className={classNames(styles.actions, muted && styles.mutedActions)}>
              {actions}
            </div>
          )}
        </div>
      )}
    </Card>
  )
}
