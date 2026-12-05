import type { ArcadeGameId } from './arcadeData';

const esc = (s: string) =>
  String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] || c));

const lsGet = (k: string): string | null => {
  try {
    return localStorage.getItem('arc_' + k);
  } catch {
    return null;
  }
};

const lsSet = (k: string, v: string | number) => {
  try {
    localStorage.setItem('arc_' + k, String(v));
  } catch {
    // ignore quota errors
  }
};

let sharedAc: AudioContext | null = null;
function playSquareBeep(freq: number, dur = 0.08, isMuted: () => boolean) {
  if (isMuted()) return;
  try {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!sharedAc) sharedAc = new AudioCtx();
    if (sharedAc.state === 'suspended') {
      void sharedAc.resume();
    }
    const osc = sharedAc.createOscillator();
    const gain = sharedAc.createGain();
    osc.type = 'square';
    osc.frequency.value = freq;
    gain.gain.value = 0.04;
    osc.connect(gain);
    gain.connect(sharedAc.destination);
    osc.start();
    osc.stop(sharedAc.currentTime + dur);
  } catch {
    // ignore audio errors
  }
}

export function playConsoleStartSound(isMuted: () => boolean) {
  playSquareBeep(520, 0.05, isMuted);
  window.setTimeout(() => playSquareBeep(780, 0.1, isMuted), 70);
}

/* ---------- 1. JS QUIZ ---------- */
const QZ: Array<[string, string[], number]> = [
  ['typeof null returns...', ["'null'", "'object'", "'undefined'", "'number'"], 1],
  ['0.1 + 0.2 === 0.3 is...', ['true', 'false', 'NaN', 'an error'], 1],
  ['Which method adds an item to the END of an array?', ['push()', 'pop()', 'shift()', 'unshift()'], 0],
  ['const a = []; a.push(1) will...', ['throw an error', 'work fine', 'reset a', 'do nothing'], 1],
  ['=== compares...', ['value only', 'type only', 'value and type', 'memory address only'], 2],
  ['typeof NaN is...', ["'NaN'", "'undefined'", "'object'", "'number'"], 3],
  [
    'Promise.all([ok, fail]) will...',
    ['resolve with ok only', 'reject as soon as one rejects', 'wait for all, then resolve', 'never settle'],
    1,
  ],
  ['[1, 2, 3].at(-1) returns...', ['1', '2', '3', 'undefined'], 2],
];

function mountQuiz(el: HTMLElement, isMuted: () => boolean): () => void {
  let i = 0;
  let s = 0;
  let on = true;
  let lk = false;

  const show = () => {
    lk = false;
    if (i >= QZ.length) {
      const verdict = s >= 7 ? 'Ship it!' : s >= 4 ? 'Not bad. Go again?' : 'Time to read the docs.';
      el.innerHTML = `<p class="arc-big">SCORE ${s}/${QZ.length}</p><p class="arc-q">${verdict}</p><button class="arc-btn" data-again>PLAY AGAIN</button>`;
      const ag = el.querySelector<HTMLButtonElement>('[data-again]');
      if (ag) ag.onclick = () => { i = 0; s = 0; show(); };
      return;
    }
    const [q, opts, a] = QZ[i];
    el.innerHTML =
      `<p class="arc-mu">Q${i + 1}/${QZ.length} &nbsp; SCORE ${s}</p><p class="arc-q">${esc(q)}</p>` +
      opts.map((t, k) => `<button class="arc-opt" type="button">${'ABCD'[k]}. ${esc(t)}</button>`).join('');
    const buttons = el.querySelectorAll<HTMLButtonElement>('.arc-opt');
    buttons.forEach((b, k) => {
      b.onclick = () => {
        if (lk) return;
        lk = true;
        b.classList.add(k === a ? 'ok' : 'no');
        buttons[a]?.classList.add('ok');
        if (k === a) {
          s++;
          playSquareBeep(660, 0.08, isMuted);
        } else {
          playSquareBeep(160, 0.2, isMuted);
        }
        window.setTimeout(() => {
          if (on) {
            i++;
            show();
          }
        }, 900);
      };
    });
  };

  show();
  return () => {
    on = false;
  };
}

