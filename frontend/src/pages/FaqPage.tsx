import { PageHeader } from '../components/PageHeader'
import { FaqItem } from '../features/faq/FaqItem'
import styles from './FaqPage.module.css'

export default function FaqPage() {
  return (
    <div className={styles.page}>
      <PageHeader title="Ofte stilte spørsmål" />

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Innlogging</h2>
        <FaqItem question="Hvordan kan jeg logge inn?">
          Du kan logge inn med Google-kontoen din for bedriften.
        </FaqItem>
        <FaqItem question="Hvorfor kan jeg ikke logge inn? Kan jeg bruke en annen konto?">
          Du må bruke Google-kontoen din for bedriften. Andre kontoer støttes ikke.
        </FaqItem>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Reservasjoner</h2>
        <FaqItem question="Hvordan kan jeg reservere en plass?">
          Logg inn med Google-kontoen din, velg et rom og en dato, og velg deretter en ledig plass
          og tidsrom. Bekreft reservasjonen for å fullføre.
        </FaqItem>
        <FaqItem question="Hvor langt frem i tid kan jeg reservere?">
          Det varierer fra rom til rom. Hvert rom har en egen grense for hvor mange dager frem i tid
          du kan reservere.
        </FaqItem>
        <FaqItem question="Hva er forskjellen mellom tidsrommene?">
          Du kan velge <strong>Før lunsj</strong>, <strong>Etter lunsj</strong> eller{' '}
          <strong>Hele dagen</strong>.
        </FaqItem>
        <FaqItem question="Kan jeg reservere en plass med PC?">
          De fleste plassene har PC, men kapasiteten varierer. Hvem som kan reservere de ulike
          plassene er ikke avklart ennå (TBD).
        </FaqItem>
        <FaqItem question="Jeg får ikke til å reservere et sete. Hvorfor?">
          Kontroller at du har valgt riktig dato og tidsrom. Setet kan allerede være reservert av en
          annen person for dette tidsrommet.
        </FaqItem>
        <FaqItem question="Hvor finner jeg reservasjonene mine?">
          Du finner dem under «Mine reservasjoner» i menyen.
        </FaqItem>
        <FaqItem question="Kan jeg avbestille en reservasjon?">
          Ja. Gå til «Mine reservasjoner» og velg «Avbestill» ved reservasjonen.
        </FaqItem>
        <FaqItem question="Kan jeg endre en reservasjon?">
          Det er foreløpig ikke mulig å endre en reservasjon. Du kan avbestille den og opprette en
          ny reservasjon.
        </FaqItem>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Hjelp</h2>
        <FaqItem question="Hvem kontakter jeg hvis jeg har tekniske problemer?">
          Kontaktperson og e-postadresse er ikke avklart ennå (TBD).
        </FaqItem>
      </section>
    </div>
  )
}
