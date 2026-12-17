// Pulls your real numbers from the GitHub GraphQL API into data/github.json.
// Runs in GitHub Actions every day (see .github/workflows/update-profile.yml).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const cfg = JSON.parse(readFileSync(new URL('../profile.config.json', import.meta.url)));
const token = process.env.GITHUB_TOKEN;
if (!token) {
  console.error('GITHUB_TOKEN is not set – keeping the existing data/github.json');
  process.exit(0);
}

const query = `query($login: String!) {
  user(login: $login) {
    followers { totalCount }
    pullRequests { totalCount }
    issues { totalCount }
    repositories(ownerAffiliations: OWNER, isFork: false, privacy: PUBLIC, first: 100) {
      totalCount
      nodes {
        name stargazerCount description url
        primaryLanguage { name }
        languages(first: 10, orderBy: { field: SIZE, direction: DESC }) { edges { size node { name } } }
      }
    }
    contributionsCollection {
      totalCommitContributions
      totalPullRequestContributions
      totalIssueContributions
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date contributionCount contributionLevel } }
      }
    }
  }
}`;

const res = await fetch('https://api.github.com/graphql', {
  method: 'POST',
  headers: { Authorization: `bearer ${token}`, 'Content-Type': 'application/json', 'User-Agent': 'profile-readme' },
  body: JSON.stringify({ query, variables: { login: cfg.login } }),
});
const json = await res.json();
if (!res.ok || json.errors || !json.data?.user) {
  console.error('GitHub API error – keeping the existing data/github.json', JSON.stringify(json.errors || json));
  process.exit(0);
}

const u = json.data.user;
const repos = u.repositories.nodes;
const langBytes = {};
for (const r of repos) for (const e of r.languages.edges) langBytes[e.node.name] = (langBytes[e.node.name] || 0) + e.size;

const levelMap = { NONE: 0, FIRST_QUARTILE: 1, SECOND_QUARTILE: 2, THIRD_QUARTILE: 3, FOURTH_QUARTILE: 4 };
const days = u.contributionsCollection.contributionCalendar.weeks.flatMap((w) =>
  w.contributionDays.map((d) => ({ date: d.date, count: d.contributionCount, level: levelMap[d.contributionLevel] ?? 0 })),
);

const data = {
  updatedAt: new Date().toISOString(),
  stats: {
    commits: u.contributionsCollection.totalCommitContributions,
    prs: u.pullRequests.totalCount,
    issues: u.issues.totalCount,
    stars: repos.reduce((s, r) => s + r.stargazerCount, 0),
    repos: u.repositories.totalCount,
  },
  contributions: u.contributionsCollection.contributionCalendar.totalContributions,
  days,
  languages: langBytes,
  repos: Object.fromEntries(repos.map((r) => [r.name, { stars: r.stargazerCount, language: r.primaryLanguage?.name || null, url: r.url, description: r.description }])),
};

mkdirSync(new URL('../data/', import.meta.url), { recursive: true });
writeFileSync(new URL('../data/github.json', import.meta.url), JSON.stringify(data, null, 1));
console.log(`Saved: ${data.contributions} contributions, ${data.stats.repos} repos, ${Object.keys(langBytes).length} languages`);
