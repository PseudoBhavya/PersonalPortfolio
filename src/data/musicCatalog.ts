export interface MusicTrack {
  id: string;
  title: string;
  artist: string;
  genre: string;
  url: string;
  duration: number;
  artwork: 0 | 1 | 2;
}

export interface GenreDefinition {
  id: string;
  name: string;
  family: string;
  description: string;
  related: string[];
  tracks: MusicTrack[];
}

export const MUSIC_GENRES: GenreDefinition[] = [
  {
    id: 'ambient',
    name: 'Ambient',
    family: 'Atmospheric',
    description: 'Slow warm textures and deep room tone for late-night focus.',
    related: ['Space Ambient', 'Downtempo'],
    tracks: [
      {
        id: 'ambient-flow',
        title: 'Ambient Flow',
        artist: 'Atmospheric Soundscape',
        genre: 'Ambient',
        url: '/assets/audio/ambient.mp3',
        duration: 40,
        artwork: 0,
      },
      {
        id: 'equatorial-complex',
        title: 'Equatorial Horizon',
        artist: 'Kevin MacLeod',
        genre: 'Ambient',
        url: '/assets/audio/equatorial-complex.mp3',
        duration: 68,
        artwork: 1,
      },
    ],
  },
  {
    id: 'space-ambient',
    name: 'Space Ambient',
    family: 'Atmospheric',
    description: 'Floating celestial pads and weightless analog shimmer.',
    related: ['Ambient', 'Synthwave'],
    tracks: [
      {
        id: 'mesmerizing-galaxy',
        title: 'Mesmerizing Galaxy',
        artist: 'Kevin MacLeod',
        genre: 'Space Ambient',
        url: '/assets/audio/mesmerizing-galaxy.mp3',
        duration: 68,
        artwork: 2,
      },
      {
        id: 'overheat-drift',
        title: 'Overheat Drift',
        artist: 'Kevin MacLeod',
        genre: 'Space Ambient',
        url: '/assets/audio/overheat.mp3',
        duration: 42,
        artwork: 0,
      },
    ],
  },
  {
    id: 'downtempo',
    name: 'Downtempo',
    family: 'Chill',
    description: 'Unhurried melodic synths gliding over laid-back pulse.',
    related: ['Ambient', 'Lo-Fi'],
    tracks: [
      {
        id: 'beauty-flow',
        title: 'Beauty Flow',
        artist: 'Kevin MacLeod',
        genre: 'Downtempo',
        url: '/assets/audio/beauty-flow.mp3',
        duration: 46,
        artwork: 1,
      },
      {
        id: 'limit-70',
        title: 'Highway 70',
        artist: 'Kevin MacLeod',
        genre: 'Downtempo',
        url: '/assets/audio/limit-70.mp3',
        duration: 43,
        artwork: 2,
      },
    ],
  },
  {
    id: 'lo-fi',
    name: 'Lo-Fi',
    family: 'Chill',
    description: 'Warm dusted keys and steady downtempo head-nod grooves.',
    related: ['Chillhop', 'Downtempo'],
    tracks: [
      {
        id: 'lofi-study',
        title: 'Lo-Fi Study',
        artist: 'Bhavya Chill',
        genre: 'Lo-Fi',
        url: '/assets/audio/lo-fi.mp3',
        duration: 49,
        artwork: 1,
      },
      {
        id: 'groove-grove',
        title: 'Groove Grove',
        artist: 'Kevin MacLeod',
        genre: 'Lo-Fi',
        url: '/assets/audio/groove-grove.mp3',
        duration: 46,
        artwork: 0,
      },
    ],
  },
  {
    id: 'chillhop',
    name: 'Chillhop',
    family: 'Chill',
    description: 'Late-night neon rain beats blended with smoky brass.',
    related: ['Lo-Fi', 'Hip-Hop'],
    tracks: [
      {
        id: 'ethernight-club',
        title: '2AM Noodle Stand',
        artist: 'Kevin MacLeod',
        genre: 'Chillhop',
        url: '/assets/audio/ethernight-club.mp3',
        duration: 68,
        artwork: 2,
      },
      {
        id: 'acid-trumpet',
        title: 'Acid Trumpet',
        artist: 'Kevin MacLeod',
        genre: 'Chillhop',
        url: '/assets/audio/acid-trumpet.mp3',
        duration: 68,
        artwork: 0,
      },
    ],
  },
  {
    id: 'hip-hop',
    name: 'Hip-Hop',
    family: 'Beats',
    description: 'Crisp pocket drums, deep sub bass, and atmospheric loops.',
    related: ['Chillhop', 'Funk'],
    tracks: [
      {
        id: 'galactic-rap',
        title: 'Galactic Flow',
        artist: 'Kevin MacLeod',
        genre: 'Hip-Hop',
        url: '/assets/audio/galactic-rap.mp3',
        duration: 58,
        artwork: 1,
      },
      {
        id: 'pyro-flow',
        title: 'Pyro Flow',
        artist: 'Kevin MacLeod',
        genre: 'Hip-Hop',
        url: '/assets/audio/pyro-flow.mp3',
        duration: 53,
        artwork: 2,
      },
    ],
  },
  {
    id: 'jazz',
    name: 'Jazz',
    family: 'Jazz & Soul',
    description: 'Midnight brass, brushed percussion, and intimate harmony.',
    related: ['Nu-Jazz', 'Bossa Nova'],
    tracks: [
      {
        id: 'smooth-jazz',
        title: 'Smooth Jazz',
        artist: 'Midnight Brass',
        genre: 'Jazz',
        url: '/assets/audio/jazz.mp3',
        duration: 85,
        artwork: 0,
      },
      {
        id: 'night-in-venice',
        title: 'Night in Venice',
        artist: 'Kevin MacLeod',
        genre: 'Jazz',
        url: '/assets/audio/night-in-venice.mp3',
        duration: 43,
        artwork: 1,
      },
    ],
  },
  {
    id: 'nu-jazz',
    name: 'Nu-Jazz',
    family: 'Jazz & Soul',
    description: 'Velvet lounge chords paired with modern mellow groove.',
    related: ['Jazz', 'Bossa Nova'],
    tracks: [
      {
        id: 'vibing-over-venus',
        title: 'Vibing Over Venus',
        artist: 'Kevin MacLeod',
        genre: 'Nu-Jazz',
        url: '/assets/audio/vibing-over-venus.mp3',
        duration: 68,
        artwork: 2,
      },
      {
        id: 'i-knew-a-guy',
        title: 'I Knew a Guy',
        artist: 'Kevin MacLeod',
        genre: 'Nu-Jazz',
        url: '/assets/audio/i-knew-a-guy.mp3',
        duration: 48,
        artwork: 0,
      },
    ],
  },
  {
    id: 'bossa-nova',
    name: 'Bossa Nova',
    family: 'Jazz & Soul',
    description: 'Sunlit acoustic guitar syncopation and warm upright bass.',
    related: ['Jazz', 'Nu-Jazz'],
    tracks: [
      {
        id: 'bossa-antigua',
        title: 'Bossa Antigua',
        artist: 'Kevin MacLeod',
        genre: 'Bossa Nova',
        url: '/assets/audio/bossa-antigua.mp3',
        duration: 58,
        artwork: 1,
      },
      {
        id: 'casa-bossa-nova',
        title: 'Casa Bossa Nova',
        artist: 'Kevin MacLeod',
        genre: 'Bossa Nova',
        url: '/assets/audio/casa-bossa-nova.mp3',
        duration: 58,
        artwork: 2,
      },
    ],
  },
  {
    id: 'funk',
    name: 'Funk',
    family: 'Groove',
    description: 'Tight pocket basslines, wah guitar, and punchy brass hits.',
    related: ['Disco', 'Hip-Hop'],
    tracks: [
      {
        id: 'funkorama',
        title: 'Funkorama',
        artist: 'Kevin MacLeod',
        genre: 'Funk',
        url: '/assets/audio/funkorama.mp3',
        duration: 43,
        artwork: 0,
      },
      {
        id: 'style-funk',
        title: 'Style Funk',
        artist: 'Kevin MacLeod',
        genre: 'Funk',
        url: '/assets/audio/style-funk.mp3',
        duration: 68,
        artwork: 1,
      },
    ],
  },
  {
    id: 'disco',
    name: 'Disco',
    family: 'Groove',
    description: 'Classic four-on-the-floor string shimmer and bright synths.',
    related: ['Funk', 'House'],
    tracks: [
      {
        id: 'disco-medusae',
        title: 'Disco Medusae',
        artist: 'Kevin MacLeod',
        genre: 'Disco',
        url: '/assets/audio/disco-medusae.mp3',
        duration: 58,
        artwork: 2,
      },
      {
        id: 'electro-cabello',
        title: 'Electro Cabello',
        artist: 'Kevin MacLeod',
        genre: 'Disco',
        url: '/assets/audio/electro-cabello.mp3',
        duration: 46,
        artwork: 0,
      },
    ],
  },
  {
    id: 'house',
    name: 'House',
    family: 'Electronic',
    description: 'Deep warm club grooves built for effortless coding momentum.',
    related: ['Disco', 'Techno'],
    tracks: [
      {
        id: 'house-groove',
        title: 'House Groove',
        artist: 'Deep Session',
        genre: 'House',
        url: '/assets/audio/house.mp3',
        duration: 18,
        artwork: 1,
      },
      {
        id: 'edm-detection',
        title: 'EDM Detection Mode',
        artist: 'Kevin MacLeod',
        genre: 'House',
        url: '/assets/audio/edm-detection.mp3',
        duration: 58,
        artwork: 2,
      },
    ],
  },
  {
    id: 'techno',
    name: 'Techno',
    family: 'Electronic',
    description: 'Hypnotic driving pulses and crisp analog laser arpeggios.',
    related: ['Trance', 'House'],
    tracks: [
      {
        id: 'techno-pulse',
        title: 'Techno Pulse',
        artist: 'Cybernetic Sound',
        genre: 'Techno',
        url: '/assets/audio/techno.mp3',
        duration: 46,
        artwork: 2,
      },
      {
        id: 'brain-dance',
        title: 'Brain Dance',
        artist: 'Kevin MacLeod',
        genre: 'Techno',
        url: '/assets/audio/brain-dance.mp3',
        duration: 58,
        artwork: 0,
      },
    ],
  },
  {
    id: 'trance',
    name: 'Trance',
    family: 'Electronic',
    description: 'Uplifting hypnotic plucks and shimmering harmonic builds.',
    related: ['Techno', 'Synthwave'],
    tracks: [
      {
        id: 'cut-trance',
        title: 'Cut Trance',
        artist: 'Kevin MacLeod',
        genre: 'Trance',
        url: '/assets/audio/cut-trance.mp3',
        duration: 43,
        artwork: 1,
      },
      {
        id: 'blippy-trance',
        title: 'Blippy Trance',
        artist: 'Kevin MacLeod',
        genre: 'Trance',
        url: '/assets/audio/blippy-trance.mp3',
        duration: 43,
        artwork: 2,
      },
    ],
  },
  {
    id: 'synthwave',
    name: 'Synthwave',
    family: 'Synth',
    description: '80s retro analog basslines and glowing neon horizon chords.',
    related: ['Cyberpunk', 'Space Ambient'],
    tracks: [
      {
        id: 'synthwave-grid',
        title: 'Synthwave Grid',
        artist: '80s Neon Drive',
        genre: 'Synthwave',
        url: '/assets/audio/synthwave.mp3',
        duration: 48,
        artwork: 2,
      },
      {
        id: 'newer-wave',
        title: 'Newer Wave',
        artist: 'Kevin MacLeod',
        genre: 'Synthwave',
        url: '/assets/audio/newer-wave.mp3',
        duration: 68,
        artwork: 0,
      },
    ],
  },
  {
    id: 'cyberpunk',
    name: 'Cyberpunk',
    family: 'Synth',
    description: 'Midnight synth drive built for terminal sprints and rain.',
    related: ['Synthwave', 'Techno'],
    tracks: [
      {
        id: 'miami-nights',
        title: 'Miami Nights',
        artist: 'Kevin MacLeod',
        genre: 'Cyberpunk',
        url: '/assets/audio/miami-nights.mp3',
        duration: 58,
        artwork: 1,
      },
      {
        id: 'realizer',
        title: 'Realizer',
        artist: 'Kevin MacLeod',
        genre: 'Cyberpunk',
        url: '/assets/audio/realizer.mp3',
        duration: 46,
        artwork: 2,
      },
    ],
  },
];

export const AUDIO_GENRES: string[] = MUSIC_GENRES.map((g) => g.name);

export const ALL_MUSIC_TRACKS: MusicTrack[] = MUSIC_GENRES.flatMap((g) => g.tracks);

export function getGenreDefinition(genreName: string): GenreDefinition {
  return MUSIC_GENRES.find((g) => g.name === genreName) ?? MUSIC_GENRES[0];
}
