import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';

const HeroSection = () => {
  const { user, loading } = useAuth();

  return (
    <section id="top" className="pt-8 pb-12 sm:pt-11 sm:pb-15">
      <div className="max-w-[900px] mx-auto px-5 sm:px-8 text-center">
        <h1 className="landing-serif text-4xl sm:text-5xl lg:text-[60px] font-medium tracking-[-0.02em] leading-[1.1] text-[var(--sw-text)] max-w-[760px] mx-auto mb-5">
          Find the developer your project is{' '}
          <em className="italic font-normal text-[var(--sw-accent-highlight)]">missing.</em>
        </h1>

        <p className="text-base sm:text-lg leading-relaxed text-[var(--sw-text-secondary)] max-w-[580px] mx-auto mb-7">
          SkillWeave AI reads your skills and projects, identifies skill gaps, and helps you
          discover developers whose strengths complement yours.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-4">
          {!loading && user ? (
            <Link
              to="/dashboard"
              className="inline-flex items-center px-6 py-3 rounded-lg text-sm font-semibold bg-[var(--sw-btn-bg)] hover:bg-[var(--sw-btn-hover)] text-[var(--sw-btn-text)] transition-colors"
            >
              Go to dashboard
            </Link>
          ) : (
            <Link
              to="/register"
              className="inline-flex items-center px-6 py-3 rounded-lg text-sm font-semibold bg-[var(--sw-btn-bg)] hover:bg-[var(--sw-btn-hover)] text-[var(--sw-btn-text)] transition-colors"
            >
              Create your profile
            </Link>
          )}

          <a
            href="#how-it-works"
            className="inline-flex items-center px-5 py-3 rounded-lg text-sm font-medium border border-[var(--sw-border-strong)] text-[var(--sw-text)] hover:bg-[var(--sw-surface-secondary)] transition-colors"
          >
            See how it works
          </a>
        </div>
      </div>

      {/* Developer Match Illustration */}
      <div className="max-w-[1040px] mx-auto px-5 sm:px-8 mt-8 sm:mt-10">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_190px_1fr] items-center gap-5 lg:gap-4">
          {/* Developer A */}
          <div className="landing-card p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full border border-[var(--sw-border-strong)] bg-[var(--sw-surface-secondary)] flex items-center justify-center shrink-0">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <circle cx="12" cy="8.5" r="3.5" stroke="#B84A83" strokeWidth="1.75" />
                    <path
                      d="M5.5 19.5C6.8 16.2 9.2 14.5 12 14.5C14.8 14.5 17.2 16.2 18.5 19.5"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                      className="text-[var(--sw-text)]"
                    />
                  </svg>
                </div>
                <div>
                  <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--sw-text-muted)] block">
                    Developer A
                  </span>
                  <h2 className="text-base font-semibold text-[var(--sw-text)] leading-tight">
                    Frontend developer
                  </h2>
                </div>
              </div>
              <span
                className="inline-block w-2 h-2 rounded-full bg-[var(--sw-accent)] shrink-0"
                aria-hidden="true"
              />
            </div>

            <div className="space-y-3">
              <div>
                <p className="text-xs font-medium text-[var(--sw-text-muted)] mb-1.5">Brings</p>
                <div className="flex flex-wrap gap-2">
                  {['React', 'UI design', 'JavaScript'].map((skill) => (
                    <span key={skill} className="landing-tag-solid px-2.5 py-1 text-xs font-medium">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-medium text-[var(--sw-text-muted)] mb-1.5">
                  Looking for <span className="text-[var(--sw-accent)]">· skill gap</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {['Node.js', 'MongoDB'].map((skill) => (
                    <span key={skill} className="landing-tag-gap px-2.5 py-1 text-xs font-medium">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Woven Project Bridge */}
          <div className="flex flex-col items-center justify-center gap-2 py-1">
            <svg
              width="160"
              height="44"
              viewBox="0 0 160 44"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="hidden lg:block"
              aria-hidden="true"
            >
              <path
                d="M4 12C40 12 52 32 80 32C108 32 120 12 156 12"
                stroke="#B84A83"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              <path
                d="M4 32C40 32 52 12 80 12C108 12 120 32 156 32"
                stroke="#DCC9AD"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              <circle cx="80" cy="22" r="5.5" fill="var(--sw-surface)" stroke="#B84A83" strokeWidth="1.8" />
              <circle cx="80" cy="22" r="2" fill="#DCC9AD" />
            </svg>

            <div className="landing-card px-3.5 py-2 text-center">
              <span className="font-mono text-[10px] uppercase tracking-[0.13em] text-[var(--sw-accent)] block">
                Complementary match
              </span>
              <span className="text-xs font-medium text-[var(--sw-text)]">Shared Project Build</span>
            </div>
          </div>

          {/* Developer B */}
          <div className="landing-card p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full border border-[var(--sw-border-strong)] bg-[var(--sw-surface-secondary)] flex items-center justify-center shrink-0">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <circle cx="12" cy="8.5" r="3.5" stroke="#DCC9AD" strokeWidth="1.75" />
                    <path
                      d="M5.5 19.5C6.8 16.2 9.2 14.5 12 14.5C14.8 14.5 17.2 16.2 18.5 19.5"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                      className="text-[var(--sw-text)]"
                    />
                  </svg>
                </div>
                <div>
                  <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--sw-text-muted)] block">
                    Developer B
                  </span>
                  <h2 className="text-base font-semibold text-[var(--sw-text)] leading-tight">
                    Backend developer
                  </h2>
                </div>
              </div>
              <span
                className="inline-block w-2 h-2 rounded-full bg-[var(--sw-champagne)] shrink-0"
                aria-hidden="true"
              />
            </div>

            <div className="space-y-3">
              <div>
                <p className="text-xs font-medium text-[var(--sw-text-muted)] mb-1.5">Brings</p>
                <div className="flex flex-wrap gap-2">
                  {['Node.js', 'MongoDB', 'REST APIs'].map((skill) => (
                    <span key={skill} className="landing-tag-solid px-2.5 py-1 text-xs font-medium">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-medium text-[var(--sw-text-muted)] mb-1.5">
                  Looking for <span className="text-[var(--sw-accent)]">· skill gap</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {['React', 'UI design'].map((skill) => (
                    <span key={skill} className="landing-tag-gap px-2.5 py-1 text-xs font-medium">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