/* ---------- 2. MEMORY ---------- */
function mountMemory(el: HTMLElement, isMuted: () => boolean): () => void {
  const S = ['{}', '[]', '()', '<>', '=>', '&&', '//', '=='];
  let deck: string[] = [];
  let open: HTMLButtonElement[] = [];
  let lock = false;
  let moves = 0;
  let found = 0;
  let t0 = 0;
  let iv = 0;
  let on = true;

  const start = () => {
    deck = [...S, ...S].sort(() => Math.random() - 0.5);
    open = [];
    lock = false;
    moves = 0;
    found = 0;
    t0 = 0;
    window.clearInterval(iv);

    el.innerHTML = `<div class="arc-row"><span data-mv>MOVES 0</span><span data-tm>TIME 0s</span></div><div class="arc-grid">${deck
      .map((sym, i) => `<button class="arc-card" type="button" data-i="${i}" aria-label="card ${i + 1}"><b>?</b><i>${esc(sym)}</i></button>`)
      .join('')}</div><div data-msg></div>`;

    el.querySelectorAll<HTMLButtonElement>('.arc-card').forEach((c) => {
      c.onclick = () => flip(c);
    });
  };

  const flip = (c: HTMLButtonElement) => {
    if (lock || c.classList.contains('up') || c.classList.contains('done')) return;
    if (!t0) {
      t0 = Date.now();
      iv = window.setInterval(() => {
        const tm = el.querySelector('[data-tm]');
        if (tm) tm.textContent = `TIME ${((Date.now() - t0) / 1000) | 0}s`;
      }, 500);
    }
    c.classList.add('up');
    playSquareBeep(440 + open.length * 120, 0.05, isMuted);
    open.push(c);

    if (open.length === 2) {
      moves++;
      const mv = el.querySelector('[data-mv]');
      if (mv) mv.textContent = `MOVES ${moves}`;
      const [a, b] = open;
      if (deck[Number(a.dataset.i)] === deck[Number(b.dataset.i)]) {
        a.classList.add('done');
        b.classList.add('done');
        open = [];
        playSquareBeep(880, 0.08, isMuted);
        if (++found === S.length) {
          window.clearInterval(iv);
          const msg = el.querySelector('[data-msg]');
          if (msg) {
            msg.innerHTML = `<p class="arc-big">YOU WIN!</p><p class="arc-q">${moves} moves, ${((Date.now() - t0) / 1000) | 0}s</p><button class="arc-btn" data-again>PLAY AGAIN</button>`;
            const ag = msg.querySelector<HTMLButtonElement>('[data-again]');
            if (ag) ag.onclick = start;
          }
        }
      } else {
        lock = true;
        window.setTimeout(() => {
          if (!on) return;
          a.classList.remove('up');
          b.classList.remove('up');
          open = [];
          lock = false;
        }, 800);
      }
    }
  };

  start();
  return () => {
    on = false;
    window.clearInterval(iv);
  };
}

/* ---------- 3. OUTPUT PUZZLES ---------- */
const PZ: Array<[string, string, string, string]> = [
  ['console.log("5" + 3)', 'What does it print?', '53', 'Strings win: + joins them.'],
  ['console.log("5" - 3)', 'What does it print?', '2', 'Minus only works on numbers.'],
  ['console.log([..."abc"].reverse().join(""))', 'What does it print?', 'cba', 'Spread, reverse, join.'],
  ['console.log(Math.max())', 'What does it print?', '-Infinity', 'Nothing to compare yet.'],
  [
    'for (let i = 0; i <= 3; i++) {}\n// It runs 4 times. Make it run 3 times.',
    'Which operator replaces <= ?',
    '<',
    'Strictly less than.',
  ],
  ['console.log([1, 2, 3].map(x => x * 2).join("-"))', 'What does it print?', '2-4-6', 'Double each, join with a dash.'],
  ['console.log(0 || "hi")', 'What does it print?', 'hi', '0 is falsy, so || moves on.'],
];

