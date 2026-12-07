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

/* ---------- 9. BRICK DROP (TETROMINO STACK) ---------- */
const TETROMINOES: Array<{ shape: number[][]; color: string }> = [
  { shape: [[1, 1, 1, 1]], color: '#73eff7' },
  { shape: [[1, 1], [1, 1]], color: '#ffcd75' },
  { shape: [[0, 1, 0], [1, 1, 1]], color: '#b55fd6' },
  { shape: [[1, 0, 0], [1, 1, 1]], color: '#41a6f6' },
  { shape: [[0, 0, 1], [1, 1, 1]], color: '#ff9f43' },
  { shape: [[0, 1, 1], [1, 1, 0]], color: '#38b764' },
  { shape: [[1, 1, 0], [0, 1, 1]], color: '#ef7d57' },
];

function mountBricks(el: HTMLElement, isMuted: () => boolean): () => void {
  const COLS = 10;
  const ROWS = 18;
  const CELL = 16;
  let best = Number(lsGet('bricks')) || 0;
  let board: (string | null)[][] = [];
  let score = 0;
  let lines = 0;
  let dropMs = 520;
  let over = false;
  let iv = 0;
  let px = 3;
  let py = 0;
  let cur = TETROMINOES[0];
  let shape: number[][] = [];
  let nextIdx = 0;

  el.innerHTML = `<div class="arc-row"><span data-sc>SCORE 0</span><span data-ln>LINES 0</span><span>BEST ${best}</span></div><canvas class="arc-cv" style="max-width:200px" width="${COLS * CELL}" height="${ROWS * CELL}"></canvas><div class="arc-pad"><button class="arc-btn" data-m="L" type="button">◀</button><button class="arc-btn" data-m="R" type="button">▶</button><button class="arc-btn" data-m="ROT" type="button">⟳</button><button class="arc-btn" data-m="DROP" type="button">▼</button></div><div data-msg></div>`;

  const cv = el.querySelector('canvas')!;
  const ctx = cv.getContext('2d')!;

  const spawn = () => {
    cur = TETROMINOES[nextIdx];
    nextIdx = (Math.random() * TETROMINOES.length) | 0;
    shape = cur.shape.map((r) => [...r]);
    px = Math.floor((COLS - shape[0].length) / 2);
    py = 0;
    if (collides(px, py, shape)) {
      endGame();
    }
  };

  const collides = (nx: number, ny: number, mat: number[][]): boolean => {
    for (let y = 0; y < mat.length; y++) {
      for (let x = 0; x < mat[y].length; x++) {
        if (!mat[y][x]) continue;
        const bx = nx + x;
        const by = ny + y;
        if (bx < 0 || bx >= COLS || by >= ROWS) return true;
        if (by >= 0 && board[by][bx]) return true;
      }
    }
    return false;
  };

  const rotateMat = (mat: number[][]): number[][] => {
    const h = mat.length;
    const w = mat[0].length;
    const res: number[][] = Array.from({ length: w }, () => Array(h).fill(0));
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        res[x][h - 1 - y] = mat[y][x];
      }
    }
    return res;
  };

  const mergePiece = () => {
    for (let y = 0; y < shape.length; y++) {
      for (let x = 0; x < shape[y].length; x++) {
        if (shape[y][x] && py + y >= 0) {
          board[py + y][px + x] = cur.color;
        }
      }
    }
    let cleared = 0;
    for (let y = ROWS - 1; y >= 0; y--) {
      if (board[y].every(Boolean)) {
        board.splice(y, 1);
        board.unshift(Array(COLS).fill(null));
        cleared++;
        y++;
      }
    }
    if (cleared > 0) {
      lines += cleared;
      score += cleared * cleared * 100;
      playSquareBeep(740 + cleared * 90, 0.08, isMuted);
      const lnEl = el.querySelector('[data-ln]');
      const scEl = el.querySelector('[data-sc]');
      if (lnEl) lnEl.textContent = `LINES ${lines}`;
      if (scEl) scEl.textContent = `SCORE ${score}`;
      dropMs = Math.max(160, 520 - Math.floor(lines / 3) * 35);
      resetTimer();
    } else {
      playSquareBeep(280, 0.03, isMuted);
    }
    spawn();
  };

  const draw = () => {
    ctx.fillStyle = '#090b16';
    ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.strokeStyle = '#181c36';
    for (let x = 1; x < COLS; x++) {
      ctx.beginPath();
      ctx.moveTo(x * CELL, 0);
      ctx.lineTo(x * CELL, cv.height);
      ctx.stroke();
    }
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const col = board[y][x];
        if (col) {
          ctx.fillStyle = col;
          ctx.fillRect(x * CELL + 1, y * CELL + 1, CELL - 2, CELL - 2);
        }
      }
    }
    if (!over) {
      ctx.fillStyle = cur.color;
      for (let y = 0; y < shape.length; y++) {
        for (let x = 0; x < shape[y].length; x++) {
          if (shape[y][x] && py + y >= 0) {
            ctx.fillRect((px + x) * CELL + 1, (py + y) * CELL + 1, CELL - 2, CELL - 2);
          }
        }
      }
    }
  };

  const stepDown = () => {
    if (over) return;
    if (!collides(px, py + 1, shape)) {
      py++;
    } else {
      mergePiece();
    }
    draw();
  };

  const resetTimer = () => {
    window.clearInterval(iv);
    if (!over) iv = window.setInterval(stepDown, dropMs);
  };

  const endGame = () => {
    over = true;
    window.clearInterval(iv);
    playSquareBeep(140, 0.16, isMuted);
    if (score > best) {
      best = score;
      lsSet('bricks', best);
    }
    const msg = el.querySelector('[data-msg]');
    if (msg) {
      msg.innerHTML = `<p class="arc-big">GAME OVER · ${score}</p><button class="arc-btn" data-again type="button">PLAY AGAIN</button>`;
      msg.querySelector<HTMLButtonElement>('[data-again]')!.onclick = start;
    }
  };

  const act = (kind: string) => {
    if (over) return;
    if (kind === 'L' && !collides(px - 1, py, shape)) px--;
    else if (kind === 'R' && !collides(px + 1, py, shape)) px++;
    else if (kind === 'ROT') {
      const r = rotateMat(shape);
      if (!collides(px, py, r)) shape = r;
    } else if (kind === 'DROP') {
      while (!collides(px, py + 1, shape)) py++;
      mergePiece();
    } else if (kind === 'D') {
      stepDown();
    }
    draw();
  };

  const onKey = (e: KeyboardEvent) => {
    const map: Record<string, string> = {
      ArrowLeft: 'L',
      KeyA: 'L',
      ArrowRight: 'R',
      KeyD: 'R',
      ArrowUp: 'ROT',
      KeyW: 'ROT',
      ArrowDown: 'D',
      KeyS: 'D',
      Space: 'DROP',
    };
    const k = map[e.code];
    if (!k) return;
    e.preventDefault();
    act(k);
  };

  const start = () => {
    board = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
    score = 0;
    lines = 0;
    dropMs = 520;
    over = false;
    nextIdx = (Math.random() * TETROMINOES.length) | 0;
    const msg = el.querySelector('[data-msg]');
    const scEl = el.querySelector('[data-sc]');
    const lnEl = el.querySelector('[data-ln]');
    if (msg) msg.innerHTML = '';
    if (scEl) scEl.textContent = 'SCORE 0';
    if (lnEl) lnEl.textContent = 'LINES 0';
    spawn();
    draw();
    resetTimer();
  };

  el.querySelectorAll<HTMLButtonElement>('[data-m]').forEach((b) => {
    b.onclick = () => act(b.dataset.m!);
  });
  window.addEventListener('keydown', onKey);
  start();

  return () => {
    window.clearInterval(iv);
    window.removeEventListener('keydown', onKey);
  };
}

