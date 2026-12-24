import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const dir = new URL('./', import.meta.url);
const config = JSON.parse(await readFile(new URL('config.json', dir), 'utf8'));
const token = process.env.GITHUB_TOKEN;
if (!token) {
  console.log('GITHUB_TOKEN is not set; keeping existing data or using sample data.');
  process.exit(0);
}
async function query(query, variables) {
  const response = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json', 'user-agent': 'profile-cards' },
    body: JSON.stringify({ query, variables })
  });
  if (!response.ok) throw new Error(`GitHub GraphQL HTTP ${response.status}`);
  const result = await response.json();
  if (result.errors) throw new Error(result.errors.map(e => e.message).join('; '));
  return result.data;
}
const to = new Date();
const from = new Date(to);
from.setUTCDate(from.getUTCDate() - 364);
from.setUTCHours(0, 0, 0, 0);
const summary = await query(`query($login:String!,$from:DateTime!,$to:DateTime!) {
  user(login:$login) {
    followers { totalCount }
    contributionsCollection(from:$from,to:$to) {
      totalCommitContributions totalPullRequestContributions totalIssueContributions
      contributionCalendar { totalContributions weeks { contributionDays { date contributionCount } } }
    }
  }
}`, { login: config.username, from: from.toISOString(), to: to.toISOString() });
if (!summary.user) throw new Error('GitHub user not found');
let cursor = null, repos = [], stars = 0;
const sizes = {};
do {
  const data = await query(`query($login:String!,$cursor:String) {
    user(login:$login) { repositories(first:100,after:$cursor,ownerAffiliations:[OWNER],privacy:PUBLIC,isFork:false) {
      totalCount pageInfo { hasNextPage endCursor }
      nodes { name stargazerCount languages(first:100,orderBy:{field:SIZE,direction:DESC}) { edges { size node { name } } pageInfo { hasNextPage } } }
    } }
  }`, { login: config.username, cursor });
  const connection = data.user.repositories;
  for (const repo of connection.nodes) {
    repos.push(repo.name);
    stars += repo.stargazerCount;
    if (repo.languages.pageInfo.hasNextPage) console.warn(`Language list truncated for ${repo.name}`);
    for (const edge of repo.languages.edges) sizes[edge.node.name] = (sizes[edge.node.name] ?? 0) + edge.size;
  }
  cursor = connection.pageInfo.hasNextPage ? connection.pageInfo.endCursor : null;
} while (cursor);
const c = summary.user.contributionsCollection;
const result = {
  username: config.username, fetchedAt: to.toISOString(),
  commits: c.totalCommitContributions, pullRequests: c.totalPullRequestContributions,
  issues: c.totalIssueContributions, stars, repos: repos.length,
  followers: summary.user.followers.totalCount, languages: sizes,
  totalContributions: c.contributionCalendar.totalContributions,
  days: c.contributionCalendar.weeks.flatMap(w => w.contributionDays)
};
await mkdir(new URL('data/', dir), { recursive: true });
// Avoid changing the tracked SVGs on a date-only refresh when counts are unchanged.
await writeFile(new URL('data/github.json', dir), JSON.stringify(result, null, 2) + '\n');
console.log('Saved profile/data/github.json');