function mountPuzzle(el: HTMLElement, isMuted: () => boolean): () => void {
  let i = 0;
  let s = 0;
  let on = true;

  const show = () => {
    let lk = false;
    if (i >= PZ.length) {
      el.innerHTML = `<p class="arc-big">SOLVED ${s}/${PZ.length}</p><p class="arc-q">${
        s === PZ.length ? 'Bug squasher!' : 'Try again for the ones you missed.'
      }</p><button class="arc-btn" data-again>PLAY AGAIN</button>`;
      const ag = el.querySelector<HTMLButtonElement>('[data-again]');
      if (ag) ag.onclick = () => { i = 0; s = 0; show(); };
      return;
    }

    const [code, q, ans, hint] = PZ[i];
    el.innerHTML = `<p class="arc-mu">PUZZLE ${i + 1}/${PZ.length} &nbsp; SOLVED ${s}</p><pre class="arc-code">${esc(code)}</pre><p class="arc-q">${esc(q)}</p><input class="arc-in" data-ans autocomplete="off" spellcheck="false" aria-label="Answer" placeholder="Type output and press Enter..."><p data-fb class="arc-fb"></p><div><button class="arc-btn" data-ck type="button">CHECK</button><button class="arc-btn" data-ht type="button">HINT</button><button class="arc-btn" data-sk type="button">SKIP</button></div>`;

    const inp = el.querySelector<HTMLInputElement>('[data-ans]')!;
    const fb = el.querySelector<HTMLParagraphElement>('[data-fb]')!;
    inp.focus();

    const check = () => {
      if (lk) return;
      const v = inp.value.trim().replace(/^["'`]|["'`]$/g, '').toLowerCase();
      if (v === ans.toLowerCase()) {
        lk = true;
        s++;
        playSquareBeep(660, 0.08, isMuted);
        fb.textContent = 'CORRECT!';
        fb.className = 'arc-fb ok';
        window.setTimeout(() => {
          if (on) {
            i++;
            show();
          }
        }, 800);
      } else {
        playSquareBeep(160, 0.2, isMuted);
        fb.textContent = 'NOPE. TRY AGAIN.';
        fb.className = 'arc-fb no';
      }
    };

    el.querySelector<HTMLButtonElement>('[data-ck]')!.onclick = check;
    inp.onkeydown = (e) => {
      if (e.key === 'Enter') check();
    };
    el.querySelector<HTMLButtonElement>('[data-ht]')!.onclick = () => {
      fb.textContent = 'HINT: ' + hint;
      fb.className = 'arc-fb';
    };
    el.querySelector<HTMLButtonElement>('[data-sk]')!.onclick = () => {
      i++;
      show();
    };
  };

  show();
  return () => {
    on = false;
  };
}

/* ---------- 4. TYPE TEST (MONKEYTYPE STYLE) ---------- */
const WL: Record<'js' | 'py', string[]> = {
  js: 'const let var function return async await import export default class new this null true false if else for while switch case break try catch throw map filter reduce push pop slice find some every includes Promise fetch JSON console log useState useEffect props state ref type interface enum string number boolean void undefined module require query'.split(
    ' '
  ),
  py: 'def return import from class self None True False if elif else for while in range len print try except raise with as lambda yield pass break list dict set tuple str int float map filter sorted enumerate zip open append pop keys items join split format async await'.split(
    ' '
  ),
};

function drawTypeChart(c: HTMLCanvasElement, samples: Array<[number, number, number]>) {
  const g = c.getContext('2d');
  if (!g) return;
  const W = c.width;
  const H = c.height;
  const mx = Math.max(20, ...samples.map((a) => Math.max(a[0], a[1]))) * 1.1;
  g.fillStyle = '#0b0c16';
  g.fillRect(0, 0, W, H);
  g.strokeStyle = '#333c57';
  g.lineWidth = 2;
  for (let i = 1; i < 4; i++) {
    g.beginPath();
    g.moveTo(0, (H * i) / 4);
    g.lineTo(W, (H * i) / 4);
    g.stroke();
  }
  const X = (i: number) => 8 + (i * (W - 16)) / Math.max(1, samples.length - 1);
  const Y = (v: number) => H - 8 - (v / mx) * (H - 16);
  const series: Array<[number, string]> = [
    [1, '#566c86'],
    [0, '#ffcd75'],
  ];
  for (const [k, col] of series) {
    g.strokeStyle = col;
    g.lineWidth = 3;
    g.beginPath();
    samples.forEach((a, i) => (i ? g.lineTo(X(i), Y(a[k])) : g.moveTo(X(i), Y(a[k]))));
    g.stroke();
  }
  g.fillStyle = '#ef7d57';
  samples.forEach((a, i) => {
    if (a[2]) g.fillRect(X(i) - 3, Y(a[0]) - 14, 7, 7);
  });
}

function mountTyping(el: HTMLElement, isMuted: () => boolean): () => void {
  interface TypingCfg {
    m: 'time' | 'words';
    n: number;
    l: 'js' | 'py';
    p: number;
    u: number;
  }
  const D: TypingCfg = { m: 'time', n: 30, l: 'js', p: 0, u: 0 };
  let cf: TypingCfg = D;
  try {
    const raw = lsGet('mt');
    if (raw) cf = { ...D, ...JSON.parse(raw) };
  } catch {
    cf = D;
  }

  const inp = document.createElement('input');
  inp.className = 'arc-hid';
  inp.setAttribute('autocomplete', 'off');
  inp.setAttribute('autocapitalize', 'off');
  inp.setAttribute('aria-label', 'Typing area');
  inp.spellcheck = false;

  let W: string[] = [];
  let ty: string[] = [];
  let wi = 0;
  let t0 = 0;
  let iv = 0;
  let done = false;
  let ks = 0;
  let kc = 0;
  let tc = 0;
  let cw = 0;
  let smp: Array<[number, number, number]> = [];
  let e1 = 0;
  let pc = 0;

  const q = <T extends Element>(sel: string) => el.querySelector<T>(sel);

  const gen = (n: number) => {
    const L = WL[cf.l];
    const o: string[] = [];
    while (o.length < n) {
      let w = L[(Math.random() * L.length) | 0];
      if (cf.u && Math.random() < 0.15) w = String((Math.random() * 999) | 0);
      if (cf.p && Math.random() < 0.35) {
        const pairs = [
          ['(', ')'],
          ['{', '}'],
          ['[', ']'],
          ['"', '"'],
          ['', ';'],
          ['', ','],
          ['', ':'],
          ['', '()'],
        ];
        const pair = pairs[(Math.random() * 8) | 0];
        w = pair[0] + w + pair[1];
      }
      o.push(w);
    }
    return o;
  };

  const wh = (w: string, i: number) =>
    `<div class="arc-w" data-wi="${i}">${[...w].map((c) => `<span class="arc-l">${esc(c)}</span>`).join('')}</div>`;

  const rw = (i: number) => {
    const t = ty[i] || '';
    const w = W[i] || '';
    const e = q<HTMLDivElement>(`[data-wi="${i}"]`);
    if (!e) return;
    let h = '';
    for (let k = 0; k < Math.max(w.length, t.length); k++) {
      const c = w[k];
      const u = t[k];
      h += `<span class="arc-l ${u == null ? '' : c == null ? 'x' : u === c ? 'ok' : 'no'}">${esc(
        c == null ? u : c
      )}</span>`;
    }
    e.innerHTML = h;
    e.classList.toggle('er', i < wi && t !== w);
  };

  const car = () => {
    const e = q<HTMLDivElement>(`[data-wi="${wi}"]`);
    if (!e) return;
    const k = (ty[wi] || '').length;
    const n = e.children.length;
    const l = e.children[Math.min(k, n - 1)] as HTMLElement | undefined;
    const LH = e.offsetHeight || 42;
    const c = q<HTMLElement>('#arc-cr');
    const wd = q<HTMLElement>('#arc-wd');
    if (c && l) {
      c.style.left = e.offsetLeft + l.offsetLeft + (k >= n ? l.offsetWidth : 0) + 'px';
      c.style.top = e.offsetTop + LH * 0.1 + 'px';
    }
    if (wd) {
      wd.style.transform = `translateY(${-Math.max(0, e.offsetTop - LH)}px)`;
    }
  };

  const calc = (s?: number) => {
    const m = Math.max(0.0167, (s ?? (Date.now() - t0) / 1e3) / 60);
    const t = ty[wi] || '';
    let c = cw;
    if (t && W[wi]?.startsWith(t)) c += t.length;
    return {
      w: Math.round(c / 5 / m),
      r: Math.round(tc / 5 / m),
      a: ks ? Math.round((kc / ks) * 100) : 100,
    };
  };

  const fin = () => {
    if (done) return;
    done = true;
    window.clearInterval(iv);
    const sec = cf.m === 'time' ? cf.n : (Date.now() - t0) / 1e3;
    const { w, r, a } = calc(sec);
    let ok = 0;
    let no = 0;
    let ex = 0;
    let ms = 0;
    ty.forEach((t, i) => {
      const x = W[i] || '';
      for (let k = 0; k < Math.max(x.length, t.length); k++) {
        if (k >= t.length) {
          if (i < wi) ms++;
        } else if (k >= x.length) ex++;
        else if (t[k] === x[k]) ok++;
        else no++;
      }
    });
    const rs = smp.map((s) => s[1]);
    const mn = rs.reduce((p, q2) => p + q2, 0) / (rs.length || 1);
    const sd = Math.sqrt(rs.reduce((p, q2) => p + (q2 - mn) ** 2, 0) / (rs.length || 1));
    const cv = mn ? sd / mn : 0;
    const cn = Math.round(100 * (1 - Math.tanh(cv + cv ** 3 / 3 + cv ** 5 / 5)));
    const pk = `pb${cf.m}${cf.n}${cf.l}${cf.p}${cf.u}`;
    const b = Math.max(w, Number(lsGet(pk)) || 0);
    lsSet(pk, b);
    playSquareBeep(880, 0.15, isMuted);

    el.innerHTML = `<div class="arc-mt"><div class="arc-rs"><div><span class="arc-k">wpm</span><b class="arc-v">${w}</b><span class="arc-k">acc</span><b class="arc-v">${a}%</b></div><canvas id="arc-ch" width="480" height="160"></canvas></div><div class="arc-sm"><span><i class="arc-k">test</i>${cf.m} ${cf.n} ${cf.l}</span><span><i class="arc-k">raw</i>${r}</span><span><i class="arc-k">chars</i>${ok}/${no}/${ex}/${ms}</span><span><i class="arc-k">consistency</i>${cn}%</span><span><i class="arc-k">time</i>${Math.round(
      sec
    )}s</span></div><p class="arc-mu">PERSONAL BEST ${b} WPM</p><button class="arc-btn" data-again type="button">NEXT TEST</button><span class="arc-mu">or press TAB</span></div>`;

    const ch = q<HTMLCanvasElement>('#arc-ch');
    if (ch) drawTypeChart(ch, smp);
    const ag = q<HTMLButtonElement>('[data-again]');
    if (ag) {
      ag.onclick = start;
      ag.focus();
    }
  };

  const tick = () => {
    const e = (Date.now() - t0) / 1e3;
    if (cf.m === 'time' && e >= cf.n) return fin();
    const lt = q('#arc-lt');
    const lw = q('#arc-lw');
    if (lt) lt.textContent = cf.m === 'time' ? String(Math.ceil(cf.n - e)) : `${wi}/${cf.n}`;
    if (lw) lw.textContent = String(calc().w);
    if (e >= smp.length + 1) {
      smp.push([calc(smp.length + 1).w, (tc - pc) * 12, e1]);
      pc = tc;
      e1 = 0;
    }
  };

  const start = () => {
    W = gen(cf.m === 'time' ? 80 : cf.n);
    ty = [];
    wi = 0;
    t0 = 0;
    done = false;
    ks = 0;
    kc = 0;
    tc = 0;
    cw = 0;
    pc = 0;
    e1 = 0;
    smp = [];
    window.clearInterval(iv);

    const optBtn = (c: 'p' | 'u' | 'm' | 'n' | 'l', k: string | number, t?: string) => {
      const active = c === 'm' || c === 'n' || c === 'l' ? cf[c] === k : Boolean(cf[c]);
      return `<button type="button" data-${c}="${k}"${active ? ' class="on"' : ''}>${t || k}</button>`;
    };

    el.innerHTML = `<div class="arc-mt" id="arc-mt"><div class="arc-cfg">${optBtn('p', 1, '@ punctuation')}${optBtn(
      'u',
      1,
      '# numbers'
    )}<i></i>${optBtn('m', 'time')}${optBtn('m', 'words')}<i></i>${(cf.m === 'time' ? [15, 30, 60, 120] : [10, 25, 50, 100])
      .map((n) => optBtn('n', n))
      .join('')}<i></i>${optBtn('l', 'js')}${optBtn('l', 'py')}</div><div class="arc-live"><span id="arc-lt">${
      cf.m === 'time' ? cf.n : `0/${cf.n}`
    }</span><span><b id="arc-lw">0</b> wpm</span></div><div id="arc-vw"><div id="arc-wd">${W.map(wh).join('')}<i id="arc-cr"></i></div><p id="arc-fc">Click here or press any key to focus</p></div><p class="arc-mu">TAB restart &nbsp; ESC exit</p></div>`;

    el.appendChild(inp);
    inp.value = '';
    window.requestAnimationFrame(car);
    inp.focus();
  };

  inp.oninput = () => {
    if (done) {
      inp.value = '';
      return;
    }
    const v = inp.value;
    const a = v.split(' ')[0];
    const sp = v.length > a.length;
    const prev = ty[wi] || '';
    if (!a && sp) {
      inp.value = '';
      return;
    }
    if (a && !t0) {
      t0 = Date.now();
      iv = window.setInterval(tick, 100);
      q('#arc-mt')?.classList.add('run');
    }
    for (let k = prev.length; k < a.length; k++) {
      ks++;
      tc++;
      if (a[k] === W[wi]?.[k]) kc++;
      else {
        e1++;
        playSquareBeep(140, 0.03, isMuted);
      }
    }
    ty[wi] = a;
    if (sp) {
      tc++;
      ks++;
      if (a === W[wi]) {
        kc++;
        cw += a.length + 1;
      } else {
        e1++;
      }
      wi++;
      rw(wi - 1);
      inp.value = '';
      if (cf.m === 'time' && wi > W.length - 25) {
        const s = W.length;
        const n = gen(40);
        W.push(...n);
        q('#arc-cr')?.insertAdjacentHTML('beforebegin', n.map((w, j) => wh(w, s + j)).join(''));
      }
      if (cf.m === 'words' && wi >= cf.n) return fin();
    } else {
      rw(wi);
      if (cf.m === 'words' && wi === cf.n - 1 && a.length >= W[wi].length) return fin();
    }
    car();
  };

  inp.onkeydown = (e) => {
    if (e.key === 'Backspace' && !inp.value && wi > 0 && !done && ty[wi - 1] !== W[wi - 1]) {
      e.preventDefault();
      wi--;
      inp.value = ty[wi] || '';
      rw(wi + 1);
      rw(wi);
      car();
    }
  };
  inp.onfocus = () => q('#arc-vw')?.classList.remove('bl');
  inp.onblur = () => {
    if (!done) q('#arc-vw')?.classList.add('bl');
  };

  const kd = (e: KeyboardEvent) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      start();
    } else if (e.key === 'Enter' && done) {
      start();
    } else if (!done && document.activeElement !== inp && e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
      inp.focus();
    }
  };
  document.addEventListener('keydown', kd);

  el.onclick = (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-p],[data-u],[data-m],[data-n],[data-l]');
    if (b) {
      const d = b.dataset;
      if ('p' in d) cf.p ^= 1;
      if ('u' in d) cf.u ^= 1;
      if (d.m === 'time' || d.m === 'words') {
        cf.m = d.m;
        cf.n = d.m === 'time' ? 30 : 25;
      }
      if (d.n) cf.n = Number(d.n);
      if (d.l === 'js' || d.l === 'py') cf.l = d.l;
      lsSet('mt', JSON.stringify(cf));
      start();
    } else {
      inp.focus();
    }
  };

  start();
  return () => {
    document.removeEventListener('keydown', kd);
    window.clearInterval(iv);
    el.onclick = null;
  };
}

