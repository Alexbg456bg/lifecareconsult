import { Link } from 'react-router-dom'

import { BaitStationIcon } from '../components/ddd/BaitStationIcon'
import { SiteProtectionBlueprint } from '../components/ddd/SiteProtectionBlueprint'
import { InspectionHero } from '../components/story/InspectionHero'
import { MapChapter } from '../components/story/MapChapter'
import { PlanChapter } from '../components/story/PlanChapter'
import { ShieldChapter } from '../components/story/ShieldChapter'
import { contactDetails, featuredPests } from '../data/siteContent'
import { localSrcSet, optimizedImage } from '../utils/image'

const trustBadges = ['Бърза реакция', 'За дом и бизнес', 'Безопасна обработка']

const reasons = [
  {
    number: '01',
    title: 'Бърза реакция',
    text: 'Организираме оглед и обработка в удобен за вас момент, без излишно чакане.',
  },
  {
    number: '02',
    title: 'Професионално оборудване',
    text: 'Използваме надеждни препарати, защитно оборудване и методи според конкретния обект.',
  },
  {
    number: '03',
    title: 'Обработка на домове, офиси и складове',
    text: 'Работим в жилища, входове, търговски помещения, обществени кухни, складове и външни площи.',
  },
  {
    number: '04',
    title: 'Решения срещу често срещани вредители',
    text: 'Предлагаме решения срещу хлебарки, дървеници, мравки, мишки и плъхове.',
  },
]

const mainServices = [
  {
    title: 'Дезинфекция',
    text: 'Срещу вируси, бактерии и гъбички в домове, офиси, входове и работни помещения.',
  },
  {
    title: 'Дезинсекция',
    text: 'Срещу хлебарки, дървеници, бълхи, мравки, комари, мухи и кърлежи с професионални методи.',
  },
  {
    title: 'Дератизация',
    text: 'Срещу мишки и плъхове чрез стратегически поставени капани и примамки.',
  },
]

const workSteps = [
  ['01', 'Оглед и консултация', 'Разбираме проблема, обекта и зоните с най-висок риск.'],
  ['02', 'Избор на подходящ метод', 'Подбираме препарат, техника и план за безопасна обработка.'],
  ['03', 'Професионална обработка', 'Третираме критичните места прецизно и с внимание към средата.'],
  ['04', 'Превенция и насоки', 'Даваме ясни инструкции след обработката и съвети за превенция.'],
]

const pestDescriptions: Record<string, string> = {
  Хлебарки: 'Обработка на кухни, санитарни помещения, мазета и общи части.',
  Дървеници: 'Прецизно третиране на матраци, мебели, фуги и труднодостъпни места.',
  Мравки: 'Контрол на маршрути, гнезда, первази и външни подходи към обекта.',
  'Мишки и плъхове': 'Дератизация с капани и примамки, поставени на стратегически места.',
}

const homePests = featuredPests.slice(0, 5).map((pest) => ({
  ...pest,
  ...(pest.name === 'Комари'
    ? {
        name: 'Кърлежи',
        image: 'https://commons.wikimedia.org/wiki/Special:Redirect/file/Adult_deer_tick.jpg',
        alt: 'Макро снимка на кърлеж върху зелено листо',
        text: 'Професионална обработка на дворове, паркове, тревни площи и зелени зони срещу кърлежи.',
      }
    : {
        text: pestDescriptions[pest.name] ?? pest.text,
      }),
}))

const serviceIcons = [
  // Дезинфекция — капка и искра
  <svg key="d1" viewBox="0 0 48 48" aria-hidden="true">
    <g className="icon-drop">
      <path d="M24 6c6 8 12 15 12 22a12 12 0 0 1-24 0c0-7 6-14 12-22Z" />
      <path d="M19 30a5 5 0 0 0 5 5" />
    </g>
    <path className="icon-spark" d="M38 8v6M35 11h6" />
  </svg>,
  // Дезинсекция — насекомо в мерник
  <svg key="d2" viewBox="0 0 48 48" aria-hidden="true">
    <circle className="icon-ring" cx="24" cy="24" r="17" />
    <path className="icon-reticle" d="M24 3v6M24 39v6M3 24h6M39 24h6" />
    <ellipse cx="24" cy="26" rx="5" ry="7" />
    <path d="M21 19.5 18 15M27 19.5 30 15M19 24h-4M29 24h4M19 29l-3 2M29 29l3 2" />
  </svg>,
  // Дератизация — дератизационна кутия (компонент на Antigravity)
  <BaitStationIcon key="d3" />,
]

