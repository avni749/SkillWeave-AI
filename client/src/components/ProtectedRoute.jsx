import { Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import AppLayout from './AppLayout';

const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-[var(--color-base)]">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-[var(--color-primary-500)] border-t-transparent"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <AppLayout>{children}</AppLayout>;
};

export default ProtectedRoute;
