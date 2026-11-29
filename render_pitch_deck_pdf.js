const puppeteer = require('puppeteer-core');
const path = require('path');
const fs = require('fs');
const os = require('os');

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const ROOT_DIR = __dirname;
const HTML_FILE = path.join(ROOT_DIR, 'pitch_deck.html');
const PDF_OUTPUT = path.join(ROOT_DIR, 'Maata_Chalu_Pitch_Deck.pdf');
const ARTIFACT_DIR = 'C:\\Users\\saiki\\.gemini\\antigravity\\brain\\493cc9c8-c7ff-4eba-b0de-e6e856aa263f';
const ARTIFACT_PDF = path.join(ARTIFACT_DIR, 'Maata_Chalu_Pitch_Deck.pdf');

(async () => {
  console.log('Rendering Maata Chalu Pitch Deck to PDF via Puppeteer...');
  const userDataDir = path.join(os.tmpdir(), `deck_chrome_${Date.now()}`);

  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    userDataDir,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-gpu'
    ]
  });

  try {
    const page = await browser.newPage();
    const fileUrl = 'file:///' + HTML_FILE.replace(/\\/g, '/');
    console.log(`Loading: ${fileUrl}`);
    await page.goto(fileUrl, { waitUntil: 'networkidle0' });

    // Ensure all styles and fonts are painted
    await new Promise(r => setTimeout(r, 1200));

    await page.pdf({
      path: PDF_OUTPUT,
      format: 'A4',
      landscape: true,
      printBackground: true,
      preferCSSPageSize: true,
      margin: {
        top: '0px',
        right: '0px',
        bottom: '0px',
        left: '0px'
      }
    });

    const stats = fs.statSync(PDF_OUTPUT);
    const mb = (stats.size / (1024 * 1024)).toFixed(2);
    console.log(`PDF Generated successfully: ${PDF_OUTPUT} (${stats.size.toLocaleString()} bytes, ${mb} MB)`);

    // Copy to artifact directory for convenient download and review
    if (fs.existsSync(ARTIFACT_DIR)) {
      fs.copyFileSync(PDF_OUTPUT, ARTIFACT_PDF);
      console.log(`Copied to artifact directory: ${ARTIFACT_PDF}`);
    }
  } finally {
    await browser.close().catch(() => {});
    try {
      if (fs.existsSync(userDataDir)) fs.rmSync(userDataDir, { recursive: true, force: true });
    } catch (e) {}
  }
})();
