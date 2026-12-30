/**
 * Sinh icon PWA (PNG) tu SVG bang sharp - chi chay 1 lan luc scaffold du an.
 * Icon tam thoi (la ban / compass don gian) - THAY BANG LOGO THAT truoc khi
 * public app cho phu huynh/hoc sinh dung.
 * Chay: tsx scripts/generate-icons.ts
 */
import sharp from "sharp";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const OUT_DIR = path.join(process.cwd(), "public", "icons");

function compassSvg(size: number, padding: number, background?: string): string {
  const inner = size - padding * 2;
  const bgRect = background
    ? `<rect width="${size}" height="${size}" fill="${background}"/>`
    : "";
  return `
  <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">
    ${bgRect}
    <g transform="translate(${padding}, ${padding}) scale(${inner / 100})">
      <polygon points="50,50 29.1,50 18.8,18.8 50,29.1" fill="#274c77"/>
      <polygon points="50,50 50,29.1 81.2,18.8 70.9,50" fill="#e11d74"/>
      <polygon points="50,50 70.9,50 81.2,81.2 50,70.9" fill="#881337"/>
      <polygon points="50,50 50,70.9 18.8,81.2 29.1,50" fill="#14532d"/>
      <polygon points="50,6.2 65.4,34.6 50,50 34.6,34.6" fill="#0052cc"/>
      <polygon points="93.8,50 65.4,65.4 50,50 65.4,34.6" fill="#c81e1e"/>
      <polygon points="50,93.8 34.6,65.4 50,50 65.4,65.4" fill="#16a34a"/>
      <polygon points="6.2,50 34.6,34.6 50,50 34.6,65.4" fill="#1b263b"/>
      <polygon points="50,37.4 62.6,50 50,62.6 37.4,50" fill="#d97706"/>
      <polygon points="50,44.2 55.8,50 50,55.8 44.2,50" fill="#c2410c"/>
    </g>
  </svg>`;
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });

  const targets: { name: string; size: number; padding: number; background?: string }[] = [
    { name: "icon-192.png", size: 192, padding: 14 },
    { name: "icon-512.png", size: 512, padding: 36 },
    { name: "icon-maskable-512.png", size: 512, padding: 80, background: "#FFFFFF" }, // giu nen trang cho vung an toan maskable
  ];

  for (const t of targets) {
    const svg = compassSvg(t.size, t.padding, t.background);
    const png = await sharp(Buffer.from(svg)).png().toBuffer();
    await writeFile(path.join(OUT_DIR, t.name), png);
    console.log(`✅ Da tao ${t.name} (${png.length} bytes)`);
  }

  // favicon nen trong suot
  const favicon = await sharp(Buffer.from(compassSvg(64, 2))).png().toBuffer();
  await writeFile(path.join(process.cwd(), "src", "app", "icon.png"), favicon);
  console.log("✅ Da tao src/app/icon.png (favicon)");
}

main().catch((err) => {
  console.error("❌ Loi khi tao icon:", err);
  process.exit(1);
});
