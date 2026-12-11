import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import WhatsAppWidget from "@/components/WhatsAppWidget";
import { Providers } from "@/components/Providers";
import { Toaster } from "react-hot-toast";
import "./globals.css";

const geistSans = localFont({
  src: "./fonts/geist-latin.woff2",
  variable: "--font-geist-sans",
  display: "swap",
});

const geistMono = localFont({
  src: "./fonts/geist-mono-latin.woff2",
  variable: "--font-geist-mono",
  display: "swap",
});

const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  process.env.NEXTAUTH_URL ||
  "http://localhost:3000"
).replace(/\/+$/, "");

const siteTitle = "Apiao Boost | Jasa Joki Wuthering Waves Profesional";
const siteDescription =
  "Apiao Boost adalah layanan joki game Wuthering Waves profesional, aman, dan terpercaya. Eksplorasi 100%, penyelesaian quest, build karakter, dan endgame selesai tepat waktu.";

export const viewport: Viewport = {
  themeColor: "#090B10",
  colorScheme: "dark",
  viewportFit: "cover",
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: siteTitle,
  description: siteDescription,
  keywords: [
    "Apiao Boost",
    "Wuthering Waves",
    "joki Wuthering Waves",
    "joki game",
    "boosting service",
    "WuWa",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "id_ID",
    siteName: "Apiao Boost",
    title: siteTitle,
    description: siteDescription,
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: siteTitle,
    description: siteDescription,
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-[#090B10] text-[#F4F2EC]">
        <Providers>
          <Navbar />
          <Toaster
            position="top-center"
            toastOptions={{
              style: {
                background: "#11151E",
                color: "#F4F2EC",
                border: "1px solid rgba(255, 255, 255, 0.12)",
                borderRadius: "12px",
                fontSize: "13px",
              },
              success: {
                iconTheme: { primary: "#2DD4BF", secondary: "#090B10" },
              },
              error: {
                iconTheme: { primary: "#F87171", secondary: "#090B10" },
              },
            }}
          />
          <main className="flex-1">{children}</main>
          <Footer />
          <WhatsAppWidget />
        </Providers>
      </body>
    </html>
  );
}
