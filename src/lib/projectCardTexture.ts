export interface ProjectCardConfig {
  id: string;
  index: string;
  title: string;
  badge: string;
  badgeColor?: string;
  tagline?: string;
  summary: string;
  stack: string[];
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function wrapText(text: string, maxChars: number = 38): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    if (!current) {
      current = w;
    } else if ((current + ' ' + w).length <= maxChars) {
      current += ' ' + w;
    } else {
      lines.push(current);
      current = w;
    }
  }
  if (current) lines.push(current);
  return lines;
}

interface ProjectTheme {
  bgStart: string;
  bgMid: string;
  bgEnd: string;
  glow: string;
  accent: string;
  accentLight: string;
  badgeBg: string;
  badgeBorder: string;
  metrics: string[];
}

function getHeroGraphic(id: string, theme: { accent: string; accentLight: string; glow: string }): string {
  switch (id) {
    case 'devdebug-ai':
      return `
        <!-- DEVDEBUG AI: ATS RADAR & COMPATIBILITY GAUGE -->
        <g transform="translate(40, 75)">
          <rect x="0" y="0" width="520" height="190" rx="16" fill="rgba(0,0,0,0.35)" stroke="${theme.accent}" stroke-opacity="0.3" stroke-width="1.2" />
          
          <!-- Circular ATS Score Dial -->
          <g transform="translate(110, 95)">
            <circle cx="0" cy="0" r="64" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="10" />
            <circle cx="0" cy="0" r="64" fill="none" stroke="${theme.accent}" stroke-width="10" stroke-dasharray="402" stroke-dashoffset="38" stroke-linecap="round" transform="rotate(-90)" />
            <circle cx="0" cy="0" r="48" fill="rgba(56,189,248,0.12)" />
            <text x="0" y="8" text-anchor="middle" font-family="-apple-system, BlinkMacSystemFont, 'Inter', sans-serif" font-size="32" font-weight="900" fill="#FFFFFF">94%</text>
            <text x="0" y="24" text-anchor="middle" font-family="'SF Mono', Monaco, monospace" font-size="9" font-weight="700" fill="${theme.accentLight}" letter-spacing="1">ATS MATCH</text>
          </g>

          <!-- Right Telemetry Panel -->
          <g transform="translate(210, 36)">
            <!-- Metric 1 -->
            <rect x="0" y="0" width="280" height="32" rx="8" fill="rgba(255,255,255,0.06)" />
            <circle cx="16" cy="16" r="4" fill="#10B981" />
            <text x="30" y="21" font-family="-apple-system, BlinkMacSystemFont, 'Inter', sans-serif" font-size="12" font-weight="700" fill="#FFFFFF">6-Second Recruiter Screen</text>
            <text x="268" y="21" text-anchor="end" font-family="'SF Mono', monospace" font-size="11" font-weight="800" fill="#34D399">PASS</text>

            <!-- Metric 2 -->
            <rect x="0" y="42" width="280" height="32" rx="8" fill="rgba(255,255,255,0.06)" />
            <circle cx="16" cy="16" r="4" fill="${theme.accent}" />
            <text x="30" y="21" font-family="-apple-system, BlinkMacSystemFont, 'Inter', sans-serif" font-size="12" font-weight="700" fill="#FFFFFF">Key Tech Verification</text>
            <text x="268" y="21" text-anchor="end" font-family="'SF Mono', monospace" font-size="11" font-weight="800" fill="${theme.accentLight}">42 / 45</text>

            <!-- Metric 3: Comparative Bar -->
            <rect x="0" y="84" width="280" height="32" rx="8" fill="rgba(255,255,255,0.06)" />
            <circle cx="16" cy="16" r="4" fill="#F59E0B" />
            <text x="30" y="21" font-family="-apple-system, BlinkMacSystemFont, 'Inter', sans-serif" font-size="12" font-weight="700" fill="#FFFFFF">Semantic Relevance</text>
            <text x="268" y="21" text-anchor="end" font-family="'SF Mono', monospace" font-size="11" font-weight="800" fill="#FBBF24">Top 6%</text>
          </g>
        </g>
      `;

    case 'gravitas-ai':
      return `
        <!-- GRAVITASAI: TRI-AGENT AUTONOMOUS NETWORK -->
        <g transform="translate(40, 75)">
          <rect x="0" y="0" width="520" height="190" rx="16" fill="rgba(0,0,0,0.35)" stroke="${theme.accent}" stroke-opacity="0.3" stroke-width="1.2" />
          
          <!-- Interconnecting Bus Lines -->
          <line x1="100" y1="95" x2="260" y2="95" stroke="${theme.accent}" stroke-width="2.5" stroke-dasharray="4 3" stroke-opacity="0.8" />
          <line x1="260" y1="95" x2="420" y2="95" stroke="${theme.accent}" stroke-width="2.5" stroke-dasharray="4 3" stroke-opacity="0.8" />

          <!-- Agent 1: Ingest & Triage -->
          <g transform="translate(100, 95)">
            <circle cx="0" cy="0" r="42" fill="#063228" stroke="${theme.accent}" stroke-width="2" />
            <text x="0" y="-8" text-anchor="middle" font-family="'SF Mono', monospace" font-size="18" fill="#FFFFFF">🧠</text>
            <text x="0" y="14" text-anchor="middle" font-family="-apple-system, BlinkMacSystemFont, 'Inter', sans-serif" font-size="11" font-weight="800" fill="#FFFFFF">INGEST</text>
            <text x="0" y="26" text-anchor="middle" font-family="'SF Mono', monospace" font-size="8" font-weight="700" fill="${theme.accentLight}">AGENT 01</text>
          </g>

          <!-- Agent 2: Workload Allocator -->
          <g transform="translate(260, 95)">
            <circle cx="0" cy="0" r="48" fill="#0B4235" stroke="#F59E0B" stroke-width="2.5" />
            <text x="0" y="-8" text-anchor="middle" font-family="'SF Mono', monospace" font-size="20" fill="#FFFFFF">⚡</text>
            <text x="0" y="14" text-anchor="middle" font-family="-apple-system, BlinkMacSystemFont, 'Inter', sans-serif" font-size="11.5" font-weight="800" fill="#FFFFFF">TRIAGE</text>
            <text x="0" y="27" text-anchor="middle" font-family="'SF Mono', monospace" font-size="8.5" font-weight="700" fill="#FBBF24">CORE AI</text>
          </g>

          <!-- Agent 3: Action Executor -->
          <g transform="translate(420, 95)">
            <circle cx="0" cy="0" r="42" fill="#063228" stroke="${theme.accent}" stroke-width="2" />
            <text x="0" y="-8" text-anchor="middle" font-family="'SF Mono', monospace" font-size="18" fill="#FFFFFF">🚀</text>
            <text x="0" y="14" text-anchor="middle" font-family="-apple-system, BlinkMacSystemFont, 'Inter', sans-serif" font-size="11" font-weight="800" fill="#FFFFFF">EXECUTE</text>
            <text x="0" y="26" text-anchor="middle" font-family="'SF Mono', monospace" font-size="8" font-weight="700" fill="${theme.accentLight}">AGENT 03</text>
          </g>

          <!-- Subtext telemetry bar -->
          <text x="260" y="174" text-anchor="middle" font-family="'SF Mono', monospace" font-size="10.5" font-weight="700" fill="#A7F3D0" letter-spacing="1.5">TRI-AGENT PIPELINE • &lt; 1.2S ROUND-TRIP LATENCY</text>
        </g>
      `;

    case 'dilse-tadka':
      return `
        <!-- DILSETADKA: TABLE RESERVATION ARCHITECTURE -->
        <g transform="translate(40, 75)">
          <rect x="0" y="0" width="520" height="190" rx="16" fill="rgba(0,0,0,0.35)" stroke="${theme.accent}" stroke-opacity="0.3" stroke-width="1.2" />
          
          <!-- Restaurant Table Matrix -->
          <g transform="translate(30, 30)">
            <!-- Table 1: Reserved -->
            <rect x="0" y="0" width="100" height="52" rx="10" fill="#451212" stroke="#EF4444" stroke-width="1.5" />
            <text x="50" y="24" text-anchor="middle" font-family="-apple-system, BlinkMacSystemFont, 'Inter', sans-serif" font-size="12" font-weight="800" fill="#FFFFFF">Table 01</text>
            <text x="50" y="40" text-anchor="middle" font-family="'SF Mono', monospace" font-size="9" font-weight="700" fill="#F87171">RESERVED</text>

            <!-- Table 2: Available -->
            <rect x="120" y="0" width="100" height="52" rx="10" fill="#14321A" stroke="#10B981" stroke-width="1.5" />
            <text x="170" y="24" text-anchor="middle" font-family="-apple-system, BlinkMacSystemFont, 'Inter', sans-serif" font-size="12" font-weight="800" fill="#FFFFFF">Table 02</text>
            <text x="170" y="40" text-anchor="middle" font-family="'SF Mono', monospace" font-size="9" font-weight="700" fill="#34D399">AVAILABLE</text>

            <!-- Table 3: Locked -->
            <rect x="240" y="0" width="100" height="52" rx="10" fill="#42290B" stroke="#F59E0B" stroke-width="1.5" />
            <text x="290" y="24" text-anchor="middle" font-family="-apple-system, BlinkMacSystemFont, 'Inter', sans-serif" font-size="12" font-weight="800" fill="#FFFFFF">Table 03</text>
            <text x="290" y="40" text-anchor="middle" font-family="'SF Mono', monospace" font-size="9" font-weight="700" fill="#FBBF24">HOLDING</text>

            <!-- Table 4: VIP -->
            <rect x="360" y="0" width="100" height="52" rx="10" fill="#2E1644" stroke="#A855F7" stroke-width="1.5" />
            <text x="410" y="24" text-anchor="middle" font-family="-apple-system, BlinkMacSystemFont, 'Inter', sans-serif" font-size="12" font-weight="800" fill="#FFFFFF">VIP Suite</text>
            <text x="410" y="40" text-anchor="middle" font-family="'SF Mono', monospace" font-size="9" font-weight="700" fill="#C084FC">EXCLUSIVE</text>
          </g>

          <!-- Concurrency Shield Banner -->
          <g transform="translate(30, 105)">
            <rect x="0" y="0" width="460" height="55" rx="12" fill="rgba(255,255,255,0.06)" stroke="${theme.accent}" stroke-opacity="0.4" stroke-width="1" />
            <text x="28" y="32" font-family="'SF Mono', monospace" font-size="18">🛡️</text>
            <text x="56" y="26" font-family="-apple-system, BlinkMacSystemFont, 'Inter', sans-serif" font-size="13" font-weight="800" fill="#FFFFFF">Zero Race Condition Guarantee</text>
            <text x="56" y="42" font-family="'SF Mono', monospace" font-size="10" font-weight="600" fill="#FED7AA">SPRING BOOT TRANSACTIONAL LOCKS + MYSQL ROW ISOLATION</text>
          </g>
        </g>
      `;

    case 'sorted':
      return `
        <!-- SORTED: ALGORITHM SOUNDWAVE & SPECTRUM -->
        <g transform="translate(40, 75)">
          <rect x="0" y="0" width="520" height="190" rx="16" fill="rgba(0,0,0,0.35)" stroke="${theme.accent}" stroke-opacity="0.3" stroke-width="1.2" />
          
          <!-- Sorting Bars Frequency Spectrum -->
          <g transform="translate(50, 25)">
            <rect x="0" y="80" width="24" height="40" rx="4" fill="#38BDF8" opacity="0.8" />
            <rect x="36" y="50" width="24" height="70" rx="4" fill="#818CF8" opacity="0.85" />
            <rect x="72" y="20" width="24" height="100" rx="4" fill="#A855F7" opacity="0.9" />
            <rect x="108" y="65" width="24" height="55" rx="4" fill="#C084FC" opacity="0.85" />
            <rect x="144" y="10" width="24" height="110" rx="4" fill="#E879F9" opacity="0.95" />
            <rect x="180" y="40" width="24" height="80" rx="4" fill="#F472B6" opacity="0.9" />
            <rect x="216" y="70" width="24" height="50" rx="4" fill="#38BDF8" opacity="0.85" />
            <rect x="252" y="15" width="24" height="105" rx="4" fill="#818CF8" opacity="0.95" />
            <rect x="288" y="55" width="24" height="65" rx="4" fill="#A855F7" opacity="0.85" />
            <rect x="324" y="30" width="24" height="90" rx="4" fill="#C084FC" opacity="0.9" />
            <rect x="360" y="85" width="24" height="35" rx="4" fill="#E879F9" opacity="0.8" />
            <rect x="396" y="45" width="24" height="75" rx="4" fill="#38BDF8" opacity="0.85" />
          </g>

          <!-- Audio Waveform Sine Line -->
          <path d="M 60,85 Q 160,20 260,90 T 460,85" fill="none" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round" opacity="0.9" />

          <!-- Bottom Telemetry Pill -->
          <text x="260" y="172" text-anchor="middle" font-family="'SF Mono', monospace" font-size="10.5" font-weight="700" fill="#E9D5FF" letter-spacing="1.2">11 ALGORITHMS • REAL-TIME WEB AUDIO (440HZ - 880HZ)</text>
        </g>
      `;

    case 'cubesnap':
      return `
        <!-- CUBESNAP: 3D SPEEDCUBING SOLVER -->
        <g transform="translate(40, 75)">
          <rect x="0" y="0" width="520" height="190" rx="16" fill="rgba(0,0,0,0.35)" stroke="${theme.accent}" stroke-opacity="0.3" stroke-width="1.2" />
          
          <!-- Isometric Rubik's Cube Graphic -->
          <g transform="translate(110, 95)">
            <!-- Top Face -->
            <polygon points="0,-48 42,-24 0,0 -42,-24" fill="#FFFFFF" stroke="#1A1A1A" stroke-width="2" />
            <polygon points="0,-48 14,-40 -14,-24 -28,-32" fill="#FBBF24" stroke="#1A1A1A" stroke-width="1.5" />
            <polygon points="14,-40 28,-32 0,-16 -14,-24" fill="#FFFFFF" stroke="#1A1A1A" stroke-width="1.5" />
            <polygon points="28,-32 42,-24 14,-8 0,-16" fill="#FBBF24" stroke="#1A1A1A" stroke-width="1.5" />

            <!-- Left Face -->
            <polygon points="-42,-24 0,0 0,48 -42,24" fill="#F97316" stroke="#1A1A1A" stroke-width="2" />
            <polygon points="-42,-24 -28,-16 -28,8 -42,0" fill="#EF4444" stroke="#1A1A1A" stroke-width="1.5" />
            <polygon points="-28,-16 -14,-8 -14,16 -28,8" fill="#F97316" stroke="#1A1A1A" stroke-width="1.5" />
            <polygon points="-14,-8 0,0 0,24 -14,16" fill="#EF4444" stroke="#1A1A1A" stroke-width="1.5" />

            <!-- Right Face -->
            <polygon points="0,0 42,-24 42,24 0,48" fill="#3B82F6" stroke="#1A1A1A" stroke-width="2" />
            <polygon points="0,0 14,-8 14,16 0,24" fill="#10B981" stroke="#1A1A1A" stroke-width="1.5" />
            <polygon points="14,-8 28,-16 28,8 14,16" fill="#3B82F6" stroke="#1A1A1A" stroke-width="1.5" />
            <polygon points="28,-16 42,-24 42,0 28,8" fill="#10B981" stroke="#1A1A1A" stroke-width="1.5" />
          </g>

          <!-- Right Solution Telemetry -->
          <g transform="translate(200, 32)">
            <rect x="0" y="0" width="290" height="40" rx="8" fill="rgba(255,255,255,0.06)" />
            <text x="14" y="24" font-family="'SF Mono', monospace" font-size="11" font-weight="700" fill="${theme.accentLight}">OPTIMAL ALGO:</text>
            <text x="110" y="24" font-family="'SF Mono', monospace" font-size="12" font-weight="900" fill="#FFFFFF">F&apos; R2 U&apos; B L2 D&apos;</text>

            <rect x="0" y="48" width="290" height="40" rx="8" fill="rgba(255,255,255,0.06)" />
            <text x="14" y="24" font-family="'SF Mono', monospace" font-size="11" font-weight="700" fill="${theme.accentLight}">MOVE COUNT:</text>
            <text x="110" y="24" font-family="'SF Mono', monospace" font-size="13" font-weight="900" fill="#34D399">&lt; 22 MOVES GUARANTEE</text>

            <rect x="0" y="96" width="290" height="34" rx="8" fill="rgba(255,255,255,0.06)" />
            <text x="14" y="22" font-family="'SF Mono', monospace" font-size="10.5" font-weight="700" fill="#FED7AA">TWO-PHASE KOCIEMBA SOLVER ENGINE</text>
          </g>
        </g>
      `;

    default:
      return `
        <!-- NEXT PROJECT: STAGING CORE -->
        <g transform="translate(40, 75)">
          <rect x="0" y="0" width="520" height="190" rx="16" fill="rgba(0,0,0,0.35)" stroke="${theme.accent}" stroke-opacity="0.3" stroke-width="1.2" />
          
          <g transform="translate(260, 95)">
            <circle cx="0" cy="0" r="54" fill="none" stroke="${theme.accent}" stroke-width="2" stroke-dasharray="6 4" />
            <circle cx="0" cy="0" r="38" fill="rgba(244,63,94,0.15)" stroke="#F43F5E" stroke-width="2" />
            <polygon points="0,-22 19,11 -19,11" fill="none" stroke="#FFFFFF" stroke-width="2" />
            <circle cx="0" cy="0" r="6" fill="#38BDF8" />
          </g>

          <text x="260" y="172" text-anchor="middle" font-family="'SF Mono', monospace" font-size="11" font-weight="700" fill="#FECDD3" letter-spacing="1.5">ACTIVE R&amp;D PIPELINE • RELEASING 2026</text>
        </g>
      `;
  }
}

