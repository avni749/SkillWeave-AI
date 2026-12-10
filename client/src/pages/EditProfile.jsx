import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../hooks/useAuth';
import { Loader2, Save } from 'lucide-react';

const EditProfile = () => {
  const navigate = useNavigate();
  const { setUser, refreshUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [isNew, setIsNew] = useState(false);
  const [profilePicture, setProfilePicture] = useState(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [userName, setUserName] = useState('');
  const [skillLevels, setSkillLevels] = useState({});

  const [formData, setFormData] = useState({
    bio: '',
    location: '',
    education: '',
    experience: '',
    targetRole: '',
    githubUsername: '',
    linkedinUrl: '',
    portfolioUrl: '',
    skillsString: '', // We'll parse this to array
    topicsString: '',
    domainsString: ''
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [profileRes, prefRes] = await Promise.all([
          api.get('/profiles/me').catch((err) => {
            if (err.response?.status === 404) return { data: { profile: null } };
            throw err;
          }),
          api.get('/matching/preferences').catch(() => ({ data: { data: {} } }))
        ]);
        
        const profile = profileRes.data.profile;
        const prefs = prefRes.data.data || {};

        if (!profile) {
          setIsNew(true);
        } else {
          const loadedSkills = (profile.user?.userSkills || []).filter((s) => s.skill?.name);
          const skillsString = loadedSkills.map((s) => s.skill.name).join(', ');
          const loadedLevels = {};
          for (const s of loadedSkills) {
            const key = s.skill.name.trim().toLowerCase();
            if (key && s.level) {
              loadedLevels[key] = s.level;
            }
          }
          setSkillLevels(loadedLevels);
          setProfilePicture(profile.profilePicture || null);
          setUserName(profile.user?.name || '');

          setFormData({
            bio: profile.bio || '',
            location: profile.location || '',
            education: profile.education || '',
            experience: profile.experience || '',
            targetRole: profile.targetRole || '',
            githubUsername: profile.githubUsername || '',
            linkedinUrl: profile.linkedinUrl || '',
            portfolioUrl: profile.portfolioUrl || '',
            skillsString,
            topicsString: prefs.topics?.join(', ') || '',
            domainsString: prefs.domains?.join(', ') || ''
          });
        }
      } catch {
        setError('Failed to load profile data');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Only JPG, PNG, and WEBP formats are allowed');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('Image size must be less than 5MB');
      return;
    }

    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64String = reader.result;
      setUploadingImage(true);
      setError(null);
      try {
        const { data } = await api.put('/profiles/me/avatar', { profilePicture: base64String });
        setProfilePicture(data.profilePicture);
        setUser((prev) =>
          prev
            ? {
                ...prev,
                profile: { ...(prev.profile || {}), profilePicture: data.profilePicture ?? null },
              }
            : prev
        );
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to upload image');
      } finally {
        setUploadingImage(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveImage = async () => {
    setUploadingImage(true);
    setError(null);
    try {
      await api.put('/profiles/me/avatar', { profilePicture: null });
      setProfilePicture(null);
      setUser((prev) =>
        prev
          ? {
              ...prev,
              profile: { ...(prev.profile || {}), profilePicture: null },
            }
          : prev
      );
    } catch {
      setError('Failed to remove image');
    } finally {
      setUploadingImage(false);
    }
  };

  const parsedSkillNames = [];
  const seenParsedSkillNames = new Set();
  for (const rawSkill of formData.skillsString.split(',')) {
    const trimmed = rawSkill.trim();
    const key = trimmed.toLowerCase();
    if (trimmed && !seenParsedSkillNames.has(key)) {
      seenParsedSkillNames.add(key);
      parsedSkillNames.push(trimmed);
    }
  }

  const handleSkillLevelChange = (skillName, level) => {
    const key = skillName.trim().toLowerCase();
    setSkillLevels((prev) => ({
      ...prev,
      [key]: level,
    }));
  };

  const handleChange = (e) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      const skills = parsedSkillNames.map((name) => ({
        name,
        level: skillLevels[name.toLowerCase()] || 'Intermediate',
      }));

      const payload = {
        ...formData,
        skills
      };
      
      const prefPayload = {
        topics: formData.topicsString.split(',').map(s => s.trim()).filter(s => s),
        domains: formData.domainsString.split(',').map(s => s.trim()).filter(s => s)
      };

      delete payload.skillsString;
      delete payload.topicsString;
      delete payload.domainsString;

      if (isNew) {
        await api.post('/profiles', payload);
      } else {
        await api.put('/profiles/me', payload);
      }

      await api.put('/matching/preferences', prefPayload);
      await refreshUser?.();

      navigate('/profile');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto pb-12">
        <div className="bg-[var(--color-card)] rounded-2xl border border-[var(--color-border)] overflow-hidden">
          <div className="px-6 py-5 border-b border-[var(--color-border)] bg-[var(--color-sidebar)]">
            <h1 className="text-xl font-bold text-[var(--color-text-main)]">Edit Profile</h1>
            <p className="text-xs text-[var(--color-text-muted)] mt-1">
              Loading your developer profile details...
            </p>
          </div>
          <div className="p-6 space-y-6 animate-pulse">
            <div className="flex items-center gap-6 pb-6 border-b border-[var(--color-border)]">
              <div className="h-20 w-20 rounded-full bg-[var(--color-card-hover)] shrink-0" />
              <div className="space-y-2 flex-1">
                <div className="h-4 w-32 rounded bg-[var(--color-card-hover)]" />
                <div className="h-8 w-28 rounded-lg bg-[var(--color-card-hover)]" />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="md:col-span-2 h-10 rounded-lg bg-[var(--color-card-hover)]" />
              <div className="md:col-span-2 h-24 rounded-lg bg-[var(--color-card-hover)]" />
              <div className="h-10 rounded-lg bg-[var(--color-card-hover)]" />
              <div className="h-10 rounded-lg bg-[var(--color-card-hover)]" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto pb-12">
      <div className="bg-[var(--color-card)] rounded-2xl border border-[var(--color-border)] overflow-hidden">
        <div className="px-6 py-5 border-b border-[var(--color-border)] bg-[var(--color-sidebar)]">
          <h1 className="text-xl font-bold text-[var(--color-text-main)]">
            {isNew ? 'Create Your Profile' : 'Edit Profile'}
          </h1>
          <p className="text-xs text-[var(--color-text-muted)] mt-1">
            Keep your technical skills, GitHub handle, and collaboration preferences up to date.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {error && (
            <div className="bg-[var(--color-error-bg)] text-[var(--color-error)] p-3 rounded-lg border border-[var(--color-error)]/30 text-sm">
              {error}
            </div>
          )}

          <div className="flex flex-col sm:flex-row items-center gap-6 pb-6 border-b border-[var(--color-border)]">
            <div className="h-20 w-20 rounded-full bg-[var(--color-primary-500)]/15 text-[var(--color-primary-500)] flex items-center justify-center text-3xl font-bold border border-[var(--color-border)] overflow-hidden shrink-0">
              {profilePicture ? (
                <img src={profilePicture} alt="Profile" className="h-full w-full object-cover" />
              ) : (
                userName.charAt(0) || 'U'
              )}
            </div>
            <div className="flex-1 flex flex-col gap-3">
              <div>
                <h3 className="text-[var(--color-text-main)] font-medium">Profile Picture</h3>
                <p className="text-[var(--color-text-muted)] text-sm">JPG, PNG or WEBP. Max 5MB.</p>
              </div>
              <div className="flex flex-wrap gap-3">
                <label className="relative cursor-pointer bg-[var(--color-primary-600)] hover:bg-[var(--color-primary-500)] text-white px-4 py-2 rounded-lg font-medium transition-colors text-sm flex items-center gap-2">
                  {uploadingImage ? <Loader2 className="w-4 h-4 animate-spin" /> : <span>Upload Photo</span>}
                  <input
                    type="file"
                    className="sr-only"
                    accept="image/jpeg, image/png, image/webp"
                    onChange={handleImageUpload}
                    disabled={uploadingImage}
                  />
                </label>
                {profilePicture && (
                  <button
                    type="button"
                    onClick={handleRemoveImage}
                    disabled={uploadingImage}
                    className="px-4 py-2 bg-red-500/10 text-red-400 hover:bg-red-500/20 rounded-lg font-medium transition-colors text-sm"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-[var(--color-text-main)] mb-1">Target Role</label>
              <input
                type="text"
                name="targetRole"
                value={formData.targetRole}
                onChange={handleChange}
                placeholder="e.g. Full Stack Developer"
                className="w-full px-3.5 py-2 border border-[var(--color-border-strong)] rounded-lg focus:outline-none focus:border-[var(--color-primary-500)] bg-[var(--color-base)] text-[var(--color-text-main)] placeholder-[var(--color-text-light)] text-sm"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-[var(--color-text-main)] mb-1">Bio</label>
              <textarea
                name="bio"
                value={formData.bio}
                onChange={handleChange}
                rows="4"
                placeholder="Tell the community about yourself..."
                className="w-full px-3.5 py-2 border border-[var(--color-border-strong)] rounded-lg focus:outline-none focus:border-[var(--color-primary-500)] bg-[var(--color-base)] text-[var(--color-text-main)] placeholder-[var(--color-text-light)] text-sm"
              ></textarea>
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-[var(--color-text-main)] mb-1">
                Skills (comma separated)
              </label>
              <input
                type="text"
                name="skillsString"
                value={formData.skillsString}
                onChange={handleChange}
                placeholder="e.g. React, Node.js, Python"
                className="w-full px-3.5 py-2 border border-[var(--color-border-strong)] rounded-lg focus:outline-none focus:border-[var(--color-primary-500)] bg-[var(--color-base)] text-[var(--color-text-main)] placeholder-[var(--color-text-light)] text-sm"
              />
              {parsedSkillNames.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {parsedSkillNames.map((skillName) => {
                    const currentLevel = skillLevels[skillName.toLowerCase()] || 'Intermediate';
                    const isCustomLevel = !['Beginner', 'Intermediate', 'Advanced'].includes(currentLevel);
                    return (
                      <div
                        key={skillName.toLowerCase()}
                        className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-[var(--color-base)] border border-[var(--color-border)] text-xs"
                      >
                        <span className="font-medium text-[var(--color-text-main)]">{skillName}</span>
                        <select
                          aria-label={`Skill level for ${skillName}`}
                          value={currentLevel}
                          onChange={(e) => handleSkillLevelChange(skillName, e.target.value)}
                          className="bg-transparent text-[var(--color-primary-500)] font-medium focus:outline-none cursor-pointer"
                        >
                          <option value="Beginner">Beginner</option>
                          <option value="Intermediate">Intermediate</option>
                          <option value="Advanced">Advanced</option>
                          {isCustomLevel && <option value={currentLevel}>{currentLevel}</option>}
                        </select>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-[var(--color-text-main)] mb-1">Location</label>
              <input
                type="text"
                name="location"
                value={formData.location}
                onChange={handleChange}
                placeholder="City, Country"
                className="w-full px-3.5 py-2 border border-[var(--color-border-strong)] rounded-lg focus:outline-none focus:border-[var(--color-primary-500)] bg-[var(--color-base)] text-[var(--color-text-main)] placeholder-[var(--color-text-light)] text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[var(--color-text-main)] mb-1">GitHub Username</label>
              <input
                type="text"
                name="githubUsername"
                value={formData.githubUsername}
                onChange={handleChange}
                placeholder="johndoe"
                className="w-full px-3.5 py-2 border border-[var(--color-border-strong)] rounded-lg focus:outline-none focus:border-[var(--color-primary-500)] bg-[var(--color-base)] text-[var(--color-text-main)] placeholder-[var(--color-text-light)] text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[var(--color-text-main)] mb-1">Education</label>
              <input
                type="text"
                name="education"
                value={formData.education}
                onChange={handleChange}
                placeholder="University or Degree"
                className="w-full px-3.5 py-2 border border-[var(--color-border-strong)] rounded-lg focus:outline-none focus:border-[var(--color-primary-500)] bg-[var(--color-base)] text-[var(--color-text-main)] placeholder-[var(--color-text-light)] text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[var(--color-text-main)] mb-1">Experience</label>
              <input
                type="text"
                name="experience"
                value={formData.experience}
                onChange={handleChange}
                placeholder="e.g. 3 years as Frontend Dev"
                className="w-full px-3.5 py-2 border border-[var(--color-border-strong)] rounded-lg focus:outline-none focus:border-[var(--color-primary-500)] bg-[var(--color-base)] text-[var(--color-text-main)] placeholder-[var(--color-text-light)] text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[var(--color-text-main)] mb-1">LinkedIn URL</label>
              <input
                type="url"
                name="linkedinUrl"
                value={formData.linkedinUrl}
                onChange={handleChange}
                placeholder="https://linkedin.com/in/..."
                className="w-full px-3.5 py-2 border border-[var(--color-border-strong)] rounded-lg focus:outline-none focus:border-[var(--color-primary-500)] bg-[var(--color-base)] text-[var(--color-text-main)] placeholder-[var(--color-text-light)] text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[var(--color-text-main)] mb-1">Portfolio URL</label>
              <input
                type="url"
                name="portfolioUrl"
                value={formData.portfolioUrl}
                onChange={handleChange}
                placeholder="https://..."
                className="w-full px-3.5 py-2 border border-[var(--color-border-strong)] rounded-lg focus:outline-none focus:border-[var(--color-primary-500)] bg-[var(--color-base)] text-[var(--color-text-main)] placeholder-[var(--color-text-light)] text-sm"
              />
            </div>
            
            {/* Collaboration Preferences Section */}
            <div className="md:col-span-2 pt-4 mt-2 border-t border-[var(--color-border)]">
              <h3 className="text-lg font-bold text-[var(--color-text-main)] mb-4">Collaboration Preferences</h3>
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-[var(--color-text-main)] mb-1">
                Topics (comma separated)
              </label>
              <input
                type="text"
                name="topicsString"
                value={formData.topicsString}
                onChange={handleChange}
                placeholder="e.g. Backend Development, Web Development"
                className="w-full px-3.5 py-2 border border-[var(--color-border-strong)] rounded-lg focus:outline-none focus:border-[var(--color-primary-500)] bg-[var(--color-base)] text-[var(--color-text-main)] placeholder-[var(--color-text-light)] text-sm"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-[var(--color-text-main)] mb-1">
                Domains (comma separated)
              </label>
              <input
                type="text"
                name="domainsString"
                value={formData.domainsString}
                onChange={handleChange}
                placeholder="e.g. FinTech, Healthcare, E-commerce"
                className="w-full px-3.5 py-2 border border-[var(--color-border-strong)] rounded-lg focus:outline-none focus:border-[var(--color-primary-500)] bg-[var(--color-base)] text-[var(--color-text-main)] placeholder-[var(--color-text-light)] text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-[var(--color-border)]">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="px-4 py-2 border border-[var(--color-border)] rounded-lg text-[var(--color-text-main)] hover:bg-[var(--color-base)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 bg-[var(--color-primary-600)] text-white rounded-lg hover:bg-[var(--color-primary-500)] flex items-center gap-2 disabled:opacity-50"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Save Profile
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditProfile;
