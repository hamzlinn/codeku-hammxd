/**
 * snippets.js — Registry koleksi snippet untuk halaman web.
 * Tambah snippet baru = tambah entry di sini, halaman detail otomatis ada.
 */

export const SNIPPETS = [
  {
    slug: "tiktokio-scraper",
    title: "TikTokio Scraper — TikTok Video & MP3",
    file: "tiktokio.js",
    desc: "Ambil link download TikTok: MP4 no-watermark, HD, watermark, dan MP3 via API tiktokio.com. Plain fetch, tanpa browser.",
    tags: ["Scraper", "Downloader", "TikTok"],
  },
  {
    slug: "instadlp-scraper",
    title: "InstaDLP Scraper — Instagram Post & Reel",
    file: "instadlp.js",
    desc: "Metadata lengkap (caption, likes, uploader) + link download video/foto carousel lewat instadlp.com. Tanpa browser.",
    tags: ["Scraper", "Downloader", "Instagram"],
  },
  {
    slug: "youtube-scraper",
    title: "SaveTube.co Scraper — YouTube MP4 & MP3",
    file: "savetubeco.js",
    desc: "Scrape savetube.co: payload terenkripsi AES-128-CBC di-dekrip murni, format video + MP3 lewat endpoint /download. Butuh Chromium.",
    tags: ["Scraper", "AES", "YouTube"],
  },
  {
    slug: "savetube-scraper",
    title: "SaveTube.io Scraper — Douyin & TikTok",
    file: "savetube.js",
    desc: "Provider pertama kita: bedah API ajaxSearch savetube.io untuk MP4, MP4 HD, dan MP3 Douyin/TikTok.",
    tags: ["Scraper", "Downloader", "Douyin"],
  },
  {
    slug: "snapinsta-scraper",
    title: "SnapInsta Scraper — Instagram (fallback)",
    file: "snapinsta.js",
    desc: "Lewati Cloudflare challenge pakai headless Chromium, decode packer base-N tanpa eval, foto semua ukuran + reel.",
    tags: ["Scraper", "Chromium", "Instagram"],
  },
  {
    slug: "spotify-scraper",
    title: "Spotify Scraper — Metadata, Search & Preview 30s",
    file: "spotify.js",
    desc: "Search lewat halaman publik + metadata & preview 30 detik resmi dari embed. Tanpa download full-track.",
    tags: ["Scraper", "Metadata", "Spotify"],
  },
  {
    slug: "genmail-inbox",
    title: "GenMail — Inbox Reader generator.email",
    file: "genmail.js",
    desc: "Baca inbox temporary generator.email: cookie session manual, redirect manual, auto-retry rate limit.",
    tags: ["Scraper", "Inbox", "Email"],
  },
  {
    slug: "roblox-stalk",
    title: "Roblox Stalk — Profil Publik Player",
    file: "robloxstalk.js",
    desc: "Stalk profil publik Roblox: identitas, bio, tanggal gabung, status ban, temen/followers, grup, dan avatar.",
    tags: ["Stalk", "Roblox", "Profil"],
  },
  {
    slug: "genshin-stalk",    title: "Genshin & Star Rail Stalk — Profil Player",
    file: "genshinstalk.js",
    desc: "Stalk profil publik Genshin Impact / Star Rail via enka.network: nickname, level, signature, achievement, abyss, avatar.",
    tags: ["Stalk", "Genshin", "Star Rail"],
  },
  {
    slug: "minecraft-stalk",
    title: "Minecraft Stalk — Akun & Server",
    file: "mcstalk.js",
    desc: "Stalk akun Minecraft (UUID, skin, cape) via Mojang API + cek status server (pemain, MOTD, versi) via mcsrvstat.",
    tags: ["Stalk", "Minecraft", "Server"],
  },
  {
    slug: "iqc",
    title: "IQC — iPhone Fake Chat Generator",
    file: "iqc.js",
    desc: "Generate fake chat iMessage (dark mode): single atau multi-bubble (me:/them:), output SVG self-contained — tanpa API eksternal, tanpa dependency.",
    tags: ["Canvas", "IQC", "Fake Chat", "SVG"],
  },
  {
    slug: "amfinder",
    title: "AM Preset Finder — Cari Preset di TikTok",
    file: "amfinder.js",
    desc: "Cari link preset Alight Motion dari video TikTok: judul, bio, komentar, balasan, sampai rantai shortlink vt. Via API tikwm.",
    tags: ["Scraper", "Alight Motion", "Preset"],
  },
  {
    slug: "x-downloader",
    title: "X (Twitter) Downloader — Video & Foto",
    file: "xtweet.js",
    desc: "Ambil video multi-kualitas (270p-720p, m3u8) dan foto dari status X/Twitter via API publik FixTweet, plus statistik tweet.",
    tags: ["Scraper", "Downloader", "X"],
  },
  {
    slug: "mediafire-downloader",
    title: "MediaFire Downloader — Direct Link Resolver",
    file: "mediafire.js",
    desc: "Resolusi link download langsung dari halaman file MediaFire: nama file, ukuran, direct link. File yang di-flag malware diberi pesan jelas.",
    tags: ["Downloader", "MediaFire", "File"],
  },
  {
    slug: "kick-stalker",
    title: "Kick Stalker — Channel & Live Stream",
    file: "kickstalk.js",
    desc: "Stalk channel Kick: followers, bio, sosmed, status live (judul, penonton, kategori), dan link stream m3u8 saat live.",
    tags: ["Stalk", "Kick", "Live"],
  },
  {
    slug: "igwatcher",
    title: "IGWatcher — Anonymous IG Stalker",
    file: "igwatcher.js",
    desc: "Stalk IG publik lewat REST API igwatcher: profil, posts (carousel + video), stories, highlights. Signature sha256 ala frontend mereka, token page dari HTML.",
    tags: ["Stalk", "Instagram", "Stories"],
  },
  {
    slug: "ytdlp-tracker",
    title: "yt-dlp Release Tracker",
    file: "ytdlp.js",
    desc: "Lacak rilis terbaru yt-dlp via GitHub API: versi, tanggal, changelog, dan link unduhan Windows/Linux/macOS.",
    tags: ["Scraper", "GitHub", "yt-dlp"],
  },
  {
    slug: "svg-to-am-xml",
    title: "SVG ke XML — Konverter Alight Motion",
    file: "svg2amxml.js",
    desc: "Konversi SVG (rect, circle, ellipse, line) ke scene XML Alight Motion (amver 106) — self-contained, format sesuai skema komunitas.",
    tags: ["Tools", "SVG", "Alight Motion"],
  },
];

export function findSnippet(slug) {
  return SNIPPETS.find((s) => s.slug === slug);
}

/** URL raw file di GitHub */
export function rawUrl(file) {
  return `https://raw.githubusercontent.com/hamzlinn/codeku-hammxd/main/src/${file}`;
}
