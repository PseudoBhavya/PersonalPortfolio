const http = require('http');
const { spawn } = require('child_process');
const fs = require('fs');

async function waitHttp(url, retries = 25) {
  for (let i = 0; i < retries; i++) {
    try {
      const data = await new Promise((resolve, reject) => {
        const req = http.get(url, (res) => {
          let b = '';
          res.on('data', (c) => (b += c));
          res.on('end', () => resolve(JSON.parse(b)));
        });
        req.on('error', reject);
      });
      return data;
    } catch {
      await new Promise((r) => setTimeout(r, 200));
    }
  }
  throw new Error('Timeout waiting for ' + url);
}

async function run() {
  const chrome = spawn(
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    [
      '--headless=new',
      '--autoplay-policy=no-user-gesture-required',
      '--remote-debugging-port=9231',
      '--window-size=1440,900',
      'about:blank',
    ]
  );

  try {
    const list = await waitHttp('http://127.0.0.1:9231/json/list');
    const ws = new WebSocket(list[0].webSocketDebuggerUrl);

    let id = 1;
    const callbacks = new Map();
    ws.onmessage = (event) => {
      const res = JSON.parse(event.data);
      if (res.id && callbacks.has(res.id)) {
        callbacks.get(res.id)(res);
        callbacks.delete(res.id);
      }
    };

    const send = (method, params = {}) =>
      new Promise((resolve) => {
        const msgId = id++;
        callbacks.set(msgId, resolve);
        ws.send(JSON.stringify({ id: msgId, method, params }));
      });

    await new Promise((r) => (ws.onopen = r));

    await send('Page.enable');
    await send('Runtime.enable');
    await send('Emulation.setDeviceMetricsOverride', {
      width: 1440,
      height: 900,
      deviceScaleFactor: 2,
      mobile: false,
    });

    await send('Page.navigate', { url: 'http://localhost:3000/?view=workspace' });
    await new Promise((r) => setTimeout(r, 2000));

    // Click play button via real mouse click
    const ptRes = await send('Runtime.evaluate', {
      expression: `
        (() => {
          const btn = document.querySelector('button[aria-label="Play music"]');
          if (!btn) return null;
          const r = btn.getBoundingClientRect();
          return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
        })()
      `,
      returnByValue: true,
    });

    const pt = ptRes.result.result.value;
    if (pt) {
      await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: pt.x, y: pt.y, button: 'left', clickCount: 1 });
      await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: pt.x, y: pt.y, button: 'left', clickCount: 1 });
      await new Promise((r) => setTimeout(r, 1500));
    }

    const snap = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(
      '/Users/apple/.gemini/antigravity/brain/da790023-292b-45a4-89a7-54d2cefabca4/verify_audio_playing.png',
      Buffer.from(snap.result.data, 'base64')
    );
    console.log('Saved verify_audio_playing.png');

    ws.close();
  } finally {
    chrome.kill();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
