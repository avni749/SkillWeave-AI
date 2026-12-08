import { Link } from 'react-router-dom';
import { Home } from 'lucide-react';

const NotFound = () => {
  return (
    <div className="min-h-[calc(100vh-4rem)] flex flex-col items-center justify-center bg-[var(--color-base)] px-4">
      <div className="text-center max-w-md">
        <p className="font-mono text-sm font-semibold text-[var(--color-primary-500)] uppercase tracking-widest mb-2">
          Error 404
        </p>
        <h1 className="text-7xl sm:text-8xl font-bold text-[var(--color-text-main)] tracking-tight">
          404
        </h1>
        <h2 className="text-2xl font-semibold text-[var(--color-text-main)] mt-3 mb-2">
          Page not found
        </h2>
        <p className="text-[var(--color-text-muted)] text-sm mb-8 leading-relaxed">
          The page you are looking for does not exist or may have been moved.
        </p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 bg-[var(--color-primary-600)] hover:bg-[var(--color-primary-500)] text-white px-5 py-2.5 rounded-lg text-sm font-semibold transition-colors"
        >
          <Home className="w-4 h-4" />
          Back to Home
        </Link>
      </div>
    </div>
  );
};

export default NotFound;