/* ---------- 10. BREAKOUT ---------- */
function mountBreakout(el: HTMLElement, isMuted: () => boolean): () => void {
  const W = 360;
  const H = 290;
  let best = Number(lsGet('break')) || 0;
  let score = 0;
  let lives = 3;
  let raf = 0;
  let over = false;
  let padX = W / 2 - 36;
  const padW = 72;
  const padH = 10;
  let bx = W / 2;
  let by = H - 40;
  let vx = 2.6;
  let vy = -3.1;
  let keys = { l: false, r: false };
  const COLS = 8;
  const ROWS = 5;
  const ROW_COLORS = ['#ff6b81', '#ff9f43', '#ffcd75', '#38b764', '#41a6f6'];
  let bricks: Array<{ x: number; y: number; w: number; h: number; c: string; alive: boolean }> = [];

  el.innerHTML = `<div class="arc-row"><span data-sc>SCORE 0</span><span data-lv>LIVES 3</span><span>BEST ${best}</span></div><canvas class="arc-cv" width="${W}" height="${H}"></canvas><p class="arc-mu">Move cursor/touch inside CRT or use Left / Right arrows.</p><div data-msg></div>`;

  const cv = el.querySelector('canvas')!;
  const ctx = cv.getContext('2d')!;

  const buildBricks = () => {
    bricks = [];
    const gap = 4;
    const bw = Math.floor((W - gap * (COLS + 1)) / COLS);
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        bricks.push({
          x: gap + c * (bw + gap),
          y: 26 + r * 18,
          w: bw,
          h: 12,
          c: ROW_COLORS[r % ROW_COLORS.length],
          alive: true,
        });
      }
    }
  };

  const resetBall = () => {
    bx = W / 2;
    by = H - 44;
    vx = (Math.random() > 0.5 ? 1 : -1) * (2.5 + Math.random() * 0.7);
    vy = -3.1;
  };

  const endGame = () => {
    over = true;
    window.cancelAnimationFrame(raf);
    if (score > best) {
      best = score;
      lsSet('break', best);
    }
    const msg = el.querySelector('[data-msg]');
    if (msg) {
      msg.innerHTML = `<p class="arc-big">GAME OVER · ${score}</p><button class="arc-btn" data-again type="button">PLAY AGAIN</button>`;
      msg.querySelector<HTMLButtonElement>('[data-again]')!.onclick = start;
    }
  };

  const tick = () => {
    if (over) return;
    if (keys.l) padX -= 5.5;
    if (keys.r) padX += 5.5;
    padX = Math.max(4, Math.min(W - padW - 4, padX));

    bx += vx;
    by += vy;
    if (bx <= 5 || bx >= W - 5) {
      vx *= -1;
      bx = Math.max(5, Math.min(W - 5, bx));
      playSquareBeep(360, 0.02, isMuted);
    }
    if (by <= 5) {
      vy *= -1;
      by = 5;
      playSquareBeep(420, 0.02, isMuted);
    }

    if (by + 5 >= H - 22 && by - 5 <= H - 12 && bx >= padX && bx <= padX + padW && vy > 0) {
      const hitOffset = (bx - (padX + padW / 2)) / (padW / 2);
      vx = hitOffset * 3.8;
      vy = -Math.abs(vy);
      playSquareBeep(540, 0.04, isMuted);
    }

    let remaining = 0;
    for (const br of bricks) {
      if (!br.alive) continue;
      remaining++;
      if (bx + 4 >= br.x && bx - 4 <= br.x + br.w && by + 4 >= br.y && by - 4 <= br.y + br.h) {
        br.alive = false;
        vy *= -1;
        score += 20;
        const scEl = el.querySelector('[data-sc]');
        if (scEl) scEl.textContent = `SCORE ${score}`;
        playSquareBeep(780, 0.04, isMuted);
        remaining--;
        break;
      }
    }

    if (remaining === 0) {
      score += 100;
      const scEl = el.querySelector('[data-sc]');
      if (scEl) scEl.textContent = `SCORE ${score}`;
      buildBricks();
      resetBall();
    }

    if (by > H + 8) {
      lives--;
      const lvEl = el.querySelector('[data-lv]');
      if (lvEl) lvEl.textContent = `LIVES ${lives}`;
      playSquareBeep(160, 0.12, isMuted);
      if (lives <= 0) {
        endGame();
        return;
      }
      resetBall();
    }

    ctx.fillStyle = '#090b16';
    ctx.fillRect(0, 0, W, H);
    for (const br of bricks) {
      if (!br.alive) continue;
      ctx.fillStyle = br.c;
      ctx.fillRect(br.x, br.y, br.w, br.h);
    }
    ctx.fillStyle = '#73eff7';
    ctx.fillRect(padX, H - 20, padW, padH);
    ctx.fillStyle = '#ffcd75';
    ctx.fillRect(bx - 4, by - 4, 8, 8);

    raf = window.requestAnimationFrame(tick);
  };

  const onMove = (e: PointerEvent) => {
    const r = cv.getBoundingClientRect();
    if (!r.width) return;
    const rel = ((e.clientX - r.left) / r.width) * W;
    padX = Math.max(4, Math.min(W - padW - 4, rel - padW / 2));
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.l = true;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.r = true;
  };
  const onKeyUp = (e: KeyboardEvent) => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.l = false;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.r = false;
  };

  const start = () => {
    window.cancelAnimationFrame(raf);
    score = 0;
    lives = 3;
    over = false;
    keys = { l: false, r: false };
    const scEl = el.querySelector('[data-sc]');
    const lvEl = el.querySelector('[data-lv]');
    const msg = el.querySelector('[data-msg]');
    if (scEl) scEl.textContent = 'SCORE 0';
    if (lvEl) lvEl.textContent = 'LIVES 3';
    if (msg) msg.innerHTML = '';
    buildBricks();
    resetBall();
    raf = window.requestAnimationFrame(tick);
  };

  cv.addEventListener('pointermove', onMove);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  start();

  return () => {
    window.cancelAnimationFrame(raf);
    cv.removeEventListener('pointermove', onMove);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
  };
}

