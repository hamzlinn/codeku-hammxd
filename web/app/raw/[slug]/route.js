import { readFile } from "node:fs/promises";
import path from "node:path";
import { SNIPPETS, findSnippet } from "../../snippets.js";

/**
 * Route /raw/<slug> — isi file source apa adanya (text/plain).
 * Di-render statis saat build (baca dari folder src/), jadi tetap bekerja
 * walaupun repo GitHub nya private.
 */

export const dynamic = "force-static";

export function generateStaticParams() {
  return SNIPPETS.map((s) => ({ slug: s.slug }));
}

export async function GET(_request, { params }) {
  const { slug } = await params;
  const snippet = findSnippet(slug);
  if (!snippet) {
    return new Response("not found", { status: 404 });
  }
  try {
    const code = await readFile(
      path.join(process.cwd(), "..", "src", snippet.file),
      "utf8"
    );
    return new Response(code, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return new Response("gagal membaca file", { status: 500 });
  }
}
