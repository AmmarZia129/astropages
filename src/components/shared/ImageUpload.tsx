"use client";
import React, { useRef, useState } from "react";
import { ImagePlus, Loader2, RefreshCw, Trash2, TriangleAlert } from "lucide-react";
import { useApp } from "@/lib/store";
import { browserClient, supabaseConfigured } from "@/lib/supabase/client";

const MAX_BYTES = 2 * 1024 * 1024; // 2 MB

export default function ImageUpload({
  value,
  onChange,
  label,
}: {
  value: string;
  onChange: (url: string) => void;
  label: string;
}) {
  const { demo, user } = useApp();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const pick = () => inputRef.current?.click();

  async function handleFile(file: File | undefined) {
    setError("");
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("That file is not an image. Choose a JPG, PNG, WebP or GIF.");
      return;
    }
    if (file.size > MAX_BYTES) {
      setError(`Image is ${(file.size / 1024 / 1024).toFixed(1)} MB — the limit is 2 MB.`);
      return;
    }
    setBusy(true);
    try {
      if (!demo && supabaseConfigured) {
        const sb = browserClient();
        if (!sb) throw new Error("Storage is not configured.");
        if (!user) throw new Error("Sign in before uploading an image.");
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
        const path = `${user.id}/${Date.now()}-${safeName}`;
        const { error: upErr } = await sb.storage
          .from("avatars")
          .upload(path, file, { contentType: file.type, upsert: false });
        if (upErr) throw new Error(upErr.message);
        const { data } = sb.storage.from("avatars").getPublicUrl(path);
        onChange(data.publicUrl);
      } else {
        // Demo / no Supabase: keep the image locally as a data URL.
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = () => reject(new Error("Could not read that image."));
          reader.readAsDataURL(file);
        });
        onChange(dataUrl);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed. Try again.");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div>
      <span className="block text-xs font-semibold uppercase tracking-wider text-muted2 mb-1.5">
        {label}
      </span>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        aria-label={label}
        onChange={(e) => void handleFile(e.target.files?.[0])}
      />
      <div className="flex items-center gap-4">
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={value}
            alt={`${label} preview`}
            className="w-20 h-20 rounded-2xl object-cover border border-border shrink-0"
          />
        ) : (
          <button
            type="button"
            onClick={pick}
            disabled={busy}
            className="w-20 h-20 rounded-2xl border border-dashed border-border bg-ink/60 grid place-items-center text-muted2 hover:border-accent/60 hover:text-accent transition shrink-0 disabled:opacity-50"
            aria-label={`Upload ${label}`}
          >
            {busy ? <Loader2 size={22} className="animate-spin" /> : <ImagePlus size={22} />}
          </button>
        )}
        <div className="min-w-0">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={pick}
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-mist hover:bg-muted transition disabled:opacity-50"
            >
              {busy ? (
                <Loader2 size={13} className="animate-spin" />
              ) : value ? (
                <RefreshCw size={13} />
              ) : (
                <ImagePlus size={13} />
              )}
              {busy ? "Uploading…" : value ? "Replace" : "Upload image"}
            </button>
            {value && (
              <button
                type="button"
                onClick={() => {
                  setError("");
                  onChange("");
                }}
                disabled={busy}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/30 px-3 py-1.5 text-xs font-semibold text-red-600 dark:text-red-300 hover:bg-red-500/10 transition disabled:opacity-50"
              >
                <Trash2 size={13} /> Delete
              </button>
            )}
          </div>
          <p className="text-xs text-muted2 mt-2">
            JPG, PNG, WebP or GIF, up to 2 MB.
            {demo ? " Demo mode: stored locally in your browser." : ""}
          </p>
        </div>
      </div>
      {error && (
        <p className="flex items-start gap-1.5 text-xs text-red-600 dark:text-red-300 mt-2" role="alert">
          <TriangleAlert size={13} className="mt-0.5 shrink-0" /> {error}
        </p>
      )}
    </div>
  );
}