/* ---------- 5. SNAKE ---------- */
function mountSnake(el: HTMLElement, isMuted: () => boolean): () => void {
  const N = 20;
  const C = 16;
  const cv = document.createElement('canvas');
  cv.width = cv.height = N * C;
  cv.className = 'arc-cv';
  cv.tabIndex = 0;

  el.innerHTML = '<div class="arc-row"><span data-sc>SCORE 0</span><span data-hs></span></div>';
  el.appendChild(cv);
  el.insertAdjacentHTML(
    'beforeend',
    '<p class="arc-mu" style="text-align:center">Arrows or WASD · Swipe on touch · SPACE to start</p><div class="arc-pad"><button class="arc-btn" type="button" data-d="0,-1">^</button><button class="arc-btn" type="button" data-d="-1,0">&lt;</button><button class="arc-btn" type="button" data-d="0,1">v</button><button class="arc-btn" type="button" data-d="1,0">&gt;</button></div>'
  );

  const g = cv.getContext('2d')!;
  let sn: Array<{ x: number; y: number }> = [];
  let dir = { x: 1, y: 0 };
  let nd = { x: 1, y: 0 };
  let ap = { x: 12, y: 10 };
  let sc = 0;
  let iv = 0;
  let st: 'idle' | 'play' | 'over' = 'idle';
  let best = Number(lsGet('snake')) || 0;

  const hs = () => {
    const h = el.querySelector('[data-hs]');
    if (h) h.textContent = `BEST ${best}`;
  };
  const food = () => {
    do {
      ap = { x: (Math.random() * N) | 0, y: (Math.random() * N) | 0 };
    } while (sn.some((p) => p.x === ap.x && p.y === ap.y));
  };
  const cell = (x: number, y: number, c: string) => {
    g.fillStyle = c;
    g.fillRect(x * C + 1, y * C + 1, C - 2, C - 2);
  };
  const draw = (msg?: string) => {
    g.fillStyle = '#1a1c2c';
    g.fillRect(0, 0, N * C, N * C);
    g.fillStyle = '#202338';
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        if ((x + y) % 2 === 0) g.fillRect(x * C, y * C, C, C);
      }
    }
    cell(ap.x, ap.y, '#b13e53');
    g.fillStyle = '#ef7d57';
    g.fillRect(ap.x * C + 4, ap.y * C + 3, 3, 3);
    sn.forEach((p, i) => cell(p.x, p.y, i ? '#38b764' : '#a7f070'));
    if (msg) {
      g.fillStyle = '#1a1c2c';
      g.fillRect(0, (N * C) / 2 - 24, N * C, 48);
      g.fillStyle = '#ffcd75';
      g.font = '12px var(--font-press-start), monospace';
      g.textAlign = 'center';
      g.fillText(msg, (N * C) / 2, (N * C) / 2 + 4);
    }
  };
  const reset = () => {
    sn = [
      { x: 10, y: 10 },
      { x: 9, y: 10 },
      { x: 8, y: 10 },
    ];
    dir = nd = { x: 1, y: 0 };
    sc = 0;
    food();
    const sEl = el.querySelector('[data-sc]');
    if (sEl) sEl.textContent = 'SCORE 0';
    hs();
    draw('PRESS SPACE');
  };
  const run = () => {
    window.clearInterval(iv);
    iv = window.setInterval(step, Math.max(60, 130 - sc * 4));
  };
  const over = () => {
    window.clearInterval(iv);
    st = 'over';
    playSquareBeep(120, 0.35, isMuted);
    if (sc > best) {
      best = sc;
      lsSet('snake', best);
    }
    hs();
    draw('GAME OVER');
  };
  const step = () => {
    dir = nd;
    const h = { x: sn[0].x + dir.x, y: sn[0].y + dir.y };
    if (h.x < 0 || h.y < 0 || h.x >= N || h.y >= N || sn.some((p) => p.x === h.x && p.y === h.y)) return over();
    sn.unshift(h);
    if (h.x === ap.x && h.y === ap.y) {
      sc++;
      const sEl = el.querySelector('[data-sc]');
      if (sEl) sEl.textContent = `SCORE ${sc}`;
      playSquareBeep(880, 0.06, isMuted);
      food();
      run();
    } else {
      sn.pop();
    }
    draw();
  };
  const go = () => {
    if (st === 'play') return;
    reset();
    st = 'play';
    run();
    draw();
  };
  const turn = (x: number, y: number) => {
    if (x === -dir.x && y === -dir.y) return;
    nd = { x, y };
  };
  const kd = (e: KeyboardEvent) => {
    const map: Record<string, [number, number]> = {
      ArrowUp: [0, -1],
      w: [0, -1],
      W: [0, -1],
      ArrowDown: [0, 1],
      s: [0, 1],
      S: [0, 1],
      ArrowLeft: [-1, 0],
      a: [-1, 0],
      A: [-1, 0],
      ArrowRight: [1, 0],
      d: [1, 0],
      D: [1, 0],
    };
    const m = map[e.key];
    if (m) {
      e.preventDefault();
      if (st === 'play') turn(m[0], m[1]);
      else go();
    } else if (e.key === ' ') {
      e.preventDefault();
      go();
    }
  };
  document.addEventListener('keydown', kd);
  el.querySelectorAll<HTMLButtonElement>('[data-d]').forEach((b) => {
    b.onclick = () => {
      const [x, y] = (b.dataset.d || '0,0').split(',').map(Number);
      if (st === 'play') turn(x, y);
      else go();
    };
  });

  let tx = 0;
  let ty = 0;
  cv.addEventListener(
    'touchstart',
    (e) => {
      tx = e.touches[0].clientX;
      ty = e.touches[0].clientY;
      e.preventDefault();
    },
    { passive: false }
  );
  cv.addEventListener('touchend', (e) => {
    const t = e.changedTouches[0];
    const dx = t.clientX - tx;
    const dy = t.clientY - ty;
    if (Math.abs(dx) + Math.abs(dy) < 20) {
      go();
      return;
    }
    if (st === 'play') {
      if (Math.abs(dx) > Math.abs(dy)) turn(dx > 0 ? 1 : -1, 0);
      else turn(0, dy > 0 ? 1 : -1);
    }
  });

  reset();
  cv.focus();
  return () => {
    document.removeEventListener('keydown', kd);
    window.clearInterval(iv);
  };
}

