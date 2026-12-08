import { useState } from 'react';
import { Link } from 'react-router-dom';
import { KeyRound, ArrowLeft, CheckCircle2 } from 'lucide-react';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (email.trim()) {
      setSubmitted(true);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 bg-[var(--color-base)]">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center">
          <div className="w-11 h-11 rounded-xl bg-[var(--color-primary-500)]/10 border border-[var(--color-primary-500)]/25 flex items-center justify-center">
            <KeyRound className="h-5 w-5 text-[var(--color-primary-500)]" />
          </div>
        </div>
        <h1 className="mt-5 text-center text-3xl font-bold text-[var(--color-text-main)] tracking-tight">
          Reset your password
        </h1>
        <p className="mt-2 text-center text-sm text-[var(--color-text-muted)]">
          Enter your email address to request password recovery instructions.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-[var(--color-card)] py-8 px-6 sm:px-9 rounded-2xl border border-[var(--color-border)] shadow-sm">
          {submitted ? (
            <div className="text-center space-y-4">
              <CheckCircle2 className="w-10 h-10 text-[var(--color-success)] mx-auto" />
              <p className="text-sm text-[var(--color-text-main)]">
                If an account exists for <span className="font-semibold">{email}</span>, recovery instructions will be handled by your administrator.
              </p>
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--color-primary-500)] hover:text-[var(--color-primary-400)]"
              >
                <ArrowLeft className="w-4 h-4" /> Back to sign in
              </Link>
            </div>
          ) : (
            <form className="space-y-5" onSubmit={handleSubmit}>
              <div>
                <label
                  htmlFor="forgot-email"
                  className="block text-sm font-medium text-[var(--color-text-main)] mb-1.5"
                >
                  Email address
                </label>
                <input
                  id="forgot-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@domain.dev"
                  className="block w-full px-3.5 py-2.5 border border-[var(--color-border)] rounded-lg bg-[var(--color-base)] text-[var(--color-text-main)] placeholder-[var(--color-text-light)] text-sm focus:outline-none focus:border-[var(--color-primary-500)] transition-colors"
                />
              </div>

              <button
                type="submit"
                className="w-full flex justify-center py-2.5 px-4 rounded-lg text-sm font-semibold text-white bg-[var(--color-primary-600)] hover:bg-[var(--color-primary-500)] transition-colors"
              >
                Send reset link
              </button>

              <div className="text-center pt-1">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--color-primary-500)] hover:text-[var(--color-primary-400)]"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back to sign in
                </Link>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