/* ---------- 11. BUG BLASTER (SPACE INVADERS) ---------- */
function mountInvaders(el: HTMLElement, isMuted: () => boolean): () => void {
  const W = 360;
  const H = 290;
  let best = Number(lsGet('invaders')) || 0;
  let score = 0;
  let wave = 1;
  let px = W / 2 - 14;
  let raf = 0;
  let over = false;
  let dir = 1;
  let fireCd = 0;
  const keys = { l: false, r: false, fire: false };
  let bullets: Array<{ x: number; y: number }> = [];
  let bugs: Array<{ x: number; y: number; alive: boolean; row: number }> = [];

  el.innerHTML = `<div class="arc-row"><span data-sc>SCORE 0</span><span data-wv>WAVE 1</span><span>BEST ${best}</span></div><canvas class="arc-cv" width="${W}" height="${H}"></canvas><div class="arc-pad"><button class="arc-btn" data-i="L" type="button">◀</button><button class="arc-btn" data-i="FIRE" type="button">FIRE</button><button class="arc-btn" data-i="R" type="button">▶</button></div><div data-msg></div>`;

  const cv = el.querySelector('canvas')!;
  const ctx = cv.getContext('2d')!;

  const spawnWave = () => {
    bugs = [];
    bullets = [];
    dir = 1;
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 8; c++) {
        bugs.push({ x: 34 + c * 36, y: 28 + r * 26, alive: true, row: r });
      }
    }
  };

  const endGame = () => {
    over = true;
    window.cancelAnimationFrame(raf);
    playSquareBeep(140, 0.16, isMuted);
    if (score > best) {
      best = score;
      lsSet('invaders', best);
    }
    const msg = el.querySelector('[data-msg]');
    if (msg) {
      msg.innerHTML = `<p class="arc-big">INVADED · ${score}</p><button class="arc-btn" data-again type="button">PLAY AGAIN</button>`;
      msg.querySelector<HTMLButtonElement>('[data-again]')!.onclick = start;
    }
  };

  const shoot = () => {
    if (over || fireCd > 0) return;
    bullets.push({ x: px + 13, y: H - 30 });
    fireCd = 14;
    playSquareBeep(620, 0.04, isMuted);
  };

  const tick = () => {
    if (over) return;
    if (keys.l) px = Math.max(8, px - 4.2);
    if (keys.r) px = Math.min(W - 36, px + 4.2);
    if (keys.fire) shoot();
    if (fireCd > 0) fireCd--;

    const stepX = (0.75 + wave * 0.25) * dir;
    let hitEdge = false;
    let aliveCount = 0;
    for (const bg of bugs) {
      if (!bg.alive) continue;
      aliveCount++;
      bg.x += stepX;
      if (bg.x <= 12 || bg.x >= W - 30) hitEdge = true;
    }
    if (hitEdge) {
      dir *= -1;
      for (const bg of bugs) {
        if (!bg.alive) continue;
        bg.y += 12;
        if (bg.y >= H - 40) {
          endGame();
          return;
        }
      }
    }

    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i];
      b.y -= 6.5;
      if (b.y < 0) {
        bullets.splice(i, 1);
        continue;
      }
      for (const bg of bugs) {
        if (!bg.alive) continue;
        if (b.x >= bg.x && b.x <= bg.x + 20 && b.y >= bg.y && b.y <= bg.y + 14) {
          bg.alive = false;
          bullets.splice(i, 1);
          score += 25;
          const scEl = el.querySelector('[data-sc]');
          if (scEl) scEl.textContent = `SCORE ${score}`;
          playSquareBeep(880, 0.05, isMuted);
          aliveCount--;
          break;
        }
      }
    }

    if (aliveCount === 0) {
      wave++;
      const wvEl = el.querySelector('[data-wv]');
      if (wvEl) wvEl.textContent = `WAVE ${wave}`;
      spawnWave();
    }

    ctx.fillStyle = '#090b16';
    ctx.fillRect(0, 0, W, H);

    // Blaster ship
    ctx.fillStyle = '#73eff7';
    ctx.fillRect(px, H - 22, 28, 10);
    ctx.fillRect(px + 10, H - 28, 8, 6);

    // Bullets
    ctx.fillStyle = '#ffcd75';
    for (const b of bullets) ctx.fillRect(b.x, b.y, 3, 9);

    // Alien bugs
    const bugColors = ['#ff6b81', '#ff9f43', '#a7f070', '#54a0ff'];
    for (const bg of bugs) {
      if (!bg.alive) continue;
      ctx.fillStyle = bugColors[bg.row % bugColors.length];
      ctx.fillRect(bg.x, bg.y, 20, 12);
      ctx.fillStyle = '#090b16';
      ctx.fillRect(bg.x + 4, bg.y + 4, 3, 3);
      ctx.fillRect(bg.x + 13, bg.y + 4, 3, 3);
    }

    raf = window.requestAnimationFrame(tick);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.l = true;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.r = true;
    if (e.code === 'Space' || e.code === 'ArrowUp') {
      e.preventDefault();
      keys.fire = true;
    }
  };
  const onKeyUp = (e: KeyboardEvent) => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.l = false;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.r = false;
    if (e.code === 'Space' || e.code === 'ArrowUp') keys.fire = false;
  };

  const start = () => {
    window.cancelAnimationFrame(raf);
    score = 0;
    wave = 1;
    over = false;
    px = W / 2 - 14;
    const scEl = el.querySelector('[data-sc]');
    const wvEl = el.querySelector('[data-wv]');
    const msg = el.querySelector('[data-msg]');
    if (scEl) scEl.textContent = 'SCORE 0';
    if (wvEl) wvEl.textContent = 'WAVE 1';
    if (msg) msg.innerHTML = '';
    spawnWave();
    raf = window.requestAnimationFrame(tick);
  };

  el.querySelectorAll<HTMLButtonElement>('[data-i]').forEach((b) => {
    b.onclick = () => {
      if (b.dataset.i === 'L') px = Math.max(8, px - 18);
      if (b.dataset.i === 'R') px = Math.min(W - 36, px + 18);
      if (b.dataset.i === 'FIRE') shoot();
    };
  });
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  start();

  return () => {
    window.cancelAnimationFrame(raf);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
  };
}

