import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';

const FinalCtaSection = () => {
  const { user, loading } = useAuth();

  return (
    <section className="py-16 sm:py-22 border-t border-[var(--sw-border)]">
      <div className="max-w-[780px] mx-auto px-5 sm:px-8 text-center">
        <h2 className="landing-serif text-3xl sm:text-5xl font-medium tracking-[-0.02em] leading-[1.12] text-[var(--sw-text)] mb-5">
          Build with people whose skills complete yours.
        </h2>

        <p className="text-base sm:text-lg leading-relaxed text-[var(--sw-text-secondary)] max-w-[540px] mx-auto mb-8">
          Create your profile, showcase your work and discover the developers who can help bring
          your next project to life.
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
            <>
              <Link
                to="/register"
                className="inline-flex items-center px-6 py-3 rounded-lg text-sm font-semibold bg-[var(--sw-btn-bg)] hover:bg-[var(--sw-btn-hover)] text-[var(--sw-btn-text)] transition-colors"
              >
                Join SkillWeave AI
              </Link>

              <Link
                to="/login"
                className="inline-flex items-center px-5 py-3 rounded-lg text-sm font-medium border border-[var(--sw-border-strong)] text-[var(--sw-text)] hover:bg-[var(--sw-surface-secondary)] transition-colors"
              >
                Sign In
              </Link>
            </>
          )}
        </div>
      </div>
    </section>
  );
};

export default FinalCtaSection;
