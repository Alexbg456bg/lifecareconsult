import { useRef, useState, type KeyboardEvent } from 'react'
import { Link } from 'react-router-dom'

import '../styles/services.css'
import { contactDetails, mainServices, processSteps, servicePests } from '../data/siteContent'
import { localSrcSet, optimizedImage } from '../utils/image'

/**
 * „Услуги“: тръгва от нуждата на клиента (коя услуга, къде е проблемът), а вредителите са справочник накрая.
 * Текстовете за вредителите са дословно от siteContent.ts. Зоните в PLACES са събрани от съществуващите
 * описания на сайта — без нови обещания, срокове и препарати.
 */

const SERVICE_DETAILS = [
  {
    id: 'dezinfekciya',
    photo: '/about-hero-ddd.jpeg',
    alt: 'Специалист с бял защитен гащеризон и пръскачка обработва метални клетки и пода пред тях',
    against: ['Вируси', 'Бактерии', 'Гъбички'],
  },
  {
    id: 'dezinsekciya',
    photo: '/work-outdoor.jpeg',
    alt: 'Специалист с гръбна акумулаторна пръскачка обработва терен на открито при земеделски обект',
    against: ['Хлебарки', 'Дървеници', 'Бълхи', 'Мравки', 'Комари', 'Мухи', 'Кърлежи'],
  },
  {
    id: 'deratizaciya',
    photo: '/about-story-ddd.jpeg',
    alt: 'Специалист, приклекнал до отводнителна решетка покрай стената на обект',
    against: ['Мишки', 'Плъхове'],
  },
] as const

const [DISINFECTION, DISINSECTION, DERATISATION] = mainServices.map((service) => service.title)

type Place = {
  id: string
  name: string
  icon: string
  zones: Array<{ where: string; problem: string; service: string }>
}

const PLACES: Place[] = [
  {
    id: 'dom',
    name: 'Апартамент или къща',
    icon: 'M8 23 24 9l16 14M12 20v20h24V20M20 40V28h8v12',
    zones: [
      { where: 'Кухня и санитарни помещения', problem: 'Хлебарки', service: DISINSECTION },
      { where: 'Спалня, матраци и мебели', problem: 'Дървеници', service: DISINSECTION },
      { where: 'Килими, диван и под', problem: 'Бълхи', service: DISINSECTION },
      { where: 'Первази и маршрути', problem: 'Мравки', service: DISINSECTION },
    ],
  },
  {
    id: 'vhod',
    name: 'Вход и общи части',
    icon: 'M12 42V7h24v35M7 42h34M18 14h4M26 14h4M18 21h4M26 21h4M20 42V30h8v12',
    zones: [
      { where: 'Мазета и общи части', problem: 'Хлебарки', service: DISINSECTION },
      { where: 'Тръби, кабели и конструкции', problem: 'Мишки и плъхове', service: DERATISATION },
      { where: 'Входове и помещения', problem: 'Вируси, бактерии и гъбички', service: DISINFECTION },
    ],
  },
  {
    id: 'ofis',
    name: 'Офис или магазин',
    icon: 'M7 19h34l-3-9H10l-3 9ZM10 19v21h28V19M16 40V28h8v12M29 28h5v5h-5z',
    zones: [
      { where: 'Офиси и работни помещения', problem: 'Вируси, бактерии и гъбички', service: DISINFECTION },
      { where: 'Санитарни помещения', problem: 'Хлебарки', service: DISINSECTION },
      { where: 'Външни подходи към обекта', problem: 'Мравки', service: DISINSECTION },
    ],
  },
  {
    id: 'kuhnya',
    name: 'Кухня и заведение',
    icon: 'M15 7v12a5 5 0 0 0 10 0V7M20 7v34M33 41V7c-5 3-6 10-6 16h6',
    zones: [
      { where: 'Кухни и санитарни помещения', problem: 'Хлебарки', service: DISINSECTION },
      { where: 'Кухни и складови помещения', problem: 'Мишки и плъхове', service: DERATISATION },
      { where: 'Работни помещения', problem: 'Вируси, бактерии и гъбички', service: DISINFECTION },
    ],
  },
  {
    id: 'sklad',
    name: 'Склад',
    icon: 'M6 18 24 8l18 10v22H6zM14 40V26h20v14M14 33h20M24 26v14',
    zones: [
      { where: 'Складове и складови бази', problem: 'Мишки и плъхове', service: DERATISATION },
      { where: 'Кабели и тръби', problem: 'Мишки и плъхове', service: DERATISATION },
      { where: 'Работни помещения', problem: 'Вируси, бактерии и гъбички', service: DISINFECTION },
    ],
  },
  {
    id: 'dvor',
    name: 'Двор и зелени площи',
    icon: 'M24 41V22M24 26c-9 1-14-5-13-15 9-1 14 5 13 15ZM24 31c8 0 12-4 12-12-8 0-12 4-12 12ZM9 41h30',
    zones: [
      { where: 'Тревни площи и паркове', problem: 'Кърлежи', service: DISINSECTION },
      { where: 'Зони около вода', problem: 'Комари', service: DISINSECTION },
      { where: 'Гнезда и външни подходи', problem: 'Мравки', service: DISINSECTION },
      { where: 'Двор и външни площи', problem: 'Мишки и плъхове', service: DERATISATION },
    ],
  },
]

