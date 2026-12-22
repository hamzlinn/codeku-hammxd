import { NextResponse } from "next/server";
import { pickProvider } from "../../../../src/providers.js";
import { closeBrowser, getBrowser } from "../../../../src/browser.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// batas aman untuk plan Hobby Vercel (maks 60 detik)
export const maxDuration = 60;

const SUPPORTED = [
  "savetube",
  "tiktokio",
  "snapinsta",
  "savetubeco",
  "spotify",
  "instadlp",
];

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "body harus JSON" }, { status: 400 });
  }

  const url = typeof body.url === "string" ? body.url.trim() : "";
  const provider = typeof body.provider === "string" ? body.provider : "auto";

  if (!url) {
    return NextResponse.json({ error: "field url wajib diisi" }, { status: 400 });
  }

  try {
    const mod = pickProvider(url, provider);
    const data = await mod.scrape(url);
    return NextResponse.json({ ok: true, data });
  } catch (err) {
    return NextResponse.json(
      { error: err.message?.slice(0, 300) ?? "scrape gagal" },
      { status: 422 }
    );
  } finally {
    // provider browser (snapinsta/savetubeco/spotify) membuka chromium —
    // tutup antar-request supaya tidak menumpuk
    await closeBrowser().catch(() => {});
  }
}

export async function GET() {
  return NextResponse.json({ providers: SUPPORTED });
}
