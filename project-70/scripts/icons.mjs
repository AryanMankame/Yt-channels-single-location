// Draws the app icons: the gate on the water, and its reflection.
//   node scripts/icons.mjs
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");

const art = (scale) => `
<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#04100f"/><stop offset="1" stop-color="#0e3431"/></linearGradient>
    <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0c2b29"/><stop offset="1" stop-color="#030a0a"/></linearGradient>
    <filter id="glow" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="16"/></filter>
    <clipPath id="up"><rect width="512" height="262"/></clipPath><clipPath id="down"><rect y="262" width="512" height="250"/></clipPath>
  </defs>
  <rect width="512" height="262" fill="url(#sky)"/><rect y="262" width="512" height="250" fill="url(#sea)"/>
  <g transform="translate(256 262) scale(${scale}) translate(-256 -262)" fill="none" stroke="#cdf76a">
    <g clip-path="url(#up)"><circle cx="256" cy="262" r="142" stroke-width="26" opacity=".55" filter="url(#glow)"/><circle cx="256" cy="262" r="142" stroke-width="17"/></g>
    <g clip-path="url(#down)" opacity=".34"><circle cx="256" cy="262" r="142" stroke-width="17"/></g>
    <path d="M52 262h408" stroke="#d8efe2" stroke-opacity=".32" stroke-width="3"/>
    <circle cx="256" cy="262" r="11" fill="#f3b877" stroke="none"/>
  </g>
</svg>`;

const browser = await chromium.launch();
const page = await browser.newPage();
for (const [name, size, scale] of [["icon-192", 192, 1.18], ["icon-512", 512, 1.18], ["icon-maskable-512", 512, 0.92], ["apple-icon", 180, 1.05]]) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>*{margin:0}html,body,svg{width:100%;height:100%;display:block}</style>${art(scale)}`);
  await page.screenshot({ path: name === "apple-icon" ? "src/app/apple-icon.png" : `public/${name}.png` });
}
await page.setViewportSize({ width: 64, height: 64 });
await page.setContent(`<style>*{margin:0}html,body,svg{width:100%;height:100%;display:block}</style>${art(1.3)}`);
await page.screenshot({ path: "src/app/icon.png" });
await browser.close();
