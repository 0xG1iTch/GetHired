// Reads the main colour of every logo in public/logos and writes lib/logo-colors.json. Run it after adding a logo: node scripts/logo-colors.mjs
// Uses the image library Next.js already installs (sharp, Apache-2.0). Nothing runs in the app itself.
import { createRequire } from "node:module";
import { readdirSync, writeFileSync } from "node:fs";
const here = createRequire(import.meta.url), sharp = createRequire(here.resolve("next/package.json"))("sharp");
const root = new URL("../", import.meta.url).pathname, colors = {};
await Promise.all(readdirSync(`${root}public/logos`).filter((f) => f.endsWith(".png")).map(async (file) => {
  const { data } = await sharp(`${root}public/logos/${file}`).resize(48, 48, { fit: "inside" }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const hues = Array.from({ length: 24 }, () => [0, 0, 0, 0]);
  for (let i = 0; i < data.length; i += 4) {
    const [r, g, b, a] = data.subarray(i, i + 4), max = Math.max(r, g, b), min = Math.min(r, g, b), spread = max - min;
    if (a < 128 || spread < 45 || max < 50) continue; // see-through, white, grey or black
    const hue = max === r ? ((g - b) / spread + 6) % 6 : max === g ? (b - r) / spread + 2 : (r - g) / spread + 4, bin = hues[Math.floor(hue * 4) % 24];
    bin[0]++; bin[1] += r; bin[2] += g; bin[3] += b;
  }
  const [n, r, g, b] = hues.sort((x, y) => y[0] - x[0])[0];
  colors[file.slice(0, -4)] = n < 12 ? "" : `#${[r, g, b].map((v) => Math.round(v / n).toString(16).padStart(2, "0")).join("")}`;
}));
writeFileSync(`${root}lib/logo-colors.json`, `${JSON.stringify(Object.fromEntries(Object.entries(colors).sort(([a], [b]) => a < b ? -1 : 1)), null, 0)}\n`);
console.log(`${Object.keys(colors).length} logos, ${Object.values(colors).filter(Boolean).length} with a colour`);