/* ---------- 6. BUG HUNT ---------- */
const BH: Array<[string[], number, string]> = [
  [['function sum(a) {', '  let t = 0;', '  for (let i = 0; i <= a.length; i++) t += a[i];', '  return t;', '}'], 2, '<= reads one slot past the end. Use <.'],
  [['const user = { name: "Ada" };', 'user = { name: "Bob" };', 'console.log(user.name);'], 1, 'A const binding cannot be reassigned.'],
  [['let n = 5;', 'if (n = 10) {', '  console.log("ten");', '}'], 1, '= assigns. Compare with ===.'],
  [['async function load() {', '  const r = fetch("/api");', '  return r.json();', '}'], 1, 'fetch returns a Promise. Add await.'],
  [['const a = [1, 2, 3];', 'const b = a;', 'b.push(4);', 'console.log(a.length); // want 3'], 1, 'b shares the same array. Copy it with [...a].'],
  [['let i = 0;', 'while (i < 3) {', '  console.log(i);', '}'], 2, 'i never changes, so this loops forever. Add i++.'],
  [['const nums = [10, 9, 1];', 'nums.sort();', 'console.log(nums); // want 1,9,10'], 1, 'sort() compares as strings. Pass (a, b) => a - b.'],
];

function mountBugHunt(el: HTMLElement, isMuted: () => boolean): () => void {
  let R = [...BH].sort(() => Math.random() - 0.5).slice(0, 5);
  let i = 0;
  let s = 0;

  const show = () => {
    if (i >= R.length) {
      el.innerHTML = `<p class="arc-big">SQUASHED ${s}/${R.length}</p><p class="arc-q">${
        s >= 4 ? 'Clean commits only.' : 'Read it line by line next time.'
      }</p><button class="arc-btn" data-again type="button">PLAY AGAIN</button>`;
      el.querySelector<HTMLButtonElement>('[data-again]')!.onclick = () => {
        R = [...BH].sort(() => Math.random() - 0.5).slice(0, 5);
        i = 0;
        s = 0;
        show();
      };
      return;
    }

    const [L, b, w] = R[i];
    let lk = false;
    el.innerHTML = `<p class="arc-mu">ROUND ${i + 1}/${R.length} &nbsp; SCORE ${s}</p><p class="arc-q">Click the line with the bug.</p><div class="arc-code">${L.map(
      (t) => `<button class="arc-ln" type="button">${esc(t) || ' '}</button>`
    ).join('')}</div><p data-fb class="arc-fb"></p><div data-nx></div>`;

    const B = el.querySelectorAll<HTMLButtonElement>('.arc-ln');
    const fb = el.querySelector<HTMLParagraphElement>('[data-fb]')!;
    const nx = el.querySelector<HTMLDivElement>('[data-nx]')!;
    B.forEach((x, k) => {
      x.onclick = () => {
        if (lk) return;
        lk = true;
        x.classList.add(k === b ? 'ok' : 'no');
        B[b]?.classList.add('ok');
        fb.textContent = w;
        fb.className = 'arc-fb ' + (k === b ? 'ok' : 'no');
        if (k === b) {
          s++;
          playSquareBeep(660, 0.08, isMuted);
        } else {
          playSquareBeep(160, 0.2, isMuted);
        }
        nx.innerHTML = '<button class="arc-btn" data-go type="button">NEXT</button>';
        const goBtn = nx.querySelector<HTMLButtonElement>('[data-go]')!;
        goBtn.onclick = () => {
          i++;
          show();
        };
        goBtn.focus();
      };
    });
  };

  show();
  return () => {};
}

