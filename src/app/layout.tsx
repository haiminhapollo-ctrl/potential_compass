import type { Metadata, Viewport } from "next";
import { Be_Vietnam_Pro, Source_Serif_4 } from "next/font/google";
import "./globals.css";
import { ServiceWorkerRegister } from "@/components/ServiceWorkerRegister";

// Institutional 2-font, 3-weight static cap (self-hosted at build time by next/font):
// - Source Serif 4: strictly 1 static weight (600), normal only.
// - Be Vietnam Pro: strictly 2 static weights (400, 600), normal only.
const sourceSerif4 = Source_Serif_4({
  subsets: ["vietnamese", "latin"],
  weight: ["600"],
  style: ["normal"],
  variable: "--font-source-serif-4",
  display: "swap",
  adjustFontFallback: true,
});

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["vietnamese", "latin"],
  weight: ["400", "600"],
  style: ["normal"],
  variable: "--font-be-vietnam-pro",
  display: "swap",
  adjustFontFallback: true,
});

export const metadata: Metadata = {
  title: {
    default: "Potential Compass",
    template: "%s · Potential Compass",
  },
  description:
    "Khám phá sở thích và định hướng học tập, nghề nghiệp cho học sinh lớp 8, lớp 9 vùng cao.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Potential Compass",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#F8F8F6",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" className={`${sourceSerif4.variable} ${beVietnamPro.variable}`}>
      <body>
        <a
          href="#noi-dung"
          className="focus-ring sr-only z-50 focus:not-sr-only focus:fixed focus:left-4 focus:top-4
                     focus:rounded focus:border focus:border-brand-800 focus:bg-brand-600 focus:px-4 focus:py-2
                     focus:text-sm focus:font-semibold focus:text-white"
        >
          Bỏ qua, tới nội dung chính
        </a>
        {children}
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
