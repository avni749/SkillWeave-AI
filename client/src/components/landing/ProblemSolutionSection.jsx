const ProblemSolutionSection = () => {
  return (
    <section id="problem" className="py-14 sm:py-18 border-t border-[var(--sw-border)]">
      <div className="max-w-[1120px] mx-auto px-5 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-start">
          <div className="lg:col-span-5">
            <h2 className="landing-serif text-3xl sm:text-4xl font-medium tracking-[-0.02em] leading-[1.16] text-[var(--sw-text)]">
              Good projects stall when one skill is missing.
            </h2>
          </div>

          <div className="lg:col-span-7 space-y-4 text-base leading-relaxed text-[var(--sw-text-secondary)]">
            <p>
              Most developers start building alone, then hit an area outside their stack where
              progress slows and searching broadly rarely turns up the right fit.
            </p>
            <p>
              SkillWeave AI reads what you have built, understands what your project needs, and
              introduces collaborators whose skills complete yours.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ProblemSolutionSection;
