import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Sun, Moon, Menu, X } from 'lucide-react';
import Logo from '../Logo';
import { useAuth } from '../../hooks/useAuth';

const NAV_ITEMS = [
  { label: 'Community', href: '#community' },
  { label: 'AI Analyzer', href: '#ai-analyzer' },
  { label: 'Matching', href: '#matching' },
  { label: 'Collaboration', href: '#collaboration' },
];

const LandingNavbar = ({ darkMode, onToggleTheme }) => {
  const { user, loading } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="landing-nav sticky top-0 z-50 border-b border-[var(--sw-border)]">
      <div className="max-w-[1160px] mx-auto px-5 sm:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          <a href="#top" className="inline-flex items-center focus:outline-none">
            <Logo size="md" />
          </a>

          {/* Desktop navigation */}
          <nav aria-label="Primary" className="hidden md:flex items-center gap-7">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="text-sm font-medium text-[var(--sw-text-muted)] hover:text-[var(--sw-text)] transition-colors"
              >
                {item.label}
              </a>
            ))}
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
              title={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[var(--sw-border)] bg-[var(--sw-surface)] text-[var(--sw-text-secondary)] hover:text-[var(--sw-text)] hover:border-[var(--sw-border-strong)] transition-colors"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {!loading && user ? (
              <Link
                to="/dashboard"
                className="hidden sm:inline-flex items-center px-4 py-2 rounded-lg text-sm font-semibold bg-[var(--sw-accent)] hover:bg-[var(--sw-accent-hover)] text-[var(--sw-accent-text)] transition-colors"
              >
                Go to dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="hidden sm:inline-flex items-center px-3.5 py-2 rounded-lg text-sm font-medium text-[var(--sw-text-secondary)] hover:text-[var(--sw-text)] transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="hidden sm:inline-flex items-center px-4 py-2 rounded-lg text-sm font-semibold bg-[var(--sw-accent)] hover:bg-[var(--sw-accent-hover)] text-[var(--sw-accent-text)] transition-colors"
                >
                  Join SkillWeave
                </Link>
              </>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[var(--sw-border)] bg-[var(--sw-surface)] text-[var(--sw-text)]"
            >
              {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {mobileOpen && (
          <div className="md:hidden border-t border-[var(--sw-border)] py-4 space-y-3">
            <nav aria-label="Mobile" className="flex flex-col gap-1">
              {NAV_ITEMS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="px-2 py-2 rounded-lg text-sm font-medium text-[var(--sw-text-secondary)] hover:text-[var(--sw-text)] hover:bg-[var(--sw-surface-secondary)] transition-colors"
                >
                  {item.label}
                </a>
              ))}
            </nav>

            <div className="pt-2 border-t border-[var(--sw-border)] flex flex-col gap-2">
              {!loading && user ? (
                <Link
                  to="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex items-center justify-center px-4 py-2.5 rounded-lg text-sm font-semibold bg-[var(--sw-accent)] hover:bg-[var(--sw-accent-hover)] text-[var(--sw-accent-text)] transition-colors"
                >
                  Go to dashboard
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="inline-flex items-center justify-center px-4 py-2.5 rounded-lg text-sm font-medium border border-[var(--sw-border)] bg-[var(--sw-surface)] text-[var(--sw-text)]"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileOpen(false)}
                    className="inline-flex items-center justify-center px-4 py-2.5 rounded-lg text-sm font-semibold bg-[var(--sw-accent)] hover:bg-[var(--sw-accent-hover)] text-[var(--sw-accent-text)]"
                  >
                    Join SkillWeave
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
};

export default LandingNavbar;
