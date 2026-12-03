import { PROJECTS_DATA, type ProjectData } from '../panels/ProjectsPanel';
import { BHAVYA_EMAIL, INTERNSHIP_HIGHLIGHTS } from '../contact/bhavyaProfileData';

/**
 * Verified portfolio knowledge base grounded solely in source files across the website.
 * No fabricated employers, metrics, or credentials.
 *
 * Backend AI Integration Structure:
 * - No server `/api/*` endpoint or private LLM key exists in this static Next.js app.
 * - Optional external endpoint: set `NEXT_PUBLIC_ASSISTANT_API_URL` (HTTPS backend) to forward
 *   `{ message: string, history: Array<{ role: 'user' | 'assistant'; content: string }> }`,
 *   expecting JSON `{ reply: string }`.
 * - Required server-side configuration if enabling live LLM replies: a dedicated backend/Route Handler
 *   holding `GEMINI_API_KEY` (never exposed in NEXT_PUBLIC_*) with rate limiting and strict prompt grounding.
 */

export const SUGGESTED_QUESTIONS: string[] = [
  'What has Bhavya built?',
  'Tell me about DevDebug AI.',
  'What technologies does he use?',
  'Tell me about his hackathon experience.',
  'What is he currently learning?',
  'How can I contact him?',
];

export interface IntroChapter {
  id: string;
  index: number;
  label: string;
  title: string;
  narration: string;
  durationMs: number;
  featuredProjects?: ProjectData[];
  showLinks?: boolean;
}

const INTRO_FEATURED_IDS = ['devdebug-ai', 'gravitas-ai', 'dilse-tadka', 'cubesnap'];
export const INTRO_FEATURED_PROJECTS: ProjectData[] = PROJECTS_DATA.filter((p) =>
  INTRO_FEATURED_IDS.includes(p.id)
);

export const INTRODUCTION_CHAPTERS: IntroChapter[] = [
  {
    id: 'greeting',
    index: 0,
    label: '00 / Intro',
    title: 'Meet Pinky',
    narration:
      "Hey there! I'm Pinky, and I'm here to introduce you to Bhavya. He's a computer science student who loves building things with technology. From full-stack applications to AI-powered tools, he's always experimenting with new ideas. Let me show you some of his work!",
    durationMs: 9500,
  },
  {
    id: 'about',
    index: 1,
    label: '01 / About Bhavya',
    title: 'Education & Foundation',
    narration:
      "Bhavya Pandey is a final-year BCA student at Christ University, Pune Lavasa Campus (2023 to 2026), focusing on Data Structures, Algorithms, RDBMS, Operating Systems, Digital Image Processing, and Applied AI. He has also served as Class Representative for over 60 computer science peers.",
    durationMs: 10000,
  },
  {
    id: 'projects',
    index: 2,
    label: '02 / Projects',
    title: 'Selected Builds',
    narration:
      "Here are four builds he's proud of: DevDebug AI for section-by-section resume and portfolio feedback, GravitasAI from his 24-hour hackathon sprint, DilSeTadka for restaurant reservations, and CubeSnap — a Flutter Rubik's cube solver using OpenCV and the Kociemba algorithm.",
    durationMs: 11000,
    featuredProjects: INTRO_FEATURED_PROJECTS,
  },
  {
    id: 'technology',
    index: 3,
    label: '03 / Technology',
    title: 'Engineering Stack',
    narration:
      "Across these apps, he builds primarily with React, Next.js App Router, TypeScript, Tailwind CSS, Node.js, Express, Spring Boot, Java, Python, Flutter, PostgreSQL, MySQL, AWS, and the Gemini API.",
    durationMs: 8800,
  },
  {
    id: 'experience',
    index: 4,
    label: '04 / Experience',
    title: 'Internships & Hackathons',
    narration:
      "He has completed internships at the Indian Institute of Robotics as a Full Stack & ML Intern, Suvidha Foundation as an ML & Engineering Intern, and Labmentix as a Full Stack Intern — plus placed top 5 nationally at the CIT Coimbatore 24-hour hackathon.",
    durationMs: 10200,
  },
  {
    id: 'beyond',
    index: 5,
    label: '05 / Beyond Coding',
    title: 'Sports & Leadership',
    narration:
      "Outside code editors, Bhavya runs the 100m sprint, represents his department in college football and volleyball, leads campus esports brackets as Esports Lead & Event Director, and holds UiPath Studio RPA certification.",
    durationMs: 9200,
  },
  {
    id: 'connect',
    index: 6,
    label: '06 / Connect',
    title: 'Get in Touch',
    narration:
      "Thanks for stopping by! If you'd like to collaborate, discuss internships, or talk engineering, reach Bhavya directly via email, GitHub, or LinkedIn right here. See you around!",
    durationMs: 8500,
    showLinks: true,
  },
];

