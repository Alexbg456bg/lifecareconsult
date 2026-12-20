import { MapChapter } from './MapChapter'

/**
 * Глава 5 с текстовете за района на работа (дословно от старата 2D карта ServiceAreaMap, вече изтрита).
 * Ползва се на началната страница и в „Контакти“.
 */
export function ServiceAreaChapter() {
  return (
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
  )
}
