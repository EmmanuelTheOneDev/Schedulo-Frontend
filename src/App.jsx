import { Route, Routes } from 'react-router-dom'
import TopBar from './components/TopBar.jsx'
import HomePage from './pages/HomePage.jsx'
import AboutPage from './pages/AboutPage.jsx'
import AuthPage from './pages/AuthPage.jsx'
import BookPage from './pages/BookPage.jsx'
import ConfirmationPage from './pages/ConfirmationPage.jsx'
import ProviderPage from './pages/ProviderPage.jsx'

export default function App() {
  return (
    <div className="app">
      <div className="ambient" aria-hidden="true">
        <span className="ambient__blob ambient__blob--mint" />
        <span className="ambient__blob ambient__blob--butter" />
        <span className="ambient__blob ambient__blob--coral" />
        <span className="ambient__blob ambient__blob--lilac" />
      </div>
      <TopBar />
      <main className="app__main">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/book/:slug" element={<BookPage />} />
          <Route path="/confirmation" element={<ConfirmationPage />} />
          <Route path="/dashboard" element={<ProviderPage />} />
          <Route
            path="*"
            element={
              <section className="page">
                <h1 className="page__title">Nothing here</h1>
                <p className="lede">That page doesn’t exist. Head back to the start.</p>
                <a className="button" href="/">
                  Go home
                </a>
              </section>
            }
          />
        </Routes>
      </main>
      <footer className="footer">
        <span>Schedulo</span>
        <span>Appointments without the back-and-forth.</span>
      </footer>
    </div>
  )
}
