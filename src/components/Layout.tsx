import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { contactDetails } from '../data/siteContent'
import { useReveal } from '../hooks/useReveal'
import { useSmoothScroll } from '../hooks/useSmoothScroll'

const navItems = [
  { to: '/', label: 'Начало' },
  { to: '/za-nas', label: 'За нас' },
  { to: '/uslugi', label: 'Услуги' },
  { to: '/kontakti', label: 'Контакти' },
]

const phoneHref = `tel:${contactDetails.phone.replace(/\s+/g, '')}`

function PhoneIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 4h3l1.6 4.2-2 1.3a11 11 0 0 0 6.9 6.9l1.3-2L20 16v3a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z" />
    </svg>
  )
}

function MailIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="5" width="18" height="14" rx="2.5" />
      <path d="m4 7 8 6 8-6" />
    </svg>
  )
}

function BrandLogo() {
  const [logoMissing, setLogoMissing] = useState(false)

  return (
    <span className="brand-logo-wrap">
      {logoMissing ? (
        <span className="brand-logo-fallback">LC</span>
      ) : (
        <img
          className="brand-logo"
          src="/logo-192.png"
          alt="Професионални ДДД услуги лого"
          width="56"
          height="56"
          onError={() => setLogoMissing(true)}
        />
      )}
    </span>
  )
}

