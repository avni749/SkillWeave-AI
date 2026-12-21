import { useId } from 'react';

const SIZES = {
  sm: { icon: 24, text: 'text-base' },
  md: { icon: 28, text: 'text-lg' },
  lg: { icon: 34, text: 'text-xl' },
};

/**
 * Brand mark for SkillWeave AI styled to match the landing page palette.
 */
const LandingLogo = ({ size = 'md', className = '' }) => {
  const uid = useId().replace(/:/g, '');
  const gradId = `sw-landing-grad-${uid}`;
  const { icon, text } = SIZES[size] || SIZES.md;

  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width={icon}
        height={icon}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradId} x1="28" y1="8" x2="8" y2="28" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#B84A83" />
            <stop offset="100%" stopColor="#DCC9AD" />
          </linearGradient>
        </defs>
        {/* Base thread */}
        <path
          d="M8.5 8.5C14 8.5 14.5 14.5 16.2 16.2M19.8 19.8C21.5 21.5 22 27.5 27.5 27.5"
          stroke="currentColor"
          strokeWidth="3.4"
          strokeLinecap="round"
          className="text-[var(--sw-text)]"
        />
        <circle cx="8.5" cy="8.5" r="3" fill="currentColor" className="text-[var(--sw-text)]" />
        <circle cx="27.5" cy="27.5" r="3" fill="currentColor" className="text-[var(--sw-text)]" />

        {/* Woven magenta-champagne thread */}
        <path
          d="M27.5 8.5C22 8.5 21 15 18 18C15 21 14 27.5 8.5 27.5"
          stroke={`url(#${gradId})`}
          strokeWidth="3.4"
          strokeLinecap="round"
        />
        <circle cx="27.5" cy="8.5" r="3" fill="#B84A83" />
        <circle cx="8.5" cy="27.5" r="3" fill="#DCC9AD" />
      </svg>

      <span className={`font-display font-bold tracking-tight leading-none ${text} text-[var(--sw-text)]`}>
        SkillWeave <span className="text-[var(--sw-accent)]">AI</span>
      </span>
    </span>
  );
};

export default LandingLogo;