export function HomePage() {
  const phoneHref = `tel:${contactDetails.phone.replace(/\s+/g, '')}`

  return (
    <main className="page page-home">
      {/* Глава 1 „Огледът“ */}
      <InspectionHero>
        <svg className="hero-arcs" viewBox="0 0 600 600" aria-hidden="true">
          <path pathLength={1} className="hero-arc hero-arc--ink" d="M120 470A240 240 0 0 1 300 60" />
          <path pathLength={1} className="hero-arc hero-arc--red" d="M300 60a240 240 0 0 1 120 440" />
          <path pathLength={1} className="hero-arc hero-arc--thin" d="M80 380A230 230 0 0 0 470 470" />
        </svg>

        <div className="home-hero__copy reveal">
          <p className="eyebrow">ДДД услуги за домове и бизнеси</p>
          <h1>Професионална ДДД защита за домове и бизнеси</h1>
          <p className="lead">
            Дезинфекция, дезинсекция и дератизация с бърза реакция, безопасни методи и реални резултати.
          </p>
          <div className="button-row">
            <Link className="button button-primary" to="/kontakti">
              Заяви обработка
              <span className="button__arrow" aria-hidden="true">→</span>
            </Link>
            <Link className="button button-secondary" to="/uslugi">
              Виж услугите
            </Link>
          </div>
          <div className="home-trust-badges" aria-label="Предимства">
            {trustBadges.map((badge) => (
              <span key={badge}>{badge}</span>
            ))}
          </div>
        </div>

        <figure className="home-hero__visual reveal reveal-delay">
          <div className="home-hero__frame">
            <img
              src="/about-hero-ddd.jpeg"
              srcSet={localSrcSet('/about-hero-ddd.jpeg')}
              sizes="(max-width: 920px) 100vw, 46vw"
              alt="ДДД специалист със защитно оборудване при обработка на обект"
              width="1536"
              height="1024"
              fetchPriority="high"
            />
          </div>
          <figcaption>
            <span>Професионална обработка</span>
            <strong>Безопасно. Прецизно. Навреме.</strong>
          </figcaption>
        </figure>
      </InspectionHero>

      {/* Глава 2 „Щитът“ — трите части водят към трите услуги */}
      <ShieldChapter
        heading={
          <>
            <p className="eyebrow eyebrow--light">Основни услуги</p>
            <h2>Три основни решения.</h2>
          </>
        }
        services={mainServices}
        icons={serviceIcons}
      />

      <div className="service-ticker" aria-hidden="true">
        <div className="service-ticker__track">
          {Array.from({ length: 4 }).flatMap((_, round) =>
            mainServices.map((service) => (
              <span key={`${round}-${service.title}`}>{service.title}</span>
            )),
          )}
        </div>
      </div>

      {/* Глава 3 „Чертежът“ — схемата на Antigravity се завърта в изометричен изглед при скрол */}
      <PlanChapter>
        <SiteProtectionBlueprint services={mainServices} />
      </PlanChapter>

      {/* Глава 4 „Процесът“ */}
      <section className="section section--dark reveal">
        <div className="section-heading">
          <p className="eyebrow eyebrow--light">Как работим?</p>
          <h2>От първия разговор до превенцията след обработката.</h2>
        </div>
        <div className="home-process-wrap">
          <span className="home-process__beam" aria-hidden="true" />
          <ol className="home-process stagger">
            {workSteps.map(([number, title, text]) => (
              <li className="home-process__step" key={title}>
                <span>{number}</span>
                <h3>{title}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section reveal">
        <div className="section-heading">
          <p className="eyebrow">Защо да изберете нас?</p>
          <h2>Ясен подход, спокойна комуникация и надежден резултат.</h2>
        </div>
        <div className="home-reasons-grid stagger">
          {reasons.map((reason) => (
            <article className="glass-card home-reason-card" key={reason.title}>
              <span>{reason.number}</span>
              <h3>{reason.title}</h3>
              <p>{reason.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section reveal">
        <div className="section-heading">
          <p className="eyebrow">Често срещани вредители</p>
          <h2>Модерен контрол без излишна драматичност.</h2>
        </div>
        <div className="home-pest-grid stagger">
          {homePests.map((pest) => (
            <article className="home-pest-card" key={pest.name}>
              <div className="home-pest-card__image">
                <img src={optimizedImage(pest.image)} alt={pest.alt} loading="lazy" decoding="async" />
              </div>
              <div className="home-pest-card__body">
                <h3>{pest.name}</h3>
                <p>{pest.text}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Глава 5 „Финалът“ — 3D картата (Antigravity); щитът каца върху Плевен. Текстовете са от ServiceAreaMap. */}
      <MapChapter
        copy={
          <div className="service-area__copy">
            <p className="eyebrow eyebrow--light">Район на работа</p>
            <h2 id="service-area-title">
              Област Плевен, <span>Северна България.</span>
            </h2>
            <ul className="service-area__legend">
              <li>
                <span className="legend-swatch legend-swatch--active" aria-hidden="true" />
                Област Плевен — район, в който работим
              </li>
              <li>
                <span className="legend-swatch" aria-hidden="true" />
                Останалите области в Северна България
              </li>
            </ul>
          </div>
        }
        caption="Схематична карта по данни на geoBoundaries. Не показва точни граници на обслужване."
      />

      <section className="home-cta reveal">
        <div>
          <p className="eyebrow eyebrow--light">Бърза консултация</p>
          <h2>Имате проблем с вредители?</h2>
          <p>Свържете се с нас за бърза консултация и професионална обработка.</p>
        </div>
        <div className="button-row">
          <a className="button button-light" href={phoneHref}>
            Обади се сега
          </a>
          <Link className="button button-ghost" to="/kontakti">
            Изпрати запитване
          </Link>
        </div>
      </section>
    </main>
  )
}
