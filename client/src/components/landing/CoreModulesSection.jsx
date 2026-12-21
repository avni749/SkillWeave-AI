const CommunityPreview = () => (
  <div>
    <p className="text-[11px] font-medium text-[var(--sw-text-muted)] mb-2">Example</p>
    <div className="landing-card p-5" aria-label="Developer Community interface example">
      <div className="flex items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-full bg-[var(--sw-surface-secondary)] border border-[var(--sw-border-strong)] flex items-center justify-center text-xs font-semibold text-[var(--sw-text)]">
            M
          </span>
          <div>
            <p className="text-sm font-semibold text-[var(--sw-text)] leading-tight">Meera Shah</p>
            <p className="text-xs text-[var(--sw-text-muted)]">Frontend developer · GitHub</p>
          </div>
        </div>
        <span className="font-mono text-[10px] px-2 py-0.5 rounded border border-[var(--sw-border)] text-[var(--sw-text-muted)]">
          study-planner · JS
        </span>
      </div>

      <p className="text-xs sm:text-sm text-[var(--sw-text-secondary)] leading-relaxed mb-3.5">
        Building a study planner. The UI is ready—looking for someone to help with the API and
        database models.
      </p>

      <div className="flex items-center justify-between gap-2 pt-3 border-t border-[var(--sw-border)]">
        <div className="flex flex-wrap gap-1.5">
          <span className="landing-tag-solid px-2 py-0.5 text-[11px]">React</span>
          <span className="landing-tag-gap px-2 py-0.5 text-[11px]">Node.js</span>
          <span className="landing-tag-gap px-2 py-0.5 text-[11px]">MongoDB</span>
        </div>
        <span className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-[var(--sw-accent)] text-[var(--sw-accent-text)] shrink-0">
          Collaborate
        </span>
      </div>
    </div>
  </div>
);

