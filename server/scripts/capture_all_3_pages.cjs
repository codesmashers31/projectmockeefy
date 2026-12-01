const WebSocket = require('../node_modules/ws');
const http = require('http');
const path = require('path');
const fs = require('fs');
const jwt = require('../node_modules/jsonwebtoken');
const mongoose = require('../node_modules/mongoose');
const { spawn } = require('child_process');
require('../node_modules/dotenv').config({ path: path.join(__dirname, '../.env') });

const JWT_SECRET = process.env.JWT_SECRET || 'your_jwt_secret_key_here';
const ARTIFACT_DIR = 'C:/Users/ASUS/.gemini/antigravity/brain/fa4cc859-e99d-440e-a4b9-ef64c859d17c';
const CLIENT_BASE = 'http://localhost:5173';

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

async function captureAllPages() {
  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
  const User = (await import('../models/User.js')).default;
  const candidateUser = await User.findById('6af326acf549d9aa26049ba4');

  const candidateToken = jwt.sign(
    { userId: candidateUser._id.toString(), id: candidateUser._id.toString(), userType: 'candidate', email: candidateUser.email },
    JWT_SECRET,
    { expiresIn: '1h' }
  );

  const candidateAuthObj = {
    _id: candidateUser._id.toString(),
    id: candidateUser._id.toString(),
    userId: candidateUser._id.toString(),
    email: candidateUser.email,
    name: candidateUser.name || 'Testuser',
    userType: 'candidate'
  };

  const cdpPort = 9495;
  const chromeProc = spawn('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
    `--remote-debugging-port=${cdpPort}`,
    '--user-data-dir=' + path.join(__dirname, '../tmp/chrome-cand-allpages'),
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

  await sendCdp(ws, 'Page.addScriptToEvaluateOnNewDocument', {
    source: `
      localStorage.setItem("token", "${candidateToken}");
      localStorage.setItem("user", JSON.stringify(${JSON.stringify(candidateAuthObj)}));
      localStorage.setItem("mockeefy_user_cache", JSON.stringify(${JSON.stringify(candidateAuthObj)}));
    `
  });

  // Page 1: Discovery
  console.log('Navigating to Page 1: Discovery...');
  await sendCdp(ws, 'Page.navigate', { url: `${CLIENT_BASE}/` });
  await new Promise(r => setTimeout(r, 3500));
  const shot1 = await sendCdp(ws, 'Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(ARTIFACT_DIR, 'live_page1_discovery.png'), Buffer.from(shot1.data, 'base64'));
  console.log('Captured live_page1_discovery.png');

  // Page 2: Saved Experts
  console.log('Navigating to Page 2: Saved Experts...');
  await sendCdp(ws, 'Page.navigate', { url: `${CLIENT_BASE}/saved-experts` });
  await new Promise(r => setTimeout(r, 3500));
  const shot2 = await sendCdp(ws, 'Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(ARTIFACT_DIR, 'live_page2_saved_experts.png'), Buffer.from(shot2.data, 'base64'));
  console.log('Captured live_page2_saved_experts.png');

  // Page 3: My Bookings
  console.log('Navigating to Page 3: My Bookings...');
  await sendCdp(ws, 'Page.navigate', { url: `${CLIENT_BASE}/my-sessions` });
  await new Promise(r => setTimeout(r, 4000));
  const shot3 = await sendCdp(ws, 'Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(ARTIFACT_DIR, 'live_page3_my_sessions.png'), Buffer.from(shot3.data, 'base64'));
  console.log('Captured live_page3_my_sessions.png');

  // Page 4: My Certificates
  console.log('Navigating to Page 4: My Certificates...');
  await sendCdp(ws, 'Page.navigate', { url: `${CLIENT_BASE}/certificates` });
  await new Promise(r => setTimeout(r, 4500));
  const shot4 = await sendCdp(ws, 'Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(ARTIFACT_DIR, 'live_page4_certificates_top.png'), Buffer.from(shot4.data, 'base64'));
  console.log('Captured live_page4_certificates_top.png');

  // Scroll down to Qualifying Interviews & Earned Certificates
  await sendCdp(ws, 'Runtime.evaluate', { expression: 'window.scrollTo({ top: 550, behavior: "instant" })' });
  await new Promise(r => setTimeout(r, 1500));
  const shot4_mid = await sendCdp(ws, 'Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(ARTIFACT_DIR, 'live_page4_certificates_qualifying.png'), Buffer.from(shot4_mid.data, 'base64'));
  console.log('Captured live_page4_certificates_qualifying.png');

  await sendCdp(ws, 'Runtime.evaluate', { expression: 'window.scrollTo({ top: 1200, behavior: "instant" })' });
  await new Promise(r => setTimeout(r, 1500));
  const shot4_bottom = await sendCdp(ws, 'Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(ARTIFACT_DIR, 'live_page4_certificates_earned.png'), Buffer.from(shot4_bottom.data, 'base64'));
  console.log('Captured live_page4_certificates_earned.png');

  // Evaluate card presence on Certificates
  const evalCertificates = await sendCdp(ws, 'Runtime.evaluate', {
    expression: `(() => {
      const cards = document.querySelectorAll('#qualifying-interviews-section [id^="interview-card"]');
      const earnedCards = document.querySelectorAll('#my-earned-certificates-section [id^="earned-cert-card"]');
      return {
        url: window.location.href,
        qualifyingInterviewCards: cards.length,
        earnedCertificateCards: earnedCards.length,
        bodySnippet: document.body.innerText.substring(0, 400).replace(/\\n/g, ' ')
      };
    })()`,
    returnByValue: true
  });
  console.log('Certificates Page Evaluation:', JSON.stringify(evalCertificates.result?.value, null, 2));

  chromeProc.kill();
  await mongoose.disconnect();
}

captureAllPages().catch(console.error);
