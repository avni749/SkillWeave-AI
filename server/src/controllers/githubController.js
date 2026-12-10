import NodeCache from 'node-cache';

const cache = new NodeCache({ stdTTL: 600 }); // 10 minutes cache
const githubUsernameRegex = /^[a-zA-Z0-9](?:[a-zA-Z0-9]|-(?=[a-zA-Z0-9])){0,38}$/;

const parseGithubUsername = (rawUsername) => {
  const username = typeof rawUsername === 'string' ? rawUsername.trim() : '';
  if (!username) {
    return { error: 'Username is required' };
  }
  if (!githubUsernameRegex.test(username)) {
    return { error: 'Invalid GitHub username format' };
  }
  return { username };
};

export const getGithubProfile = async (req, res) => {
  const { username, error: validationError } = parseGithubUsername(req.params.username);

  if (validationError) {
    return res.status(400).json({ success: false, message: validationError });
  }

  const cacheKey = `github_profile_${username.toLowerCase()}`;
  const cachedData = cache.get(cacheKey);
  
  if (cachedData) {
    return res.status(200).json({ success: true, data: cachedData, cached: true });
  }

  try {
    const headers = {
      'Accept': 'application/vnd.github.v3+json',
      'User-Agent': 'SkillWeave-AI-Backend'
    };
    
    if (process.env.GITHUB_TOKEN) {
      headers['Authorization'] = `token ${process.env.GITHUB_TOKEN}`;
    }

    const response = await fetch(`https://api.github.com/users/${encodeURIComponent(username)}`, {
      headers,
      signal: AbortSignal.timeout(10000),
    });
    
    if (response.status === 404) {
      return res.status(404).json({ success: false, message: 'GitHub user not found' });
    }
    
    if (response.status === 403) {
      return res.status(429).json({ success: false, message: 'GitHub API rate limit exceeded' });
    }

    if (!response.ok) {
      throw new Error(`GitHub API returned ${response.status}`);
    }

    const data = await response.json();
    
    // Pick only public profile information to expose
    const profileInfo = {
      login: data.login,
      id: data.id,
      avatar_url: data.avatar_url,
      html_url: data.html_url,
      name: data.name,
      company: data.company,
      blog: data.blog,
      location: data.location,
      bio: data.bio,
      public_repos: data.public_repos,
      followers: data.followers,
      following: data.following,
      created_at: data.created_at
    };

    cache.set(cacheKey, profileInfo);

    res.status(200).json({ success: true, data: profileInfo, cached: false });
  } catch (error) {
    console.error('GitHub Profile Error:', error?.message || error);
    if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
      return res.status(504).json({ success: false, message: 'GitHub API request timed out' });
    }
    res.status(502).json({ success: false, message: 'Failed to fetch GitHub profile' });
  }
};

export const getGithubRepos = async (req, res) => {
  const { username, error: validationError } = parseGithubUsername(req.params.username);

  if (validationError) {
    return res.status(400).json({ success: false, message: validationError });
  }

  const cacheKey = `github_repos_${username.toLowerCase()}`;
  const cachedData = cache.get(cacheKey);
  
  if (cachedData) {
    return res.status(200).json({ success: true, data: cachedData, cached: true });
  }

  try {
    const headers = {
      'Accept': 'application/vnd.github.v3+json',
      'User-Agent': 'SkillWeave-AI-Backend'
    };
    
    if (process.env.GITHUB_TOKEN) {
      headers['Authorization'] = `token ${process.env.GITHUB_TOKEN}`;
    }

    const response = await fetch(
      `https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=updated&per_page=10`,
      {
        headers,
        signal: AbortSignal.timeout(10000),
      }
    );
    
    if (response.status === 404) {
      return res.status(404).json({ success: false, message: 'GitHub user not found' });
    }
    
    if (response.status === 403) {
      return res.status(429).json({ success: false, message: 'GitHub API rate limit exceeded' });
    }

    if (!response.ok) {
      throw new Error(`GitHub API returned ${response.status}`);
    }

    const data = await response.json();
    
    const reposInfo = data.map(repo => ({
      id: repo.id,
      name: repo.name,
      description: repo.description,
      language: repo.language,
      html_url: repo.html_url,
      stargazers_count: repo.stargazers_count,
      updated_at: repo.updated_at
    }));

    cache.set(cacheKey, reposInfo);

    res.status(200).json({ success: true, data: reposInfo, cached: false });
  } catch (error) {
    console.error('GitHub Repos Error:', error?.message || error);
    if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
      return res.status(504).json({ success: false, message: 'GitHub API request timed out' });
    }
    res.status(502).json({ success: false, message: 'Failed to fetch GitHub repositories' });
  }
};
