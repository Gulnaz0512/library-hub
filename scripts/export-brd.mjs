import { mkdir, readFile, writeFile } from 'node:fs/promises';
import MarkdownIt from 'markdown-it';
import { chromium } from 'playwright';

const source = await readFile('docs/BRD.md', 'utf8');
const markdown = new MarkdownIt();
const sections = source.split('<!-- page -->').map((section, index) =>
  '<section class="' + (index === 0 ? 'cover' : 'chapter') + '">' + markdown.render(section) + '</section>');
const html = '<!doctype html><html lang="en"><meta charset="utf-8"><title>LibraryHub BRD</title><style>' +
  '@page{size:A4;margin:17mm 16mm 19mm}*{box-sizing:border-box}body{font:10.3pt/1.42 Arial,sans-serif;color:#1b2d3e;margin:0}' +
  'h1,h2,h3{color:#163c4c;break-after:avoid}h1{font-size:35pt;letter-spacing:-1.6px;margin:0 0 3mm}h2{font-size:19pt;margin:0 0 4mm}' +
  'h3{font-size:12pt;margin:4mm 0 2mm}p{margin:0 0 3mm}li{margin:0 0 1.6mm}.chapter{break-before:page}' +
  '.cover{border-top:5mm solid #1d5c56;padding:49mm 7mm 0}.cover h2{font-weight:400;margin-bottom:15mm}' +
  '.cover ol{line-height:2.3;margin-bottom:10mm}table{width:100%;border-collapse:collapse;margin:2mm 0 4mm;font-size:9.5pt}' +
  'td,th{border:1px solid #b5c7cf;padding:1.8mm 2.2mm;vertical-align:top;overflow-wrap:break-word}' +
  'th{text-align:left;background:#e5f0f1;color:#163c4c}td:first-child{min-width:22mm;white-space:nowrap}tr{break-inside:avoid}' +
  '</style><body>' + sections.join('') + '</body></html>';
await mkdir('tmp/brd', { recursive: true });
await writeFile('tmp/brd/print.html', html);
const browser = await chromium.launch(process.env.LIBRARYHUB_BROWSER_EXECUTABLE
  ? { executablePath: process.env.LIBRARYHUB_BROWSER_EXECUTABLE } : {});
try {
  const page = await browser.newPage({ viewport: { width: 794, height: 1123 } });
  await page.setContent(html);
  await page.emulateMedia({ media: 'print' });
  await page.pdf({
    path: 'docs/BRD.pdf', preferCSSPageSize: true, printBackground: true, displayHeaderFooter: true,
    headerTemplate: '<span></span>',
    footerTemplate: '<div style="width:100%;padding:0 16mm;color:#345260;font:9px Arial;display:flex;justify-content:space-between"><span>LibraryHub · IT 371</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>',
  });
  console.log('Exported docs/BRD.pdf');
} finally {
  await browser.close();
}