export function Layout() {
  const location = useLocation()
  // Менюто е отворено само за пътя, на който е отворено — при смяна на страницата се затваря само.
  const [menuPath, setMenuPath] = useState<string | null>(null)
  const [isScrolled, setIsScrolled] = useState(false)
  // Над тъмните глави (data-topbar="dark") лентата става тъмна, за да не стои като светло петно.
  const [overDark, setOverDark] = useState(false)
  const menuOpen = menuPath === location.pathname
  const isContactPage = location.pathname === '/kontakti'
  const toggleRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const progressRef = useRef<HTMLDivElement>(null)
  const closeMenu = () => setMenuPath(null)

  useReveal(location.pathname)
  const lenisRef = useSmoothScroll()

  useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY > 16)
      const line = 40
      setOverDark(
        Array.from(document.querySelectorAll('[data-topbar="dark"]')).some((node) => {
          const box = node.getBoundingClientRect()
          return box.top <= line && box.bottom >= line
        }),
      )
      const max = document.documentElement.scrollHeight - window.innerHeight
      // Върху самата лента, не върху <html>: иначе всеки кадър от скрола преизчислява цялата страница.
      progressRef.current?.style.setProperty('--scroll-progress', String(max > 0 ? window.scrollY / max : 0))
    }

    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    // Страницата се сменя без скрол — проверката се повтаря след рендера на новия път.
    const frame = window.requestAnimationFrame(onScroll)

    return () => {
      window.removeEventListener('scroll', onScroll)
      window.cancelAnimationFrame(frame)
    }
  }, [location.pathname])

  useEffect(() => {
    lenisRef.current?.scrollTo(0, { immediate: true, force: true })
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }, [location.pathname, lenisRef])

  useEffect(() => {
    document.body.classList.toggle('menu-is-open', menuOpen)

    if (!menuOpen) {
      lenisRef.current?.start()
      return
    }

    // Докато менюто е отворено, плавният скрол спира (страницата отдолу не се движи).
    lenisRef.current?.stop()

    // Фокусът влиза в менюто; останалата страница е inert, затова Tab остава в хедъра и менюто.
    // Изчаква менюто да стане видимо (иначе браузърът отказва фокуса).
    const focusTimer = window.setTimeout(() => menuRef.current?.querySelector<HTMLElement>('a')?.focus(), 60)

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuPath(null)
        toggleRef.current?.focus()
      }
    }

    window.addEventListener('keydown', onKey)

    return () => {
      window.clearTimeout(focusTimer)
      window.removeEventListener('keydown', onKey)
      document.body.classList.remove('menu-is-open')
    }
  }, [menuOpen, lenisRef])

  return (
    <div className="site-shell">
      <a className="skip-link" href="#main-content">
        Към съдържанието
      </a>
      <div ref={progressRef} className="scroll-progress" aria-hidden="true" />

      <header
        className={`topbar${isScrolled ? ' topbar--scrolled' : ''}${overDark ? ' topbar--over-dark' : ''}${menuOpen ? ' topbar--menu' : ''}`}
      >
        <NavLink className="brand" to="/" onClick={closeMenu}>
          <BrandLogo />
          <span className="brand-copy">
            <strong>Професионални ДДД услуги</strong>
            <span>Дезинфекция • Дезинсекция • Дератизация</span>
          </span>
        </NavLink>

        <nav className="main-nav" aria-label="Главна навигация">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) => `main-nav__link${isActive ? ' main-nav__link--active' : ''}`}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <a className="header-cta" href={phoneHref}>
          <PhoneIcon />
          <span>Обади се</span>
        </a>

        <button
          ref={toggleRef}
          type="button"
          className={`menu-toggle${menuOpen ? ' menu-toggle--open' : ''}`}
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
          aria-label={menuOpen ? 'Затвори меню' : 'Отвори меню'}
          onClick={() => setMenuPath(menuOpen ? null : location.pathname)}
        >
          <span />
          <span />
          <span />
        </button>
      </header>

      <div
        id="mobile-menu"
        ref={menuRef}
        className={`mobile-menu${menuOpen ? ' mobile-menu--open' : ''}`}
        inert={!menuOpen}
      >
        <nav className="mobile-menu__panel" aria-label="Мобилна навигация">
          {navItems.map((item, index) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={closeMenu}
              style={{ '--i': index } as CSSProperties}
              className={({ isActive }) => `mobile-menu__link${isActive ? ' mobile-menu__link--active' : ''}`}
            >
              <span className="mobile-menu__index" aria-hidden="true">0{index + 1}</span>
              {item.label}
            </NavLink>
          ))}
          <a className="mobile-menu__call" href={phoneHref} onClick={closeMenu}>
            <PhoneIcon />
            Обади се
          </a>
        </nav>
      </div>

      <div id="main-content" className="route-view" key={location.pathname} tabIndex={-1} inert={menuOpen}>
        <Outlet />
      </div>

      <footer className="footer" inert={menuOpen}>
        <div className="footer__inner">
          <section className="footer__column footer__column--company" aria-labelledby="footer-company">
            <div className="footer__brand">
              <BrandLogo />
              <h2 id="footer-company">Професионални ДДД услуги</h2>
            </div>
            <p>Професионални решения за контрол на вредители и хигиенна обработка.</p>
            <div className="footer__tags" aria-label="Основни услуги">
              <span>Дезинфекция</span>
              <span>Дезинсекция</span>
              <span>Дератизация</span>
            </div>
          </section>

          <nav className="footer__column footer__nav" aria-labelledby="footer-navigation">
            <h2 id="footer-navigation">Навигация</h2>
            <div className="footer__links">
              {navItems.map((item) => (
                <NavLink key={item.to} to={item.to} end={item.to === '/'} className="footer__link">
                  {item.label}
                </NavLink>
              ))}
            </div>
          </nav>

          <section className="footer__column footer__contacts" aria-labelledby="footer-contacts">
            <h2 id="footer-contacts">Контакти</h2>
            <a className="footer__contact" href={phoneHref}>
              <PhoneIcon />
              {contactDetails.phone}
            </a>
            <a className="footer__contact" href={`mailto:${contactDetails.email}`}>
              <MailIcon />
              {contactDetails.email}
            </a>
          </section>
        </div>
        <div className="footer__bottom">
          <span>© {new Date().getFullYear()} Професионални ДДД услуги</span>
          <span>Дезинфекция • Дезинсекция • Дератизация</span>
        </div>
      </footer>

      {/* На „Контакти“ големите бутони за телефон и имейл са на екрана — лентата би ги дублирала. */}
      {!isContactPage && (
        <div className="mobile-action-bar" inert={menuOpen}>
          <a className="mobile-action mobile-action--primary" href={phoneHref}>
            <PhoneIcon />
            Обади се
          </a>
          <a className="mobile-action" href={`mailto:${contactDetails.email}`}>
            <MailIcon />
            Имейл
          </a>
        </div>
      )}
    </div>
  )
}
