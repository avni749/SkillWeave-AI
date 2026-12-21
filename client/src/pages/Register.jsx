import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../hooks/useAuth';
import { Loader2, ArrowRight, Sparkles, Link2, Briefcase } from 'lucide-react';

const FEATURES = [
  {
    title: 'Understand your skill gaps',
    description: 'AI analysis of your skills and projects.',
    icon: Sparkles,
    tone: 'teal',
  },
  {
    title: 'Match with the right people',
    description: 'See why a developer fits your project.',
    icon: Link2,
    tone: 'rose',
  },
  {
    title: 'Build together',
    description: 'Send requests and work in project workspaces.',
    icon: Briefcase,
    tone: 'teal',
  },
];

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
        {/* Left Feature Panel */}
        <div className="lg:col-span-6 order-2 lg:order-1">
          <div
            className="rounded-2xl border border-[var(--color-border)] p-8 sm:p-11 bg-[radial-gradient(circle_at_20%_15%,rgba(184,74,131,0.08),transparent_50%),radial-gradient(circle_at_85%_85%,rgba(36,185,154,0.08),transparent_50%),#FFFFFF] dark:bg-[radial-gradient(circle_at_85%_85%,rgba(36,185,154,0.10),transparent_55%),linear-gradient(155deg,#28172D_0%,#241B27_55%,#1C2426_100%)]"
          >
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0D9488] dark:text-[#24B99A] mb-4">
              Developer Collaboration
            </p>

            <h2
              style={{ fontFamily: "'Playfair Display', Georgia, Cambria, serif" }}
              className="text-3xl sm:text-[36px] font-medium leading-[1.18] tracking-[-0.02em] text-[var(--color-text-main)] mb-8"
            >
              Find developers whose skills complement yours.
            </h2>

            <div className="space-y-6">
              {FEATURES.map((item) => {
                const Icon = item.icon;
                const isRose = item.tone === 'rose';
                return (
                  <div key={item.title} className="flex items-start gap-4">
                    <div
                      className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                        isRose
                          ? 'bg-[#B84A83]/12 text-[#B84A83] dark:bg-[#EE9DC4]/12 dark:text-[#EE9DC4]'
                          : 'bg-[#0D9488]/10 text-[#0D9488] dark:bg-[#24B99A]/12 dark:text-[#24B99A]'
                      }`}
                    >
                      <Icon className="w-4 h-4" strokeWidth={1.8} />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-[var(--color-text-main)]">
                        {item.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-[var(--color-text-muted)] mt-0.5">
                        {item.description}
                      </p>
                    </div>
                  </div>
                );
              })}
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
