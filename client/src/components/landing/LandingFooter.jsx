import { Link } from 'react-router-dom';
import Logo from '../Logo';
import { useAuth } from '../../hooks/useAuth';

const LandingFooter = () => {
  const { user, loading } = useAuth();

  return (
    <footer className="border-t border-[var(--sw-border)] mt-6 py-10">
      <div className="max-w-[1120px] mx-auto px-5 sm:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-8 border-b border-[var(--sw-border)]">
          <div className="md:col-span-5 space-y-3">
            <Logo size="sm" />
            <p className="text-sm leading-relaxed text-[var(--sw-text-muted)] max-w-[360px]">
              An AI-powered developer networking and collaboration platform helping builders find
              complementary teammates and close skill gaps.
            </p>
          </div>

          <div className="md:col-span-4">
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--sw-text-muted)] mb-3">
              Platform
            </p>
            <ul className="grid grid-cols-2 gap-y-2 gap-x-4 text-sm text-[var(--sw-text-secondary)]">
              <li>
                <a href="#community" className="hover:text-[var(--sw-text)] transition-colors">
                  Community
                </a>
              </li>
              <li>
                <a href="#ai-analyzer" className="hover:text-[var(--sw-text)] transition-colors">
                  AI Analyzer
                </a>
              </li>
              <li>
                <a href="#matching" className="hover:text-[var(--sw-text)] transition-colors">
                  Matching
                </a>
              </li>
              <li>
                <a href="#collaboration" className="hover:text-[var(--sw-text)] transition-colors">
                  Collaboration
                </a>
              </li>
              {!loading && user ? (
                <li>
                  <Link to="/dashboard" className="hover:text-[var(--sw-text)] transition-colors">
                    Go to dashboard
                  </Link>
                </li>
              ) : (
                <>
                  <li>
                    <Link to="/login" className="hover:text-[var(--sw-text)] transition-colors">
                      Sign In
                    </Link>
                  </li>
                  <li>
                    <Link to="/register" className="hover:text-[var(--sw-text)] transition-colors">
                      Join SkillWeave
                    </Link>
                  </li>
                </>
              )}
            </ul>
          </div>

          <div className="md:col-span-3">
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--sw-text-muted)] mb-3">
              Connect
            </p>
            <ul className="space-y-2 text-sm text-[var(--sw-text-secondary)]">
              <li>
                <a
                  href="https://github.com"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-[var(--sw-text)] transition-colors"
                >
                  GitHub
                </a>
              </li>
              <li>
                <a
                  href="https://linkedin.com"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-[var(--sw-text)] transition-colors"
                >
                  LinkedIn
                </a>
              </li>
              <li>
                <a
                  href="https://x.com"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-[var(--sw-text)] transition-colors"
                >
                  X (Twitter)
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[var(--sw-text-muted)]">
          <p>&copy; {new Date().getFullYear()} SkillWeave AI. All rights reserved.</p>
          <p>Developer networking, skill intelligence &amp; project collaboration.</p>
        </div>
      </div>
    </footer>
  );
};

export default LandingFooter;
