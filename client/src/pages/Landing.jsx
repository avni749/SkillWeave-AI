import { useEffect } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { 
  ArrowRight, Users, Code2, FolderSync, 
  MessageSquare, CheckSquare, Sparkles, Star, Target
} from 'lucide-react';
import Navbar from '../components/Navbar';

const Landing = () => {
  const { user, loading } = useAuth();

  useEffect(() => {
    // Force dark mode on landing page to ensure Emerald Dark theme shows correctly
    document.documentElement.classList.add('dark');
    return () => {
      // Clean up if needed (though AppLayout handles its own state)
    };
  }, []);

  if (loading) return null;
  if (user) return <Navigate to="/dashboard" replace />;

  return (
    <div className="bg-[var(--color-base)] text-[var(--color-text-main)] min-h-screen font-sans overflow-x-hidden selection:bg-[var(--color-primary-500)] selection:text-[#061416]">
      
      {/* Background Abstract Pattern */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none opacity-20">
        <svg className="absolute w-[150%] max-w-[2000px] h-auto top-[-10%] left-[-20%] stroke-[var(--color-primary-500)]/20" viewBox="0 0 1000 600" fill="none">
          <path d="M0 300C200 300 300 100 500 100C700 100 800 500 1000 500" strokeWidth="2" strokeLinecap="round" />
          <path d="M0 400C250 400 350 200 600 200C850 200 900 450 1000 450" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M0 200C150 200 250 50 400 50C550 50 700 350 1000 350" strokeWidth="1" strokeLinecap="round" />
        </svg>
      </div>

      <main className="relative z-10 max-w-[1280px] mx-auto px-6 lg:px-16 pt-24 pb-32">
        
        {/* HERO SECTION */}
        <div className="grid lg:grid-cols-2 gap-16 lg:gap-8 items-center mb-24">
          
          {/* Hero Left */}
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-[var(--color-primary-500)]/30 bg-[var(--color-primary-500)]/5 mb-8">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-primary-500)]"></span>
              <span className="text-xs font-semibold tracking-wide text-[var(--color-primary-400)] uppercase">Connect · Collaborate · Grow</span>
            </div>
            
            <h1 className="text-5xl lg:text-6xl font-semibold leading-[1.1] tracking-tight text-[var(--color-text-main)] mb-6">
              Build meaningful<br />connections with<br />
              <span className="text-[var(--color-primary-500)]">developers</span>
            </h1>
            
            <p className="text-lg text-[var(--color-text-muted)] mb-10 leading-relaxed max-w-xl">
              SkillWeave AI helps developers discover collaborators, showcase their work, and grow their skills through meaningful connections.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4">
              <Link to="/register" className="inline-flex items-center justify-center gap-2 bg-[var(--color-primary-500)] text-[#061416] px-7 py-3.5 rounded-lg font-semibold text-sm hover:bg-[var(--color-primary-400)] transition-all shadow-[0_0_20px_rgba(54,199,165,0.15)] hover:shadow-[0_0_25px_rgba(54,199,165,0.25)] hover:-translate-y-0.5">
                Get Started <ArrowRight className="w-4 h-4" />
              </Link>
              <a href="#how-it-works" className="inline-flex items-center justify-center gap-2 bg-transparent text-[var(--color-text-main)] border border-[var(--color-border)] hover:border-[var(--color-primary-500)]/50 px-7 py-3.5 rounded-lg font-medium text-sm transition-all hover:bg-[var(--color-card-hover)]">
                Watch Demo
              </a>
            </div>
          </div>

          {/* Hero Right - Dashboard Preview Mockup */}
          <div className="relative w-full aspect-[4/3] max-w-[700px] mx-auto lg:mx-0 lg:ml-auto">
            {/* Subtle glow */}
            <div className="absolute inset-0 bg-[var(--color-primary-500)] opacity-[0.03] blur-3xl rounded-[32px]"></div>
            
            {/* Mockup Container */}
            <div className="relative h-full w-full bg-[var(--color-base)] rounded-2xl border border-[var(--color-primary-500)]/20 shadow-2xl overflow-hidden flex flex-col hover:-translate-y-1 transition-transform duration-500">
              
              {/* Mockup Header */}
              <div className="h-10 border-b border-[var(--color-border)] bg-[var(--color-sidebar)] flex items-center px-4 justify-between shrink-0">
                <div className="flex items-center gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-[var(--color-border)]"></div>
                  <div className="w-2.5 h-2.5 rounded-full bg-[var(--color-border)]"></div>
                  <div className="w-2.5 h-2.5 rounded-full bg-[var(--color-border)]"></div>
                </div>
                <div className="flex items-center gap-1.5 text-[var(--color-text-muted)]">
                  <Code2 className="w-3.5 h-3.5 text-[var(--color-primary-500)]" />
                  <span className="text-[10px] font-semibold tracking-wide">SkillWeave AI</span>
                </div>
              </div>

              {/* Mockup Body */}
              <div className="flex-1 flex overflow-hidden">
                {/* Mockup Sidebar */}
                <div className="w-16 sm:w-32 border-r border-[var(--color-border)] bg-[var(--color-sidebar)] p-3 flex flex-col gap-3 shrink-0">
                  <div className="h-4 w-full bg-[var(--color-card-hover)] rounded-md mb-2"></div>
                  <div className="h-4 w-3/4 bg-[var(--color-card-hover)] rounded-md opacity-50"></div>
                  <div className="h-4 w-5/6 bg-[var(--color-card-hover)] rounded-md opacity-50"></div>
                  <div className="h-4 w-full bg-[var(--color-card-hover)] rounded-md opacity-50"></div>
                </div>
                
                {/* Mockup Main */}
                <div className="flex-1 p-4 sm:p-6 bg-[var(--color-base)] flex flex-col gap-4 overflow-hidden">
                  <div className="flex items-end justify-between">
                    <div>
                      <div className="h-5 w-32 bg-[var(--color-text-main)]/80 rounded-md mb-2"></div>
                      <div className="h-3 w-48 bg-[var(--color-text-muted)]/50 rounded-md"></div>
                    </div>
                  </div>
                  
                  {/* Mockup Stats */}
                  <div className="grid grid-cols-2 gap-3 mt-2">
                    <div className="h-16 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-3 flex flex-col justify-between">
                      <div className="h-2 w-12 bg-[var(--color-info)]/60 rounded-sm"></div>
                      <div className="h-4 w-6 bg-[var(--color-text-main)] rounded-sm"></div>
                    </div>
                    <div className="h-16 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-3 flex flex-col justify-between">
                      <div className="h-2 w-16 bg-[var(--color-success)]/60 rounded-sm"></div>
                      <div className="h-4 w-6 bg-[var(--color-text-main)] rounded-sm"></div>
                    </div>
                  </div>

                  {/* Mockup Collab Card */}
                  <div className="flex-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-4 flex flex-col mt-2">
                    <div className="h-3 w-24 bg-[var(--color-text-main)]/80 rounded-md mb-4"></div>
                    <div className="flex gap-3 mb-4">
                      <div className="w-10 h-10 rounded-lg bg-[var(--color-primary-500)]/20 border border-[var(--color-primary-500)]/30 shrink-0"></div>
                      <div className="flex-1 space-y-2">
                        <div className="h-2.5 w-3/4 bg-[var(--color-text-main)]/60 rounded-sm"></div>
                        <div className="h-2 w-1/2 bg-[var(--color-text-muted)]/50 rounded-sm"></div>
                      </div>
                    </div>
                    <div className="mt-auto">
                      <div className="h-1.5 w-full bg-[var(--color-sidebar)] rounded-full overflow-hidden">
                        <div className="h-full w-[62%] bg-[var(--color-primary-500)] rounded-full"></div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* METRICS STRIP */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 py-10 border-y border-[var(--color-border)]/50 text-center mb-32">
          <div>
            <div className="text-2xl font-semibold text-[var(--color-text-main)] mb-1">Developer-First</div>
            <div className="text-sm text-[var(--color-text-muted)]">No generic noise</div>
          </div>
          <div>
            <div className="text-2xl font-semibold text-[var(--color-text-main)] mb-1">Real-time</div>
            <div className="text-sm text-[var(--color-text-muted)]">Collaboration & Chat</div>
          </div>
          <div>
            <div className="text-2xl font-semibold text-[var(--color-text-main)] mb-1">Skill-based</div>
            <div className="text-sm text-[var(--color-text-muted)]">Intelligent Matching</div>
          </div>
          <div>
            <div className="text-2xl font-semibold text-[var(--color-text-main)] mb-1">Integrated</div>
            <div className="text-sm text-[var(--color-text-muted)]">Task Management</div>
          </div>
        </div>

        {/* SECTION 1: MATCHING */}
        <div id="how-it-works" className="mb-32 grid lg:grid-cols-2 gap-16 items-center">
          <div className="order-2 lg:order-1 relative">
            <div className="absolute inset-0 bg-[var(--color-primary-500)] opacity-[0.02] blur-3xl rounded-[32px]"></div>
            <div className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-2xl p-6 md:p-8 shadow-sm relative z-10">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-full bg-[var(--color-card-hover)] border border-[var(--color-border)] flex items-center justify-center font-semibold text-[var(--color-primary-500)] text-xl">
                    RS
                  </div>
                  <div>
                    <div className="font-semibold text-lg text-[var(--color-text-main)]">Rahul Sharma</div>
                    <div className="text-sm text-[var(--color-text-muted)]">Full Stack Developer</div>
                  </div>
                </div>
                <div className="bg-[var(--color-success-bg)] text-[var(--color-success)] px-3 py-1.5 rounded-full text-xs font-semibold">
                  92% Match
                </div>
              </div>
              <div className="flex gap-2 mb-6">
                <span className="px-3 py-1 bg-[var(--color-card-hover)] text-[var(--color-text-secondary)] text-xs rounded-md border border-[var(--color-border)] font-medium">React</span>
                <span className="px-3 py-1 bg-[var(--color-card-hover)] text-[var(--color-text-secondary)] text-xs rounded-md border border-[var(--color-border)] font-medium">Node.js</span>
                <span className="px-3 py-1 bg-[var(--color-card-hover)] text-[var(--color-text-secondary)] text-xs rounded-md border border-[var(--color-border)] font-medium">PostgreSQL</span>
              </div>
              <div className="bg-[var(--color-card-hover)] border border-[var(--color-border)]/50 rounded-xl p-5">
                <div className="text-[10px] font-semibold text-[var(--color-text-muted)] mb-3 uppercase tracking-wider">Why you match</div>
                <div className="space-y-2 text-sm">
                  <div className="flex"><span className="w-32 text-[var(--color-text-muted)]">Shared:</span> <span className="text-[var(--color-text-main)] font-medium">JavaScript</span></div>
                  <div className="flex"><span className="w-32 text-[var(--color-text-muted)]">Complementary:</span> <span className="text-[var(--color-text-main)] font-medium">Frontend ↔ Backend</span></div>
                  <div className="flex"><span className="w-32 text-[var(--color-text-muted)]">Interests:</span> <span className="text-[var(--color-text-main)] font-medium">Web Development</span></div>
                </div>
              </div>
            </div>
          </div>
          <div className="order-1 lg:order-2">
            <h2 className="text-3xl font-semibold text-[var(--color-text-main)] mb-6 tracking-tight">Find developers who complement your skills</h2>
            <p className="text-[var(--color-text-muted)] text-lg leading-relaxed mb-6">
              Stop guessing who to build with. SkillWeave analyzes your technical stack, experience level, and project interests to surface developers who perfectly balance your abilities.
            </p>
            <ul className="space-y-4">
              <li className="flex items-center gap-3 text-[var(--color-text-main)]"><CheckSquare className="w-5 h-5 text-[var(--color-primary-500)]" /> Intelligent skill overlapping</li>
              <li className="flex items-center gap-3 text-[var(--color-text-main)]"><CheckSquare className="w-5 h-5 text-[var(--color-primary-500)]" /> Interest and goal alignment</li>
              <li className="flex items-center gap-3 text-[var(--color-text-main)]"><CheckSquare className="w-5 h-5 text-[var(--color-primary-500)]" /> Frictionless connection requests</li>
            </ul>
          </div>
        </div>

        {/* SECTION 2: PROCESS */}
        <div className="mb-32 text-center">
          <h2 className="text-3xl font-semibold text-[var(--color-text-main)] mb-12 tracking-tight">From connection to collaboration</h2>
          <div className="flex flex-col md:flex-row justify-center items-center gap-4 md:gap-8">
            <div className="flex flex-col items-center">
              <div className="w-16 h-16 rounded-2xl bg-[var(--color-card)] border border-[var(--color-border)] flex items-center justify-center text-[var(--color-primary-500)] mb-4">
                <Users className="w-7 h-7" />
              </div>
              <span className="font-medium text-[var(--color-text-main)]">Discover</span>
            </div>
            <ArrowRight className="w-6 h-6 text-[var(--color-text-muted)] hidden md:block" />
            <div className="h-6 w-px bg-[var(--color-text-muted)] md:hidden"></div>
            
            <div className="flex flex-col items-center">
              <div className="w-16 h-16 rounded-2xl bg-[var(--color-card)] border border-[var(--color-border)] flex items-center justify-center text-[var(--color-primary-500)] mb-4">
                <Target className="w-7 h-7" />
              </div>
              <span className="font-medium text-[var(--color-text-main)]">Match</span>
            </div>
            <ArrowRight className="w-6 h-6 text-[var(--color-text-muted)] hidden md:block" />
            <div className="h-6 w-px bg-[var(--color-text-muted)] md:hidden"></div>
            
            <div className="flex flex-col items-center">
              <div className="w-16 h-16 rounded-2xl bg-[var(--color-card)] border border-[var(--color-border)] flex items-center justify-center text-[var(--color-primary-500)] mb-4">
                <MessageSquare className="w-7 h-7" />
              </div>
              <span className="font-medium text-[var(--color-text-main)]">Connect</span>
            </div>
            <ArrowRight className="w-6 h-6 text-[var(--color-text-muted)] hidden md:block" />
            <div className="h-6 w-px bg-[var(--color-text-muted)] md:hidden"></div>
            
            <div className="flex flex-col items-center">
              <div className="w-16 h-16 rounded-2xl bg-[var(--color-card-hover)] border border-[var(--color-primary-500)]/30 shadow-[0_0_15px_rgba(54,199,165,0.1)] flex items-center justify-center text-[var(--color-primary-400)] mb-4">
                <FolderSync className="w-7 h-7" />
              </div>
              <span className="font-medium text-[var(--color-text-main)]">Collaborate</span>
            </div>
          </div>
        </div>

        {/* SECTION 3: FEATURES */}
        <div id="features" className="mb-32">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-3xl font-semibold text-[var(--color-text-main)] mb-4 tracking-tight">Everything you need to build together</h2>
            <p className="text-[var(--color-text-muted)] text-lg">A focused toolkit designed specifically for developer collaboration.</p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-2xl p-6 hover:border-[var(--color-primary-500)]/50 transition-colors">
              <MessageSquare className="w-8 h-8 text-[var(--color-primary-500)] mb-5" />
              <h3 className="text-lg font-semibold text-[var(--color-text-main)] mb-2">Real-time Chat</h3>
              <p className="text-sm text-[var(--color-text-muted)] leading-relaxed">Direct messaging and team channels with read receipts, typing indicators, and presence.</p>
            </div>
            <div className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-2xl p-6 hover:border-[var(--color-primary-500)]/50 transition-colors">
              <FolderSync className="w-8 h-8 text-[var(--color-primary-500)] mb-5" />
              <h3 className="text-lg font-semibold text-[var(--color-text-main)] mb-2">Collaboration Rooms</h3>
              <p className="text-sm text-[var(--color-text-muted)] leading-relaxed">Dedicated project workspaces with shared context, team management, and integrated communication.</p>
            </div>
            <div className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-2xl p-6 hover:border-[var(--color-primary-500)]/50 transition-colors">
              <CheckSquare className="w-8 h-8 text-[var(--color-primary-500)] mb-5" />
              <h3 className="text-lg font-semibold text-[var(--color-text-main)] mb-2">Task Management</h3>
              <p className="text-sm text-[var(--color-text-muted)] leading-relaxed">Built-in task boards inside every room to track progress and assign responsibilities.</p>
            </div>
            <div className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-2xl p-6 hover:border-[var(--color-primary-500)]/50 transition-colors">
              <Users className="w-8 h-8 text-[var(--color-primary-500)] mb-5" />
              <h3 className="text-lg font-semibold text-[var(--color-text-main)] mb-2">Developer Matching</h3>
              <p className="text-sm text-[var(--color-text-muted)] leading-relaxed">Smart algorithms that find the perfect team members based on technical synergy.</p>
            </div>
          </div>
        </div>

        {/* SECTION 4: AI ANALYZER */}
        <div className="mb-20 grid lg:grid-cols-2 gap-16 items-center bg-[var(--color-card)] border border-[var(--color-border)] rounded-[32px] p-8 md:p-12">
          <div>
            <h2 className="text-3xl font-semibold text-[var(--color-text-main)] mb-6 tracking-tight">Understand your strengths. Find your next step.</h2>
            <p className="text-[var(--color-text-muted)] text-lg leading-relaxed mb-8">
              SkillWeave includes an objective profile analysis tool that reviews your tech stack, identifies skill gaps, and recommends learning roadmaps tailored to your target role.
            </p>
            <Link to="/register" className="inline-flex items-center justify-center gap-2 bg-[var(--color-sidebar)] border border-[var(--color-border)] text-[var(--color-text-main)] hover:border-[var(--color-primary-500)] px-6 py-3 rounded-lg font-medium text-sm transition-all hover:bg-[var(--color-card-hover)]">
              Analyze Profile <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="relative">
            <div className="absolute inset-0 bg-[var(--color-primary-500)] opacity-[0.03] blur-3xl rounded-[32px]"></div>
            <div className="bg-[var(--color-sidebar)] border border-[var(--color-border)] rounded-2xl p-6 relative z-10 shadow-sm">
              <div className="flex items-center gap-3 mb-6 pb-6 border-b border-[var(--color-border)]">
                <div className="w-10 h-10 rounded-lg bg-[var(--color-primary-600)] text-[var(--color-primary-400)] flex items-center justify-center">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-semibold text-[var(--color-text-main)]">Profile Analysis Complete</h4>
                  <p className="text-xs text-[var(--color-text-muted)]">Target Role: Full Stack Engineer</p>
                </div>
              </div>
              <div className="space-y-4">
                <div className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-xl p-4">
                  <div className="text-[10px] font-semibold text-[var(--color-success)] mb-1 uppercase tracking-wider">Strengths</div>
                  <p className="text-sm text-[var(--color-text-main)]">Strong foundation in React and API design.</p>
                </div>
                <div className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-xl p-4">
                  <div className="text-[10px] font-semibold text-[var(--color-warning)] mb-1 uppercase tracking-wider">Growth Areas</div>
                  <p className="text-sm text-[var(--color-text-main)]">Consider exploring state management at scale.</p>
                </div>
              </div>
            </div>
          </div>
        </div>

      </main>

      {/* Footer minimal */}
      <footer className="border-t border-[var(--color-border)] bg-[var(--color-sidebar)] text-center py-10 mt-20">
        <div className="flex items-center justify-center gap-2 mb-4 text-[var(--color-text-muted)]">
          <Code2 className="w-5 h-5 text-[var(--color-primary-500)]" />
          <span className="font-semibold tracking-tight text-[var(--color-text-main)]">SkillWeave AI</span>
        </div>
        <p className="text-sm text-[var(--color-text-light)]">© 2026 SkillWeave AI. All rights reserved.</p>
      </footer>
    </div>
  );
};

export default Landing;
