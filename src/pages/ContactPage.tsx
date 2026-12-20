import { InspectionHero } from '../components/story/InspectionHero'
import { ServiceAreaChapter } from '../components/story/ServiceAreaChapter'
import { contactDetails } from '../data/siteContent'
import '../styles/contact.css'

const phoneHref = `tel:${contactDetails.phone.replace(/\s+/g, '')}`
const emailHref = `mailto:${contactDetails.email}`

function PhoneIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5 4h3l1.6 4.2-2 1.3a11 11 0 0 0 6.9 6.9l1.3-2L20 16v3a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z" />
    </svg>
  )
}

function MailIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="3" y="5" width="18" height="14" rx="2.5" />
      <path d="m4 7 8 6 8-6" />
    </svg>
  )
}

function ArrowUpRightIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M7 17 17 7" />
      <path d="M8 7h9v9" />
    </svg>
  )
}

function InfoIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5" />
      <path d="M12 8h.01" />
    </svg>
  )
}

export function ContactPage() {
  return (
    <main className="page contact-page">
      <InspectionHero
        className="page-hero contact-hero story-inspect--page"
        pests={false}
        litAfterMs={3500}
        labelledBy="contact-page-title"
      >
        <svg className="contact-hero__arcs" viewBox="0 0 420 420" aria-hidden="true">
          <path pathLength={1} className="contact-hero__arc contact-hero__arc--ink" d="M60 320A170 170 0 0 1 230 40" />
          <path pathLength={1} className="contact-hero__arc contact-hero__arc--red" d="M230 40a170 170 0 0 1 110 290" />
          <path pathLength={1} className="contact-hero__arc contact-hero__arc--thin" d="M95 270A155 155 0 0 0 345 315" />
        </svg>

        <div className="contact-hero__content">
          <p className="eyebrow">Контакти</p>
          <h1 id="contact-page-title">Свържете се с нас.</h1>
          <p className="lead">Бърз достъп до телефон и имейл.</p>
        </div>
      </InspectionHero>

      <section className="section contact-section reveal" aria-labelledby="contact-panel-title">
        <div className="contact-grid">
          <article className="contact-panel-dark">
            <div className="contact-panel-dark__body">
              <span className="contact-panel-dark__label">Професионални ДДД услуги</span>
              <h2 id="contact-panel-title">Контакт</h2>
              <p className="contact-panel-dark__text">
                За дезинфекция, дезинсекция и дератизация в жилищни и търговски обекти.
              </p>
            </div>
            <div className="contact-panel-dark__accent" aria-hidden="true">
              <span />
              <span />
              <span />
            </div>
          </article>

          <div className="contact-methods stagger">
            <a
              className="contact-action contact-action--primary"
              href={phoneHref}
              aria-label={`Телефон: ${contactDetails.phone}`}
            >
              <span className="contact-action__icon" aria-hidden="true">
                <PhoneIcon />
              </span>
              <span className="contact-action__copy">
                <span className="contact-action__label">Телефон</span>
                <span className="contact-action__value contact-action__value--phone">
                  {contactDetails.phone}
                </span>
              </span>
              <span className="contact-action__arrow" aria-hidden="true">
                <ArrowUpRightIcon />
              </span>
            </a>

            <a
              className="contact-action contact-action--secondary"
              href={emailHref}
              aria-label={`Имейл: ${contactDetails.email}`}
            >
              <span className="contact-action__icon" aria-hidden="true">
                <MailIcon />
              </span>
              <span className="contact-action__copy">
                <span className="contact-action__label">Имейл</span>
                <span className="contact-action__value contact-action__value--email">
                  {contactDetails.email}
                </span>
              </span>
              <span className="contact-action__arrow" aria-hidden="true">
                <ArrowUpRightIcon />
              </span>
            </a>

            <p className="contact-disclaimer" role="note">
              <InfoIcon />
              <span>Показаните данни са статични и служат единствено за представяне в сайта.</span>
            </p>
          </div>
        </div>
      </section>

      <ServiceAreaChapter />
    </main>
  )
}
