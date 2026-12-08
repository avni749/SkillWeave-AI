import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Users,
  Code2,
  FolderSync,
  MessageSquare,
  CheckSquare,
  Sparkles,
  Target,
  GitBranch,
  Terminal,
  CheckCircle2,
} from 'lucide-react';

const Landing = () => {
  return (
    <div className="bg-[var(--color-base)] text-[var(--color-text-main)] min-h-screen font-sans overflow-x-hidden selection:bg-[var(--color-primary-500)] selection:text-white">
      {/* Subtle architectural grid backdrop */}
      <div
        className="fixed inset-0 z-0 pointer-events-none opacity-[0.35] dark:opacity-[0.18]"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, var(--color-border) 1px, transparent 0)',
          backgroundSize: '28px 28px',
        }}
      />

      <main className="relative z-10 max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-12 pt-14 sm:pt-20 pb-24">
        {/* HERO SECTION */}
        <section className="grid lg:grid-cols-12 gap-12 lg:gap-10 items-center mb-24">
          <div className="lg:col-span-6 max-w-2xl">
            <h1 className="text-4xl sm:text-5xl lg:text-[3.5rem] font-bold leading-[1.08] tracking-tight text-[var(--color-text-main)] mb-6">
              Find builders who{' '}
              <span className="text-[var(--color-primary-500)]">complement</span> your stack.
            </h1>

            <p className="text-base sm:text-lg text-[var(--color-text-muted)] mb-8 leading-relaxed max-w-xl">
              SkillWeave AI connects engineers through technical synergy, AI-powered career diagnostics, real-time messaging, and shared project workspaces.
            </p>

            <div className="flex flex-col sm:flex-row gap-3.5">
              <Link
                to="/register"
                className="inline-flex items-center justify-center gap-2 bg-[var(--color-primary-600)] hover:bg-[var(--color-primary-500)] text-white px-6 py-3 rounded-lg font-semibold text-sm transition-colors"
              >
                Get Started <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href="#how-it-works"
                className="inline-flex items-center justify-center gap-2 bg-[var(--color-card)] text-[var(--color-text-main)] border border-[var(--color-border)] hover:border-[var(--color-primary-500)]/60 px-6 py-3 rounded-lg font-medium text-sm transition-colors hover:bg-[var(--color-card-hover)]"
              >
                Watch Demo
              </a>
            </div>
          </div>

          {/* Hero Right - Authentic Workspace Preview */}
          <div className="lg:col-span-6">
            <div className="bg-[var(--color-card)] rounded-2xl border border-[var(--color-border)] shadow-sm overflow-hidden">
              {/* Window chrome */}
              <div className="h-10 border-b border-[var(--color-border)] bg-[var(--color-sidebar)] flex items-center px-4 justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[var(--color-border)]" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[var(--color-border)]" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[var(--color-border)]" />
                </div>
                <span className="font-mono text-[11px] text-[var(--color-text-muted)] flex items-center gap-1.5">
                  <Terminal className="w-3.5 h-3.5 text-[var(--color-primary-500)]" />
                  skillweave.ai/workspace
                </span>
                <span className="font-mono text-[10px] text-[var(--color-success)] bg-[var(--color-success-bg)] px-2 py-0.5 rounded">
                  Connected
                </span>
              </div>

              {/* Workspace preview body */}
              <div className="p-5 sm:p-6 space-y-4 bg-[var(--color-base)]/60">
                <div className="grid grid-cols-3 gap-3">
                  <div className="bg-[var(--color-card)] rounded-xl p-3.5">
                    <p className="font-mono text-[10px] uppercase text-[var(--color-text-muted)] mb-1">
                      Top Match
                    </p>
                    <p className="font-display text-xl font-bold text-[var(--color-primary-500)]">
                      92%
                    </p>
                  </div>
                  <div className="bg-[var(--color-card)] rounded-xl p-3.5">
                    <p className="font-mono text-[10px] uppercase text-[var(--color-text-muted)] mb-1">
                      Open Tasks
                    </p>
                    <p className="font-display text-xl font-bold text-[var(--color-text-main)]">
                      04
                    </p>
                  </div>
                  <div className="bg-[var(--color-card)] rounded-xl p-3.5">
                    <p className="font-mono text-[10px] uppercase text-[var(--color-text-muted)] mb-1">
                      Active PRs
                    </p>
                    <p className="font-display text-xl font-bold text-[var(--color-text-main)]">
                      03
                    </p>
                  </div>
                </div>

                {/* Developer Synergy Row */}
                <div className="bg-[var(--color-card)] rounded-xl p-4">
                  <div className="flex items-center justify-between gap-3 mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-[var(--color-primary-500)]/15 border border-[var(--color-primary-500)]/25 flex items-center justify-center font-display font-bold text-sm text-[var(--color-primary-500)]">
                        RS
                      </div>
                      <div>
                        <p className="font-semibold text-sm text-[var(--color-text-main)]">
                          Rahul Sharma
                        </p>
                        <p className="text-xs text-[var(--color-text-muted)]">
                          Backend & Distributed Systems
                        </p>
                      </div>
                    </div>
                    <span className="font-mono text-[11px] font-semibold text-[var(--color-success)] bg-[var(--color-success-bg)] px-2.5 py-1 rounded-md">
                      Online
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {['TypeScript', 'Node.js', 'PostgreSQL', 'Socket.IO'].map((tech) => (
                      <span
                        key={tech}
                        className="font-mono text-[11px] px-2 py-0.5 rounded bg-[var(--color-base)] border border-[var(--color-border)] text-[var(--color-text-secondary)]"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Live chat snippet */}
                <div className="bg-[var(--color-card)] rounded-xl p-4 space-y-2.5">
                  <div className="flex items-center justify-between text-[11px] text-[var(--color-text-muted)] font-mono">
                    <span className="flex items-center gap-1.5">
                      <GitBranch className="w-3.5 h-3.5 text-[var(--color-primary-500)]" />
                      feat/realtime-sync
                    </span>
                    <span>Live</span>
                  </div>
                  <div className="text-xs bg-[var(--color-base)] rounded-lg px-3 py-2 text-[var(--color-text-main)]">
                    "Pushed the WebSocket room auth fix—ready to pair on the Kanban tab?"
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* CAPABILITY STRIP */}
        <section className="grid grid-cols-2 md:grid-cols-4 gap-6 py-8 border-y border-[var(--color-border)] mb-24">
          {[
            { title: 'Signal over noise', desc: 'Developer-focused network' },
            { title: 'Real-time Socket.IO', desc: 'Instant DMs & team channels' },
            { title: 'AI Career Diagnostics', desc: 'Skill gaps & roadmaps' },
            { title: 'GitHub Workspaces', desc: 'Tasks, issues & repo activity' },
          ].map((item) => (
            <div key={item.title}>
              <div className="font-display font-semibold text-base sm:text-lg text-[var(--color-text-main)]">
                {item.title}
              </div>
              <div className="text-xs sm:text-sm text-[var(--color-text-muted)] mt-0.5">
                {item.desc}
              </div>
            </div>
          ))}
        </section>

        {/* SECTION: HOW IT WORKS / MATCHING */}
        <section id="how-it-works" className="mb-24 grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 order-2 lg:order-1">
            <div className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-2xl p-6 sm:p-8 shadow-sm">
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-full bg-[var(--color-primary-500)]/15 border border-[var(--color-primary-500)]/25 flex items-center justify-center font-display font-bold text-[var(--color-primary-500)] text-lg">
                    RS
                  </div>
                  <div>
                    <div className="font-display font-semibold text-lg text-[var(--color-text-main)]">
                      Rahul Sharma
                    </div>
                    <div className="text-sm text-[var(--color-text-muted)]">
                      Full Stack Developer
                    </div>
                  </div>
                </div>
                <div className="font-mono bg-[var(--color-success-bg)] text-[var(--color-success)] px-3 py-1 rounded-md text-xs font-semibold">
                  92% Match
                </div>
              </div>

              <div className="flex flex-wrap gap-2 mb-5">
                {['React', 'Node.js', 'MongoDB', 'Docker'].map((tag) => (
                  <span
                    key={tag}
                    className="font-mono px-2.5 py-1 bg-[var(--color-base)] text-[var(--color-text-secondary)] text-xs rounded-md border border-[var(--color-border)]"
                  >
                    {tag}
                  </span>
                ))}
              </div>

              <div className="bg-[var(--color-base)] border border-[var(--color-border)] rounded-xl p-4 space-y-2 text-sm">
                <div className="font-mono text-[11px] font-semibold text-[var(--color-primary-500)] uppercase tracking-wider mb-2">
                  Compatibility Breakdown
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-[var(--color-text-muted)]">Shared stack</span>
                  <span className="text-[var(--color-text-main)] font-medium">JavaScript · APIs</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-[var(--color-text-muted)]">Complement</span>
                  <span className="text-[var(--color-text-main)] font-medium">Frontend ↔ Backend</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-[var(--color-text-muted)]">Domain</span>
                  <span className="text-[var(--color-text-main)] font-medium">Developer Tools</span>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 order-1 lg:order-2">
            <p className="font-mono text-xs font-semibold text-[var(--color-primary-500)] uppercase tracking-wider mb-3">
              Intelligent Matching
            </p>
            <h2 className="text-3xl font-bold text-[var(--color-text-main)] mb-5 tracking-tight">
              Find developers who balance your technical strengths
            </h2>
            <p className="text-[var(--color-text-muted)] text-base sm:text-lg leading-relaxed mb-6">
              SkillWeave evaluates your skills, experience level, topics, and domains to surface collaborators with clear, explainable compatibility insights.
            </p>
            <ul className="space-y-3">
              {[
                'Skill overlap and complementary stack scoring',
                'Topic and domain alignment filters',
                'Direct collaboration requests into shared workspaces',
              ].map((line) => (
                <li
                  key={line}
                  className="flex items-center gap-3 text-sm sm:text-base text-[var(--color-text-main)]"
                >
                  <CheckCircle2 className="w-4.5 h-4.5 text-[var(--color-primary-500)] shrink-0" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* SECTION: FEATURES */}
        <section id="features" className="mb-24">
          <div className="max-w-2xl mb-12">
            <p className="font-mono text-xs font-semibold text-[var(--color-primary-500)] uppercase tracking-wider mb-3">
              Core Platform
            </p>
            <h2 className="text-3xl font-bold text-[var(--color-text-main)] mb-3 tracking-tight">
              Focused tooling for serious side-projects and teams
            </h2>
            <p className="text-[var(--color-text-muted)] text-base sm:text-lg">
              Every module is built to take you from discovery to shipping code together.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              {
                icon: MessageSquare,
                title: 'Real-time Messaging',
                desc: 'Direct conversations with presence status, typing indicators, and instant read receipts.',
              },
              {
                icon: FolderSync,
                title: 'Project Workspaces',
                desc: 'Dedicated collaboration spaces with shared task boards, issue tracking, and mind maps.',
              },
              {
                icon: GitBranch,
                title: 'GitHub Integration',
                desc: 'Surface public repositories on profiles and monitor commits, PRs, and CI runs in workspaces.',
              },
              {
                icon: Target,
                title: 'Developer Matching',
                desc: 'Filter by skill, interest, topic, and domain with AI-assisted match explanations.',
              },
            ].map((feat) => (
              <div
                key={feat.title}
                className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-xl p-6 hover:border-[var(--color-primary-500)]/60 transition-colors"
              >
                <div className="w-10 h-10 rounded-lg bg-[var(--color-primary-500)]/10 border border-[var(--color-primary-500)]/20 flex items-center justify-center mb-4">
                  <feat.icon className="w-5 h-5 text-[var(--color-primary-500)]" />
                </div>
                <h3 className="text-base font-semibold text-[var(--color-text-main)] mb-2">
                  {feat.title}
                </h3>
                <p className="text-sm text-[var(--color-text-muted)] leading-relaxed">
                  {feat.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* SECTION: DEVELOPERS (AI ANALYZER & PROFILES) */}
        <section
          id="developers"
          className="mb-24 grid lg:grid-cols-12 gap-10 items-center bg-[var(--color-card)] border border-[var(--color-border)] rounded-2xl p-6 sm:p-10"
        >
          <div className="lg:col-span-6">
            <p className="font-mono text-xs font-semibold text-[var(--color-primary-500)] uppercase tracking-wider mb-3">
              For Developers
            </p>
            <h2 className="text-3xl font-bold text-[var(--color-text-main)] mb-4 tracking-tight">
              Diagnose skill gaps and showcase verified engineering work
            </h2>
            <p className="text-[var(--color-text-muted)] text-base leading-relaxed mb-6">
              Pair your developer profile and GitHub repositories with an AI analyzer that highlights strengths, flags missing competencies for your target role, and suggests concrete next projects.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 bg-[var(--color-primary-600)] hover:bg-[var(--color-primary-500)] text-white px-5 py-2.5 rounded-lg text-sm font-semibold transition-colors"
              >
                Analyze Your Profile <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 border border-[var(--color-border)] bg-[var(--color-base)] hover:bg-[var(--color-card-hover)] text-[var(--color-text-main)] px-5 py-2.5 rounded-lg text-sm font-medium transition-colors"
              >
                Sign in
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="bg-[var(--color-base)] border border-[var(--color-border)] rounded-xl p-5 space-y-4">
              <div className="flex items-center gap-3 pb-4 border-b border-[var(--color-border)]">
                <div className="w-9 h-9 rounded-lg bg-[var(--color-primary-500)]/15 text-[var(--color-primary-500)] flex items-center justify-center">
                  <Sparkles className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h4 className="font-semibold text-sm text-[var(--color-text-main)]">
                    AI Profile Assessment
                  </h4>
                  <p className="font-mono text-xs text-[var(--color-text-muted)]">
                    Target: Senior Full Stack Engineer
                  </p>
                </div>
              </div>
              <div className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-lg p-3.5">
                <div className="font-mono text-[11px] font-semibold text-[var(--color-success)] uppercase mb-1">
                  Strengths
                </div>
                <p className="text-sm text-[var(--color-text-main)]">
                  Strong React architecture, REST API design, and real-time WebSocket modeling.
                </p>
              </div>
              <div className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-lg p-3.5">
                <div className="font-mono text-[11px] font-semibold text-[var(--color-warning)] uppercase mb-1">
                  Growth Focus
                </div>
                <p className="text-sm text-[var(--color-text-main)]">
                  Add automated integration testing and distributed caching benchmarks.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION: COLLABORATE CTA */}
        <section id="collaborate" className="text-center max-w-3xl mx-auto">
          <p className="font-mono text-xs font-semibold text-[var(--color-primary-500)] uppercase tracking-wider mb-3">
            From Connection to Shipping
          </p>
          <h2 className="text-3xl font-bold text-[var(--color-text-main)] mb-8 tracking-tight">
            One workflow from discovery to delivery
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-10">
            {[
              { icon: Users, label: '1. Discover' },
              { icon: Target, label: '2. Match' },
              { icon: MessageSquare, label: '3. Connect' },
              { icon: CheckSquare, label: '4. Ship' },
            ].map((step) => (
              <div
                key={step.label}
                className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-xl p-5 flex flex-col items-center gap-3"
              >
                <div className="w-11 h-11 rounded-lg bg-[var(--color-base)] border border-[var(--color-border)] flex items-center justify-center text-[var(--color-primary-500)]">
                  <step.icon className="w-5 h-5" />
                </div>
                <span className="font-display font-semibold text-sm text-[var(--color-text-main)]">
                  {step.label}
                </span>
              </div>
            ))}
          </div>
          <Link
            to="/register"
            className="inline-flex items-center gap-2 bg-[var(--color-primary-600)] hover:bg-[var(--color-primary-500)] text-white px-7 py-3 rounded-lg text-sm font-semibold transition-colors"
          >
            Start Building on SkillWeave AI <ArrowRight className="w-4 h-4" />
          </Link>
        </section>
      </main>

      <footer className="border-t border-[var(--color-border)] bg-[var(--color-sidebar)] py-8">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-12 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Code2 className="w-4.5 h-4.5 text-[var(--color-primary-500)]" />
            <span className="font-display font-semibold text-sm text-[var(--color-text-main)]">
              SkillWeave AI
            </span>
          </div>
          <p className="text-xs text-[var(--color-text-muted)]">
            Built for developer discovery, mentorship, and collaborative engineering.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
