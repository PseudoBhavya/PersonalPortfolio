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
}

async function run() {
  const chrome = spawn(
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    [
      '--headless=new',
      '--remote-debugging-port=9229',
      '--window-size=1440,900',
      'about:blank',
    ]
  );

  try {
    const list = await waitHttp('http://127.0.0.1:9229/json/list');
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

    console.log('Navigating to http://localhost:3000/?view=workspace&panel=laptop...');
    await send('Page.navigate', { url: 'http://localhost:3000/?view=workspace&panel=laptop' });
    await new Promise((r) => setTimeout(r, 2500));

    // Type a message in the input and submit
    await send('Runtime.evaluate', {
      expression: `
        (() => {
          const input = document.querySelector('input[placeholder=\"Type a message...\"]');
          if (input) {
            // Set input value
            const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
            setter.call(input, 'What projects has Bhavya built?');
            input.dispatchEvent(new Event('input', { bubbles: true }));
            
            const form = input.closest('form');
            if (form) {
              form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
            }
            return 'submitted message';
          }
          return 'input not found';
        })()
      `,
      returnByValue: true
    });

    // Wait for bot response
    await new Promise((r) => setTimeout(r, 1500));

    const snap = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(
      '/Users/apple/.gemini/antigravity/brain/da790023-292b-45a4-89a7-54d2cefabca4/verify_chatbot_leftside.png',
      Buffer.from(snap.result.data, 'base64')
    );
    console.log('Saved verify_chatbot_leftside.png successfully!');

    ws.close();
  } finally {
    chrome.kill();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
