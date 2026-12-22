import { Fira_Code, Fira_Sans } from "next/font/google";
import "./globals.css";

const firaCode = Fira_Code({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-fira-code",
});
const firaSans = Fira_Sans({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-fira-sans",
});

export const metadata = {
  title: "Scraper Hub — multi-platform media scraper",
  description:
    "Dashboard dan landing untuk scraper multi-provider: TikTok, Instagram, YouTube, Douyin, Spotify metadata. Node.js, zero dependency core.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body className={`${firaCode.variable} ${firaSans.variable} antialiased`}>
        {children}
      </body>
    </html>
  );
}