/* ---------- 7. KEY RAIN ---------- */
const KW =
  'let const var if else for while try async await class new map null true this push pop fetch JSON npm git div css api bug void enum type Set Map === => && ||'.split(
    ' '
  );

function mountKeyRain(el: HTMLElement, isMuted: () => boolean): () => void {
  const W = 480;
  const H = 360;
  const cv = document.createElement('canvas');
  const inp = document.createElement('input');
  cv.width = W;
  cv.height = H;
  cv.className = 'arc-cv w';
  inp.className = 'arc-in';
  inp.placeholder = 'type the falling word';
  inp.setAttribute('autocomplete', 'off');
  inp.setAttribute('autocapitalize', 'off');
  inp.setAttribute('aria-label', 'Type the falling word');
  inp.spellcheck = false;

  el.innerHTML = '<div class="arc-row"><span data-sc>SCORE 0</span><span data-lv>LIVES 3</span><span data-hs></span></div>';
  el.append(cv, inp);

  const g = cv.getContext('2d')!;
  let ws: Array<{ t: string; x: number; y: number; v: number }> = [];
  let sc = 0;
  let lv = 3;
  let sp = 0;
  let st: 0 | 1 | 2 = 0;
  let last = performance.now();
  let raf = 0;
  let best = Number(lsGet('rain')) || 0;

  const hud = () => {
    const scE = el.querySelector('[data-sc]');
    const lvE = el.querySelector('[data-lv]');
    const hsE = el.querySelector('[data-hs]');
    if (scE) scE.textContent = `SCORE ${sc}`;
    if (lvE) lvE.textContent = `LIVES ${lv}`;
    if (hsE) hsE.textContent = `BEST ${best}`;
  };

  const go = () => {
    ws = [];
    sc = 0;
    lv = 3;
    sp = 0;
    st = 1;
    inp.value = '';
    hud();
    inp.focus();
  };

  const loop = (n: number) => {
    raf = window.requestAnimationFrame(loop);
    const dt = Math.min(0.05, (n - last) / 1e3);
    last = n;
    if (st === 1) {
      sp -= dt;
      if (sp <= 0) {
        sp = Math.max(0.6, 1.6 - sc * 0.03);
        ws.push({
          t: KW[(Math.random() * KW.length) | 0],
          x: 12 + Math.random() * (W - 110),
          y: -8,
          v: 26 + Math.min(70, sc * 1.8),
        });
      }
      ws.forEach((w) => (w.y += w.v * dt));
      const n0 = ws.length;
      ws = ws.filter((w) => w.y < H - 6);
      if (ws.length < n0) {
        lv -= n0 - ws.length;
        playSquareBeep(120, 0.2, isMuted);
        if (lv <= 0) {
          lv = 0;
          st = 2;
          if (sc > best) {
            best = sc;
            lsSet('rain', best);
          }
        }
        hud();
      }
    }

    g.fillStyle = '#10122a';
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#1d2147';
    for (let x = 0; x < W; x += 24) {
      for (let y = 0; y < H; y += 24) g.fillRect(x, y, 2, 2);
    }
    g.fillStyle = '#b13e53';
    g.fillRect(0, H - 6, W, 6);
    g.font = '12px var(--font-press-start), monospace';
    g.textAlign = 'left';
    const v = inp.value;
    ws.forEach((w) => {
      g.fillStyle = '#f4f4f4';
      g.fillText(w.t, w.x, w.y);
      if (v && w.t.startsWith(v)) {
        g.fillStyle = '#ffcd75';
        g.fillText(v, w.x, w.y);
      }
    });
    if (st !== 1) {
      g.fillStyle = '#10122acc';
      g.fillRect(0, H / 2 - 34, W, 68);
      g.fillStyle = '#ffcd75';
      g.textAlign = 'center';
      g.fillText(st ? `GAME OVER  ${sc}` : 'TYPE TO START', W / 2, H / 2 - 2);
      g.fillStyle = '#94b0c2';
      g.font = '9px var(--font-press-start), monospace';
      g.fillText('click or press ENTER', W / 2, H / 2 + 22);
    }
  };

  inp.oninput = () => {
    if (st === 0) {
      const c = inp.value;
      go();
      inp.value = c;
    }
    if (st !== 1) {
      inp.value = '';
      return;
    }
    const k = ws.findIndex((w) => w.t === inp.value);
    if (k >= 0) {
      ws.splice(k, 1);
      sc++;
      playSquareBeep(880, 0.05, isMuted);
      inp.value = '';
      hud();
    }
  };
  inp.onkeydown = (e) => {
    if (e.key === 'Enter' && st !== 1) go();
  };
  cv.onclick = () => {
    if (st !== 1) go();
  };

  hud();
  raf = window.requestAnimationFrame(loop);
  inp.focus();
  return () => window.cancelAnimationFrame(raf);
}

