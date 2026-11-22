export interface ProjectScreenshotConfig {
  id: string;
  title: string;
  tagline: string;
  badge: string;
  badgeColor: string;
}

export function getProjectScreenshotSvg(config: ProjectScreenshotConfig): string {
  const uid = config.id.replace(/[^a-zA-Z0-9]/g, '_');

  // Generates high-fidelity browser/app viewport screenshot SVGs
  if (config.id === 'devdebug-ai') {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="640" viewBox="0 0 960 640">
  <defs>
    <linearGradient id="ssBg_${uid}" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#0e111a" />
      <stop offset="100%" stop-color="#080a10" />
    </linearGradient>
    <linearGradient id="scoreGauge_${uid}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#10b981" />
      <stop offset="100%" stop-color="#34d399" />
    </linearGradient>
  </defs>

  <!-- Window Frame -->
  <rect x="0" y="0" width="960" height="640" rx="20" fill="url(#ssBg_${uid})" stroke="#222738" stroke-width="2" />

  <!-- Browser Header Bar -->
  <rect x="0" y="0" width="960" height="48" rx="20" fill="#141824" />
  <rect x="0" y="32" width="960" height="16" fill="#141824" />
  <line x1="0" y1="48" x2="960" y2="48" stroke="#222738" stroke-width="1" />

  <!-- Window Traffic Lights -->
  <circle cx="28" cy="24" r="6" fill="#ef4444" />
  <circle cx="48" cy="24" r="6" fill="#f59e0b" />
  <circle cx="68" cy="24" r="6" fill="#10b981" />

  <!-- Browser URL Pill -->
  <rect x="240" y="10" width="480" height="28" rx="14" fill="#0b0e16" stroke="#262c3e" stroke-width="1" />
  <text x="320" y="28" fill="#94a3b8" font-family="monospace" font-size="12" font-weight="500">
    https://devdebug.ai/dashboard/resume-score
  </text>
  <circle cx="260" cy="24" r="4" fill="#10b981" />

  <!-- App Sidebar -->
  <rect x="0" y="48" width="200" height="592" fill="#0d1018" />
  <line x1="200" y1="48" x2="200" y2="640" stroke="#1e2333" stroke-width="1" />

  <text x="24" y="86" fill="#ffffff" font-family="-apple-system, BlinkMacSystemFont, sans-serif" font-size="16" font-weight="800" letter-spacing="-0.3">
    DevDebug AI
  </text>
  <rect x="16" y="108" width="168" height="34" rx="8" fill="#1e293b" />
  <text x="32" y="130" fill="#38bdf8" font-family="-apple-system, sans-serif" font-size="13" font-weight="600">
    ⚡ Overview &amp; ATS
  </text>
  <text x="32" y="172" fill="#64748b" font-family="-apple-system, sans-serif" font-size="13" font-weight="500">
    📄 Resume Breakdown
  </text>
  <text x="32" y="210" fill="#64748b" font-family="-apple-system, sans-serif" font-size="13" font-weight="500">
    🌐 Portfolio Scoring
  </text>
  <text x="32" y="248" fill="#64748b" font-family="-apple-system, sans-serif" font-size="13" font-weight="500">
    📊 History &amp; Benchmarks
  </text>

  <!-- Main Content Dashboard -->
  <!-- Top Stat Cards -->
  <rect x="224" y="72" width="224" height="120" rx="14" fill="#121622" stroke="#1f2638" stroke-width="1" />
  <text x="244" y="98" fill="#94a3b8" font-family="-apple-system, sans-serif" font-size="12" font-weight="600" text-transform="uppercase">
    ATS SCORE EVALUATION
  </text>
  <text x="244" y="146" fill="#10b981" font-family="-apple-system, sans-serif" font-size="42" font-weight="800">
    94<tspan font-size="20" fill="#64748b">/100</tspan>
  </text>
  <rect x="360" y="122" width="72" height="24" rx="12" fill="rgba(16,185,129,0.15)" stroke="#10b981" stroke-width="1" />
  <text x="374" y="138" fill="#34d399" font-family="monospace" font-size="11" font-weight="700">PASSED</text>

  <rect x="464" y="72" width="224" height="120" rx="14" fill="#121622" stroke="#1f2638" stroke-width="1" />
  <text x="484" y="98" fill="#94a3b8" font-family="-apple-system, sans-serif" font-size="12" font-weight="600" text-transform="uppercase">
    AI CONTEXTUAL REASONING
  </text>
  <text x="484" y="146" fill="#38bdf8" font-family="-apple-system, sans-serif" font-size="42" font-weight="800">
    96<tspan font-size="20" fill="#64748b">%</tspan>
  </text>
  <text x="484" y="174" fill="#64748b" font-family="monospace" font-size="11">Gemini 1.5 Pro Hybrid</text>

  <rect x="704" y="72" width="232" height="120" rx="14" fill="#121622" stroke="#1f2638" stroke-width="1" />
  <text x="724" y="98" fill="#94a3b8" font-family="-apple-system, sans-serif" font-size="12" font-weight="600" text-transform="uppercase">
    EVALUATION LATENCY
  </text>
  <text x="724" y="146" fill="#f59e0b" font-family="-apple-system, sans-serif" font-size="42" font-weight="800">
    1.2<tspan font-size="20" fill="#64748b">s</tspan>
  </text>
  <text x="724" y="174" fill="#64748b" font-family="monospace" font-size="11">Zero layout shift pipeline</text>

  <!-- Detailed AI Feedback Panel -->
  <rect x="224" y="212" width="712" height="400" rx="14" fill="#10141f" stroke="#1e2436" stroke-width="1" />
  <text x="248" y="246" fill="#ffffff" font-family="-apple-system, sans-serif" font-size="16" font-weight="700">
    Section-by-Section Algorithmic Analysis
  </text>
  <text x="760" y="246" fill="#34d399" font-family="monospace" font-size="12">
    Active Target: Full Stack Dev
  </text>
  <line x1="224" y1="262" x2="936" y2="262" stroke="#1e2436" stroke-width="1" />

  <!-- Feedback Items -->
  <rect x="248" y="280" width="664" height="64" rx="10" fill="#141824" />
  <circle cx="272" cy="312" r="10" fill="#10b981" opacity="0.2" />
  <circle cx="272" cy="312" r="4" fill="#10b981" />
  <text x="296" y="306" fill="#ffffff" font-family="-apple-system, sans-serif" font-size="14" font-weight="600">
    Keyword Density &amp; Core Technical Stack: 95% Match
  </text>
  <text x="296" y="326" fill="#94a3b8" font-family="-apple-system, sans-serif" font-size="12">
    Detected: Next.js 15, TypeScript, Tailwind CSS, REST APIs, CI/CD pipelines.
  </text>

  <rect x="248" y="356" width="664" height="64" rx="10" fill="#141824" />
  <circle cx="272" cy="388" r="10" fill="#38bdf8" opacity="0.2" />
  <circle cx="272" cy="388" r="4" fill="#38bdf8" />
  <text x="296" y="382" fill="#ffffff" font-family="-apple-system, sans-serif" font-size="14" font-weight="600">
    Quantified Impact &amp; Metrics Verification: Strong
  </text>
  <text x="296" y="402" fill="#94a3b8" font-family="-apple-system, sans-serif" font-size="12">
    High density of measurable KPIs (&lt;1.2s latency, 94% accuracy, zero race condition).
  </text>

  <rect x="248" y="432" width="664" height="152" rx="10" fill="#090c12" stroke="#1d2334" stroke-width="1" />
  <text x="272" y="462" fill="#a78bfa" font-family="monospace" font-size="12" font-weight="600">
    // Gemini 1.5 Contextual Optimization Proposal:
  </text>
  <text x="272" y="492" fill="#cbd5e1" font-family="monospace" font-size="12">
    + Highlight architectural decoupling between ATS keyword tokenizer and LLM prompt orchestrator.
  </text>
  <text x="272" y="520" fill="#cbd5e1" font-family="monospace" font-size="12">
    + Emphasize client Context API zero-rerender state synchronization under high payload stress.
  </text>
  <text x="272" y="548" fill="#10b981" font-family="monospace" font-size="12">
    ✓ Ready for production deployment on Vercel Edge Runtime.
  </text>
</svg>`;
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  }

  if (config.id === 'gravitas-ai') {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="640" viewBox="0 0 960 640">
  <defs>
    <linearGradient id="ssBg_${uid}" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#12101a" />
      <stop offset="100%" stop-color="#09080f" />
    </linearGradient>
  </defs>

  <rect x="0" y="0" width="960" height="640" rx="20" fill="url(#ssBg_${uid})" stroke="#2b253b" stroke-width="2" />

  <!-- Browser Header Bar -->
  <rect x="0" y="0" width="960" height="48" rx="20" fill="#1a1626" />
  <rect x="0" y="32" width="960" height="16" fill="#1a1626" />
  <line x1="0" y1="48" x2="960" y2="48" stroke="#2b253b" stroke-width="1" />

  <circle cx="28" cy="24" r="6" fill="#ef4444" />
  <circle cx="48" cy="24" r="6" fill="#f59e0b" />
  <circle cx="68" cy="24" r="6" fill="#10b981" />

  <rect x="240" y="10" width="480" height="28" rx="14" fill="#0d0b14" stroke="#332a47" stroke-width="1" />
  <text x="310" y="28" fill="#c084fc" font-family="monospace" font-size="12">
    https://gravitas-ai.cit.hackathon/agent-mesh
  </text>

  <!-- Title Row -->
  <text x="40" y="92" fill="#ffffff" font-family="-apple-system, sans-serif" font-size="22" font-weight="800">
    GravitasAI // Autonomous Agent Mesh
  </text>
  <rect x="740" y="74" width="180" height="30" rx="15" fill="#f59e0b" opacity="0.15" stroke="#f59e0b" stroke-width="1" />
  <text x="760" y="94" fill="#fbbf24" font-family="monospace" font-size="11" font-weight="700">3 AGENTS RUNNING</text>

  <!-- 3 Multi-Agent Columns -->
  <!-- Agent 1 -->
  <rect x="40" y="128" width="272" height="472" rx="16" fill="#151220" stroke="#2a223d" stroke-width="1" />
  <rect x="56" y="144" width="240" height="40" rx="10" fill="#201b33" />
  <circle cx="76" cy="164" r="6" fill="#a855f7" />
  <text x="92" y="169" fill="#ffffff" font-family="-apple-system, sans-serif" font-size="14" font-weight="700">
    Agent 1: Classifier
  </text>
  <text x="56" y="210" fill="#94a3b8" font-family="monospace" font-size="11">MODEL: Gemini 1.5 Flash</text>
  <rect x="56" y="226" width="240" height="100" rx="10" fill="#0f0c18" stroke="#251e36" stroke-width="1" />
  <text x="70" y="252" fill="#e2e8f0" font-family="-apple-system, sans-serif" font-size="12" font-weight="600">Incoming Feed Summarizer</text>
  <text x="70" y="274" fill="#a1a1aa" font-family="-apple-system, sans-serif" font-size="11">Ingesting 24 message channels.</text>
  <text x="70" y="296" fill="#34d399" font-family="monospace" font-size="11">Status: Active (120 req/m)</text>

  <!-- Agent 2 -->
  <rect x="344" y="128" width="272" height="472" rx="16" fill="#151220" stroke="#2a223d" stroke-width="1" />
  <rect x="360" y="144" width="240" height="40" rx="10" fill="#201b33" />
  <circle cx="380" cy="164" r="6" fill="#f59e0b" />
  <text x="396" y="169" fill="#ffffff" font-family="-apple-system, sans-serif" font-size="14" font-weight="700">
    Agent 2: Workload
  </text>
  <text x="360" y="210" fill="#94a3b8" font-family="monospace" font-size="11">COGNITIVE LOAD: 42%</text>
  <rect x="360" y="226" width="240" height="100" rx="10" fill="#0f0c18" stroke="#251e36" stroke-width="1" />
  <text x="374" y="252" fill="#e2e8f0" font-family="-apple-system, sans-serif" font-size="12" font-weight="600">Token Throughput Evaluator</text>
  <text x="374" y="274" fill="#a1a1aa" font-family="-apple-system, sans-serif" font-size="11">Dynamic fallback triggers ready.</text>
  <text x="374" y="296" fill="#fbbf24" font-family="monospace" font-size="11">Queue Pressure: Optimal</text>

  <!-- Agent 3 -->
  <rect x="648" y="128" width="272" height="472" rx="16" fill="#151220" stroke="#2a223d" stroke-width="1" />
  <rect x="664" y="144" width="240" height="40" rx="10" fill="#201b33" />
  <circle cx="684" cy="164" r="6" fill="#10b981" />
  <text x="700" y="169" fill="#ffffff" font-family="-apple-system, sans-serif" font-size="14" font-weight="700">
    Agent 3: Priority Queue
  </text>
  <text x="664" y="210" fill="#94a3b8" font-family="monospace" font-size="11">AUTONOMOUS DISPATCH</text>
  <rect x="664" y="226" width="240" height="100" rx="10" fill="#0f0c18" stroke="#251e36" stroke-width="1" />
  <text x="678" y="252" fill="#e2e8f0" font-family="-apple-system, sans-serif" font-size="12" font-weight="600">Synthesized Execution List</text>
  <text x="678" y="274" fill="#a1a1aa" font-family="-apple-system, sans-serif" font-size="11">5 high-priority actions queued.</text>
  <text x="678" y="296" fill="#34d399" font-family="monospace" font-size="11">Synchronized with Node.js</text>
</svg>`;
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  }

  if (config.id === 'dilse-tadka') {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="640" viewBox="0 0 960 640">
  <defs>
    <linearGradient id="ssBg_${uid}" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#141118" />
      <stop offset="100%" stop-color="#0a080d" />
    </linearGradient>
  </defs>

  <rect x="0" y="0" width="960" height="640" rx="20" fill="url(#ssBg_${uid})" stroke="#332433" stroke-width="2" />

  <rect x="0" y="0" width="960" height="48" rx="20" fill="#1c1622" />
  <rect x="0" y="32" width="960" height="16" fill="#1c1622" />
  <line x1="0" y1="48" x2="960" y2="48" stroke="#332433" stroke-width="1" />

  <circle cx="28" cy="24" r="6" fill="#ef4444" />
  <circle cx="48" cy="24" r="6" fill="#f59e0b" />
  <circle cx="68" cy="24" r="6" fill="#10b981" />

  <rect x="240" y="10" width="480" height="28" rx="14" fill="#0d0b10" stroke="#3d2a3d" stroke-width="1" />
  <text x="320" y="28" fill="#f43f5e" font-family="monospace" font-size="12">
    https://dilsetadka.in/booking/table-matrix
  </text>

  <!-- Restaurant Hero Banner -->
  <rect x="40" y="72" width="880" height="160" rx="16" fill="#251a29" stroke="#3d2744" stroke-width="1" />
  <text x="72" y="128" fill="#ffffff" font-family="-apple-system, sans-serif" font-size="32" font-weight="800">
    DilSeTadka Enterprise Booking Platform
  </text>
  <text x="72" y="160" fill="#f472b6" font-family="-apple-system, sans-serif" font-size="16">
    Spring Boot 3.x • Atomic JPA Slot Locking • 3NF Normalized MySQL
  </text>
  <rect x="72" y="180" width="140" height="32" rx="16" fill="#f43f5e" />
  <text x="96" y="201" fill="#ffffff" font-family="-apple-system, sans-serif" font-size="12" font-weight="700">RESERVE TABLE</text>

  <!-- Floor Plan Table Matrix -->
  <rect x="40" y="256" width="560" height="344" rx="16" fill="#15111a" stroke="#2c1f30" stroke-width="1" />
  <text x="64" y="292" fill="#ffffff" font-family="-apple-system, sans-serif" font-size="16" font-weight="700">
    Live Dining Hall Floor Plan &amp; Slot Matrix
  </text>

  <!-- Grid of Tables -->
  <rect x="64" y="320" width="100" height="70" rx="10" fill="#23182b" stroke="#10b981" stroke-width="2" />
  <text x="92" y="352" fill="#10b981" font-family="monospace" font-size="14" font-weight="700">T-01</text>
  <text x="78" y="372" fill="#94a3b8" font-family="sans-serif" font-size="10">Available (4P)</text>

  <rect x="180" y="320" width="100" height="70" rx="10" fill="#23182b" stroke="#f43f5e" stroke-width="2" />
  <text x="208" y="352" fill="#f43f5e" font-family="monospace" font-size="14" font-weight="700">T-02</text>
  <text x="194" y="372" fill="#94a3b8" font-family="sans-serif" font-size="10">Reserved (2P)</text>

  <rect x="296" y="320" width="100" height="70" rx="10" fill="#23182b" stroke="#10b981" stroke-width="2" />
  <text x="324" y="352" fill="#10b981" font-family="monospace" font-size="14" font-weight="700">T-03</text>
  <text x="310" y="372" fill="#94a3b8" font-family="sans-serif" font-size="10">Available (6P)</text>

  <rect x="412" y="320" width="100" height="70" rx="10" fill="#23182b" stroke="#f59e0b" stroke-width="2" />
  <text x="440" y="352" fill="#f59e0b" font-family="monospace" font-size="14" font-weight="700">T-04</text>
  <text x="430" y="372" fill="#94a3b8" font-family="sans-serif" font-size="10">VIP Dining</text>

  <!-- Admin Backend Panel -->
  <rect x="624" y="256" width="296" height="344" rx="16" fill="#15111a" stroke="#2c1f30" stroke-width="1" />
  <text x="648" y="292" fill="#ffffff" font-family="-apple-system, sans-serif" font-size="16" font-weight="700">
    Admin Control Center
  </text>
  <rect x="648" y="316" width="248" height="60" rx="10" fill="#201526" />
  <text x="664" y="342" fill="#f472b6" font-family="monospace" font-size="12">RBAC Auth Tier: ADMIN</text>
  <text x="664" y="362" fill="#34d399" font-family="monospace" font-size="11">Slot Lock: ACTIVE</text>
</svg>`;
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  }

  if (config.id === 'sorted') {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="640" viewBox="0 0 960 640">
  <defs>
    <linearGradient id="ssBg_${uid}" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#0a101d" />
      <stop offset="100%" stop-color="#050810" />
    </linearGradient>
  </defs>

  <rect x="0" y="0" width="960" height="640" rx="20" fill="url(#ssBg_${uid})" stroke="#192842" stroke-width="2" />

  <rect x="0" y="0" width="960" height="48" rx="20" fill="#0f192b" />
  <rect x="0" y="32" width="960" height="16" fill="#0f192b" />
  <line x1="0" y1="48" x2="960" y2="48" stroke="#192842" stroke-width="1" />

  <circle cx="28" cy="24" r="6" fill="#ef4444" />
  <circle cx="48" cy="24" r="6" fill="#f59e0b" />
  <circle cx="68" cy="24" r="6" fill="#10b981" />

  <rect x="240" y="10" width="480" height="28" rx="14" fill="#070c16" stroke="#223759" stroke-width="1" />
  <text x="310" y="28" fill="#38bdf8" font-family="monospace" font-size="12">
    https://sorted.algorithms.dev/visualizer/quicksort
  </text>

  <text x="40" y="90" fill="#ffffff" font-family="-apple-system, sans-serif" font-size="22" font-weight="800">
    Sorted // 11 Algorithm Visualizer &amp; Web Audio Engine
  </text>

  <!-- Big Visualizer Bars Canvas -->
  <rect x="40" y="112" width="880" height="340" rx="16" fill="#091322" stroke="#1c2f4e" stroke-width="1" />

  <!-- Animated Sorting Bars -->
  <rect x="80" y="380" width="22" height="50" rx="4" fill="#38bdf8" />
  <rect x="110" y="320" width="22" height="110" rx="4" fill="#38bdf8" />
  <rect x="140" y="240" width="22" height="190" rx="4" fill="#38bdf8" />
  <rect x="170" y="170" width="22" height="260" rx="4" fill="#a855f7" />
  <rect x="200" y="290" width="22" height="140" rx="4" fill="#38bdf8" />
  <rect x="230" y="200" width="22" height="230" rx="4" fill="#f43f5e" />
  <rect x="260" y="140" width="22" height="290" rx="4" fill="#10b981" />
  <rect x="290" y="350" width="22" height="80" rx="4" fill="#38bdf8" />
  <rect x="320" y="260" width="22" height="170" rx="4" fill="#38bdf8" />
  <rect x="350" y="190" width="22" height="240" rx="4" fill="#38bdf8" />
  <rect x="380" y="310" width="22" height="120" rx="4" fill="#38bdf8" />
  <rect x="410" y="150" width="22" height="280" rx="4" fill="#38bdf8" />
  <rect x="440" y="280" width="22" height="150" rx="4" fill="#38bdf8" />
  <rect x="470" y="220" width="22" height="210" rx="4" fill="#38bdf8" />
  <rect x="500" y="180" width="22" height="250" rx="4" fill="#38bdf8" />

  <!-- Stats Overlay on Visualizer -->
  <rect x="660" y="136" width="230" height="170" rx="12" fill="#050a12" opacity="0.85" stroke="#233a60" stroke-width="1" />
  <text x="680" y="166" fill="#38bdf8" font-family="monospace" font-size="13" font-weight="700">QuickSort (Hoare)</text>
  <text x="680" y="196" fill="#94a3b8" font-family="monospace" font-size="12">Comparisons: 1,428</text>
  <text x="680" y="222" fill="#94a3b8" font-family="monospace" font-size="12">Array Swaps: 842</text>
  <text x="680" y="248" fill="#10b981" font-family="monospace" font-size="12">Web Audio: 440–880Hz</text>
  <text x="680" y="274" fill="#c084fc" font-family="monospace" font-size="12">Time: O(N log N)</text>

  <!-- Control Deck -->
  <rect x="40" y="472" width="880" height="128" rx="16" fill="#0d1728" stroke="#1d3050" stroke-width="1" />
  <text x="64" y="508" fill="#ffffff" font-family="-apple-system, sans-serif" font-size="14" font-weight="700">
    Instruction Step Engine &amp; Web Audio Oscilloscope
  </text>
  <rect x="64" y="530" width="120" height="36" rx="8" fill="#0284c7" />
  <text x="96" y="553" fill="#ffffff" font-family="-apple-system, sans-serif" font-size="12" font-weight="700">▶ RESUME</text>
  <rect x="196" y="530" width="120" height="36" rx="8" fill="#1e293b" />
  <text x="224" y="553" fill="#cbd5e1" font-family="-apple-system, sans-serif" font-size="12" font-weight="600">STEP 1 FRAME</text>
</svg>`;
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  }

  // CubeSnap
  if (config.id === 'cubesnap') {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="640" viewBox="0 0 960 640">
  <defs>
    <linearGradient id="ssBg_${uid}" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#0a141a" />
      <stop offset="100%" stop-color="#050a0d" />
    </linearGradient>
  </defs>

  <rect x="0" y="0" width="960" height="640" rx="20" fill="url(#ssBg_${uid})" stroke="#163138" stroke-width="2" />

  <rect x="0" y="0" width="960" height="48" rx="20" fill="#0e2126" />
  <rect x="0" y="32" width="960" height="16" fill="#0e2126" />
  <line x1="0" y1="48" x2="960" y2="48" stroke="#163138" stroke-width="1" />

  <circle cx="28" cy="24" r="6" fill="#ef4444" />
  <circle cx="48" cy="24" r="6" fill="#f59e0b" />
  <circle cx="68" cy="24" r="6" fill="#10b981" />

  <rect x="240" y="10" width="480" height="28" rx="14" fill="#061217" stroke="#1d404a" stroke-width="1" />
  <text x="320" y="28" fill="#22d3ee" font-family="monospace" font-size="12">
    https://cubesnap.app/solver/3x3-kociemba
  </text>

  <!-- Main 3D Cube Workbench -->
  <rect x="40" y="72" width="560" height="528" rx="16" fill="#0a1920" stroke="#16333c" stroke-width="1" />
  <text x="64" y="112" fill="#ffffff" font-family="-apple-system, sans-serif" font-size="20" font-weight="800">
    CubeSnap 3x3 Two-Phase Solver
  </text>
  <text x="64" y="136" fill="#67e8f9" font-family="monospace" font-size="12">
    WCA Scramble: R U R' U' D F2 L B2 D2 F' L2 D2
  </text>

  <!-- Isometric 3D Rubik's Cube Facelets -->
  <g transform="translate(300, 340)">
    <!-- Top Face (Yellow / White) -->
    <polygon points="0,-120 100,-65 0,-10 -100,-65" fill="#facc15" stroke="#000000" stroke-width="3" />
    <polygon points="-33,-83 0,-65 -33,-47 -66,-65" fill="#facc15" stroke="#000000" stroke-width="2" />
    <polygon points="33,-83 66,-65 33,-47 0,-65" fill="#facc15" stroke="#000000" stroke-width="2" />

    <!-- Left Face (Blue / Green) -->
    <polygon points="-100,-65 0,-10 0,110 -100,55" fill="#2563eb" stroke="#000000" stroke-width="3" />
    <polygon points="-66,-28 0,10 0,50 -66,12" fill="#3b82f6" stroke="#000000" stroke-width="2" />

    <!-- Right Face (Red / Orange) -->
    <polygon points="0,-10 100,-65 100,55 0,110" fill="#dc2626" stroke="#000000" stroke-width="3" />
    <polygon points="0,30 66,-8 66,32 0,70" fill="#ef4444" stroke="#000000" stroke-width="2" />
  </g>

  <!-- Right Side Panel: Solution Moves & Timer -->
  <rect x="624" y="72" width="296" height="528" rx="16" fill="#0a1920" stroke="#16333c" stroke-width="1" />
  <text x="648" y="112" fill="#ffffff" font-family="-apple-system, sans-serif" font-size="16" font-weight="700">
    Kociemba Solution Moves
  </text>

  <rect x="648" y="136" width="248" height="140" rx="12" fill="#0f2630" stroke="#1e4652" stroke-width="1" />
  <text x="664" y="168" fill="#22d3ee" font-family="monospace" font-size="13" font-weight="700">
    Total Moves: 19 (&lt; 22 max)
  </text>
  <text x="664" y="200" fill="#f8fafc" font-family="monospace" font-size="14" font-weight="600">
    D2 R' F L2 D B' U
  </text>
  <text x="664" y="228" fill="#f8fafc" font-family="monospace" font-size="14" font-weight="600">
    R2 F2 U' L D2 R2
  </text>
  <text x="664" y="254" fill="#34d399" font-family="monospace" font-size="11">
    ✓ Solved in 118ms
  </text>

  <rect x="648" y="300" width="248" height="120" rx="12" fill="#0f2630" stroke="#1e4652" stroke-width="1" />
  <text x="664" y="332" fill="#94a3b8" font-family="-apple-system, sans-serif" font-size="12" font-weight="600">
    WCA INSPECTION TIMER
  </text>
  <text x="664" y="384" fill="#10b981" font-family="monospace" font-size="36" font-weight="800">
    12.48<tspan font-size="18">s</tspan>
  </text>

  <rect x="648" y="440" width="248" height="48" rx="10" fill="#0891b2" />
  <text x="700" y="470" fill="#ffffff" font-family="-apple-system, sans-serif" font-size="13" font-weight="700">
    NEXT SCRAMBLE
  </text>
</svg>`;
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  }

  // Next Project / In Development Mock Screen
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="640" viewBox="0 0 960 640">
  <defs>
    <linearGradient id="ssBg_${uid}" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#121318" />
      <stop offset="100%" stop-color="#090a0d" />
    </linearGradient>
  </defs>

  <rect x="0" y="0" width="960" height="640" rx="20" fill="url(#ssBg_${uid})" stroke="#27272a" stroke-width="2" />

  <rect x="0" y="0" width="960" height="48" rx="20" fill="#18181b" />
  <rect x="0" y="32" width="960" height="16" fill="#18181b" />
  <line x1="0" y1="48" x2="960" y2="48" stroke="#27272a" stroke-width="1" />

  <circle cx="28" cy="24" r="6" fill="#ef4444" />
  <circle cx="48" cy="24" r="6" fill="#f59e0b" />
  <circle cx="68" cy="24" r="6" fill="#10b981" />

  <rect x="240" y="10" width="480" height="28" rx="14" fill="#0e0f12" stroke="#27272a" stroke-width="1" />
  <text x="320" y="28" fill="#a1a1aa" font-family="monospace" font-size="12">
    https://github.com/PseudoBhavya/project-06
  </text>

  <rect x="60" y="90" width="840" height="480" rx="16" fill="#0e0f14" stroke="#22252e" stroke-width="1" />
  <text x="480" y="280" text-anchor="middle" fill="#ffffff" font-family="-apple-system, sans-serif" font-size="28" font-weight="800">
    Upcoming Project // Active Engineering
  </text>
  <text x="480" y="320" text-anchor="middle" fill="#a1a1aa" font-family="monospace" font-size="14">
    SYSTEM REPOSITORY &amp; LIVE DEMO IN ACTIVE STAGING
  </text>
  <rect x="380" y="360" width="200" height="42" rx="10" fill="#ffffff" />
  <text x="480" y="386" text-anchor="middle" fill="#000000" font-family="monospace" font-size="12" font-weight="800">
    VIEW GITHUB PROFILE
  </text>
</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
