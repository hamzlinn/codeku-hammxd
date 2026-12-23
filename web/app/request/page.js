"use client";

import { useState } from "react";
import Link from "next/link";
import { Header, Footer } from "../chrome.jsx";

/**
 * Halaman Request — pengunjung menyusun permintaan script,
 * lalu menyalin/membukanya lewat channel WhatsApp admin.
 */
export default function RequestPage() {
  const [nama, setNama] = useState("");
  const [jenis, setJenis] = useState("script baru");
  const [deskripsi, setDeskripsi] = useState("");
  const [copied, setCopied] = useState(false);

  const pesan = [
    `Request ${jenis}`,
    nama ? `Dari: ${nama}` : null,
    deskripsi ? `Detail: ${deskripsi}` : null,
    "",
    "(dikirim lewat halaman request codeku.hammxd.my.id)",
  ]
    .filter(Boolean)
    .join("\n");

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(pesan);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard bisa ditolak */
    }
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Header />

      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-12">
        <h1 className="text-2xl font-semibold tracking-tight">Request Kode</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-fg">
          Minta script atau modul baru ke admin. Isi form, salin pesan nya,
          lalu kirim ke Channel WhatsApp.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            copy();
          }}
          className="mt-8 space-y-4"
        >
          <div>
            <label htmlFor="rq-nama" className="font-mono text-xs text-muted-fg">
              Nama kamu (opsional)
            </label>
            <input
              id="rq-nama"
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              className="mt-1 w-full rounded-xl border border-2 border-black glass px-4 py-2.5 text-sm"
            />
          </div>
          <div>
            <label htmlFor="rq-jenis" className="font-mono text-xs text-muted-fg">
              Jenis request
            </label>
            <select
              id="rq-jenis"
              value={jenis}
              onChange={(e) => setJenis(e.target.value)}
              className="mt-1 w-full rounded-xl border border-2 border-black glass px-4 py-2.5 text-sm"
            >
              <option value="script baru">script baru</option>
              <option value="fitur baru">fitur baru untuk script yang ada</option>
              <option value="perbaikan">perbaikan / bug report</option>
            </select>
          </div>
          <div>
            <label
              htmlFor="rq-deskripsi"
              className="font-mono text-xs text-muted-fg"
            >
              Detail request
            </label>
            <textarea
              id="rq-deskripsi"
              rows={5}
              required
              value={deskripsi}
              onChange={(e) => setDeskripsi(e.target.value)}
              placeholder="Contoh: tambahin provider buat download video dari ..."
              className="mt-1 w-full rounded-xl border border-2 border-black glass px-4 py-2.5 text-sm"
            />
          </div>

          <div className="rounded-xl border border-2 border-black bg-background p-4">
            <p className="font-mono text-xs text-muted-fg">Pesan kamu:</p>
            <pre className="mt-2 whitespace-pre-wrap font-mono text-xs leading-relaxed">
              {pesan}
            </pre>
          </div>

          <div className="flex flex-wrap gap-2 text-xs font-mono">
            <button
              type="submit"
              className="rounded-lg bg-foreground px-4 py-2 font-semibold text-background transition-opacity hover:opacity-85"
            >
              {copied ? "tersalin ✓" : "Salin pesan"}
            </button>
            <a
              href="https://whatsapp.com/channel/0029Vb8RLk6Bqbr1Wopspu3N"
              target="_blank"
              rel="noreferrer"
              className="rounded-lg border border-2 border-black glass px-4 py-2 text-muted-fg transition-colors hover:shadow-[3px_3px_0_#0a0a0a] hover:-translate-y-0.5"
            >
              Buka Channel WhatsApp
            </a>
          </div>
          <p className="text-xs text-muted-fg">
            Request diproses seadanya kemampuan admin — lihat catatan{" "}
            <span className="font-mono">Note: error fix sendiri</span> di
            header setiap script, hehe.
          </p>
        </form>

        <Link
          href="/"
          className="mt-8 inline-block font-mono text-xs text-accent hover:underline"
        >
          kembali ke arsip kode
        </Link>
      </main>

      <Footer />
    </div>
  );
}
