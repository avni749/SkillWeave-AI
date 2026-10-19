import { Link } from 'react-router-dom';
import { Code2 } from 'lucide-react';

const Navbar = () => {
  return (
    <nav className="dark bg-[var(--color-base)] border-b border-[var(--color-border)] sticky top-0 z-50">
      <div className="max-w-[1280px] mx-auto px-6 lg:px-16">
        <div className="flex justify-between items-center h-[72px]">
          <div className="flex items-center">
            <Link to="/" className="flex items-center gap-2 group">
              <Code2 className="h-7 w-7 text-[var(--color-primary-500)] group-hover:text-[var(--color-primary-400)] transition-colors" />
              <span className="font-bold text-xl text-[var(--color-text-main)] tracking-tight">SkillWeave AI</span>
            </Link>
          </div>
          
          <div className="hidden md:flex items-center gap-8">
            <a href="#features" className="text-sm font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] transition-colors">Features</a>
            <a href="#how-it-works" className="text-sm font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] transition-colors">How It Works</a>
            <a href="#developers" className="text-sm font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] transition-colors">Developers</a>
            <a href="#collaborate" className="text-sm font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] transition-colors">Collaborate</a>
          </div>

          <div className="flex items-center gap-4">
            <Link to="/login" className="text-sm text-[var(--color-text-muted)] hover:text-[var(--color-text-main)] font-medium transition-colors px-3 py-2">
              Login
            </Link>
            <Link to="/register" className="bg-[var(--color-primary-500)] hover:bg-[var(--color-primary-400)] text-[#061416] px-5 py-2.5 rounded-lg font-semibold text-sm transition-colors shadow-sm">
              Sign Up
            </Link>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
