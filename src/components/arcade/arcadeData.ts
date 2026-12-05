export type ArcadeGameId =
  | 'quiz'
  | 'memory'
  | 'puzzle'
  | 'typing'
  | 'snake'
  | 'bug'
  | 'rain'
  | 'bin';

export interface ArcadeGameMeta {
  id: ArcadeGameId;
  slot: string;
  title: string;
  genre: string;
  subtitle: string;
  controls: string;
  color: string;
  sprite: string[];
}

export const SPRITE_PALETTE: Record<string, string> = {
  a: '#f4f4f4',
  b: '#ffcd75',
  c: '#73eff7',
  d: '#b13e53',
  e: '#38b764',
  f: '#41a6f6',
  h: '#94b0c2',
  i: '#1a1c2c',
  j: '#a7f070',
};

export const ARCADE_GAMES: ArcadeGameMeta[] = [
  {
    id: 'quiz',
    slot: '01',
    title: 'JS QUIZ',
    genre: 'TRIVIA',
    subtitle: '8 crisp JavaScript language & runtime edge-case questions.',
    controls: 'MOUSE / A-D',
    color: '#ffcd75',
    sprite: [
      'bbbbbbbb',
      'bbiiiibb',
      'bbbbbibb',
      'bbbbiibb',
      'bbbibbbb',
      'bbbbbbbb',
      'bbbibbbb',
      'bbbbbbbb',
    ],
  },
  {
    id: 'memory',
    slot: '02',
    title: 'MEMORY',
    genre: 'MATCH',
    subtitle: 'Flip syntax tokens and pair all 8 code symbols fast.',
    controls: 'CLICK CARDS',
    color: '#41a6f6',
    sprite: [
      'aaa.fff.',
      'aia.fif.',
      'aaa.fff.',
      '........',
      'fff.aaa.',
      'fif.aia.',
      'fff.aaa.',
      '........',
    ],
  },
  {
    id: 'puzzle',
    slot: '03',
    title: 'PUZZLES',
    genre: 'OUTPUT',
    subtitle: 'Predict console outputs across 7 JS coercion & operator traps.',
    controls: 'TYPE + ENTER',
    color: '#38b764',
    sprite: [
      '..ee.ee.',
      '.e....e.',
      '.e....e.',
      'ee....ee',
      'ee....ee',
      '.e....e.',
      '.e....e.',
      '..ee.ee.',
    ],
  },
  {
    id: 'typing',
    slot: '04',
    title: 'TYPE TEST',
    genre: 'SPEED',
    subtitle: 'Monkeytype-style JS/Python code sprints with WPM graph & PB.',
    controls: 'KEYBOARD · TAB',
    color: '#73eff7',
    sprite: [
      'hhhhhhhh',
      'hahahaha',
      'hhhhhhhh',
      'hahahaha',
      'hhhhhhhh',
      'haaaaaah',
      'hhhhhhhh',
      '........',
    ],
  },
  {
    id: 'snake',
    slot: '05',
    title: 'SNAKE',
    genre: 'ARCADE',
    subtitle: '20×20 retro pixel grid classic with accelerating loop & high score.',
    controls: 'ARROWS / WASD',
    color: '#a7f070',
    sprite: [
      '........',
      '.jjjjj..',
      '.j......',
      '.jjjjjj.',
      '......j.',
      '.ddjjjj.',
      '........',
      '........',
    ],
  },
  {
    id: 'bug',
    slot: '06',
    title: 'BUG HUNT',
    genre: 'DEBUG',
    subtitle: 'Spot and squash the broken line across 5 randomized JS snippets.',
    controls: 'CLICK LINE',
    color: '#ef7d57',
    sprite: [
      'e......e',
      '.e.ee.e.',
      '..eeee..',
      '.eeddee.',
      'eeeeeeee',
      '..eeee..',
      '.e.ee.e.',
      'e......e',
    ],
  },
  {
    id: 'rain',
    slot: '07',
    title: 'KEY RAIN',
    genre: 'REFLEX',
    subtitle: 'Type falling developer keywords before they hit the red floor.',
    controls: 'TYPE WORDS',
    color: '#b55fd6',
    sprite: [
      '.c..c...',
      '.c..c..c',
      '....c..c',
      'c.......',
      'c..c..c.',
      '...c..c.',
      '.c......',
      '.c..c.c.',
    ],
  },
  {
    id: 'bin',
    slot: '08',
    title: 'BINARY',
    genre: '8-BIT',
    subtitle: 'Flip 8-bit switches to hit target numbers inside 45 seconds.',
    controls: 'CLICK BITS',
    color: '#ff9ac8',
    sprite: [
      '.jj..j..',
      'j..j.jj.',
      'j..j..j.',
      'j..j..j.',
      '.jj..jjj',
      '........',
      'j.j.j.j.',
      '.j.j.j.j',
    ],
  },
];

export function readArcadeBest(gameId: ArcadeGameId): string | null {
  try {
    if (gameId === 'snake') {
      const v = localStorage.getItem('arc_snake');
      return v ? `BEST ${v}` : null;
    }
    if (gameId === 'rain') {
      const v = localStorage.getItem('arc_rain');
      return v ? `BEST ${v}` : null;
    }
    if (gameId === 'bin') {
      const v = localStorage.getItem('arc_bin');
      return v ? `BEST ${v}` : null;
    }
    if (gameId === 'typing') {
      let best = 0;
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('arc_pb')) {
          best = Math.max(best, Number(localStorage.getItem(key)) || 0);
        }
      }
      return best > 0 ? `BEST ${best} WPM` : null;
    }
  } catch {
    return null;
  }
  return null;
}
