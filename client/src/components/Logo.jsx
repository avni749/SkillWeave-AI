const SIZES = {
  sm: { icon: 24, text: 'text-base' },
  md: { icon: 30, text: 'text-lg' },
  lg: { icon: 40, text: 'text-2xl' },
};

const Logo = ({ showText = true, size = 'md', className = '' }) => {
  const { icon, text } = SIZES[size] || SIZES.md;

  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width={icon}
        height={icon}
        viewBox="0 0 48 48"
        fill="none"
        strokeWidth="5"
        strokeLinecap="round"
        className="shrink-0"
        aria-hidden="true"
      >
        <path stroke="#EE9DC4" d="M10 38C15 38 17 33 19 29M29 19C31 15 33 10 38 10" />
        <path stroke="#24B99A" d="M10 10C24 10 24 38 38 38" />
        <circle cx="38" cy="10" r="4.5" fill="#EE9DC4" />
        <circle cx="10" cy="10" r="4.5" fill="#24B99A" />
      </svg>

      {showText && (
        <span className={`font-display font-bold tracking-tight leading-none ${text}`}>
          <span className="text-[var(--sw-text,var(--color-text-main))]">Skill</span>
          <span className="text-[#0D9488] dark:text-[#24B99A]">Weave</span>{' '}
          <span className="text-[#B84A83] dark:text-[#EE9DC4]">AI</span>
        </span>
      )}
    </span>
  );
};

export default Logo;
