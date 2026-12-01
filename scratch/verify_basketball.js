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
      '--enable-webgl',
      '--use-angle=swiftshader',
      '--remote-debugging-port=9235',
      '--window-size=1440,900',
      'about:blank',
    ]
  );

  try {
    const list = await waitHttp('http://127.0.0.1:9235/json/list');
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

    await send('Page.navigate', { url: 'http://localhost:3000/?view=workspace&panel=basketball' });
    // Wait for GLTF models & backdrop image
    await new Promise((r) => setTimeout(r, 6000));

    const snap1 = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(
      '/Users/apple/.gemini/antigravity/brain/da790023-292b-45a4-89a7-54d2cefabca4/verify_basketball_idle.png',
      Buffer.from(snap1.result.data, 'base64')
    );
    console.log('Saved verify_basketball_idle.png');

    // Simulate a real drag-and-release swish shot (dy = 145)
    await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: 720, y: 650, button: 'left', clickCount: 1 });
    await new Promise((r) => setTimeout(r, 80));
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 720, y: 725, button: 'left' });
    await new Promise((r) => setTimeout(r, 80));
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 720, y: 795, button: 'left' });
    await new Promise((r) => setTimeout(r, 80));
    await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 720, y: 795, button: 'left', clickCount: 1 });

    // Poll until SWISH appears (up to 4.5s under SwiftShader) then capture during confetti burst
    for (let k = 0; k < 45; k++) {
      await new Promise((r) => setTimeout(r, 100));
      const check = await send('Runtime.evaluate', {
        expression: 'document.body.innerText.includes("SCORED: 1")',
        returnByValue: true,
      });
      if (check.result.result.value) {
        await new Promise((r) => setTimeout(r, 300));
        break;
      }
    }

    const snap2 = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(
      '/Users/apple/.gemini/antigravity/brain/da790023-292b-45a4-89a7-54d2cefabca4/verify_basketball_score.png',
      Buffer.from(snap2.result.data, 'base64')
    );
    console.log('Saved verify_basketball_score.png');

    ws.close();
  } finally {
    chrome.kill();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
