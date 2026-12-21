import { Fragment, useEffect, useRef, useState } from 'react';

const WORKFLOW_STEPS = [
  {
    number: '01',
    title: 'Discover',
    description: 'Explore engineers, stacks, and active projects.',
  },
  {
    number: '02',
    title: 'Match',
    description: 'Find collaborators aligned with your skills.',
  },
  {
    number: '03',
    title: 'Connect',
    description: 'Align on architecture, scope, and tasks.',
  },
  {
    number: '04',
    title: 'Ship',
    description: 'Build, review, and deliver code together.',
  },
];

const STEP_INTERVAL_MS = 380;

const WorkflowSection = () => {
  const sectionRef = useRef(null);
  const [activeStep, setActiveStep] = useState(-1);
  const hasTriggeredRef = useRef(false);

  useEffect(() => {
    const node = sectionRef.current;
    if (!node || hasTriggeredRef.current) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      hasTriggeredRef.current = true;
      setActiveStep(WORKFLOW_STEPS.length - 1);
      return;
    }

    const timers = [];

    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        if (entry?.isIntersecting && !hasTriggeredRef.current) {
          hasTriggeredRef.current = true;
          observer.disconnect();

          WORKFLOW_STEPS.forEach((_, index) => {
            const timer = setTimeout(() => {
              setActiveStep(index);
            }, index * STEP_INTERVAL_MS);
            timers.push(timer);
          });
        }
      },
      { threshold: 0.25 }
    );

    observer.observe(node);

    return () => {
      observer.disconnect();
      timers.forEach((timer) => clearTimeout(timer));
    };
  }, []);

  return (
    <div ref={sectionRef} className="w-full mb-10">
      <div className="flex flex-col sm:grid sm:grid-cols-2 lg:flex lg:flex-row lg:items-stretch gap-5 lg:gap-0">
        {WORKFLOW_STEPS.map((step, index) => {
          const isActive = activeStep >= index;
          const isConnectorActive = activeStep >= index + 1;

          return (
            <Fragment key={step.title}>
              <div
                className={[
                  'relative flex-1 rounded-xl bg-[#111F1D] border p-6 text-left flex flex-col items-start',
                  'transition-[transform,background-color,border-color] duration-200 ease-out motion-reduce:transition-none',
                  'hover:-translate-y-[3px] hover:bg-[#162825] hover:border-[#2EC4A1]',
                  isActive ? 'border-[#2EC4A1]' : 'border-[#243632]',
                ].join(' ')}
              >
                {/* Large, elegant step number */}
                <span className="font-mono text-3xl font-bold tracking-tight mb-4 text-[#2EC4A1]">
                  {step.number}
                </span>

                <h3 className="font-display font-semibold text-base text-[#F4F7F6] mb-1.5">
                  {step.title}
                </h3>
                <p className="text-xs leading-relaxed text-[#A0AFAA]">
                  {step.description}
                </p>
              </div>

              {/* Thin teal connecting arrow between cards on desktop */}
              {index < WORKFLOW_STEPS.length - 1 && (
                <div
                  aria-hidden="true"
                  className="hidden lg:flex items-center justify-center w-9 shrink-0 px-1"
                >
                  <div className="relative w-full h-[2px] bg-[#243632] overflow-visible">
                    <div
                      className={[
                        'h-full bg-[#2EC4A1] origin-left transition-transform duration-350 ease-out motion-reduce:transition-none',
                        isConnectorActive ? 'scale-x-100' : 'scale-x-0',
                      ].join(' ')}
                    />
                    <svg
                      viewBox="0 0 8 10"
                      className={[
                        'w-2 h-2.5 absolute -right-1 top-1/2 -translate-y-1/2 transition-colors duration-300 motion-reduce:transition-none',
                        isConnectorActive ? 'text-[#2EC4A1]' : 'text-[#243632]',
                      ].join(' ')}
                      fill="none"
                    >
                      <path
                        d="M1 1L6.5 5L1 9"
                        stroke="currentColor"
                        strokeWidth="1.75"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                </div>
              )}
            </Fragment>
          );
        })}
      </div>
    </div>
  );
};

export default WorkflowSection;
