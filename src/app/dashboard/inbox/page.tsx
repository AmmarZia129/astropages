"use client";
import Shell from "@/components/dashboard/Shell";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Archive, ArrowLeft, Inbox, Mail, MailOpen, Reply, RotateCcw, Search, Trash2 } from "lucide-react";
import { Btn, Card, Confirm, Skeleton, inputCls, useToast } from "@/components/ui/ui";
import { useApp } from "@/lib/store";
import {
  deleteMessage, fetchMessages, setMessageStatus,
  type ContactMessage,
} from "@/lib/user/data";

type MessageStatus = ContactMessage["status"];
const FILTERS: { id: MessageStatus | "all"; label: string }[] = [
  { id: "all", label: "All" }, { id: "unread", label: "Unread" },
  { id: "read", label: "Read" }, { id: "archived", label: "Archived" },
];

export default function InboxPage() {
  const { user, flags } = useApp();
  const toast = useToast();
  const [messages, setMessages] = useState<ContactMessage[] | null>(null);
  const [error, setError] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filter, setFilter] = useState<MessageStatus | "all">("all");
  const [query, setQuery] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<ContactMessage | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    setError("");
    try { setMessages(await fetchMessages(user.id)); }
    catch (e: any) { setError(e?.message ?? "Messages could not be loaded."); setMessages([]); }
  }, [user]);
  useEffect(() => { void load(); }, [load]);

  const unread = (messages ?? []).filter(m => m.status === "unread").length;
  const visible = useMemo(() => (messages ?? []).filter(m =>
    (filter === "all" ? m.status !== "archived" : m.status === filter) &&
    (!query || `${m.sender_name} ${m.sender_email} ${m.subject} ${m.message}`.toLowerCase().includes(query.toLowerCase()))
  ), [messages, filter, query]);
  const selected = (messages ?? []).find(m => m.id === selectedId) ?? null;

  const setStatus = async (m: ContactMessage, status: MessageStatus) => {
    setMessages(list => (list ?? []).map(x => x.id === m.id ? { ...x, status } : x));
    try { await setMessageStatus(m.id, status); }
    catch { toast("Could not update the message.", "err"); void load(); }
  };
  const open = (m: ContactMessage) => {
    setSelectedId(m.id);
    if (m.status === "unread") void setStatus(m, "read");
  };

  if (!flags.contact_form) return (
    <Shell title="Inbox"><Card className="p-8 text-center">
      <Inbox className="mx-auto text-muted2" size={32} />
      <h1 className="font-display font-bold text-xl mt-3">Inbox is turned off</h1>
      <p className="text-sm text-muted2 mt-2">The platform administrator has disabled contact forms.</p>
    </Card></Shell>
  );

  const detail = selected && (
    <Card className="p-6">
      <button type="button" onClick={() => setSelectedId(null)}
        className="lg:hidden inline-flex items-center gap-1.5 text-sm font-semibold mb-4">
        <ArrowLeft size={15} />Back to messages</button>
      <h2 className="font-display font-bold text-xl">{selected.subject}</h2>
      <p className="text-sm text-muted2 mt-2">
        From <strong className="text-mist">{selected.sender_name}</strong> · {selected.sender_email}<br />
        {new Date(selected.created_at).toLocaleString()} · via /p/{selected.slug}
      </p>
      <div className="mt-5 whitespace-pre-wrap leading-relaxed text-[15px] border-t border-border pt-5">
        {selected.message}
      </div>
      <div className="flex flex-wrap gap-2 mt-6">
        <Btn href={`mailto:${selected.sender_email}?subject=${encodeURIComponent("Re: " + selected.subject)}`}>
          <Reply size={15} />Reply by email</Btn>
        {selected.status !== "archived"
          ? <Btn variant="ghost" onClick={() => void setStatus(selected, "archived")}><Archive size={15} />Archive</Btn>
          : <Btn variant="ghost" onClick={() => void setStatus(selected, "read")}><RotateCcw size={15} />Restore</Btn>}
        <Btn variant="ghost" onClick={() => void setStatus(selected, selected.status === "unread" ? "read" : "unread")}>
          {selected.status === "unread" ? <MailOpen size={15} /> : <Mail size={15} />}
          Mark {selected.status === "unread" ? "read" : "unread"}</Btn>
        <Btn variant="danger" onClick={() => setConfirmDelete(selected)}><Trash2 size={15} />Delete</Btn>
      </div>
      <p className="text-xs text-muted2 mt-4">
        Reply opens your own email app — AstroPages does not send email for you.
        Messages are private to you and never shown publicly.
      </p>
    </Card>
  );

  return (
    <Shell title="Inbox"><div>
      <div className="flex flex-wrap items-center gap-3 mb-5">
        <h1 className="font-display font-bold text-2xl">Inbox</h1>
        {unread > 0 && <span className="rounded-full bg-accent/20 text-accent text-xs font-bold px-2.5 py-1">{unread} unread</span>}
        <span className="flex-1" />
        <Link href="/dashboard/portfolios/main/edit?tab=settings" className="text-sm font-semibold text-accent hover:underline">
          Contact form settings</Link>
      </div>
      <div className="flex flex-wrap gap-2 mb-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted2" />
          <input className={`${inputCls} pl-9`} value={query} onChange={e => setQuery(e.target.value)}
            placeholder="Search sender, subject or message…" aria-label="Search messages" />
        </div>
        <div className="flex gap-1.5" role="group" aria-label="Filter messages">
          {FILTERS.map(f => (
            <button key={f.id} type="button" onClick={() => setFilter(f.id)} aria-pressed={filter === f.id}
              className={`rounded-xl px-3.5 py-2 text-sm font-medium ${filter === f.id ? "bg-accent/20 text-accent border border-accent/40" : "border border-border text-muted2 hover:bg-muted"}`}>
              {f.label}</button>
          ))}
        </div>
      </div>
      {error && <Card className="p-5 mb-4 text-sm text-red-600 dark:text-red-300" role="alert">
        {error} <button type="button" className="font-bold underline ml-2" onClick={() => void load()}>Retry</button></Card>}
      {messages === null ? <Skeleton className="h-64" /> : (
        <div className="grid lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-5 items-start">
          <Card className={`overflow-hidden ${selected ? "hidden lg:block" : ""}`}>
            {visible.length === 0 ? (
              <div className="p-10 text-center">
                <Inbox className="mx-auto text-muted2" size={30} />
                <p className="font-display font-bold mt-3">No messages here</p>
                <p className="text-sm text-muted2 mt-1">
                  {query ? "Nothing matches your search." :
                    "When visitors use your portfolio contact form, their messages land here."}</p>
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {visible.map(m => (
                  <li key={m.id}>
                    <button type="button" onClick={() => open(m)} aria-current={selectedId === m.id}
                      className={`w-full text-left px-4 py-3.5 hover:bg-muted/60 ${selectedId === m.id ? "bg-accent/10" : ""}`}>
                      <span className="flex items-center gap-2">
                        {m.status === "unread" && <span className="w-2 h-2 rounded-full bg-accent shrink-0" aria-label="Unread" />}
                        <span className={`flex-1 truncate text-sm ${m.status === "unread" ? "font-bold" : "font-medium"}`}>{m.sender_name}</span>
                        <span className="text-xs text-muted2 shrink-0">
                          {new Date(m.created_at).toLocaleDateString()}</span>
                      </span>
                      <span className={`block truncate text-sm mt-0.5 ${m.status === "unread" ? "font-semibold" : "text-muted2"}`}>{m.subject}</span>
                      <span className="block truncate text-xs text-muted2 mt-0.5">{m.message}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <div className={selected ? "" : "hidden lg:block"}>
            {detail ?? (
              <Card className="p-10 text-center text-sm text-muted2">
                <Mail className="mx-auto mb-3" size={26} />
                Select a message to read it here.
              </Card>
            )}
          </div>
        </div>
      )}
      <Confirm open={!!confirmDelete} title="Delete this message?"
        body="The message will be permanently removed from your inbox."
        onCancel={() => setConfirmDelete(null)}
        onConfirm={() => {
          const m = confirmDelete!; setConfirmDelete(null);
          setMessages(list => (list ?? []).filter(x => x.id !== m.id));
          if (selectedId === m.id) setSelectedId(null);
          void deleteMessage(m.id).then(() => toast("Message deleted."))
            .catch(() => { toast("Delete failed.", "err"); void load(); });
        }} />
    </div></Shell>
  );
}
