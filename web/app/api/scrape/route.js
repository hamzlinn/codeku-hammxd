import { NextResponse } from "next/server";
import { pickProvider } from "../../../../src/providers.js";
import { closeBrowser, isBrowserAvailable } from "../../../../src/browser.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// batas aman untuk plan Hobby Vercel (maks 60 detik)
export const maxDuration = 60;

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
  // daftar provider + ketersediaan sesuai environment:
  // provider berbasis browser nonaktif di serverless (SCRAPER_DISABLE_BROWSER=1)
  const browserOk = isBrowserAvailable();
  const providers = [
    { id: "tiktokio", available: true, browser: false },
    { id: "instadlp", available: true, browser: false },
    { id: "savetube", available: true, browser: false },
    { id: "spotify", available: true, browser: false },
    { id: "savetubeco", available: browserOk, browser: true },
    { id: "snapinsta", available: browserOk, browser: true },
  ];
  return NextResponse.json({
    browserEnabled: browserOk,
    providers,
  });
}