export function getProjectCardSvg(config: ProjectCardConfig): string {
  const safeIndex = escapeXml(config.index);
  const safeTitle = escapeXml(config.title);
  const safeBadge = escapeXml(config.badge);
  const safeTagline = escapeXml(config.tagline || '');
  const lines = wrapText(config.summary, 38);
  const uid = config.id.replace(/[^a-zA-Z0-9]/g, '_');

  // Rich, vibrant, sophisticated non-black color identities
  const themes: Record<string, ProjectTheme> = {
    'devdebug-ai': {
      bgStart: '#0B1C42',
      bgMid: '#142E6B',
      bgEnd: '#1C4092',
      glow: '#00D2FF',
      accent: '#38BDF8',
      accentLight: '#93C5FD',
      badgeBg: 'rgba(56, 189, 248, 0.18)',
      badgeBorder: '#38BDF8',
      metrics: ['⚡ Gemini 1.5 Pro', '📊 94% ATS Score', '🚀 Live SaaS'],
    },
    'gravitas-ai': {
      bgStart: '#052922',
      bgMid: '#0B3F34',
      bgEnd: '#115446',
      glow: '#10B981',
      accent: '#34D399',
      accentLight: '#A7F3D0',
      badgeBg: 'rgba(52, 211, 153, 0.18)',
      badgeBorder: '#34D399',
      metrics: ['⚡ 3 Subagents', '🧠 Workload Triage', '⚡ Priority Queue'],
    },
    'dilse-tadka': {
      bgStart: '#3D0E0E',
      bgMid: '#5A1818',
      bgEnd: '#7A2222',
      glow: '#F97316',
      accent: '#FB923C',
      accentLight: '#FED7AA',
      badgeBg: 'rgba(251, 146, 60, 0.2)',
      badgeBorder: '#FB923C',
      metrics: ['☕ Spring Boot', '🗄️ MySQL ACID', '👥 Dual Client/Admin'],
    },
    sorted: {
      bgStart: '#200D3D',
      bgMid: '#34165E',
      bgEnd: '#4B2184',
      glow: '#C084FC',
      accent: '#C084FC',
      accentLight: '#E9D5FF',
      badgeBg: 'rgba(192, 132, 252, 0.2)',
      badgeBorder: '#C084FC',
      metrics: ['📊 11 Visualizers', '🎵 Web Audio', '⚡ O(n log n) Bench'],
    },
    cubesnap: {
      bgStart: '#361805',
      bgMid: '#52290B',
      bgEnd: '#733B10',
      glow: '#F59E0B',
      accent: '#FBBF24',
      accentLight: '#FDE68A',
      badgeBg: 'rgba(251, 191, 36, 0.2)',
      badgeBorder: '#FBBF24',
      metrics: ['📱 Flutter & Dart', '🧩 Kociemba Algorithm', '⏱️ WCA Timer'],
    },
    'next-project': {
      bgStart: '#181C2B',
      bgMid: '#242C42',
      bgEnd: '#333D5B',
      glow: '#FB7185',
      accent: '#FB7185',
      accentLight: '#FECDD3',
      badgeBg: 'rgba(251, 113, 133, 0.2)',
      badgeBorder: '#FB7185',
      metrics: ['🔬 Applied AI', '⚡ High Throughput', '🚀 Staged 2026'],
    },
  };

  const theme = themes[config.id] || themes['devdebug-ai'];
  const heroGraphic = getHeroGraphic(config.id, theme);

  // Layout tech stack pills at bottom
  let pillX = 40;
  let pillY = 595;
  let pillsSvg = '';
  for (const t of config.stack) {
    const pw = t.length * 9.5 + 24;
    if (pillX + pw > 560) {
      pillX = 40;
      pillY += 40;
    }
    pillsSvg += `
      <g transform="translate(${pillX}, ${pillY})">
        <rect x="0" y="0" width="${pw}" height="32" rx="8" fill="rgba(255,255,255,0.12)" stroke="${theme.accent}" stroke-opacity="0.4" stroke-width="1" />
        <text x="${pw / 2}" y="21" text-anchor="middle" font-family="'SF Mono', Monaco, Consolas, monospace" font-size="11.5" font-weight="700" letter-spacing="0.5" fill="#FFFFFF">${escapeXml(t)}</text>
      </g>
    `;
    pillX += pw + 10;
  }

  // Summary lines in clean, silky high-contrast font
  const descSvg = lines
    .map(
      (line, i) => `
    <text x="40" y="${460 + i * 28}" font-family="-apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', Roboto, sans-serif" font-size="17" font-weight="500" fill="#F1F5F9" letter-spacing="-0.2">${escapeXml(line)}</text>
  `
    )
    .join('');

  // 3-Metric badge strip
  const metricItemsSvg = theme.metrics
    .map((m, i) => {
      const mx = 40 + i * 176;
      return `
        <g transform="translate(${mx}, 402)">
          <rect x="0" y="0" width="168" height="32" rx="8" fill="rgba(0,0,0,0.3)" stroke="${theme.accent}" stroke-opacity="0.35" stroke-width="1" />
          <text x="84" y="21" text-anchor="middle" font-family="'SF Mono', monospace" font-size="10.5" font-weight="800" fill="#FFFFFF">${escapeXml(m)}</text>
        </g>
      `;
    })
    .join('');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="770" viewBox="0 0 600 770">
  <defs>
    <!-- Rich vibrant diagonal gradient - NO BORING FLAT BLACK -->
    <linearGradient id="cardBg_${uid}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${theme.bgStart}" />
      <stop offset="50%" stop-color="${theme.bgMid}" />
      <stop offset="100%" stop-color="${theme.bgEnd}" />
    </linearGradient>

    <!-- Ambient Corner Glow -->
    <radialGradient id="topGlow_${uid}" cx="85%" cy="12%" r="65%">
      <stop offset="0%" stop-color="${theme.glow}" stop-opacity="0.28" />
      <stop offset="100%" stop-color="${theme.glow}" stop-opacity="0" />
    </radialGradient>

    <!-- Subtle Tech Matrix Grid -->
    <pattern id="meshPattern_${uid}" width="28" height="28" patternUnits="userSpaceOnUse">
      <path d="M 28 0 L 0 0 0 28" fill="none" stroke="rgba(255,255,255,0.035)" stroke-width="1"/>
    </pattern>
  </defs>

  <!-- Full-bleed background rect (0 0 600 770) - ZERO SUBPIXEL OUTLINE GLITCH -->
  <rect x="0" y="0" width="600" height="770" rx="28" fill="url(#cardBg_${uid})" />
  <rect x="0" y="0" width="600" height="770" rx="28" fill="url(#meshPattern_${uid})" />
  <rect x="0" y="0" width="600" height="770" rx="28" fill="url(#topGlow_${uid})" />

  <!-- TOP BAR: Project Index + Category Pill -->
  <g transform="translate(40, 36)">
    <!-- Index Tag -->
    <rect x="0" y="0" width="86" height="28" rx="14" fill="rgba(0,0,0,0.4)" stroke="${theme.accent}" stroke-width="1.2" />
    <circle cx="16" cy="14" r="3.5" fill="${theme.accent}" />
    <text x="50" y="19" text-anchor="middle" font-family="'SF Mono', monospace" font-size="12" font-weight="900" fill="#FFFFFF">${safeIndex} // 06</text>

    <!-- Category Pill -->
    <rect x="98" y="0" width="260" height="28" rx="14" fill="${theme.badgeBg}" stroke="${theme.badgeBorder}" stroke-width="1" />
    <text x="228" y="19" text-anchor="middle" font-family="'SF Mono', monospace" font-size="10.5" font-weight="800" fill="${theme.accentLight}" letter-spacing="1">${safeBadge}</text>

    <!-- Details Indicator -->
    <g transform="translate(470, 0)">
      <rect x="0" y="0" width="50" height="28" rx="8" fill="rgba(255,255,255,0.12)" />
      <text x="25" y="19" text-anchor="middle" font-family="-apple-system, BlinkMacSystemFont, 'Inter', sans-serif" font-size="12" font-weight="800" fill="#FFFFFF">↗</text>
    </g>
  </g>

  <!-- HERO GRAPHIC BAY (Height ~190px) -->
  ${heroGraphic}

  <!-- PROJECT TITLE & SUBTITLE -->
  <g transform="translate(40, 295)">
    <text x="0" y="34" font-family="-apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', Roboto, sans-serif" font-size="36" font-weight="900" fill="#FFFFFF" letter-spacing="-0.8">${safeTitle}</text>
    <text x="0" y="60" font-family="-apple-system, BlinkMacSystemFont, 'Inter', sans-serif" font-size="15" font-weight="600" fill="${theme.accentLight}" letter-spacing="-0.2">${safeTagline}</text>
  </g>

  <!-- METRIC BADGES STRIP -->
  ${metricItemsSvg}

  <!-- DESCRIPTION SUMMARY -->
  ${descSvg}

  <!-- TECH STACK BADGES -->
  ${pillsSvg}

  <!-- CLICK TO ZOOM SCREENSHOT PROMPT AT BOTTOM -->
  <g transform="translate(40, 725)">
    <line x1="0" y1="0" x2="520" y2="0" stroke="rgba(255,255,255,0.12)" stroke-width="1" />
    <text x="260" y="22" text-anchor="middle" font-family="'SF Mono', Monaco, monospace" font-size="11" font-weight="700" fill="#FFFFFF" letter-spacing="1.5" opacity="0.85">CLICK CARD TO EXPAND FULL SCREENSHOT ↗</text>
  </g>
</svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
