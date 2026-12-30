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

function compassSvg(size: number, padding: number): string {
  const inner = size - padding * 2;
  return `
  <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">
    <rect width="${size}" height="${size}" fill="#FFFFFF"/>
    <g transform="translate(${padding}, ${padding}) scale(${inner / 100})">
      <polygon points="50,50 35.5,50 28,28 50,35.5" fill="#274c77"/>
      <polygon points="50,50 50,35.5 72,28 64.5,50" fill="#e11d74"/>
      <polygon points="50,50 64.5,50 72,72 50,64.5" fill="#881337"/>
      <polygon points="50,50 50,64.5 28,72 35.5,50" fill="#14532d"/>
      <polygon points="50,6 60,40 50,50 40,40" fill="#0052cc"/>
      <polygon points="94,50 60,60 50,50 60,40" fill="#c81e1e"/>
      <polygon points="50,94 40,60 50,50 60,60" fill="#16a34a"/>
      <polygon points="6,50 40,40 50,50 40,60" fill="#1b263b"/>
      <polygon points="50,37 63,50 50,63 37,50" fill="#d97706"/>
      <polygon points="50,44.3 55.7,50 50,55.7 44.3,50" fill="#c2410c"/>
    </g>
  </svg>`;
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });

  const targets: { name: string; size: number; padding: number }[] = [
    { name: "icon-192.png", size: 192, padding: 14 },
    { name: "icon-512.png", size: 512, padding: 36 },
    { name: "icon-maskable-512.png", size: 512, padding: 80 }, // padding rong hon cho vung an toan maskable
  ];

  for (const t of targets) {
    const svg = compassSvg(t.size, t.padding);
    const png = await sharp(Buffer.from(svg)).png().toBuffer();
    await writeFile(path.join(OUT_DIR, t.name), png);
    console.log(`✅ Da tao ${t.name} (${png.length} bytes)`);
  }

  // favicon don gian
  const favicon = await sharp(Buffer.from(compassSvg(64, 2))).png().toBuffer();
  await writeFile(path.join(process.cwd(), "src", "app", "icon.png"), favicon);
  console.log("✅ Da tao src/app/icon.png (favicon)");
}

main().catch((err) => {
  console.error("❌ Loi khi tao icon:", err);
  process.exit(1);
});
