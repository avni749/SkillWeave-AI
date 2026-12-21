const UPCOMING_CAPABILITIES = [
  {
    title: 'Direct messages',
    desc: 'One-to-one conversations between developers who have agreed to work together.',
  },
  {
    title: 'Project team rooms',
    desc: 'A dedicated room for each project, so the whole team talks and coordinates in one place.',
  },
  {
    title: 'Live notifications',
    desc: 'New collaboration requests, replies and decisions delivered in real time as they happen.',
  },
  {
    title: 'Online presence',
    desc: 'See who on your team is currently online before you reach out.',
  },
];

const UpcomingCapabilitiesSection = () => {
  return (
    <section
      id="collaboration"
      className="scroll-mt-20 py-14 sm:py-18 border-t border-[var(--sw-border)]"
    >
      <div className="max-w-[1120px] mx-auto px-5 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          <div className="lg:col-span-5">
            <span className="inline-flex items-center font-mono text-[11px] uppercase tracking-[0.12em] px-2.5 py-1 rounded border border-[var(--sw-champagne-border)] bg-[var(--sw-champagne-bg)] text-[var(--sw-champagne-text)] mb-4">
              In development
            </span>

            <h2 className="landing-serif text-3xl sm:text-4xl font-medium tracking-[-0.02em] leading-[1.16] text-[var(--sw-text)] mb-4">
              Where collaboration becomes teamwork.
            </h2>

            <p className="text-sm sm:text-base leading-relaxed text-[var(--sw-text-secondary)]">
              Finding a teammate is only the start. The real work happens in conversation, so
              SkillWeave AI is actively building real-time collaboration tools for teams that ship
              together.
            </p>
          </div>

          <div className="lg:col-span-7 divide-y divide-[var(--sw-border)] border-t border-b border-[var(--sw-border)]">
            {UPCOMING_CAPABILITIES.map((item) => (
              <div
                key={item.title}
                className="py-4 sm:py-5 grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-6 items-baseline"
              >
                <h3 className="sm:col-span-4 text-sm sm:text-base font-semibold text-[var(--sw-text)]">
                  {item.title}
                </h3>
                <p className="sm:col-span-8 text-sm leading-relaxed text-[var(--sw-text-secondary)]">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default UpcomingCapabilitiesSection;
