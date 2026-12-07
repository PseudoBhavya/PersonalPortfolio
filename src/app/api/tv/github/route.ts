import { NextResponse } from 'next/server';
import { readdirSync } from 'node:fs';
import path from 'node:path';
import { TV_CONFIG, type TvGitHubRepoEntry } from '@/data/channels';

function getAvailableSoundUrls(): string[] {
  try {
    const dir = path.join(process.cwd(), 'public', 'tv', 'sounds');
    return readdirSync(dir)
      .filter((f) => /\.(mp3|wav|ogg|m4a|webm)$/i.test(f))
      .map((f) => `/tv/sounds/${f}`);
  } catch {
    return [];
  }
}

interface GitHubApiRepo {
  name: string;
  description: string | null;
  language: string | null;
  pushed_at: string;
  html_url: string;
  fork: boolean;
}

const ONE_HOUR_MS = 60 * 60 * 1000;

let serverCache: {
  expiresAt: number;
  repos: TvGitHubRepoEntry[];
  source: 'github' | 'fallback';
} | null = null;

function mapAndSortRepos(rawRepos: GitHubApiRepo[]): TvGitHubRepoEntry[] {
  const hiddenSet = new Set(TV_CONFIG.hiddenRepos.map((n) => n.toLowerCase()));
  const pinnedOrder = new Map(
    TV_CONFIG.pinnedRepos.map((name, idx) => [name.toLowerCase(), idx])
  );
  const channelByRepo = new Map<string, number>();
  for (const ch of TV_CONFIG.channels) {
    if (ch.repoName) {
      channelByRepo.set(ch.repoName.toLowerCase(), ch.channelNumber);
    }
  }

  const filtered = rawRepos
    .filter((r) => !r.fork && !hiddenSet.has(r.name.toLowerCase()))
    .map<TvGitHubRepoEntry>((r) => {
      const lower = r.name.toLowerCase();
      return {
        name: r.name,
        description: r.description?.trim() || 'No description provided.',
        language: r.language || 'Code',
        pushedAt: (r.pushed_at || '').slice(0, 10),
        htmlUrl: r.html_url,
        pinned: pinnedOrder.has(lower),
        channel: channelByRepo.get(lower),
      };
    });

  filtered.sort((a, b) => {
    const pinA = pinnedOrder.get(a.name.toLowerCase());
    const pinB = pinnedOrder.get(b.name.toLowerCase());
    if (pinA !== undefined && pinB !== undefined) return pinA - pinB;
    if (pinA !== undefined) return -1;
    if (pinB !== undefined) return 1;
    return b.pushedAt.localeCompare(a.pushedAt);
  });

  // Ensure any pinned/listed fallback repos absent from live list or mapped repos keep channel tags
  return filtered.length > 0 ? filtered : TV_CONFIG.fallbackRepos;
}

export async function GET() {
  const availableSounds = getAvailableSoundUrls();
  const now = Date.now();
  if (serverCache && now < serverCache.expiresAt) {
    return NextResponse.json(
      { source: serverCache.source, repos: serverCache.repos, availableSounds },
      { headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=600' } }
    );
  }

  const user = encodeURIComponent(TV_CONFIG.githubUser);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);

  try {
    const res = await fetch(
      `https://api.github.com/users/${user}/repos?per_page=100&sort=pushed`,
      {
        headers: {
          Accept: 'application/vnd.github+json',
          'User-Agent': 'BhavyaTV-Portfolio/1.0',
        },
        signal: controller.signal,
      }
    );

    if (!res.ok) {
      throw new Error(`GitHub HTTP ${res.status}`);
    }

    const json = (await res.json()) as GitHubApiRepo[];
    if (!Array.isArray(json)) {
      throw new Error('Unexpected GitHub API payload');
    }

    const repos = mapAndSortRepos(json);
    serverCache = { expiresAt: now + ONE_HOUR_MS, repos, source: 'github' };

    return NextResponse.json(
      { source: 'github', repos, availableSounds },
      { headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=600' } }
    );
  } catch {
    const fallback = TV_CONFIG.fallbackRepos;
    serverCache = { expiresAt: now + 5 * 60 * 1000, repos: fallback, source: 'fallback' };
    return NextResponse.json(
      { source: 'fallback', repos: fallback, availableSounds },
      { headers: { 'Cache-Control': 'public, s-maxage=300' } }
    );
  } finally {
    clearTimeout(timeout);
  }
}
