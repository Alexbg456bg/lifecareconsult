import { Link } from 'react-router-dom'

import { MissionJourney } from '../components/mission/MissionJourney'
import { contactDetails, serviceCards } from '../data/siteContent'

export function ServicesPage() {
  const phoneHref = `tel:${contactDetails.phone.replace(/\s+/g, '')}`

  const actions = (
    <div className="button-row">
      <a className="button button-primary" href={phoneHref}>
        Обади се сега
      </a>
      <Link className="button button-ghost" to="/kontakti">
        Изпрати запитване
      </Link>
    </div>
  )

  return (
    <main className="page mission-page">
      <MissionJourney
        intro={
          <>
            <p className="eyebrow">УСЛУГИ</p>
            <h1 id="pristigane-title" tabIndex={-1}>
              Обработки срещу насекоми и гризачи.
            </h1>
            <p className="lead">
              Всеки вредител е различен. Всяко решение — също.
              <br />
              Работим прецизно, за да не се налага да се връщаме за едно и също.
            </p>
            {actions}
          </>
        }
        finale={
          <>
            <p className="mission__final-kicker">БЪРЗА РЕАКЦИЯ • ПРОФЕСИОНАЛНО ОБОРУДВАНЕ • ДОКАЗАНИ РЕЗУЛТАТИ</p>
            <h2 id="final-title" tabIndex={-1}>
              Проблемът няма да изчезне сам.
            </h2>
            <p className="mission__final-lead">
              Колкото по-рано се вземат мерки, толкова по-бързо, по-лесно и по-ефективно се решава проблемът.
            </p>
            <p className="mission__final-text">
              Независимо дали става дума за хлебарки, дървеници, мишки, плъхове, комари или други вредители, ние сме
              готови да помогнем. Свържете се с нас още днес за консултация и професионална обработка.
            </p>
            <dl className="mission__services">
              {serviceCards.map((service) => (
                <div key={service.title}>
                  <dt>{service.title}</dt>
                  <dd>{service.text}</dd>
                </div>
              ))}
            </dl>
            {actions}
          </>
        }
      />
    </main>
  )
}
