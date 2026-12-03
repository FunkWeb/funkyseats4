import styles from './AppVersion.module.css'

export function AppVersion() {
  return <span className={styles.version}>v{__APP_VERSION__}</span>
}
