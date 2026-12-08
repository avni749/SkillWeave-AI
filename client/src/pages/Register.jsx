import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../hooks/useAuth';
import { Code2, Loader2, ArrowRight } from 'lucide-react';

const Register = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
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
    <div className="min-h-[calc(100vh-4rem)] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 bg-[var(--color-base)]">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center">
          <div className="w-11 h-11 rounded-xl bg-[var(--color-primary-500)]/10 border border-[var(--color-primary-500)]/25 flex items-center justify-center">
            <Code2 className="h-6 w-6 text-[var(--color-primary-500)]" />
          </div>
        </div>
        <h1 className="mt-5 text-center text-3xl font-bold text-[var(--color-text-main)] tracking-tight">
          Create your account
        </h1>
        <p className="mt-2 text-center text-sm text-[var(--color-text-muted)]">
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-semibold text-[var(--color-primary-500)] hover:text-[var(--color-primary-400)] transition-colors"
          >
            Sign in
          </Link>
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-[var(--color-card)] py-8 px-6 sm:px-9 rounded-2xl border border-[var(--color-border)] shadow-sm">
          <form className="space-y-5" onSubmit={handleSubmit}>
            {error && (
              <div
                role="alert"
                className="bg-[var(--color-error-bg)] border border-[var(--color-error)]/30 text-[var(--color-error)] rounded-lg p-3 text-sm text-center font-medium"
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
                className="block w-full px-3.5 py-2.5 border border-[var(--color-border-strong)] rounded-lg bg-[var(--color-base)] text-[var(--color-text-main)] placeholder-[var(--color-text-light)] text-sm focus:outline-none focus:border-[var(--color-primary-500)] transition-colors"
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
                className="block w-full px-3.5 py-2.5 border border-[var(--color-border-strong)] rounded-lg bg-[var(--color-base)] text-[var(--color-text-main)] placeholder-[var(--color-text-light)] text-sm focus:outline-none focus:border-[var(--color-primary-500)] transition-colors"
              />
            </div>

            <div>
              <label
                htmlFor="register-password"
                className="block text-sm font-medium text-[var(--color-text-main)] mb-1.5"
              >
                Password
              </label>
              <input
                id="register-password"
                type="password"
                required
                autoComplete="new-password"
                placeholder="At least 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="block w-full px-3.5 py-2.5 border border-[var(--color-border-strong)] rounded-lg bg-[var(--color-base)] text-[var(--color-text-main)] placeholder-[var(--color-text-light)] text-sm focus:outline-none focus:border-[var(--color-primary-500)] transition-colors"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-sm font-semibold text-white bg-[var(--color-primary-600)] hover:bg-[var(--color-primary-500)] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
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
  );
};

export default Register;
