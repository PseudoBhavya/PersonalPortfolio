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
      '--remote-debugging-port=9243',
      '--window-size=1440,900',
      'about:blank',
    ]
  );

  try {
    const list = await waitHttp('http://127.0.0.1:9243/json/list');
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

    // 1. Navigate to desk workspace and click Spiral Notebook (#hotspot-notebook)
    await send('Page.navigate', { url: 'http://localhost:3000/?view=workspace' });
    await new Promise((r) => setTimeout(r, 1800));

    await send('Runtime.evaluate', {
      expression: 'document.getElementById("hotspot-notebook")?.click()',
    });
    await new Promise((r) => setTimeout(r, 1200));

    const snap1 = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(
      '/Users/apple/.gemini/antigravity/brain/da790023-292b-45a4-89a7-54d2cefabca4/verify_typing_idle.png',
      Buffer.from(snap1.result.data, 'base64')
    );
    console.log('Saved verify_typing_idle.png');

    // 2. Type 'const dev = {z' (with intentional mistake 'z') cleanly via CDP Input.dispatchKeyEvent
    const chars = 'const dev = {z';
    for (const ch of chars) {
      const code = ch === ' ' ? 'Space' : ch === '=' ? 'Equal' : ch === '{' ? 'BracketLeft' : 'Key' + ch.toUpperCase();
      await send('Input.dispatchKeyEvent', { type: 'keyDown', key: ch, code, text: ch });
      await new Promise((r) => setTimeout(r, 45));
      await send('Input.dispatchKeyEvent', { type: 'keyUp', key: ch, code });
      await new Promise((r) => setTimeout(r, 25));
    }
    // Press down 'n' key and hold for screenshot to verify pressed keycap state
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: ' ', code: 'Space', text: ' ' });
    await new Promise((r) => setTimeout(r, 1200));

    const activeText = await send('Runtime.evaluate', {
      expression: 'document.body.innerText',
      returnByValue: true,
    });
    console.log('Active state snippet text check:', activeText.result.result.value.includes('WPM') ? 'Live WPM visible' : 'Missing Live WPM');

    const snap2 = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(
      '/Users/apple/.gemini/antigravity/brain/da790023-292b-45a4-89a7-54d2cefabca4/verify_typing_active.png',
      Buffer.from(snap2.result.data, 'base64')
    );
    console.log('Saved verify_typing_active.png');

    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: ' ', code: 'Space' });

    // 3. Test Tab cycling + resetting cleanly, then Skip to Contact + NOTE
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab' });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab' });
    await new Promise((r) => setTimeout(r, 200));
    const afterTab = await send('Runtime.evaluate', {
      expression: 'document.body.innerText.includes("pipeline.ts")',
      returnByValue: true,
    });
    console.log('Tab cycled snippet:', afterTab.result.result.value);

    // 4. Complete a full snippet rapidly to verify WPM + Accuracy results & contact keycaps
    // Tab 3 more times back to profile.ts (01/04)
    for (let i = 0; i < 3; i++) {
      await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab' });
      await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab' });
      await new Promise((r) => setTimeout(r, 80));
    }

    const fullCode =
      'const dev = { name: "Bhavya Pandey", role: "Full-Stack & AI Engineer", stack: ["Next.js", "TypeScript", "Gemini API", "PostgreSQL"] };';
    for (const ch of fullCode) {
      await send('Input.dispatchKeyEvent', { type: 'keyDown', key: ch, code: ch === ' ' ? 'Space' : 'KeyA', text: ch });
      await new Promise((r) => setTimeout(r, 12));
      await send('Input.dispatchKeyEvent', { type: 'keyUp', key: ch, code: ch === ' ' ? 'Space' : 'KeyA' });
    }
    await new Promise((r) => setTimeout(r, 600));

    // Switch sound profile test
    await send('Runtime.evaluate', {
      expression: 'Array.from(document.querySelectorAll("button[role=\\"radio\\"]")).find(b => b.textContent === "Clicky")?.click()',
    });

    // Open NOTE box as well
    await send('Runtime.evaluate', {
      expression: 'document.querySelector("button[aria-label=\\"Open inline note message box\\"]")?.click()',
    });
    await new Promise((r) => setTimeout(r, 400));

    // Test AudioContext started and running
    const resultsCheck = await send('Runtime.evaluate', {
      expression: 'document.body.innerText',
      returnByValue: true,
    });
    console.log('Results & Contact text contains Accuracy:', resultsCheck.result.result.value.includes('ACCURACY') || resultsCheck.result.result.value.includes('Accuracy'));

    const snap3 = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(
      '/Users/apple/.gemini/antigravity/brain/da790023-292b-45a4-89a7-54d2cefabca4/verify_typing_results.png',
      Buffer.from(snap3.result.data, 'base64')
    );
    console.log('Saved verify_typing_results.png');

    // 5. Mobile viewport check (390x844) + virtual key tap
    await send('Emulation.setDeviceMetricsOverride', {
      width: 390,
      height: 844,
      deviceScaleFactor: 2,
      mobile: true,
    });
    await send('Page.navigate', { url: 'http://localhost:3000/?view=workspace&panel=notebook' });
    await new Promise((r) => setTimeout(r, 1500));

    // Tap 'c' key on screen via pointerDown on button[aria-label="C"]
    await send('Runtime.evaluate', {
      expression: `
        (() => {
          const btn = document.querySelector('button[aria-label="C"]');
          if (btn) btn.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
        })()
      `,
    });
    await new Promise((r) => setTimeout(r, 300));

    const snapMobile = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(
      '/Users/apple/.gemini/antigravity/brain/da790023-292b-45a4-89a7-54d2cefabca4/verify_typing_mobile.png',
      Buffer.from(snapMobile.result.data, 'base64')
    );
    console.log('Saved verify_typing_mobile.png');

    ws.close();
  } finally {
    chrome.kill();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
