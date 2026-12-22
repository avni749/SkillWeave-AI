import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../hooks/useAuth';
import { Loader2, ArrowRight } from 'lucide-react';

const Register = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
      await register(name, email, password);
      toast.success('Account created! Welcome to SkillWeave AI.');
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to register');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[var(--color-base)] flex items-center py-10 sm:py-14 px-5 sm:px-8">
      <div className="max-w-[1080px] w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
        {/* Left Product Preview Panel */}
        <div className="lg:col-span-6 order-2 lg:order-1">
          <div className="rounded-2xl border border-[var(--color-border)] p-7 sm:p-10 bg-[var(--color-card)] dark:bg-[#211824]">
            <h2
              style={{ fontFamily: "'Playfair Display', Georgia, Cambria, serif" }}
              className="text-3xl sm:text-[34px] font-medium leading-[1.18] tracking-[-0.02em] text-[var(--color-text-main)] mb-3"
            >
              Find developers whose skills complement yours.
            </h2>
            <p className="text-sm text-[var(--color-text-muted)] leading-relaxed mb-7">
              SkillWeave AI connects your skills and repositories with builders who fill the gaps in your next project.
            </p>

            {/* Realistic Product Interface Preview */}
            <div className="space-y-4">
              {/* Complementary Match Preview */}
              <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-base)] dark:bg-[#2C2030] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--color-text-main)]">
                    Complementary Match
                  </span>
                  <span className="font-mono text-xs font-semibold text-[#0D9488] dark:text-[#24B99A]">
                    86% match
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] dark:bg-[#211824] p-3">
                    <div className="flex items-center gap-2.5 mb-2">
                      <div className="w-7 h-7 rounded-full bg-[#0D9488]/15 dark:bg-[#24B99A]/15 text-[#0D9488] dark:text-[#24B99A] flex items-center justify-center text-xs font-bold shrink-0">
                        A
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[var(--color-text-main)] truncate">Ananya R.</p>
                        <p className="text-[11px] text-[var(--color-text-muted)] truncate">Frontend Engineer</p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-[var(--color-base)] dark:bg-[#160F19] text-[var(--color-text-secondary)] border border-[var(--color-border)]">
                        React
                      </span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-[var(--color-base)] dark:bg-[#160F19] text-[var(--color-text-secondary)] border border-[var(--color-border)]">
                        TypeScript
                      </span>
                    </div>
                  </div>

                  <div className="rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] dark:bg-[#211824] p-3">
                    <div className="flex items-center gap-2.5 mb-2">
                      <div className="w-7 h-7 rounded-full bg-[#B84A83]/15 dark:bg-[#EE9DC4]/15 text-[#B84A83] dark:text-[#EE9DC4] flex items-center justify-center text-xs font-bold shrink-0">
                        R
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[var(--color-text-main)] truncate">Rohan K.</p>
                        <p className="text-[11px] text-[var(--color-text-muted)] truncate">Backend & APIs</p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-[var(--color-base)] dark:bg-[#160F19] text-[var(--color-text-secondary)] border border-[var(--color-border)]">
                        Node.js
                      </span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-[var(--color-base)] dark:bg-[#160F19] text-[var(--color-text-secondary)] border border-[var(--color-border)]">
                        MongoDB
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Active Project Workspace Preview */}
              <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-base)] dark:bg-[#2C2030] p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[var(--color-text-main)] truncate">
                    Realtime Code Review Hub
                  </p>
                  <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-[#0D9488]/12 text-[#0D9488] dark:bg-[#24B99A]/15 dark:text-[#24B99A] shrink-0">
                    Active Workspace
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="px-2 py-0.5 rounded text-[11px] font-medium border border-dashed border-[#B84A83] text-[#B84A83] dark:border-[#EE9DC4] dark:text-[#EE9DC4]">
                    Looking for: DevOps & CI
                  </span>
                  <span className="text-[11px] text-[var(--color-text-muted)]">
                    3 collaborators · Tasks & Chat
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Registration Form */}
        <div className="lg:col-span-6 order-1 lg:order-2">
          <div className="max-w-[440px] mx-auto lg:mx-0 w-full">
            <h1
              style={{ fontFamily: "'Playfair Display', Georgia, Cambria, serif" }}
              className="text-3xl sm:text-[36px] font-medium tracking-[-0.02em] leading-tight text-[var(--color-text-main)]"
            >
              Create your account
            </h1>

            <p className="mt-2 text-sm text-[var(--color-text-muted)]">
              Already have an account?{' '}
              <Link
                to="/login"
                className="font-semibold text-[#B84A83] dark:text-[#EE9DC4] hover:underline transition-colors"
              >
                Sign in
              </Link>
            </p>

            <form className="mt-7 space-y-5" onSubmit={handleSubmit}>
              {error && (
                <div
                  role="alert"
                  className="bg-[var(--color-error-bg)] border border-[var(--color-error)]/30 text-[var(--color-error)] rounded-lg p-3 text-sm font-medium"
                >
                  {error}
                </div>
              )}

              <div>
                <label
                  htmlFor="register-name"
                  className="block text-sm font-medium text-[var(--color-text-main)] mb-1.5"
                >
                  Full name
                </label>
                <input
                  id="register-name"
                  type="text"
                  required
                  autoComplete="name"
                  placeholder="Ada Lovelace"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="block w-full h-11 px-3.5 border border-[var(--color-border-strong)] rounded-lg bg-[var(--color-card)] text-[var(--color-text-main)] placeholder-[var(--color-text-light)] text-sm focus:outline-none focus:border-[#24B99A] transition-colors"
                />
              </div>

              <div>
                <label
                  htmlFor="register-email"
                  className="block text-sm font-medium text-[var(--color-text-main)] mb-1.5"
                >
                  Email address
                </label>
                <input
                  id="register-email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="you@domain.dev"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="block w-full h-11 px-3.5 border border-[var(--color-border-strong)] rounded-lg bg-[var(--color-card)] text-[var(--color-text-main)] placeholder-[var(--color-text-light)] text-sm focus:outline-none focus:border-[#24B99A] transition-colors"
                />
              </div>

              <div>
                <label
                  htmlFor="register-password"
                  className="block text-sm font-medium text-[var(--color-text-main)] mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="register-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    placeholder="At least 6 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="block w-full h-11 pl-3.5 pr-16 border border-[var(--color-border-strong)] rounded-lg bg-[var(--color-card)] text-[var(--color-text-main)] placeholder-[var(--color-text-light)] text-sm focus:outline-none focus:border-[#24B99A] transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#0D9488] dark:text-[#24B99A] hover:opacity-80 transition-opacity"
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
                <p className="mt-1.5 text-xs text-[var(--color-text-muted)]">
                  Use at least 6 characters.
                </p>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-11 flex items-center justify-center gap-2 px-4 rounded-lg text-sm font-semibold text-white bg-[#B84A83] hover:bg-[#A13D71] dark:text-[#160F19] dark:bg-[#EE9DC4] dark:hover:bg-[#F3B3D2] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    Create account <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;