/* ---------- 8. BINARY BLITZ ---------- */
function mountBinary(el: HTMLElement, isMuted: () => boolean): () => void {
  const P = [128, 64, 32, 16, 8, 4, 2, 1];
  let n = 0;
  let v = 0;
  let s = 0;
  let t = 45;
  let iv = 0;
  let best = Number(lsGet('bin')) || 0;

  const paint = () => {
    el.querySelectorAll<HTMLButtonElement>('.arc-bit').forEach((b) => {
      const p = Number(b.dataset.p);
      const o = Boolean(v & p);
      b.classList.toggle('up', o);
      if (b.firstChild) b.firstChild.textContent = o ? '1' : '0';
    });
    const nw = el.querySelector('[data-nw]');
    const tg = el.querySelector('[data-tg]');
    if (nw) nw.textContent = `NOW ${v}`;
    if (tg) tg.textContent = String(n);
  };

  const next = () => {
    n = (1 + Math.random() * 254) | 0;
    v = 0;
    paint();
  };

  const start = () => {
    s = 0;
    t = 45;
    window.clearInterval(iv);
    el.innerHTML = `<div class="arc-row"><span data-sc>SCORE 0</span><span data-tm>TIME 45</span><span data-nw></span></div><p class="arc-mu">Flip bits until they add up to the target decimal number.</p><p class="arc-big" data-tg></p><div class="arc-bits">${P.map(
      (p) => `<button class="arc-bit" type="button" data-p="${p}">0<small>${p}</small></button>`
    ).join('')}</div><div data-msg></div>`;

    el.querySelectorAll<HTMLButtonElement>('.arc-bit').forEach((b) => {
      b.onclick = () => {
        if (t <= 0) return;
        v ^= Number(b.dataset.p);
        playSquareBeep(400 + v, 0.03, isMuted);
        paint();
        if (v === n) {
          s++;
          const scEl = el.querySelector('[data-sc]');
          if (scEl) scEl.textContent = `SCORE ${s}`;
          playSquareBeep(880, 0.1, isMuted);
          window.setTimeout(() => {
            if (t > 0) next();
          }, 140);
        }
      };
    });

    next();
    iv = window.setInterval(() => {
      --t;
      const tmEl = el.querySelector('[data-tm]');
      if (tmEl) tmEl.textContent = `TIME ${t}`;
      if (t <= 0) {
        window.clearInterval(iv);
        if (s > best) {
          best = s;
          lsSet('bin', s);
        }
        const msg = el.querySelector('[data-msg]');
        if (msg) {
          msg.innerHTML = `<p class="arc-big">${s} DECODED</p><p class="arc-mu">BEST ${best}</p><button class="arc-btn" data-again type="button">PLAY AGAIN</button>`;
          msg.querySelector<HTMLButtonElement>('[data-again]')!.onclick = start;
        }
      }
    }, 1000);
  };

  start();
  return () => window.clearInterval(iv);
}

export function mountArcadeGame(
  gameId: ArcadeGameId,
  container: HTMLElement,
  isMuted: () => boolean
): () => void {
  container.innerHTML = '';
  switch (gameId) {
    case 'quiz':
      return mountQuiz(container, isMuted);
    case 'memory':
      return mountMemory(container, isMuted);
    case 'puzzle':
      return mountPuzzle(container, isMuted);
    case 'typing':
      return mountTyping(container, isMuted);
    case 'snake':
      return mountSnake(container, isMuted);
    case 'bug':
      return mountBugHunt(container, isMuted);
    case 'rain':
      return mountKeyRain(container, isMuted);
    case 'bin':
      return mountBinary(container, isMuted);
  }
}
