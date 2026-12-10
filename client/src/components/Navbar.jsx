import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Code2, Sun, Moon, Menu, X } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

const Navbar = () => {
  const { user, loading } = useAuth();
  const location = useLocation();
  const isLanding = location.pathname === '/';
  const [openMenuPath, setOpenMenuPath] = useState(null);
  const mobileOpen = openMenuPath === location.pathname;
  const setMobileOpen = (valueOrUpdater) => {
    setOpenMenuPath((prev) => {
      const currentlyOpen = prev === location.pathname;
      const nextOpen =
        typeof valueOrUpdater === 'function' ? valueOrUpdater(currentlyOpen) : valueOrUpdater;
      return nextOpen ? location.pathname : null;
    });
  };
  const [darkMode, setDarkMode] = useState(() =>
    document.documentElement.classList.contains('dark')
  );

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
    <nav className="bg-[var(--color-sidebar)]/90 backdrop-blur-md border-b border-[var(--color-border)] sticky top-0 z-50">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-12">
        <div className="relative flex justify-between items-center h-16">
          <Link to="/" className="flex items-center gap-2.5 group">
            <span className="w-8 h-8 rounded-lg bg-[var(--color-primary-500)]/10 border border-[var(--color-primary-500)]/25 flex items-center justify-center">
              <Code2 className="h-4.5 w-4.5 text-[var(--color-primary-500)] group-hover:text-[var(--color-primary-400)] transition-colors" />
            </span>
            <span className="font-display font-bold text-lg text-[var(--color-text-main)] tracking-tight">
              SkillWeave <span className="text-[var(--color-primary-500)]">AI</span>
            </span>
          </Link>

          <div className="hidden md:flex items-center gap-7 md:absolute md:left-1/2 md:-translate-x-1/2">
            {navLinks.map((item) =>
              isLanding ? (
                <a
                  key={item.hash}
                  href={item.hash}
                  className="text-sm font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] transition-colors"
                >
                  {item.label}
                </a>
              ) : (
                <Link
                  key={item.hash}
                  to={`/${item.hash}`}
                  className="text-sm font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] transition-colors"
                >
                  {item.label}
                </Link>
              )
            )}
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
                  className="hidden sm:inline-flex bg-[var(--color-primary-600)] hover:bg-[var(--color-primary-500)] text-white px-4 py-2 rounded-lg font-semibold text-sm transition-colors"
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
          {navLinks.map((item) =>
            isLanding ? (
              <a
                key={item.hash}
                href={item.hash}
                onClick={() => setMobileOpen(false)}
                className="block px-3 py-2 rounded-lg text-sm font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-main)] hover:bg-[var(--color-card-hover)]"
              >
                {item.label}
              </a>
            ) : (
              <Link
                key={item.hash}
                to={`/${item.hash}`}
                onClick={() => setMobileOpen(false)}
                className="block px-3 py-2 rounded-lg text-sm font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-main)] hover:bg-[var(--color-card-hover)]"
              >
                {item.label}
              </Link>
            )
          )}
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
                  className="flex-1 text-center py-2 rounded-lg bg-[var(--color-primary-600)] hover:bg-[var(--color-primary-500)] text-white text-sm font-semibold transition-colors"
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