/* ---------- 12. 2048 MERGE ---------- */
function mount2048(el: HTMLElement, isMuted: () => boolean): () => void {
  let best = Number(lsGet('2048')) || 0;
  let grid: number[][] = [];
  let score = 0;
  let over = false;

  const TILE_STYLE: Record<number, { bg: string; fg: string }> = {
    0: { bg: '#161a32', fg: 'transparent' },
    2: { bg: '#2c3663', fg: '#f4f4f4' },
    4: { bg: '#3b4a82', fg: '#f4f4f4' },
    8: { bg: '#ff9f43', fg: '#0b0c16' },
    16: { bg: '#ef7d57', fg: '#0b0c16' },
    32: { bg: '#b13e53', fg: '#ffffff' },
    64: { bg: '#e84855', fg: '#ffffff' },
    128: { bg: '#ffcd75', fg: '#0b0c16' },
    256: { bg: '#a7f070', fg: '#0b0c16' },
    512: { bg: '#73eff7', fg: '#0b0c16' },
    1024: { bg: '#54a0ff', fg: '#0b0c16' },
    2048: { bg: '#ffe66d', fg: '#0b0c16' },
  };

  el.innerHTML = `<div class="arc-row"><span data-sc>SCORE 0</span><span>BEST ${best}</span></div><div class="arc-2048" data-grid></div><div class="arc-pad"><button class="arc-btn" data-dir="L" type="button">◀</button><button class="arc-btn" data-dir="U" type="button">▲</button><button class="arc-btn" data-dir="D" type="button">▼</button><button class="arc-btn" data-dir="R" type="button">▶</button></div><div data-msg></div>`;

  const addTile = () => {
    const empty: Array<[number, number]> = [];
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        if (grid[r][c] === 0) empty.push([r, c]);
      }
    }
    if (!empty.length) return;
    const [r, c] = empty[(Math.random() * empty.length) | 0];
    grid[r][c] = Math.random() < 0.9 ? 2 : 4;
  };

  const canMove = (): boolean => {
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        if (grid[r][c] === 0) return true;
        if (c < 3 && grid[r][c] === grid[r][c + 1]) return true;
        if (r < 3 && grid[r][c] === grid[r + 1][c]) return true;
      }
    }
    return false;
  };

  const render = () => {
    const scEl = el.querySelector('[data-sc]');
    if (scEl) scEl.textContent = `SCORE ${score}`;
    const gEl = el.querySelector('[data-grid]');
    if (!gEl) return;
    gEl.innerHTML = grid
      .flat()
      .map((val) => {
        const st = TILE_STYLE[val] || { bg: '#ffe66d', fg: '#0b0c16' };
        return `<div class="arc-2048-cell" style="background:${st.bg};color:${st.fg}">${val || ''}</div>`;
      })
      .join('');
  };

  const slideRow = (row: number[]): { next: number[]; gained: number } => {
    const nz = row.filter((v) => v !== 0);
    let gained = 0;
    for (let i = 0; i < nz.length - 1; i++) {
      if (nz[i] === nz[i + 1]) {
        nz[i] *= 2;
        gained += nz[i];
        nz[i + 1] = 0;
      }
    }
    const clean = nz.filter((v) => v !== 0);
    while (clean.length < 4) clean.push(0);
    return { next: clean, gained };
  };

  const move = (dir: 'L' | 'R' | 'U' | 'D') => {
    if (over) return;
    const before = grid.map((r) => [...r]);
    let gainedTotal = 0;

    if (dir === 'L' || dir === 'R') {
      for (let r = 0; r < 4; r++) {
        const row = dir === 'R' ? [...grid[r]].reverse() : [...grid[r]];
        const { next, gained } = slideRow(row);
        grid[r] = dir === 'R' ? next.reverse() : next;
        gainedTotal += gained;
      }
    } else {
      for (let c = 0; c < 4; c++) {
        const col = [grid[0][c], grid[1][c], grid[2][c], grid[3][c]];
        const oriented = dir === 'D' ? [...col].reverse() : col;
        const { next, gained } = slideRow(oriented);
        const restored = dir === 'D' ? next.reverse() : next;
        for (let r = 0; r < 4; r++) grid[r][c] = restored[r];
        gainedTotal += gained;
      }
    }

    let changed = false;
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        if (before[r][c] !== grid[r][c]) changed = true;
      }
    }
    if (!changed) return;

    score += gainedTotal;
    playSquareBeep(gainedTotal > 0 ? 640 : 320, 0.04, isMuted);
    addTile();
    render();

    if (score > best) {
      best = score;
      lsSet('2048', best);
    }

    if (!canMove()) {
      over = true;
      playSquareBeep(160, 0.16, isMuted);
      const msg = el.querySelector('[data-msg]');
      if (msg) {
        msg.innerHTML = `<p class="arc-big">NO MOVES · ${score}</p><button class="arc-btn" data-again type="button">PLAY AGAIN</button>`;
        msg.querySelector<HTMLButtonElement>('[data-again]')!.onclick = start;
      }
    }
  };

  const onKey = (e: KeyboardEvent) => {
    const map: Record<string, 'L' | 'R' | 'U' | 'D'> = {
      ArrowLeft: 'L',
      KeyA: 'L',
      ArrowRight: 'R',
      KeyD: 'R',
      ArrowUp: 'U',
      KeyW: 'U',
      ArrowDown: 'D',
      KeyS: 'D',
    };
    const d = map[e.code];
    if (!d) return;
    e.preventDefault();
    move(d);
  };

  const start = () => {
    grid = Array.from({ length: 4 }, () => [0, 0, 0, 0]);
    score = 0;
    over = false;
    const msg = el.querySelector('[data-msg]');
    if (msg) msg.innerHTML = '';
    addTile();
    addTile();
    render();
  };

  el.querySelectorAll<HTMLButtonElement>('[data-dir]').forEach((b) => {
    b.onclick = () => move(b.dataset.dir as 'L' | 'R' | 'U' | 'D');
  });
  window.addEventListener('keydown', onKey);
  start();

  return () => {
    window.removeEventListener('keydown', onKey);
  };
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
    case 'bricks':
      return mountBricks(container, isMuted);
    case 'breakout':
      return mountBreakout(container, isMuted);
    case 'invaders':
      return mountInvaders(container, isMuted);
    case 'merge2048':
      return mount2048(container, isMuted);
  }
}
