const WORKFLOW_STEPS = [
  {
    num: '01',
    title: 'Post your project.',
    desc: 'Share it in the feed with what you are building and what kind of help you need.',
  },
  {
    num: '02',
    title: 'Developers respond.',
    desc: 'Other builders comment with suggestions or press Collaborate when they want to join.',
  },
  {
    num: '03',
    title: 'A request with substance.',
    desc: 'Each request includes an introduction, relevant skills, how they would contribute and a short message.',
  },
  {
    num: '04',
    title: 'You decide.',
    desc: 'Open their profile, inspect their showcased work, then accept or reject the request.',
  },
  {
    num: '05',
    title: 'Status stays visible.',
    desc: 'Both sides always see where a request stands.',
  },
  {
    num: '06',
    title: 'Talk and build.',
    desc: "Once accepted, you're ready to build together. In-app messaging is in development.",
  },
];

const CollaborationWorkflowSection = () => {
  return (
    <section
      id="how-it-works"
      className="scroll-mt-20 py-14 sm:py-18 border-t border-[var(--sw-border)]"
    >
      <div className="max-w-[1120px] mx-auto px-5 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-12 items-end mb-10">
          <div className="lg:col-span-6">
            <h2 className="landing-serif text-3xl sm:text-4xl font-medium tracking-[-0.02em] leading-[1.16] text-[var(--sw-text)]">
              From a project post to a working team.
            </h2>
          </div>

          <p className="lg:col-span-6 text-sm sm:text-base leading-relaxed text-[var(--sw-text-secondary)]">
            Collaboration starts in the feed. Every request carries enough context for the project
            owner to decide, and every request keeps a clear status.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-8">
          {WORKFLOW_STEPS.map((step) => (
            <div key={step.num} className="pt-5 border-t border-[var(--sw-border-strong)]">
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="font-mono text-xs font-medium text-[var(--sw-accent)]">
                  {step.num}
                </span>
                {step.num === '05' && (
                  <div className="flex items-center gap-1.5 text-[10px] font-mono">
                    <span className="px-2 py-0.5 rounded border border-[var(--sw-border)] text-[var(--sw-text-muted)]">
                      Pending
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[var(--sw-accent-soft)] text-[var(--sw-accent)] font-medium">
                      Accepted
                    </span>
                    <span className="px-2 py-0.5 rounded border border-[var(--sw-border)] text-[var(--sw-text-muted)]">
                      Rejected
                    </span>
                  </div>
                )}
              </div>

              <h3 className="text-base font-semibold text-[var(--sw-text)] mb-2">{step.title}</h3>

              <p className="text-sm leading-relaxed text-[var(--sw-text-secondary)]">
                {step.desc}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default CollaborationWorkflowSection;
