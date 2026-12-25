"use client";
import React, { useState } from "react";
import { CheckCircle2, Loader2, Send } from "lucide-react";
import { submitContactMessage } from "@/lib/user/data";
import { validateContact } from "@/lib/utilities/logic";

/* Public contact form. Submissions are validated again server-side in the
   submit_contact_message RPC (length, honeypot, rate limits, owner opt-in).
   The owner's email is never exposed by this form. */
export default function ContactForm({ slug, dark }: { slug: string; dark?: boolean }) {
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "", honeypot: "" });
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState("");
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }));
  const inputCls = `mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-violet-500/40 ${
    dark ? "bg-white/5 border-white/15 text-white placeholder:text-white/40"
         : "bg-white border-slate-300 text-slate-900 placeholder:text-slate-400"}`;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateContact(form);
    if (err) { setError(err); setState("error"); return; }
    setState("sending"); setError("");
    try {
      await submitContactMessage(slug, form);
      setState("sent");
    } catch (ex: any) {
      setError(ex?.message ?? "Message could not be sent. Please try again.");
      setState("error");
    }
  };

  if (state === "sent") return (
    <div className="text-center py-8" role="status">
      <CheckCircle2 size={36} className="mx-auto text-emerald-500" />
      <p className="font-display font-bold text-lg mt-3">Message sent</p>
      <p className="text-sm opacity-70 mt-1">Thanks for reaching out — it landed in the owner&apos;s private inbox.</p>
      <button type="button" onClick={() => { setForm({ name: "", email: "", subject: "", message: "", honeypot: "" }); setState("idle"); }}
        className="mt-4 text-sm font-semibold underline">Send another message</button>
    </div>
  );

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div className="grid sm:grid-cols-2 gap-4">
        <label className="block text-sm font-medium">Your name
          <input value={form.name} onChange={set("name")} required maxLength={80} autoComplete="name"
            className={inputCls} placeholder="Jane Smith" /></label>
        <label className="block text-sm font-medium">Your email
          <input value={form.email} onChange={set("email")} required type="email" maxLength={160} autoComplete="email"
            className={inputCls} placeholder="jane@example.com" /></label>
      </div>
      <label className="block text-sm font-medium">Subject
        <input value={form.subject} onChange={set("subject")} required maxLength={120}
          className={inputCls} placeholder="Project enquiry" /></label>
      <label className="block text-sm font-medium">Message
        <textarea value={form.message} onChange={set("message")} required rows={5} maxLength={4000}
          className={inputCls} placeholder="Tell me about your project or opportunity…" />
        <span className="block text-xs opacity-60 mt-1">{form.message.length}/4000 characters</span></label>
      {/* Honeypot: hidden from humans, bots fill it and get rejected server-side */}
      <label className="absolute -left-[9999px] top-auto w-px h-px overflow-hidden" aria-hidden="true">
        Company website
        <input value={form.honeypot} onChange={set("honeypot")} tabIndex={-1} autoComplete="off" />
      </label>
      {state === "error" && <p className="text-sm text-red-500" role="alert">{error}</p>}
      <button type="submit" disabled={state === "sending"}
        className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-violet-600 px-6 py-3 font-semibold text-white disabled:opacity-50">
        {state === "sending" ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
        {state === "sending" ? "Sending…" : "Send message"}
      </button>
      <p className="text-xs opacity-60">Your message goes to the portfolio owner&apos;s private inbox. Their email address stays hidden.</p>
    </form>
  );
}
