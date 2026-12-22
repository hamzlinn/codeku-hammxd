import "./globals.css";

export const metadata = {
  title: "Scraper Hub — multi-platform media scraper",
  description:
    "Snippet & dashboard scraper multi-provider: TikTok, Instagram, YouTube, Douyin, Spotify metadata, inbox temporary. Node.js, zero dependency core.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body className="antialiased">{children}</body>
    </html>
  );
}
