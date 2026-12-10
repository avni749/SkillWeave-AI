import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, Loader2, CheckCircle2, AlertTriangle, Map, Briefcase, FileText, History } from 'lucide-react';
import api from '../../services/api';

const AiAnalyzer = () => {
  const [formData, setFormData] = useState({
    targetRole: '',
    careerGoals: '',
    projects: '',
    education: '',
    experience: '',
    skills: ''
  });
  
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [profileExists, setProfileExists] = useState(true);

  // Check if user has a profile first
  useEffect(() => {
    const checkProfile = async () => {
      try {
        const { data } = await api.get('/profiles/me');
        if (data.profile) {
          const profile = data.profile;
          const skillsList = profile.user?.userSkills?.map(us => us.skill?.name).filter(Boolean).join(', ') || 'No skills listed';
          
          setFormData(prev => ({ 
            ...prev, 
            targetRole: profile.targetRole || '',
            education: profile.education || 'Not provided',
            experience: profile.experience || 'Not provided',
            skills: skillsList
          }));
        }
      } catch (err) {
        if (err.response?.status === 404) {
          setProfileExists(false);
        }
      }
    };
    checkProfile();
  }, []);

  const handleChange = (e) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setAnalyzing(true);
    setError(null);
    setResult(null);

    try {
      const { data } = await api.post('/ai/profile-analysis', formData);
      setResult(data.data.analysisResult);
    } catch (err) {
      if (err.response?.status === 429) {
        setError('Too many analysis requests. Please try again later.');
      } else {
        setError(err.response?.data?.message || 'Failed to analyze profile. Please try again.');
      }
    } finally {
      setAnalyzing(false);
    }
  };

  if (!profileExists) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 text-center">
        <Sparkles className="w-14 h-14 text-[var(--color-primary-500)] mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-[var(--color-text-main)] mb-2">Create Your Profile First</h2>
        <p className="text-[var(--color-text-muted)] mb-6">You need to set up your developer profile before our AI can analyze it.</p>
        <Link to="/profile/edit" className="bg-[var(--color-primary-600)] text-white px-6 py-2.5 rounded-lg text-sm font-semibold hover:bg-[var(--color-primary-500)] transition-colors">
          Set Up Profile
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto pb-12">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-end gap-4 mb-6">
        <div>
          <p className="font-mono text-xs font-medium text-[var(--color-primary-500)] uppercase tracking-wider mb-1.5">
            Career Intelligence
          </p>
          <h1 className="text-3xl font-bold text-[var(--color-text-main)] flex items-center gap-3 tracking-tight">
            <Sparkles className="w-7 h-7 text-[var(--color-primary-500)]" />
            AI Profile Analyzer
          </h1>
          <p className="mt-1.5 text-sm sm:text-base text-[var(--color-text-muted)]">Get personalized feedback and a learning roadmap tailored to your target role.</p>
        </div>
        <Link to="/ai-analyzer/history" className="inline-flex items-center gap-2 text-sm font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-primary-500)] bg-[var(--color-card)] border border-[var(--color-border)] px-4 py-2 rounded-lg hover:bg-[var(--color-card-hover)] transition-colors self-start sm:self-auto">
          <History className="w-4 h-4" /> History
        </Link>
      </div>

      {!result && !analyzing && (
        <div className="bg-[var(--color-card)] rounded-2xl border border-[var(--color-border)] p-6 md:p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <div className="bg-[var(--color-error-bg)] text-[var(--color-error)] p-4 rounded-lg border border-[var(--color-error)]/30 text-sm">
                {error}
              </div>
            )}
            
            <p className="text-sm text-[var(--color-text-muted)] mb-4">
              Our AI analyzes the skills, education, and experience currently on your profile. Fill in the details below to give it more context.
            </p>

            <div>
              <label className="block text-sm font-medium text-[var(--color-text-main)] mb-1">Target Job Role *</label>
              <input
                type="text"
                name="targetRole"
                required
                value={formData.targetRole}
                onChange={handleChange}
                placeholder="e.g. Senior Full Stack Engineer"
                className="w-full px-3.5 py-2.5 border border-[var(--color-border-strong)] rounded-lg focus:outline-none focus:border-[var(--color-primary-500)] bg-[var(--color-base)] text-[var(--color-text-main)] placeholder-[var(--color-text-light)] text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[var(--color-text-main)] mb-1">Career Goals (Optional)</label>
              <textarea
                name="careerGoals"
                rows="3"
                value={formData.careerGoals}
                onChange={handleChange}
                placeholder="Where do you see yourself in 2-3 years? What kind of companies do you want to work for?"
                className="w-full px-3.5 py-2.5 border border-[var(--color-border-strong)] rounded-lg focus:outline-none focus:border-[var(--color-primary-500)] bg-[var(--color-base)] text-[var(--color-text-main)] placeholder-[var(--color-text-light)] text-sm"
              ></textarea>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-[var(--color-text-main)] mb-1">Education (from profile)</label>
                <input
                  type="text"
                  disabled
                  value={formData.education}
                  className="w-full px-4 py-2 border border-[var(--color-border)] rounded-lg bg-[var(--color-base)] text-[var(--color-text-muted)] cursor-not-allowed"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--color-text-main)] mb-1">Experience (from profile)</label>
                <input
                  type="text"
                  disabled
                  value={formData.experience}
                  className="w-full px-4 py-2 border border-[var(--color-border)] rounded-lg bg-[var(--color-base)] text-[var(--color-text-muted)] cursor-not-allowed"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-[var(--color-text-main)] mb-1">Technical Skills (from profile)</label>
              <textarea
                disabled
                rows="2"
                value={formData.skills}
                className="w-full px-4 py-2 border border-[var(--color-border)] rounded-lg bg-[var(--color-base)] text-[var(--color-text-muted)] cursor-not-allowed"
              ></textarea>
            </div>

            <div>
              <label className="block text-sm font-medium text-[var(--color-text-main)] mb-1">Notable Projects (Optional)</label>
              <textarea
                name="projects"
                rows="3"
                value={formData.projects}
                onChange={handleChange}
                placeholder="Briefly describe 1-2 major projects you've built recently..."
                className="w-full px-3.5 py-2.5 border border-[var(--color-border-strong)] rounded-lg focus:outline-none focus:border-[var(--color-primary-500)] bg-[var(--color-base)] text-[var(--color-text-main)] placeholder-[var(--color-text-light)] text-sm"
                disabled={analyzing}
              ></textarea>
            </div>

            <button
              type="submit"
              disabled={analyzing}
              className="w-full bg-[var(--color-primary-600)] text-white font-medium py-3 rounded-lg hover:bg-[var(--color-primary-500)] transition-colors flex justify-center items-center gap-2 disabled:opacity-50"
            >
              <Sparkles className="w-5 h-5" /> Analyze My Profile
            </button>
          </form>
        </div>
      )}

      {analyzing && (
        <div className="py-20 flex flex-col items-center justify-center text-center">
          <Loader2 className="w-10 h-10 animate-spin text-[var(--color-primary-500)] mb-4" />
          <h3 className="text-xl font-bold text-[var(--color-text-main)] mb-2">Analyzing Your Profile...</h3>
          <p className="text-sm text-[var(--color-text-muted)] max-w-md">Reviewing your skills, experience, and goals to build your personalized roadmap.</p>
        </div>
      )}

      {result && !analyzing && (
        <div className="space-y-6 animate-fade-in">
          <div className="bg-[var(--color-card)] p-6 rounded-2xl border border-[var(--color-primary-500)]/30">
            <p className="font-mono text-xs font-semibold text-[var(--color-primary-500)] uppercase tracking-wider mb-1.5">
              Summary
            </p>
            <h2 className="text-xl font-bold text-[var(--color-text-main)] mb-2">Profile Summary</h2>
            <p className="text-[var(--color-text-secondary)] leading-relaxed">{result.profileSummary}</p>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-[var(--color-card)] p-6 rounded-2xl border border-[var(--color-border)]">
              <h3 className="text-base font-bold text-[var(--color-success)] flex items-center gap-2 mb-4">
                <CheckCircle2 className="w-5 h-5" /> Key Strengths
              </h3>
              <ul className="space-y-2.5">
                {result.strengths?.map((item, idx) => (
                  <li key={idx} className="flex gap-2.5 text-sm text-[var(--color-text-main)] leading-relaxed">
                    <span className="text-[var(--color-success)] font-bold">•</span> {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-[var(--color-card)] p-6 rounded-2xl border border-[var(--color-border)]">
              <h3 className="text-base font-bold text-[var(--color-warning)] flex items-center gap-2 mb-4">
                <AlertTriangle className="w-5 h-5" /> Skill Gaps to Address
              </h3>
              <ul className="space-y-2.5">
                {result.skillGaps?.map((item, idx) => (
                  <li key={idx} className="flex gap-2.5 text-sm text-[var(--color-text-main)] leading-relaxed">
                    <span className="text-[var(--color-warning)] font-bold">•</span> {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="bg-[var(--color-card)] p-6 rounded-2xl border border-[var(--color-border)]">
            <h3 className="text-base font-bold text-[var(--color-info)] flex items-center gap-2 mb-5">
              <Map className="w-5 h-5" /> Learning Roadmap
            </h3>
            <div className="space-y-1 text-sm text-[var(--color-text-main)]">
              {result.learningRoadmap?.map((step, idx) => (
                <div key={idx} className="flex gap-4">
                  <div className="flex flex-col items-center">
                    <div className="w-6 h-6 rounded-full bg-[var(--color-info-bg)] text-[var(--color-info)] font-mono text-xs font-bold flex items-center justify-center shrink-0">
                      {idx + 1}
                    </div>
                    {idx < result.learningRoadmap.length - 1 && <div className="w-px h-full bg-[var(--color-border)] my-1"></div>}
                  </div>
                  <div className="pt-0.5 pb-4 leading-relaxed">{step}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-[var(--color-card)] p-6 rounded-2xl border border-[var(--color-border)]">
              <h3 className="text-base font-bold text-[var(--color-primary-500)] flex items-center gap-2 mb-4">
                <Briefcase className="w-5 h-5" /> Project Recommendations
              </h3>
              <ul className="space-y-3">
                {result.projectRecommendations?.map((proj, idx) => (
                  <li key={idx} className="text-sm text-[var(--color-text-main)] bg-[var(--color-base)] p-3.5 rounded-xl border border-[var(--color-border)] leading-relaxed">
                    {proj}
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-[var(--color-card)] p-6 rounded-2xl border border-[var(--color-border)]">
              <h3 className="text-base font-bold text-[var(--color-text-main)] flex items-center gap-2 mb-4">
                <FileText className="w-5 h-5 text-[var(--color-primary-500)]" /> Suggested Professional Bio
              </h3>
              <div className="space-y-4">
                {result.bioSuggestions?.map((bio, idx) => (
                  <div key={idx} className="text-sm text-[var(--color-text-secondary)] italic border-l-2 border-[var(--color-primary-500)] pl-4 py-1 leading-relaxed">
                    "{bio}"
                  </div>
                ))}
              </div>
            </div>
          </div>
          
          <div className="flex justify-center pt-2">
            <button 
              onClick={() => setResult(null)} 
              className="px-6 py-2.5 border border-[var(--color-border)] rounded-lg bg-[var(--color-card)] text-[var(--color-text-main)] text-sm font-medium hover:bg-[var(--color-card-hover)] transition-colors"
            >
              Run Another Analysis
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default AiAnalyzer;
