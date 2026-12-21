import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Scan,
  SpinnerGap,
  CheckCircle,
  Warning,
  MapTrifold,
  Briefcase,
  FileText,
  ClockCounterClockwise,
  PencilSimple,
  ArrowClockwise,
} from '@phosphor-icons/react';
import PageHeader from '../../components/PageHeader';
import api from '../../services/api';

const AiAnalyzer = () => {
  const [formData, setFormData] = useState({
    targetRole: '',
    careerGoals: '',
    projects: '',
  });
  const [profileSummary, setProfileSummary] = useState(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileError, setProfileError] = useState('');
  const [profileExists, setProfileExists] = useState(true);

  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const loadProfile = useCallback(async () => {
    setProfileLoading(true);
    setProfileError('');
    try {
      const { data } = await api.get('/profiles/me');
      if (data?.profile) {
        const profile = data.profile;
        const skills = (profile.user?.userSkills || [])
          .map((us) => us?.skill?.name)
          .filter(Boolean);

        setProfileExists(true);
        setProfileSummary({
          name: profile.user?.name || 'Developer',
          targetRole: profile.targetRole || '',
          education: profile.education || '',
          experience: profile.experience || '',
          githubUsername: profile.githubUsername || '',
          skills,
        });
        setFormData((prev) => ({
          ...prev,
          targetRole: prev.targetRole || profile.targetRole || '',
        }));
      }
    } catch (err) {
      if (err.response?.status === 404) {
        setProfileExists(false);
      } else {
        setProfileError(err.response?.data?.message || 'Unable to load your profile data.');
      }
    } finally {
      setProfileLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (analyzing) return;

    setAnalyzing(true);
    setError(null);
    setResult(null);

    try {
      const { data } = await api.post('/ai/profile-analysis', {
        targetRole: formData.targetRole.trim(),
        careerGoals: formData.careerGoals.trim(),
        projects: formData.projects.trim(),
      });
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

  if (profileLoading) {
    return (
      <div className="pb-12 space-y-6">
        <PageHeader
          title="AI Profile Analyzer"
          description="Get personalized feedback and a learning roadmap tailored to your target role."
        />
        <div className="bg-[var(--color-card)] rounded-2xl border border-[var(--color-border)] p-6 md:p-8 space-y-4 animate-pulse">
          <div className="h-5 w-40 rounded bg-[var(--color-card-hover)]" />
          <div className="h-20 w-full rounded-xl bg-[var(--color-card-hover)]" />
          <div className="h-10 w-full rounded-lg bg-[var(--color-card-hover)]" />
          <div className="h-24 w-full rounded-lg bg-[var(--color-card-hover)]" />
        </div>
      </div>
    );
  }

  if (profileError) {
    return (
      <div className="pb-12 space-y-6">
        <PageHeader
          title="AI Profile Analyzer"
          description="Get personalized feedback and a learning roadmap tailored to your target role."
        />
        <div className="bg-[var(--color-card)] rounded-2xl border border-[var(--color-border)] p-10 text-center space-y-4">
          <p className="text-sm text-[var(--color-text-muted)]">{profileError}</p>
          <button
            type="button"
            onClick={loadProfile}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[var(--color-primary-600)] hover:bg-[var(--color-primary-500)] text-white text-sm font-semibold transition-colors"
          >
            <ArrowClockwise size={16} />
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!profileExists) {
    return (
      <div className="py-12 text-center bg-[var(--color-card)] rounded-2xl border border-[var(--color-border)] px-6">
        <Scan size={48} weight="regular" className="text-[var(--color-primary-500)] mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-[var(--color-text-main)] mb-2">
          Create Your Profile First
        </h2>
        <p className="text-[var(--color-text-muted)] mb-6 max-w-md mx-auto">
          You need to set up your developer profile before our AI can analyze your skills and experience.
        </p>
        <Link
          to="/profile/edit"
          className="inline-flex items-center justify-center bg-[var(--color-primary-600)] text-white px-6 py-2.5 rounded-lg text-sm font-semibold hover:bg-[var(--color-primary-500)] transition-colors"
        >
          Set Up Profile
        </Link>
      </div>
    );
  }

  const missingProfileFields = [];
  if (!profileSummary?.skills?.length) missingProfileFields.push('skills');
  if (!profileSummary?.experience) missingProfileFields.push('experience');
  if (!profileSummary?.education) missingProfileFields.push('education');

  return (
    <div className="pb-12">
      <PageHeader
        title="AI Profile Analyzer"
        description="Get personalized feedback and a learning roadmap tailored to your target role."
        actions={
          <Link
            to="/ai-analyzer/history"
            className="inline-flex items-center gap-2 text-sm font-medium text-[var(--color-text-main)] bg-transparent border border-[var(--color-border-strong)] px-4 py-2 rounded-lg hover:bg-[var(--color-card-hover)] transition-colors"
          >
            <ClockCounterClockwise size={16} weight="regular" /> History
          </Link>
        }
      />

      {!result && !analyzing && (
        <div className="space-y-6">
          {/* Concise Profile Summary Card */}
          <div className="bg-[var(--color-card)] rounded-2xl border border-[var(--color-border)] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-[var(--color-text-main)]">
                  Your Profile Snapshot
                </h2>
                <p className="text-xs text-[var(--color-text-muted)] mt-0.5">
                  These details are automatically read from your profile for analysis.
                </p>
              </div>
              <Link
                to="/profile/edit"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-[var(--color-border)] text-xs font-semibold text-[var(--color-text-main)] hover:border-[var(--color-primary-500)] hover:text-[var(--color-primary-500)] transition-colors"
              >
                <PencilSimple size={14} /> Edit Profile
              </Link>
            </div>

            <div className="grid sm:grid-cols-3 gap-4 pt-2 border-t border-[var(--color-border)] text-sm">
              <div>
                <p className="text-xs text-[var(--color-text-muted)] mb-1">Experience</p>
                <p className="font-medium text-[var(--color-text-main)]">
                  {profileSummary?.experience || 'Not added yet'}
                </p>
              </div>
              <div>
                <p className="text-xs text-[var(--color-text-muted)] mb-1">Education</p>
                <p className="font-medium text-[var(--color-text-main)]">
                  {profileSummary?.education || 'Not added yet'}
                </p>
              </div>
              <div>
                <p className="text-xs text-[var(--color-text-muted)] mb-1">GitHub</p>
                <p className="font-medium text-[var(--color-text-main)]">
                  {profileSummary?.githubUsername ? `@${profileSummary.githubUsername}` : 'Not linked'}
                </p>
              </div>
            </div>

            <div className="pt-2 border-t border-[var(--color-border)]">
              <p className="text-xs text-[var(--color-text-muted)] mb-2">Listed Skills</p>
              {profileSummary?.skills?.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {profileSummary.skills.map((skill) => (
                    <span
                      key={skill}
                      className="px-2.5 py-1 rounded-md bg-[var(--color-base)] border border-[var(--color-border)] text-xs font-medium text-[var(--color-text-main)]"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[var(--color-text-muted)]">
                  No skills listed yet.{' '}
                  <Link to="/profile/edit" className="text-[var(--color-primary-500)] hover:underline font-medium">
                    Add skills in Edit Profile
                  </Link>{' '}
                  for a more accurate analysis.
                </p>
              )}
            </div>

            {missingProfileFields.length > 0 && profileSummary?.skills?.length > 0 && (
              <p className="text-xs text-[var(--color-text-muted)] bg-[var(--color-base)] border border-[var(--color-border)] rounded-lg px-3.5 py-2.5">
                Tip: Adding {missingProfileFields.join(', ')} in{' '}
                <Link to="/profile/edit" className="text-[var(--color-primary-500)] hover:underline font-medium">
                  Edit Profile
                </Link>{' '}
                helps the analyzer tailor your roadmap.
              </p>
            )}
          </div>

          {/* Analysis Context Form */}
          <div className="bg-[var(--color-card)] rounded-2xl border border-[var(--color-border)] p-6 md:p-8">
            <form onSubmit={handleSubmit} className="space-y-6">
              {error && (
                <div className="bg-[var(--color-error-bg)] text-[var(--color-error)] p-4 rounded-lg border border-[var(--color-error)]/30 text-sm">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-[var(--color-text-main)] mb-1">
                  Target Job Role *
                </label>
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
                <label className="block text-sm font-medium text-[var(--color-text-main)] mb-1">
                  Career Goals (Optional)
                </label>
                <textarea
                  name="careerGoals"
                  rows="3"
                  value={formData.careerGoals}
                  onChange={handleChange}
                  placeholder="Where do you see yourself in 2-3 years? What kind of teams or products do you want to build?"
                  className="w-full px-3.5 py-2.5 border border-[var(--color-border-strong)] rounded-lg focus:outline-none focus:border-[var(--color-primary-500)] bg-[var(--color-base)] text-[var(--color-text-main)] placeholder-[var(--color-text-light)] text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[var(--color-text-main)] mb-1">
                  Notable Projects (Optional)
                </label>
                <textarea
                  name="projects"
                  rows="3"
                  value={formData.projects}
                  onChange={handleChange}
                  placeholder="Briefly describe 1-2 major projects you've built recently..."
                  className="w-full px-3.5 py-2.5 border border-[var(--color-border-strong)] rounded-lg focus:outline-none focus:border-[var(--color-primary-500)] bg-[var(--color-base)] text-[var(--color-text-main)] placeholder-[var(--color-text-light)] text-sm"
                  disabled={analyzing}
                />
              </div>

              <button
                type="submit"
                disabled={analyzing}
                className="w-full bg-[var(--color-primary-600)] text-white font-semibold py-3 rounded-lg hover:bg-[var(--color-primary-500)] transition-colors flex justify-center items-center gap-2 disabled:opacity-50"
              >
                <Scan size={18} weight="regular" /> Analyze My Profile
              </button>
            </form>
          </div>
        </div>
      )}

      {analyzing && (
        <div className="py-20 flex flex-col items-center justify-center text-center">
          <SpinnerGap size={40} className="animate-spin text-[var(--color-primary-500)] mb-4" />
          <h3 className="text-xl font-bold text-[var(--color-text-main)] mb-2">
            Analyzing Your Profile...
          </h3>
          <p className="text-sm text-[var(--color-text-muted)] max-w-md">
            Reviewing your skills, experience, and goals to build your personalized roadmap.
          </p>
        </div>
      )}

      {result && !analyzing && (
        <div className="space-y-6 animate-fade-in">
          <div className="bg-[var(--color-card)] p-6 rounded-2xl border border-[var(--color-primary-500)]/30">
            <h2 className="text-xl font-bold text-[var(--color-text-main)] mb-2">Profile Summary</h2>
            <p className="text-[var(--color-text-secondary)] leading-relaxed">{result.profileSummary}</p>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-[var(--color-card)] p-6 rounded-2xl border border-[var(--color-border)]">
              <h3 className="text-base font-bold text-[var(--color-success)] flex items-center gap-2 mb-4">
                <CheckCircle size={18} weight="regular" /> Key Strengths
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
                <Warning size={18} weight="regular" /> Skill Gaps to Address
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
              <MapTrifold size={18} weight="regular" /> Learning Roadmap
            </h3>
            <div className="space-y-1 text-sm text-[var(--color-text-main)]">
              {result.learningRoadmap?.map((step, idx) => (
                <div key={idx} className="flex gap-4">
                  <div className="flex flex-col items-center">
                    <div className="w-6 h-6 rounded-full bg-[var(--color-info-bg)] text-[var(--color-info)] font-mono text-xs font-bold flex items-center justify-center shrink-0">
                      {idx + 1}
                    </div>
                    {idx < result.learningRoadmap.length - 1 && (
                      <div className="w-px h-full bg-[var(--color-border)] my-1" />
                    )}
                  </div>
                  <div className="pt-0.5 pb-4 leading-relaxed">{step}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-[var(--color-card)] p-6 rounded-2xl border border-[var(--color-border)]">
              <h3 className="text-base font-bold text-[var(--color-primary-500)] flex items-center gap-2 mb-4">
                <Briefcase size={18} weight="regular" /> Project Recommendations
              </h3>
              <ul className="space-y-3">
                {result.projectRecommendations?.map((proj, idx) => (
                  <li
                    key={idx}
                    className="text-sm text-[var(--color-text-main)] bg-[var(--color-base)] p-3.5 rounded-xl border border-[var(--color-border)] leading-relaxed"
                  >
                    {proj}
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-[var(--color-card)] p-6 rounded-2xl border border-[var(--color-border)]">
              <h3 className="text-base font-bold text-[var(--color-text-main)] flex items-center gap-2 mb-4">
                <FileText size={18} weight="regular" className="text-[var(--color-primary-500)]" /> Suggested Professional Bio
              </h3>
              <div className="space-y-4">
                {result.bioSuggestions?.map((bio, idx) => (
                  <div
                    key={idx}
                    className="text-sm text-[var(--color-text-secondary)] border-l-2 border-[var(--color-accent)] pl-4 py-1 leading-relaxed"
                  >
                    &ldquo;{bio}&rdquo;
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="flex justify-center pt-2">
            <button
              type="button"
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
