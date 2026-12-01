export type TokenRole = 'keyword' | 'string' | 'ident' | 'punct';

export interface TypingSnippet {
  id: string;
  label: string;
  code: string;
}

export const TYPING_SNIPPETS: TypingSnippet[] = [
  {
    id: 'profile',
    label: 'profile.ts',
    code:
      'const dev = { name: "Bhavya Pandey", role: "Full-Stack & AI Engineer", stack: ["Next.js", "TypeScript", "Gemini API", "PostgreSQL"] };',
  },
  {
    id: 'ship',
    label: 'pipeline.ts',
    code:
      'async function ship(idea: string) { const arch = await design(idea); return deploy({ target: "edge", latencyMs: 18, ready: true }); }',
  },
  {
    id: 'craft',
    label: 'systems.ts',
    code:
      'const systems = { focus: ["Gemini AI", "Spring Boot", "Three.js"], base: "Pune, IN", goal: "fast software people enjoy using" };',
  },
  {
    id: 'contact',
    label: 'connect.ts',
    code:
      'export const ping = { github: "@PseudoBhavya", mail: "bhavyapandey446@gmail.com", openToInternships: true };',
  },
];

const KEYWORDS = new Set([
  'const',
  'let',
  'async',
  'function',
  'await',
  'return',
  'export',
  'true',
  'false',
  'string',
]);

/**
 * Classifies each character index of a snippet for calm syntax styling.
 */
export function classifySnippetTokens(code: string): TokenRole[] {
  const roles: TokenRole[] = new Array(code.length).fill('ident');
  let i = 0;

  while (i < code.length) {
    const ch = code[i];

    // String literals
    if (ch === '"') {
      roles[i] = 'string';
      i++;
      while (i < code.length && code[i] !== '"') {
        roles[i] = 'string';
        i++;
      }
      if (i < code.length) {
        roles[i] = 'string';
        i++;
      }
      continue;
    }

    // Word tokens
    if (/[a-zA-Z_$]/.test(ch)) {
      const start = i;
      while (i < code.length && /[a-zA-Z0-9_$]/.test(code[i])) {
        i++;
      }
      const word = code.slice(start, i);
      const role: TokenRole = KEYWORDS.has(word) ? 'keyword' : 'ident';
      for (let k = start; k < i; k++) {
        roles[k] = role;
      }
      continue;
    }

    // Numbers & punctuation
    if (/[0-9]/.test(ch)) {
      roles[i] = 'string';
      i++;
      continue;
    }

    roles[i] = 'punct';
    i++;
  }

  return roles;
}
