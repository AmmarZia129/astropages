"use client";
import React, { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { Check, Copy, Download, Linkedin, Share2, X } from "lucide-react";
import { Btn, useToast } from "@/components/ui/ui";
import { qrContrastOk, shareIntro } from "@/lib/utilities/logic";
import type { PortfolioData } from "@/types";

/* Share dialog with locally-generated QR (qrcode lib runs in-browser; the
   portfolio URL is never sent to an external QR service). */
const QR_COLORS = ["#111827", "#4C1D95", "#0E7490", "#065F46", "#9A3412", "#9D174D"];

export default function ShareDialog({ open, onClose, data, url }: {
  open: boolean; onClose: () => void; data: PortfolioData; url: string;
}) {
  const toast = useToast();
  const [color, setColor] = useState(QR_COLORS[0]);
  const [png, setPng] = useState("");
  const [copied, setCopied] = useState("");
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!open || !url) return;
    QRCode.toDataURL(url, { width: 640, margin: 2, errorCorrectionLevel: "M",
      color: { dark: color, light: "#FFFFFF" } })
      .then(setPng).catch(() => setPng(""));
    if (canvasRef.current)
      QRCode.toCanvas(canvasRef.current, url, { width: 208, margin: 2,
        color: { dark: color, light: "#FFFFFF" } }).catch(() => {});
  }, [open, url, color]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  const copy = async (text: string, what: string) => {
    try { await navigator.clipboard.writeText(text); setCopied(what); toast(`${what} copied.`); }
    catch { toast("Copy failed — copy it manually.", "err"); }
    setTimeout(() => setCopied(""), 2000);
  };
  const download = (href: string, name: string) => {
    const a = document.createElement("a"); a.href = href; a.download = name; a.click();
  };
  const downloadSvg = async () => {
    try {
      const svg = await QRCode.toString(url, { type: "svg", margin: 2,
        color: { dark: color, light: "#FFFFFF" } });
      download(URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" })),
        `${data.slug || "portfolio"}-qr.svg`);
      toast("QR code downloaded as SVG.");
    } catch { toast("SVG download failed.", "err"); }
  };
  const nativeShare = async () => {
    if (navigator.share) {
      try { await navigator.share({ title: data.name || "My portfolio", text: shareIntro(data, url), url }); }
      catch { /* user cancelled */ }
    } else void copy(url, "Link");
  };

  return (
    <div className="ui-overlay fixed inset-0 z-[110] grid place-items-center bg-black/70 p-4" role="dialog"
      aria-modal="true" aria-label="Share portfolio" onClick={onClose}>
      <div className="ui-modal w-full max-w-md rounded-3xl border border-border bg-card p-6 shadow-card2 max-h-[92vh] overflow-y-auto"
        onClick={e => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display font-extrabold text-xl">Share your portfolio</h2>
            <p className="text-sm text-muted2 mt-0.5">{data.name}{data.title ? ` — ${data.title}` : ""}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close share dialog"
            className="grid place-items-center w-9 h-9 rounded-full border border-border hover:bg-muted shrink-0"><X size={16} /></button>
        </div>

        <div className="mt-5 flex flex-col items-center">
          <div className="rounded-2xl bg-white p-3 border border-border">
            <canvas ref={canvasRef} width={208} height={208} role="img"
              aria-label={`QR code linking to ${url}`} className="block" />
          </div>
          <p className="text-xs text-muted2 mt-2">Scan to open your published portfolio</p>
          <div className="flex items-center gap-2 mt-3" role="group" aria-label="QR code colour">
            {QR_COLORS.map(c => (
              <button key={c} type="button" onClick={() => setColor(c)} aria-pressed={color === c}
                aria-label={`QR colour ${c}`} disabled={!qrContrastOk(c)}
                className={`w-7 h-7 rounded-full border-2 ${color === c ? "border-accent scale-110" : "border-border"}`}
                style={{ background: c }} />
            ))}
          </div>
          <div className="flex gap-2 mt-4">
            <Btn variant="ghost" onClick={() => { if (png) { download(png, `${data.slug || "portfolio"}-qr.png`); toast("QR code downloaded as PNG."); } }}>
              <Download size={15} />PNG</Btn>
            <Btn variant="ghost" onClick={() => void downloadSvg()}><Download size={15} />SVG</Btn>
          </div>
        </div>

        <label className="block mt-5">
          <span className="block text-xs font-semibold uppercase tracking-wider text-muted2 mb-1.5">Public link</span>
          <span className="flex gap-2">
            <input readOnly value={url} aria-label="Public portfolio URL"
              className="flex-1 min-w-0 rounded-xl bg-ink/70 border border-border px-3.5 py-2.5 text-sm text-accent"
              onFocus={e => e.target.select()} />
            <Btn onClick={() => void copy(url, "Link")}>
              {copied === "Link" ? <Check size={15} /> : <Copy size={15} />}Copy</Btn>
          </span>
        </label>

        <div className="grid grid-cols-2 gap-2 mt-4">
          <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`}
            target="_blank" rel="noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-semibold hover:bg-muted">
            <Linkedin size={15} />LinkedIn</a>
          <button type="button" onClick={() => void nativeShare()}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-semibold hover:bg-muted">
            <Share2 size={15} />Share…</button>
        </div>
        <button type="button" onClick={() => void copy(shareIntro(data, url), "Introduction")}
          className="mt-2 w-full inline-flex items-center justify-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-semibold hover:bg-muted">
          {copied === "Introduction" ? <Check size={15} /> : <Copy size={15} />}Copy short introduction</button>
      </div>
    </div>
  );
}
