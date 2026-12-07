import tvConfigJson from '../../public/tv/projects.json';

export interface TvProjectChannel {
  id: string;
  channelNumber: number;
  title: string;
  kicker: string;
  tagline: string;
  description: string;
  stack: string[];
  videoUrl: string;
  imageUrl: string;
  sourceUrl: string;
  liveUrl: string;
  repoName?: string;
}

export interface TvGitHubRepoEntry {
  name: string;
  description: string;
  language: string;
  pushedAt: string;
  htmlUrl: string;
  pinned?: boolean;
  channel?: number;
}

export interface TvRemoteConfig {
  model: string;
  meshName: string;
  useFallbackZones: boolean;
  buttons: {
    left: string;
    right: string;
    back: string;
    guide: string;
    select: string;
  };
}

export interface TvConfig {
  tvTitle: string;
  githubUser: string;
  pinnedRepos: string[];
  hiddenRepos: string[];
  remote: TvRemoteConfig;
  channels: TvProjectChannel[];
  fallbackRepos: TvGitHubRepoEntry[];
  sounds: {
    powerOn: string;
    channelClick: string;
    staticBurst: string;
  };
}

export const TV_CONFIG: TvConfig = tvConfigJson as TvConfig;

/**
 * All project channels defined in public/tv/projects.json.
 * Adding an entry to projects.json + a numbered MP4 automatically appends a channel.
 */
export const TV_PROJECT_CHANNELS: TvProjectChannel[] = TV_CONFIG.channels;

/** 1-based channel index of the final Teletext GitHub channel */
export const GITHUB_CHANNEL_NUMBER = TV_PROJECT_CHANNELS.length + 1;

/** Total tunable channels (N project channels + 1 GitHub teletext channel) */
export const TOTAL_TV_CHANNELS = TV_PROJECT_CHANNELS.length + 1;

export interface ProjectData {
  id: string;
  index: string;
  title: string;
  kicker: string;
  tagline: string;
  caption: string;
  image: string;
  stack: string[];
  githubUrl?: string;
  liveUrl?: string;
}

/**
 * Shared verified project catalog consumed by Pinky's assistant & chat project links
 * alongside all TV channels (including non-video repos listed in fallbackRepos).
 */
export const PROJECTS_DATA: ProjectData[] = [
  ...TV_PROJECT_CHANNELS.map((ch) => ({
    id: ch.id,
    index: String(ch.channelNumber).padStart(2, '0'),
    title: ch.title,
    kicker: ch.kicker,
    tagline: ch.tagline,
    caption: ch.description,
    image: ch.imageUrl,
    stack: ch.stack,
    githubUrl: ch.sourceUrl || undefined,
    liveUrl: ch.liveUrl || undefined,
  })),
  {
    id: 'sorted',
    index: '05',
    title: 'Sorted',
    kicker: 'Python tool',
    tagline: 'Algorithm visualizer',
    caption:
      'An interactive visualizer for 11 sorting, graph, and pathfinding algorithms with tones mapped to array values.',
    image: '/images/projects/sorted.png',
    stack: ['Python', 'Streamlit', 'Flask', 'Web Audio'],
    githubUrl: 'https://github.com/PseudoBhavya/sorted',
  },
  {
    id: 'nexus-bridge',
    index: '06',
    title: 'NexusBridge',
    kicker: 'Full stack app',
    tagline: 'Customer feedback tracker',
    caption:
      'A review intake dashboard I wrote in Next.js, FastAPI, and PostgreSQL that collects customer notes and scores sentiment trends.',
    image: '/images/projects/nexus-bridge.png',
    stack: ['Next.js', 'FastAPI', 'PostgreSQL', 'Docker'],
    githubUrl: 'https://github.com/PseudoBhavya',
  },
  {
    id: 'cubesnap',
    index: '07',
    title: 'CubeSnap',
    kicker: 'Mobile app',
    tagline: "Rubik's cube solver",
    caption:
      'A Flutter app that reads cube faces through OpenCV and returns a solution under 22 moves using the Kociemba solver.',
    image: '/images/projects/cubesnap.png',
    stack: ['Flutter', 'Dart', 'Kociemba', 'OpenCV'],
    githubUrl: 'https://github.com/PseudoBhavya/cubesnap',
  },
];
