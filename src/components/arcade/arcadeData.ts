export type ArcadeGameId =
  | 'quiz'
  | 'memory'
  | 'puzzle'
  | 'typing'
  | 'snake'
  | 'bug'
  | 'rain'
  | 'bin'
  | 'bricks'
  | 'breakout'
  | 'invaders'
  | 'merge2048';

export type ArcadeCategory = 'dev' | 'arcade';

export interface ArcadeGameMeta {
  id: ArcadeGameId;
  slot: string;
  title: string;
  genre: string;
  category: ArcadeCategory;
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
  k: '#ff9f43',
  m: '#ff6b81',
};

export const ARCADE_GAMES: ArcadeGameMeta[] = [
  {
    id: 'quiz',
    slot: '01',
    title: 'JS QUIZ',
    genre: 'TRIVIA',
    category: 'dev',
    subtitle: '8 JS quirk & runtime questions.',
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
    category: 'arcade',
    subtitle: 'Pair all 8 flipped syntax tokens.',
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
    category: 'dev',
    subtitle: 'Predict 7 JS coercion outputs.',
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
    category: 'dev',
    subtitle: 'Code sprints with live WPM.',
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
    genre: 'CLASSIC',
    category: 'arcade',
    subtitle: '20x20 grid classic arcade.',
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
    category: 'dev',
    subtitle: 'Fix broken lines in 5 snippets.',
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
    category: 'dev',
    subtitle: 'Type falling keywords fast.',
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
    category: 'dev',
    subtitle: 'Toggle 8 bits to match targets.',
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
  {
    id: 'bricks',
    slot: '09',
    title: 'BRICK DROP',
    genre: 'BLOCKS',
    category: 'arcade',
    subtitle: 'Stack falling tetromino lines.',
    controls: 'ARROWS / SPACE',
    color: '#ff9f43',
    sprite: [
      '..kk....',
      '..kk....',
      '..kkkk..',
      '........',
      '.ffcc...',
      'fffcc.ee',
      'eeeee.ee',
      'ffffffff',
    ],
  },
  {
    id: 'breakout',
    slot: '10',
    title: 'BREAKOUT',
    genre: 'PADDLE',
    category: 'arcade',
    subtitle: 'Smash neon bricks with paddle.',
    controls: 'MOUSE / ARROWS',
    color: '#ff6b81',
    sprite: [
      'mmmmkkkk',
      'bbbbcccc',
      'eeeeffff',
      '........',
      '...a....',
      '........',
      '..cccc..',
      '........',
    ],
  },
  {
    id: 'invaders',
    slot: '11',
    title: 'BUG BLASTER',
    genre: 'SHOOTER',
    category: 'arcade',
    subtitle: 'Blast descending alien bugs.',
    controls: 'ARROWS + SPACE',
    color: '#54a0ff',
    sprite: [
      '.c....c.',
      '..c..c..',
      '.cccccc.',
      'cciiccic',
      'cccccccc',
      'c.cccc.c',
      'c.c..c.c',
      '..b..b..',
    ],
  },
  {
    id: 'merge2048',
    slot: '12',
    title: '2048 MERGE',
    genre: 'NUMBER',
    category: 'arcade',
    subtitle: 'Slide & merge tiles to 2048.',
    controls: 'ARROWS / WASD',
    color: '#ffe66d',
    sprite: [
      'bbbb.fff',
      'b..b.f.f',
      'bbbb.fff',
      'b....f..',
      'bbbb.ccc',
      'b..b.c.c',
      'bbbb.ccc',
      '........',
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
    if (gameId === 'bricks') {
      const v = localStorage.getItem('arc_bricks');
      return v ? `BEST ${v}` : null;
    }
    if (gameId === 'breakout') {
      const v = localStorage.getItem('arc_break');
      return v ? `BEST ${v}` : null;
    }
    if (gameId === 'invaders') {
      const v = localStorage.getItem('arc_invaders');
      return v ? `BEST ${v}` : null;
    }
    if (gameId === 'merge2048') {
      const v = localStorage.getItem('arc_2048');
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
