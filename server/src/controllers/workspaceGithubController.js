import CollaborationRequest from '../models/CollaborationRequest.js';
import WorkspaceRepository from '../models/WorkspaceRepository.js';
import NodeCache from 'node-cache';
import { formatDoc } from '../utils/dbHelpers.js';

const cache = new NodeCache({ stdTTL: 300 }); // 5 minutes cache
const githubOwnerRegex = /^[a-zA-Z0-9](?:[a-zA-Z0-9]|-(?=[a-zA-Z0-9])){0,38}$/;
const githubRepoRegex = /^[a-zA-Z0-9._-]{1,100}$/;

const fetchFromGithub = async (endpoint) => {
  const headers = {
    Accept: 'application/vnd.github.v3+json',
    'User-Agent': 'SkillWeave-AI-Backend',
  };

  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `token ${process.env.GITHUB_TOKEN}`;
  }

  const response = await fetch(`https://api.github.com${endpoint}`, {
    headers,
    signal: AbortSignal.timeout(10000),
  });

  if (response.status === 404) return null;
  if (response.status === 403) throw new Error('GitHub API rate limit exceeded');
  if (!response.ok) throw new Error(`GitHub API returned ${response.status}`);

  return await response.json();
};

export const connectRepository = async (req, res) => {
  try {
    const { workspaceId } = req.params;
    const rawOwner = typeof req.body?.owner === 'string' ? req.body.owner.trim() : '';
    const rawRepoName = typeof req.body?.repoName === 'string' ? req.body.repoName.trim() : '';

    if (!rawOwner || !rawRepoName) {
      return res.status(400).json({ success: false, message: 'Owner and repoName are required' });
    }
    if (!githubOwnerRegex.test(rawOwner) || !githubRepoRegex.test(rawRepoName)) {
      return res.status(400).json({ success: false, message: 'Invalid GitHub owner or repository name format' });
    }

    const workspace = await CollaborationRequest.findById(workspaceId).lean();

    if (!workspace) return res.status(404).json({ success: false, message: 'Workspace not found' });
    if (workspace.status !== 'ACCEPTED') return res.status(403).json({ success: false, message: 'Workspace not active' });
    if (workspace.senderId !== req.user.id && workspace.receiverId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const existingConnection = await WorkspaceRepository.findOne({ workspaceId }).select('_id').lean();
    if (existingConnection) {
      return res.status(400).json({ success: false, message: 'A repository is already connected to this workspace' });
    }

    try {
      const githubRepo = await fetchFromGithub(
        `/repos/${encodeURIComponent(rawOwner)}/${encodeURIComponent(rawRepoName)}`
      );
      if (!githubRepo) return res.status(404).json({ success: false, message: 'Repository not found on GitHub' });

      const newRepo = await WorkspaceRepository.create({
        workspaceId,
        owner: githubRepo.owner.login,
        repoName: githubRepo.name,
        repoUrl: githubRepo.html_url,
        addedById: req.user.id,
      });

      res.status(201).json({ success: true, data: formatDoc(newRepo) });
    } catch (apiError) {
      return res.status(apiError.message.includes('rate limit') ? 429 : 500).json({
        success: false,
        message: apiError.message,
      });
    }
  } catch (error) {
    console.error('connectRepository error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const getConnectedRepository = async (req, res) => {
  try {
    const { workspaceId } = req.params;

    const workspace = await CollaborationRequest.findById(workspaceId).lean();
    if (!workspace) return res.status(404).json({ success: false, message: 'Workspace not found' });
    if (workspace.status !== 'ACCEPTED') return res.status(403).json({ success: false, message: 'Workspace not active' });
    if (workspace.senderId !== req.user.id && workspace.receiverId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const repo = await WorkspaceRepository.findOne({ workspaceId }).lean();
    res.status(200).json({ success: true, data: repo ? formatDoc(repo) : null });
  } catch (error) {
    console.error('getConnectedRepository error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const disconnectRepository = async (req, res) => {
  try {
    const { workspaceId } = req.params;

    const workspace = await CollaborationRequest.findById(workspaceId).lean();
    if (!workspace) return res.status(404).json({ success: false, message: 'Workspace not found' });
    if (workspace.status !== 'ACCEPTED') return res.status(403).json({ success: false, message: 'Workspace not active' });
    if (workspace.senderId !== req.user.id && workspace.receiverId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const deleted = await WorkspaceRepository.findOneAndDelete({ workspaceId }).lean();
    if (!deleted) return res.status(404).json({ success: false, message: 'No repository connected' });

    res.status(200).json({ success: true, message: 'Repository disconnected' });
  } catch (error) {
    console.error('disconnectRepository error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const getRepositoryActivity = async (req, res) => {
  try {
    const { workspaceId } = req.params;

    const [workspace, repo] = await Promise.all([
      CollaborationRequest.findById(workspaceId).lean(),
      WorkspaceRepository.findOne({ workspaceId }).lean(),
    ]);

    if (!workspace) return res.status(404).json({ success: false, message: 'Workspace not found' });
    if (workspace.status !== 'ACCEPTED') return res.status(403).json({ success: false, message: 'Workspace not active' });
    if (workspace.senderId !== req.user.id && workspace.receiverId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    if (!repo) return res.status(404).json({ success: false, message: 'No repository connected' });

    const cacheKey = `workspace_repo_activity_${workspaceId}`;
    const cachedData = cache.get(cacheKey);
    if (cachedData) {
      return res.status(200).json({ success: true, data: cachedData, cached: true });
    }

    try {
      const encodedOwner = encodeURIComponent(repo.owner);
      const encodedRepo = encodeURIComponent(repo.repoName);
      const [repoDetails, commits, pulls, issues, contributors] = await Promise.all([
        fetchFromGithub(`/repos/${encodedOwner}/${encodedRepo}`),
        fetchFromGithub(`/repos/${encodedOwner}/${encodedRepo}/commits?per_page=5`),
        fetchFromGithub(`/repos/${encodedOwner}/${encodedRepo}/pulls?state=all&per_page=5`),
        fetchFromGithub(`/repos/${encodedOwner}/${encodedRepo}/issues?state=all&per_page=10`),
        fetchFromGithub(`/repos/${encodedOwner}/${encodedRepo}/contributors?per_page=5`),
      ]);

      const activityData = {
        details: repoDetails
          ? {
              name: repoDetails.name,
              full_name: repoDetails.full_name,
              description: repoDetails.description,
              html_url: repoDetails.html_url,
              stargazers_count: repoDetails.stargazers_count,
              forks_count: repoDetails.forks_count,
              open_issues_count: repoDetails.open_issues_count,
              default_branch: repoDetails.default_branch,
            }
          : null,
        commits: commits
          ? commits.map((c) => ({
              sha: c.sha.substring(0, 7),
              message: c.commit.message,
              author_name: c.commit.author.name,
              date: c.commit.author.date,
              html_url: c.html_url,
            }))
          : [],
        pullRequests: pulls
          ? pulls.map((pr) => ({
              number: pr.number,
              title: pr.title,
              state: pr.state,
              author_login: pr.user?.login,
              created_at: pr.created_at,
              merged_at: pr.merged_at,
              html_url: pr.html_url,
            }))
          : [],
        issues: issues
          ? issues
              .filter((i) => !i.pull_request)
              .slice(0, 5)
              .map((issue) => ({
                number: issue.number,
                title: issue.title,
                state: issue.state,
                author_login: issue.user?.login,
                created_at: issue.created_at,
                html_url: issue.html_url,
              }))
          : [],
        contributors: contributors
          ? contributors.map((contributor) => ({
              login: contributor.login,
              avatar_url: contributor.avatar_url,
              html_url: contributor.html_url,
              contributions: contributor.contributions,
            }))
          : [],
      };

      cache.set(cacheKey, activityData);

      res.status(200).json({ success: true, data: activityData, cached: false });
    } catch (apiError) {
      return res.status(apiError.message.includes('rate limit') ? 429 : 500).json({
        success: false,
        message: apiError.message,
      });
    }
  } catch (error) {
    console.error('getRepositoryActivity error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const getRepositoryActions = async (req, res) => {
  try {
    const { workspaceId } = req.params;

    const [workspace, repo] = await Promise.all([
      CollaborationRequest.findById(workspaceId).lean(),
      WorkspaceRepository.findOne({ workspaceId }).lean(),
    ]);

    if (!workspace) return res.status(404).json({ success: false, message: 'Workspace not found' });
    if (workspace.status !== 'ACCEPTED') return res.status(403).json({ success: false, message: 'Workspace not active' });
    if (workspace.senderId !== req.user.id && workspace.receiverId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    if (!repo) return res.status(404).json({ success: false, message: 'No repository connected' });

    const cacheKey = `workspace_repo_actions_${workspaceId}`;
    const cachedData = cache.get(cacheKey);
    if (cachedData) {
      return res.status(200).json({ success: true, data: cachedData, cached: true });
    }

    try {
      const actionsData = await fetchFromGithub(
        `/repos/${encodeURIComponent(repo.owner)}/${encodeURIComponent(repo.repoName)}/actions/runs?per_page=5`
      );

      const runs =
        actionsData && actionsData.workflow_runs
          ? actionsData.workflow_runs.map((run) => ({
              id: run.id,
              name: run.name,
              status: run.status,
              conclusion: run.conclusion,
              head_branch: run.head_branch,
              head_sha: run.head_sha ? run.head_sha.substring(0, 7) : null,
              event: run.event,
              created_at: run.created_at,
              updated_at: run.updated_at,
              html_url: run.html_url,
            }))
          : [];

      cache.set(cacheKey, runs);

      res.status(200).json({ success: true, data: runs, cached: false });
    } catch (apiError) {
      return res.status(apiError.message.includes('rate limit') ? 429 : 500).json({
        success: false,
        message: apiError.message,
      });
    }
  } catch (error) {
    console.error('getRepositoryActions error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};