const SERVICE_ANCHOR: Record<string, string> = Object.fromEntries(mainServices.map((service, i) => [service.title, SERVICE_DETAILS[i].id]))

function PlacePicker() {
  const [active, setActive] = useState(0)
  const tabs = useRef<Array<HTMLButtonElement | null>>([])
  const place = PLACES[active]

  const onKeyDown = (event: KeyboardEvent) => {
    const step = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 0
    if (!step) return
    event.preventDefault()
    const next = (active + step + PLACES.length) % PLACES.length
    setActive(next)
    tabs.current[next]?.focus()
  }

  return (
    <div className="svc-places">
      <div className="svc-places__tabs" role="tablist" aria-label="Вид обект" onKeyDown={onKeyDown}>
        {PLACES.map((item, index) => (
          <button
            key={item.id}
            ref={(node) => {
              tabs.current[index] = node
            }}
            type="button"
            role="tab"
            id={`place-${item.id}`}
            aria-selected={index === active}
            aria-controls="place-panel"
            tabIndex={index === active ? 0 : -1}
            className={index === active ? 'is-active' : undefined}
            onClick={() => setActive(index)}
          >
            <svg viewBox="0 0 48 48" aria-hidden="true">
              <path d={item.icon} />
            </svg>
            {item.name}
          </button>
        ))}
      </div>

      <div className="svc-places__panel" role="tabpanel" id="place-panel" aria-labelledby={`place-${place.id}`}>
        <h3>{place.name}</h3>
        <ul key={place.id}>
          {place.zones.map((zone) => (
            <li key={zone.where + zone.problem}>
              <span className="svc-places__where">{zone.where}</span>
              <strong>{zone.problem}</strong>
              <a href={`#${SERVICE_ANCHOR[zone.service]}`}>{zone.service}</a>
            </li>
          ))}
        </ul>
        <Link className="button button-primary" to="/kontakti">
          Изпрати запитване
        </Link>
      </div>
    </div>
  )
}

/** Кратък клип от реална обработка: пуска се само с натискане, без звук. */
function WorkClip() {
  const video = useRef<HTMLVideoElement>(null)
  const [started, setStarted] = useState(false)

  return (
    <div className="svc-work__clip">
      <video ref={video} src="/work-fogging.mp4" poster="/work-fogging.jpeg" preload="none" muted playsInline controls={started} aria-label="Обработка на стая срещу дървеници с апарат за фина мъгла" />
      {!started && (
        <button
          type="button"
          onClick={() => {
            setStarted(true)
            void video.current?.play()
          }}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M8 5v14l11-7z" />
          </svg>
          Пусни видеото
        </button>
      )}
    </div>
  )
}

