const WebSocket = require('../node_modules/ws');
const http = require('http');
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');

const ARTIFACT_DIR = 'C:/Users/ASUS/.gemini/antigravity/brain/fa4cc859-e99d-440e-a4b9-ef64c859d17c';
const CLIENT_BASE = 'http://localhost:5173';
const EXPERT_ID = '6acc7f4cd5fbaa1d716697d3';

function sendCdp(ws, method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = Math.floor(Math.random() * 10000000);
    const msgHandler = (data) => {
      try {
        const msg = JSON.parse(data);
        if (msg.id === id) {
          ws.off('message', msgHandler);
          if (msg.error) reject(new Error(msg.error.message || JSON.stringify(msg.error)));
          else resolve(msg.result);
        }
      } catch (err) {}
    };
    ws.on('message', msgHandler);
    ws.send(JSON.stringify({ id, method, params }));
  });
}

async function captureExpertProfile() {
  const cdpPort = 9497;
  const chromeProc = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
    `--remote-debugging-port=${cdpPort}`,
    '--user-data-dir=' + path.join(__dirname, '../tmp/chrome-expert-profile'),
    '--headless=new',
    'about:blank'
  ]);

  await new Promise(r => setTimeout(r, 2000));

  const tabs = await new Promise(r => http.get(`http://127.0.0.1:${cdpPort}/json/list`, res => {
    let d = ''; res.on('data', c => d += c); res.on('end', () => r(JSON.parse(d)));
  }));

  const ws = new WebSocket(tabs[0].webSocketDebuggerUrl);
  await new Promise(r => ws.on('open', r));

  await sendCdp(ws, 'Page.enable');
  await sendCdp(ws, 'Runtime.enable');
  await sendCdp(ws, 'Emulation.setDeviceMetricsOverride', {
    width: 1440,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false
  });

  console.log(`Navigating to ${CLIENT_BASE}/expert-profile/${EXPERT_ID}...`);
  await sendCdp(ws, 'Page.navigate', { url: `${CLIENT_BASE}/expert-profile/${EXPERT_ID}` });
  await new Promise(r => setTimeout(r, 4500));

  // Shot 1: Top (Hero card + About top + Sticky widget top)
  const shot1 = await sendCdp(ws, 'Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(ARTIFACT_DIR, 'live_page6_expert_top.png'), Buffer.from(shot1.data, 'base64'));
  console.log('Captured live_page6_expert_top.png');

  // Shot 2: Tiers (Mentorship Levels Offered 4 cards)
  await sendCdp(ws, 'Runtime.evaluate', { expression: 'window.scrollTo({ top: 480, behavior: "instant" })' });
  await new Promise(r => setTimeout(r, 1500));
  const shot2 = await sendCdp(ws, 'Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(ARTIFACT_DIR, 'live_page6_expert_tiers.png'), Buffer.from(shot2.data, 'base64'));
  console.log('Captured live_page6_expert_tiers.png');

  // Shot 3: Skills & Work Experience & Education
  await sendCdp(ws, 'Runtime.evaluate', { expression: 'window.scrollTo({ top: 950, behavior: "instant" })' });
  await new Promise(r => setTimeout(r, 1500));
  const shot3 = await sendCdp(ws, 'Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(ARTIFACT_DIR, 'live_page6_expert_skills_exp.png'), Buffer.from(shot3.data, 'base64'));
  console.log('Captured live_page6_expert_skills_exp.png');

  // Shot 4: Reviews & Bottom
  await sendCdp(ws, 'Runtime.evaluate', { expression: 'window.scrollTo({ top: 1450, behavior: "instant" })' });
  await new Promise(r => setTimeout(r, 1500));
  const shot4 = await sendCdp(ws, 'Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(ARTIFACT_DIR, 'live_page6_expert_reviews.png'), Buffer.from(shot4.data, 'base64'));
  console.log('Captured live_page6_expert_reviews.png');

  chromeProc.kill();
}

captureExpertProfile().catch(console.error);