export interface AssistantTurnInput {
  message: string;
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
}

export interface AssistantResponse {
  reply: string;
  source: 'verified-portfolio' | 'external-backend';
  featuredProjectIds?: string[];
}

function buildVerifiedLocalReply(query: string): AssistantResponse {
  const q = query.toLowerCase().trim();

  if (q.includes('devdebug')) {
    return {
      source: 'verified-portfolio',
      featuredProjectIds: ['devdebug-ai'],
      reply:
        'DevDebug AI is a web app Bhavya built with Next.js, TypeScript, Tailwind CSS, and the Gemini API. Visitors upload a resume or portfolio link and receive section-by-section scoring along with concrete improvement edits.',
    };
  }

  if (q.includes('gravitas') || q.includes('hackathon') || q.includes('cit') || q.includes('coimbatore')) {
    return {
      source: 'verified-portfolio',
      featuredProjectIds: ['gravitas-ai'],
      reply:
        'At the CIT Coimbatore 24-hour national-level hackathon, Bhavya finished in the top 5 by building GravitasAI — a task-prioritization assistant powered by React, Node.js, Express, and the Gemini API that parses incoming messages to organize daily work.',
    };
  }

  if (q.includes('dilse') || q.includes('restaurant') || q.includes('spicyvalley')) {
    return {
      source: 'verified-portfolio',
      featuredProjectIds: ['dilse-tadka'],
      reply:
        'DilSeTadka is a full-stack restaurant reservation platform Bhavya engineered using React, Spring Boot, Java, and MySQL so guests can reserve tables online while staff manage seating.',
    };
  }

  if (q.includes('cubesnap') || q.includes('rubik') || q.includes('flutter') || q.includes('opencv')) {
    return {
      source: 'verified-portfolio',
      featuredProjectIds: ['cubesnap'],
      reply:
        "CubeSnap is a Flutter and Dart mobile app Bhavya created that scans Rubik's cube faces with OpenCV and returns a solution under 22 moves using the Kociemba solver.",
    };
  }

  if (q.includes('sorted') || q.includes('nexus')) {
    return {
      source: 'verified-portfolio',
      featuredProjectIds: q.includes('sorted') ? ['sorted'] : ['nexus-bridge'],
      reply:
        'Beyond his main featured four, Bhavya also built Sorted (an interactive Python/Streamlit/Flask visualizer with Web Audio for 11 sorting and pathfinding algorithms) and NexusBridge (a Next.js, FastAPI, PostgreSQL, and Docker customer feedback tracker).',
    };
  }

  if (q.includes('built') || q.includes('project') || q.includes('work') || q.includes('portfolio')) {
    return {
      source: 'verified-portfolio',
      featuredProjectIds: ['devdebug-ai', 'gravitas-ai', 'dilse-tadka', 'cubesnap'],
      reply:
        "Bhavya has shipped six documented projects across web, AI, and mobile: DevDebug AI (Next.js + Gemini resume analyzer), GravitasAI (top-5 CIT hackathon assistant), DilSeTadka (React + Spring Boot + MySQL reservation app), CubeSnap (Flutter + OpenCV cube solver), Sorted (algorithm visualizer), and NexusBridge (FastAPI + PostgreSQL dashboard).",
    };
  }

  if (
    q.includes('learning') ||
    q.includes('studying') ||
    q.includes('currently') ||
    q.includes('coursework') ||
    q.includes('education') ||
    q.includes('college') ||
    q.includes('christ')
  ) {
    return {
      source: 'verified-portfolio',
      reply:
        'Bhavya is in his final year of a Bachelor of Computer Applications (2023–2026) at Christ University, Pune Lavasa Campus. His curriculum and active focus areas include Data Structures & Algorithms, RDBMS, Cloud Architecture (AWS), Digital Image Processing (PCA denoising, edge detection), Multi-Agent AI workflows with Gemini, and interactive 3D web experiences.',
    };
  }

  if (
    q.includes('tech') ||
    q.includes('stack') ||
    q.includes('skill') ||
    q.includes('language') ||
    q.includes('framework') ||
    q.includes('tool')
  ) {
    return {
      source: 'verified-portfolio',
      reply:
        'His verified core stack covers React.js 19, Next.js (App Router), TypeScript, Tailwind CSS, and Framer Motion on the frontend; Node.js, Express.js, Spring Boot, Flask, PostgreSQL, and MySQL on the backend; plus Java, Python, C++, Kotlin, Dart/Flutter, AWS, UiPath Studio, and the Gemini API.',
    };
  }

  if (q.includes('intern') || q.includes('experience') || q.includes('leader') || q.includes('role')) {
    const list = INTERNSHIP_HIGHLIGHTS.map((i) => `${i.role} at ${i.org} (${i.detail})`).join('; ');
    return {
      source: 'verified-portfolio',
      reply: `Bhavya's verified experience includes: ${list}. He has also served as Class Representative for 60+ CS students and as Campus Esports Lead & Event Director at Christ University.`,
    };
  }

  if (
    q.includes('beyond') ||
    q.includes('hobby') ||
    q.includes('hobbies') ||
    q.includes('sport') ||
    q.includes('athlet') ||
    q.includes('football') ||
    q.includes('esports')
  ) {
    return {
      source: 'verified-portfolio',
      reply:
        "Outside programming, Bhavya competes in the 100m sprint and represents his Computer Science department in college football and volleyball, organizes varsity esports tournaments, and solves Rubik's cubes.",
    };
  }

  if (
    q.includes('contact') ||
    q.includes('email') ||
    q.includes('reach') ||
    q.includes('hire') ||
    q.includes('github') ||
    q.includes('linkedin') ||
    q.includes('phone')
  ) {
    return {
      source: 'verified-portfolio',
      reply: `You can reach Bhavya directly at ${BHAVYA_EMAIL} or +91 8319549581, explore his repositories at github.com/PseudoBhavya, or connect at linkedin.com/in/bhavyapandey.`,
    };
  }

  if (q.includes('who') || q.includes('bhavya') || q.includes('about')) {
    return {
      source: 'verified-portfolio',
      reply:
        'Bhavya Pandey is a final-year BCA computer science student at Christ University, Pune Lavasa, building full-stack applications, AI-powered workflows, and mobile tools. He is open to software engineering and AI internships or full-time roles.',
    };
  }

  if (/^(hi|hello|hey|yo|sup|hola)\b/.test(q)) {
    return {
      source: 'verified-portfolio',
      reply:
        "Hey there! I'm Pinky. Ask me what Bhavya has built, his tech stack, internships, hackathon story, or click \"Let Pinky introduce me.\" for the guided tour!",
    };
  }

  return {
    source: 'verified-portfolio',
    reply:
      "I answer specifically from Bhavya's verified portfolio records. Try asking about his projects (DevDebug AI, GravitasAI, DilSeTadka, CubeSnap), technical stack, hackathon & internships, current coursework, or how to contact him.",
  };
}

