import { useState, useEffect } from 'react';
import { LockSimple, CheckCircle } from '@phosphor-icons/react';
import api from '../../services/api';
import firstCollabImg from '../../assets/badges/first-collaboration.png';
import teamPlayerImg from '../../assets/badges/team-player.png';
import topContributorImg from '../../assets/badges/top-contributor.png';
import communityStarImg from '../../assets/badges/community-star.png';

const BADGE_CATALOG = [
  {
    key: 'first_collaboration',
    title: 'First Collaboration',
    criteria: 'Complete 1 verified project collaboration.',
    image: firstCollabImg,
  },
  {
    key: 'team_player',
    title: 'Team Player',
    criteria: 'Complete 3 verified project collaborations.',
    image: teamPlayerImg,
  },
  {
    key: 'top_contributor',
    title: 'Top Contributor',
    criteria: 'Complete 5 verified project collaborations.',
    image: topContributorImg,
  },
  {
    key: 'community_star',
    title: 'Community Star',
    criteria: 'Complete 10 verified project collaborations.',
    image: communityStarImg,
  },
];

const ContributorAchievements = ({ userId }) => {
  const [data, setData] = useState({ totalCompletedProjects: 0, badges: [] });

  useEffect(() => {
    if (!userId) return;
    api
      .get(`/project-collab/achievements/${userId}`)
      .then((res) => setData(res.data || { totalCompletedProjects: 0, badges: [] }))
      .catch(() => setData({ totalCompletedProjects: 0, badges: [] }));
  }, [userId]);

  const earnedKeys = new Set((data.badges || []).map((b) => b.badgeKey));

  return (
    <div className="mt-5 pt-5 border-t border-[var(--color-border)]">
      <div className="flex items-center justify-between mb-3 gap-2">
        <h3 className="text-sm font-semibold text-[var(--color-text-main)]">
          Contributor Badges
        </h3>
        <span className="font-mono text-xs text-[var(--color-text-muted)]">
          {earnedKeys.size} / {BADGE_CATALOG.length} earned · {data.totalCompletedProjects || 0} verified
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {BADGE_CATALOG.map((badge) => {
          const isEarned = earnedKeys.has(badge.key);
          return (
            <div
              key={badge.key}
              className={`flex items-center gap-3 p-3 rounded-xl border transition-colors ${
                isEarned
                  ? 'bg-[var(--color-base)] border-[var(--color-primary-500)]/40'
                  : 'bg-[var(--color-base)]/60 border-[var(--color-border)]'
              }`}
            >
              <img
                src={badge.image}
                alt={badge.title}
                className={`w-11 h-11 rounded-full object-contain shrink-0 ${
                  isEarned ? '' : 'grayscale opacity-65'
                }`}
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--color-text-main)] truncate">
                    {badge.title}
                  </span>
                  {isEarned ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--color-primary-500)] shrink-0">
                      <CheckCircle size={13} weight="fill" /> Earned
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--color-text-muted)] shrink-0">
                      <LockSimple size={12} weight="regular" /> Locked
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-[var(--color-text-muted)] mt-0.5 leading-snug">
                  {badge.criteria}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default ContributorAchievements;