const AnalyzerPreview = () => (
  <div>
    <p className="text-[11px] font-medium text-[var(--sw-text-muted)] mb-2">Example</p>
    <div className="landing-card p-5" aria-label="AI Profile Analyzer interface example">
      <div className="flex items-center justify-between gap-2 mb-3">
        <div>
          <span className="text-[11px] text-[var(--sw-text-muted)] block">Career goal</span>
          <p className="text-sm font-semibold text-[var(--sw-text)]">Full-stack developer</p>
        </div>
        <span className="font-mono text-[11px] text-[var(--sw-accent)] font-medium">
          3 / 6 skills
        </span>
      </div>

      <div className="h-1.5 w-full rounded-full bg-[var(--sw-surface-secondary)] overflow-hidden mb-4">
        <div className="h-full w-1/2 rounded-full bg-[var(--sw-accent)]" />
      </div>

      <div className="grid grid-cols-2 gap-4 text-xs">
        <div>
          <p className="font-medium text-[var(--sw-text-muted)] mb-2">You have</p>
          <div className="space-y-1.5">
            {[
              { skill: 'React', source: 'Projects' },
              { skill: 'JavaScript', source: 'Projects' },
              { skill: 'UI design', source: 'Profile' },
            ].map((row) => (
              <div key={row.skill} className="flex items-center justify-between gap-2">
                <span className="text-[var(--sw-text)] font-medium">{row.skill}</span>
                <span className="font-mono text-[10px] text-[var(--sw-text-muted)]">
                  {row.source}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div>
          <p className="font-medium text-[var(--sw-text-muted)] mb-2">Close next</p>
          <div className="space-y-1.5">
            {['Node.js', 'MongoDB', 'REST APIs'].map((skill) => (
              <div key={skill} className="flex items-center justify-between gap-2">
                <span className="text-[var(--sw-text-secondary)]">{skill}</span>
                <span className="font-mono text-[10px] px-1.5 py-0.5 rounded border border-dashed border-[var(--sw-border-strong)] text-[var(--sw-text-muted)]">
                  Gap
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  </div>
);

const MatchingPreview = () => (
  <div>
    <p className="text-[11px] font-medium text-[var(--sw-text-muted)] mb-2">Example</p>
    <div className="landing-card p-5" aria-label="AI Developer Matching interface example">
      <div className="flex items-center justify-between gap-3 mb-3.5">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-full bg-[var(--sw-champagne-bg)] border border-[var(--sw-champagne-border)] flex items-center justify-center text-xs font-semibold text-[var(--sw-champagne-text)]">
            A
          </span>
          <div>
            <p className="text-sm font-semibold text-[var(--sw-text)] leading-tight">Arjun</p>
            <p className="text-xs text-[var(--sw-text-muted)]">
              Backend developer · Covers 2 missing skills
            </p>
          </div>
        </div>
        <span className="font-mono text-[10px] px-2 py-0.5 rounded border border-[var(--sw-border)] text-[var(--sw-text-secondary)]">
          Study Planner
        </span>
      </div>

      <div className="divide-y divide-[var(--sw-border)] border-t border-[var(--sw-border)] text-xs">
        <div className="py-2 flex items-center justify-between gap-2">
          <span className="font-medium text-[var(--sw-text)]">Node.js</span>
          <span className="text-[var(--sw-accent)] font-medium">You need · Arjun brings</span>
        </div>
        <div className="py-2 flex items-center justify-between gap-2">
          <span className="font-medium text-[var(--sw-text)]">MongoDB</span>
          <span className="text-[var(--sw-accent)] font-medium">You need · Arjun brings</span>
        </div>
        <div className="pt-2 flex items-center justify-between gap-2">
          <span className="font-medium text-[var(--sw-text)]">React</span>
          <span className="text-[var(--sw-text-muted)]">Arjun needs · You bring</span>
        </div>
      </div>
    </div>
  </div>
);

const MODULES = [
  {
    id: 'community',
    title: 'Be seen as a builder, not just a name.',
    description:
      'Connect your GitHub account, showcase real projects, and share progress, ideas and technical questions with other developers looking to build.',
    highlights: [
      'Profiles built around your skills and showcased projects',
      'GitHub repository connection to ground your work',
      'Project posts, comments, likes and developer following',
    ],
    preview: <CommunityPreview />,
  },
  {
    id: 'ai-analyzer',
    title: 'See which skills you have, and which ones are missing.',
    description:
      'Choose a career goal and the analyzer maps your profile and showcased projects against it—showing strengths you already demonstrate and specific skill gaps to close next.',
    highlights: [
      'Reviews your listed skills alongside showcased projects',
      'Compares your current profile against a chosen career goal',
      'Surfaces specific skill gaps to close next',
    ],
    preview: <AnalyzerPreview />,
  },
  {
    id: 'matching',
    title: 'Teammates who complete you, not copy you.',
    description:
      'Matching compares complementary skill sets across your profile and project needs so you can discover developers who cover what your project is still missing.',
    highlights: [
      'Matches on complementary skills rather than identical ones',
      'Suggests compatible developers directly on your dashboard',
      'Finds collaborators tailored to a specific project post',
    ],
    preview: <MatchingPreview />,
  },
];

const CoreModulesSection = () => {
  return (
    <div className="divide-y divide-[var(--sw-border)] border-t border-[var(--sw-border)]">
      {MODULES.map((mod, index) => {
        const previewFirst = index % 2 === 1;
        return (
          <section key={mod.id} id={mod.id} className="scroll-mt-20 py-14 sm:py-18">
            <div className="max-w-[1120px] mx-auto px-5 sm:px-8">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
                <div
                  className={`lg:col-span-6 space-y-4 ${previewFirst ? 'lg:order-2' : 'lg:order-1'}`}
                >
                  <h2 className="landing-serif text-3xl sm:text-4xl font-medium tracking-[-0.02em] leading-[1.16] text-[var(--sw-text)]">
                    {mod.title}
                  </h2>

                  <p className="text-sm sm:text-base leading-relaxed text-[var(--sw-text-secondary)]">
                    {mod.description}
                  </p>

                  <ul className="space-y-2 pt-2">
                    {mod.highlights.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2.5 text-sm text-[var(--sw-text-secondary)]"
                      >
                        <span
                          className="mt-2 w-1.5 h-1.5 rounded-full bg-[var(--sw-champagne-border)] shrink-0"
                          aria-hidden="true"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className={`lg:col-span-6 ${previewFirst ? 'lg:order-1' : 'lg:order-2'}`}>
                  {mod.preview}
                </div>
              </div>
            </div>
          </section>
        );
      })}
    </div>
  );
};

export default CoreModulesSection;
