import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Sun, Moon, Menu, X } from 'lucide-react';
import Logo from './Logo';
import { useAuth } from '../hooks/useAuth';

const Navbar = () => {
  const { user, loading } = useAuth();
  const location = useLocation();
  const isLanding = location.pathname === '/';
  const [activeHash, setActiveHash] = useState(() => location.hash || '#features');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(() =>
    document.documentElement.classList.contains('dark')
  );

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (isLanding && location.hash) {
      setActiveHash(location.hash);
    }
  }, [isLanding, location.hash]);

  const toggleTheme = () => {
    const nextDark = !darkMode;
    if (nextDark) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
    setDarkMode(nextDark);
  };

  const navLinks = [
    { label: 'Features', hash: '#features' },
    { label: 'How It Works', hash: '#how-it-works' },
    { label: 'Collaborate', hash: '#collaborate' },
  ];

  return (
    <nav className="bg-[var(--color-sidebar)] border-b border-[var(--color-border)] sticky top-0 z-50">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-12">
        <div className="relative flex justify-between items-center h-16">
          <Link to="/" className="flex items-center group">
            <Logo size="md" />
          </Link>

          <div className="hidden md:flex items-center gap-7 md:absolute md:left-1/2 md:-translate-x-1/2">
            {navLinks.map((item) => {
              const isActive = isLanding && activeHash === item.hash;
              const linkClass = `relative py-1 text-sm font-medium transition-colors duration-200 ${
                isActive
                  ? 'text-[var(--color-text-main)]'
                  : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-main)]'
              }`;
              const underline = (
                <span
                  aria-hidden="true"
                  className={`absolute left-0 right-0 -bottom-0.5 h-[2px] rounded-full bg-[var(--color-accent-500)] transition-all duration-200 ease-out origin-center ${
                    isActive ? 'scale-x-100 opacity-100' : 'scale-x-0 opacity-0'
                  }`}
                />
              );

              return isLanding ? (
                <a
                  key={item.hash}
                  href={item.hash}
                  onClick={() => setActiveHash(item.hash)}
                  className={linkClass}
                >
                  {item.label}
                  {underline}
                </a>
              ) : (
                <Link
                  key={item.hash}
                  to={`/${item.hash}`}
                  onClick={() => setActiveHash(item.hash)}
                  className={linkClass}
                >
                  {item.label}
                  {underline}
                </Link>
              );
            })}
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] transition-colors rounded-lg hover:bg-[var(--color-card-hover)]"
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              title={darkMode ? 'Light mode' : 'Dark mode'}
            >
              {darkMode ? <Sun className="w-4.5 h-4.5" /> : <Moon className="w-4.5 h-4.5" />}
            </button>

            {loading ? (
              <div
                aria-hidden="true"
                className="hidden sm:inline-flex items-center gap-2"
              >
                <span className="h-9 w-[148px] rounded-lg bg-[var(--color-card-hover)] animate-pulse" />
              </div>
            ) : user ? (
              <Link
                to="/dashboard"
                className="hidden sm:inline-flex bg-[var(--color-primary-600)] hover:bg-[var(--color-primary-500)] text-white px-4 py-2 rounded-lg font-semibold text-sm transition-colors"
              >
                Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="hidden sm:inline-flex text-sm text-[var(--color-text-secondary)] hover:text-[var(--color-text-main)] font-medium transition-colors px-3 py-2 rounded-lg hover:bg-[var(--color-card-hover)]"
                >
                  Log in
                </Link>
                <Link
                  to="/register"
                  className="hidden sm:inline-flex bg-[var(--color-accent-500)] hover:bg-[var(--color-accent-400)] text-white px-4 py-2 rounded-lg font-semibold text-sm transition-colors"
                >
                  Sign up
                </Link>
              </>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="md:hidden p-2 text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] rounded-lg hover:bg-[var(--color-card-hover)]"
              aria-label="Toggle navigation menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-[var(--color-border)] bg-[var(--color-sidebar)] px-4 py-4 space-y-2">
          {navLinks.map((item) => {
            const isActive = isLanding && activeHash === item.hash;
            const mobileLinkClass = `block px-3 py-2 rounded-lg text-sm font-medium transition-colors duration-200 ${
              isActive
                ? 'text-[var(--color-text-main)] border-l-2 border-[var(--color-accent-500)] bg-[var(--color-card-hover)]/60'
                : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-main)] hover:bg-[var(--color-card-hover)]'
            }`;

            return isLanding ? (
              <a
                key={item.hash}
                href={item.hash}
                onClick={() => {
                  setActiveHash(item.hash);
                  setMobileOpen(false);
                }}
                className={mobileLinkClass}
              >
                {item.label}
              </a>
            ) : (
              <Link
                key={item.hash}
                to={`/${item.hash}`}
                onClick={() => {
                  setActiveHash(item.hash);
                  setMobileOpen(false);
                }}
                className={mobileLinkClass}
              >
                {item.label}
              </Link>
            );
          })}
          <div className="pt-2 border-t border-[var(--color-border)] flex gap-2">
            {loading ? (
              <span
                aria-hidden="true"
                className="flex-1 h-9 rounded-lg bg-[var(--color-card-hover)] animate-pulse"
              />
            ) : user ? (
              <Link
                to="/dashboard"
                onClick={() => setMobileOpen(false)}
                className="flex-1 text-center py-2 rounded-lg bg-[var(--color-primary-600)] hover:bg-[var(--color-primary-500)] text-white text-sm font-semibold transition-colors"
              >
                Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center py-2 rounded-lg border border-[var(--color-border)] text-sm font-medium text-[var(--color-text-main)] hover:bg-[var(--color-card-hover)] transition-colors"
                >
                  Log in
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center py-2 rounded-lg bg-[var(--color-accent-500)] hover:bg-[var(--color-accent-400)] text-white text-sm font-semibold transition-colors"
                >
                  Sign up
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
