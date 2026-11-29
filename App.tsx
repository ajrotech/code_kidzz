import KidexIcon from './components/KidexIcon';
import { Link, NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Component, ErrorInfo, ReactNode, Suspense, lazy, useEffect, useRef, useState } from 'react';
import { navLinks, CONTACT } from './data';
import HomePage from './pages/HomePage';
import ServicesPage from './pages/ServicesPage';
import ProjectsPage from './pages/ProjectsPage';
import DemoPage from './pages/DemoPage';
import EnrollmentPage from './pages/EnrollmentPage';
import ContactPage from './pages/ContactPage';
import NotFoundPage from './pages/NotFoundPage';

// Admin dashboard is code-split: public visitors never download its JS.
const StaffPage = lazy(() => import('./pages/StaffPage'));
const LocalDemo = import.meta.env.DEV && import.meta.env.VITE_ENABLE_LOCAL_DEMO === 'true'
  ? lazy(() => import('./pages/LocalDemoPage'))
  : null;

// Courses and Schools were merged into Services — keep old links/bookmarks working.
function RedirectToServices({ hash = '' }: { hash?: string }) {
  const location = useLocation();
  return <Navigate to={`/services${location.search}${hash}`} replace />;
}

function RedirectToDemo() {
  return <Navigate to="/demo" replace />;
}

class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(`${CONTACT.brand} app error:`, error, info);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="page">
          <section className="section page-intro">
            <span className="eyebrow">Something went wrong</span>
            <h1>This page hit a snag</h1>
            <p>Try reloading the page. If it keeps happening, let us know from the Contact page.</p>
            <button className="primary-btn" onClick={() => window.location.assign('/')}>Back to Home</button>
          </section>
        </div>
      );
    }
    return this.props.children;
  }
}

function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const el = document.getElementById(hash.slice(1));
      if (el) {
        el.scrollIntoView({ behavior: 'instant', block: 'start' });
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname, hash]);
  return null;
}

function AppShell() {
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const header = useRef<HTMLElement>(null);

  useEffect(() => setMenuOpen(false), [location.key]);
  useEffect(() => {
    if (!menuOpen) return;
    const dismiss = (event: PointerEvent) => {
      if (event.target instanceof Node && !header.current?.contains(event.target)) setMenuOpen(false);
    };
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, [menuOpen]);

  const socialEntries = Object.entries(CONTACT.social).filter(([, href]) => href && href !== '#');

  return (
    <div className="app-shell kidex-shell">
      <ScrollToTop />
      <a className="skip-link" href="#main-content">Skip to content</a>
      <header className="site-header" ref={header} onKeyDown={(event) => {
        if (event.key === 'Escape' && menuOpen) {
          setMenuOpen(false);
          menuButton.current?.focus();
        }
      }}>
        <Link className="brand" to="/" aria-label={`${CONTACT.brand} home`}>
          <img src="/logo.svg" alt="" className="brand-logo" width="40" height="40" />
          <strong>{CONTACT.brand}</strong>
        </Link>

        <div className="header-actions">
          <Link className="primary-btn header-cta" to="/enroll">Free trial <KidexIcon name="arrow" /></Link>
          <button ref={menuButton} type="button" className="menu-toggle" aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-controls="primary-navigation" aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}>
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
              <path d={menuOpen ? 'M6 6l12 12M6 18 18 6' : 'M4 6h16M4 12h16M4 18h16'} />
            </svg>
          </button>
        </div>

        <nav id="primary-navigation" className={`nav${menuOpen ? ' is-open' : ''}`} aria-label="Primary navigation">
          {navLinks.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.to === '/'} className="nav-link"
              onClick={() => setMenuOpen(false)}>
              {item.label}
            </NavLink>
          ))}
        </nav>
      </header>

      <main id="main-content" tabIndex={-1}>
        <ErrorBoundary key={location.pathname}>
          <Suspense fallback={<div className="page-loading" role="status" aria-live="polite">Loading…</div>}>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/services" element={<ServicesPage />} />
              <Route path="/courses" element={<RedirectToServices />} />
              <Route path="/schools" element={<RedirectToDemo />} />
              <Route path="/projects" element={<ProjectsPage />} />
              <Route path="/demo" element={<DemoPage />} />
              <Route path="/enroll" element={<EnrollmentPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/admin" element={<StaffPage />} />
              {LocalDemo && <Route path="/internal/local-demo" element={<LocalDemo />} />}
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
        </ErrorBoundary>
      </main>

      <footer className="site-footer">
        <div className="footer-top">
          <div className="footer-brand">
            <img src="/logo.svg" alt={`${CONTACT.brand} logo`} className="footer-logo" />
            <div>
              <h3>{CONTACT.brand}</h3>
              <p>Hands-on coding, AI and robotics for ages 6–16.</p>
            </div>
          </div>

          <nav className="footer-nav" aria-label="Footer navigation">
            {navLinks.map((item) => (
              <Link key={item.to} className="footer-link" to={item.to}>
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="footer-bottom">
          <p className="footer-copyright">© {new Date().getFullYear()} {CONTACT.brand}</p>
          <Link className="footer-link" to="/admin">Staff sign-in</Link>
          {socialEntries.length > 0 && (
            <div className="footer-social">
              {socialEntries.map(([label, href]) => (
                <a key={label} href={href} target="_blank" rel="noreferrer" aria-label={label} title={label}>
                  {label.charAt(0).toUpperCase()}
                </a>
              ))}
            </div>
          )}
        </div>
      </footer>
    </div>
  );
}

export default AppShell;