export function ServicesPage() {
  const phoneHref = `tel:${contactDetails.phone.replace(/\s+/g, '')}`

  return (
    <main className="page svc-page">
      <section className="svc-hero" aria-labelledby="svc-title">
        <div className="svc-hero__copy">
          <p className="eyebrow">УСЛУГИ</p>
          <h1 id="svc-title">Обработки срещу насекоми и гризачи.</h1>
          <p className="lead">
            Всеки вредител е различен. Всяко решение — също.
            <br />
            Работим прецизно, за да не се налага да се връщаме за едно и също.
          </p>
          <div className="button-row">
            <a className="button button-primary" href={phoneHref}>
              Обади се сега
            </a>
            <Link className="button button-secondary" to="/kontakti">
              Изпрати запитване
            </Link>
          </div>
        </div>
        <figure className="svc-hero__photo">
          <img
            src="/about-team.jpeg"
            srcSet={localSrcSet('/about-team.jpeg')}
            sizes="(max-width: 920px) 100vw, 52vw"
            width="1448"
            height="1086"
            fetchPriority="high"
            alt="Трима специалисти от екипа с бели защитни гащеризони, маски, ръкавици и пръскачки"
          />
        </figure>
        <nav className="svc-hero__jump" aria-label="Трите услуги">
          {mainServices.map((service, index) => (
            <a key={service.title} href={`#${SERVICE_DETAILS[index].id}`}>
              {service.title}
              <span aria-hidden="true">↓</span>
            </a>
          ))}
        </nav>
      </section>

      <div className="svc-list">
        {mainServices.map((service, index) => {
          const detail = SERVICE_DETAILS[index]
          return (
            <section className="svc-item reveal" id={detail.id} key={service.title} aria-labelledby={`${detail.id}-title`}>
              <figure className="svc-item__photo">
                <img src={detail.photo} srcSet={localSrcSet(detail.photo)} sizes="(max-width: 920px) 100vw, 50vw" width="1536" height="1024" alt={detail.alt} loading="lazy" decoding="async" />
              </figure>
              <div className="svc-item__copy">
                <h2 id={`${detail.id}-title`}>{service.title}</h2>
                <p>{service.text}</p>
                <ul aria-label="Срещу какво">
                  {detail.against.map((name) => (
                    <li key={name}>{name}</li>
                  ))}
                </ul>
              </div>
            </section>
          )
        })}
      </div>

      <section className="svc-section reveal" aria-labelledby="svc-work-title">
        <div className="svc-section__heading">
          <h2 id="svc-work-title">Така работим на място</h2>
          <p>Кадри от наши обработки: срещу дървеници в жилище и на открито.</p>
        </div>
        <div className="svc-work">
          <figure>
            <WorkClip />
            <figcaption>Обработка срещу дървеници с фина мъгла</figcaption>
          </figure>
          <figure>
            <img src="/work-apartment.jpeg" srcSet={localSrcSet('/work-apartment.jpeg')} sizes="(max-width: 640px) 100vw, 32vw" width="1242" height="1552" alt="Двама от екипа с бели гащеризони и маски с филтри, единият държи апарата за мъгла" loading="lazy" decoding="async" />
            <figcaption>Екипът с маски и апарата за мъгла</figcaption>
          </figure>
          <figure>
            <img src="/work-yard.jpeg" srcSet={localSrcSet('/work-yard.jpeg')} sizes="(max-width: 640px) 100vw, 32vw" width="998" height="1246" alt="Специалист с бял гащеризон и оранжева гръбна пръскачка върви през двор, зад него са две кучета" loading="lazy" decoding="async" />
            <figcaption>Обработка на двор и външни площи</figcaption>
          </figure>
        </div>
      </section>

      <section className="svc-section reveal" aria-labelledby="svc-places-title">
        <div className="svc-section__heading">
          <h2 id="svc-places-title">Къде е проблемът?</h2>
          <p>Изберете обекта и вижте кои места обработваме и срещу какво.</p>
        </div>
        <PlacePicker />
      </section>

      <section className="svc-section reveal" aria-labelledby="svc-steps-title">
        <div className="svc-section__heading">
          <h2 id="svc-steps-title">Как протича обработката</h2>
        </div>
        <ol className="svc-steps">
          {processSteps.map((step, index) => (
            <li key={step}>
              <span aria-hidden="true">{index + 1}</span>
              {step}
            </li>
          ))}
        </ol>
      </section>

      <section className="svc-section reveal" aria-labelledby="svc-pests-title">
        <div className="svc-section__heading">
          <h2 id="svc-pests-title">Познайте вредителя</h2>
          <p>Отворете този, който ви притеснява, за да видите къде се крие и как го третираме.</p>
        </div>
        <div className="svc-pests">
          {servicePests.map((pest) => (
            <details key={pest.name} name="svc-pest">
              <summary>
                <img src={optimizedImage(pest.image, 240)} alt={pest.alt} width="72" height="72" loading="lazy" decoding="async" />
                <span>
                  <small>{'label' in pest ? pest.label : 'ОБРАБОТКА И КОНТРОЛ'}</small>
                  {pest.name}
                </span>
              </summary>
              <p>{pest.text}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="home-cta svc-final reveal" aria-labelledby="svc-final-title">
        <div>
          <p className="svc-final__kicker">БЪРЗА РЕАКЦИЯ • ПРОФЕСИОНАЛНО ОБОРУДВАНЕ • ДОКАЗАНИ РЕЗУЛТАТИ</p>
          <h2 id="svc-final-title">Проблемът няма да изчезне сам.</h2>
          <p className="svc-final__lead">
            Колкото по-рано се вземат мерки, толкова по-бързо, по-лесно и по-ефективно се решава проблемът.
          </p>
          <p>
            Независимо дали става дума за хлебарки, дървеници, мишки, плъхове, комари или други вредители, ние сме
            готови да помогнем. Свържете се с нас още днес за консултация и професионална обработка.
          </p>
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