/**
 * Sends a portfolio query through an explicitly configured backend if present,
 * otherwise resolves deterministically from verified portfolio data without fake API calls.
 */
export async function queryPinkyAssistant(
  payload: AssistantTurnInput,
  signal?: AbortSignal
): Promise<AssistantResponse> {
  const endpoint = process.env.NEXT_PUBLIC_ASSISTANT_API_URL?.trim();

  if (endpoint) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 12000);
    const onAbort = () => controller.abort();
    signal?.addEventListener('abort', onAbort, { once: true });

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      if (!res.ok) {
        throw new Error(`Assistant service returned status ${res.status}.`);
      }
      const data = (await res.json()) as { reply?: unknown; featuredProjectIds?: string[] };
      if (typeof data?.reply !== 'string' || !data.reply.trim()) {
        throw new Error('Assistant service returned an empty reply.');
      }
      return {
        reply: data.reply.trim(),
        source: 'external-backend',
        featuredProjectIds: Array.isArray(data.featuredProjectIds)
          ? data.featuredProjectIds
          : undefined,
      };
    } finally {
      clearTimeout(timeoutId);
      signal?.removeEventListener('abort', onAbort);
    }
  }

  // Natural brief pause so the thinking state reads clearly to visitors
  await new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, 680);
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(t);
        reject(new DOMException('Request cancelled', 'AbortError'));
      },
      { once: true }
    );
  });

  return buildVerifiedLocalReply(payload.message);
}
