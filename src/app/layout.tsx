import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ServiceWorkerRegister } from "@/components/ServiceWorkerRegister";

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
  themeColor: "#F5F5F7",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body>
        <a
          href="#noi-dung"
          className="focus-ring sr-only z-50 focus:not-sr-only focus:fixed focus:left-4 focus:top-4
                     focus:rounded-full focus:bg-[#0071E3] focus:px-5 focus:py-2.5
                     focus:text-sm focus:font-medium focus:text-white"
        >
          Bỏ qua, tới nội dung chính
        </a>
        {children}
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
