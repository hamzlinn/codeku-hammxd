import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
});

export const metadata = {
  title: "HammXD Code — Kumpulan snippet scraper",
  description:
    "Arsip kode scraper multi-platform: TikTok, Instagram, YouTube, Douyin, Spotify, inbox temporary. Cari, filter, preview, salin, unduh.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body className={`${jakarta.variable} antialiased`}>{children}</body>
    </html>
  );
}
