const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const svg = fs.readFileSync(process.argv[2] || 'logo.svg', 'utf8'); const pre = process.argv[3] || 'logo';
  const b = await chromium.launch({ args: ['--no-proxy-server'] });
  for (const n of [1024, 512, 192, 64, 32]) {
    const p = await b.newPage({ viewport: { width: n, height: n } });
    await p.setContent(`<body style="margin:0;background:transparent">${svg.replace('<svg ', `<svg width="${n}" height="${n}" `)}</body>`);
    await p.screenshot({ path: `${pre}-${n}.png`, omitBackground: true });
    await p.close();
  }
  await b.close();
})();
