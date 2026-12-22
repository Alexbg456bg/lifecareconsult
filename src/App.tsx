import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { AboutPage } from './pages/AboutPage'
import { ContactPage } from './pages/ContactPage'
import { HomePage } from './pages/HomePage'
import { ServicesPage } from './pages/ServicesPage'

// Само за разработка: тестова страница за компонентите на Antigravity. В готовия сайт не влиза и файлът ѝ.
const AntigravityLab = import.meta.env.DEV && lazy(() => import('./lab/AntigravityLab').then((m) => ({ default: m.AntigravityLab })))

function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="/za-nas" element={<AboutPage />} />
        <Route path="/uslugi" element={<ServicesPage />} />
        <Route path="/kontakti" element={<ContactPage />} />
        {AntigravityLab && (
          <Route
            path="/lab"
            element={
              <Suspense fallback={null}>
                <AntigravityLab />
              </Suspense>
            }
          />
        )}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}

export default App
