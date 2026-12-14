"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { MessageCircle, MessagesSquare, Send } from "lucide-react";
import PageHeader from "@/components/shared/PageHeader";
import EmptyState from "@/components/shared/EmptyState";
import LoadingSkeleton from "@/components/shared/LoadingSkeleton";

interface BrandSummary {
  id: string;
  companyName: string | null;
  website: string | null;
  industry: string | null;
}

interface CreatorConversation {
  id: string;
  brandId: string;
  brand: BrandSummary;
  lastMessage?: CreatorMessage | null;
  messages?: CreatorMessage[];
  updatedAt: string;
}

interface CreatorMessage {
  id: string;
  content: string;
  senderRole: string;
  createdAt: string;
}

export default function MessagesPage() {
  const [conversations, setConversations] = useState<CreatorConversation[]>([]);
  const [activeConversation, setActiveConversation] = useState<CreatorConversation | null>(null);
  const [messages, setMessages] = useState<CreatorMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const historyRef = useRef<HTMLDivElement>(null);

  const openConversation = useCallback(async (brandId: string) => {
    setError("");
    const response = await fetch(`/api/creator/messages?brandId=${encodeURIComponent(brandId)}`, { cache: "no-store" });
    if (!response.ok) throw new Error("Unable to load this conversation. Please try again.");
    const data = await response.json();
    const conversation = data.activeConversation as CreatorConversation | null;
    if (!conversation) throw new Error("Conversation not found.");
    setActiveConversation(conversation);
    setMessages(conversation.messages ?? []);
  }, []);

  const fetchConversations = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/creator/messages", { headers: { Accept: "application/json" }, cache: "no-store" });
      if (!response.ok) throw new Error("Unable to load messages. Please try again.");
      const data = await response.json();
      const list = (data.conversations ?? []) as CreatorConversation[];
      setConversations(list);
      if (list.length) {
        await openConversation(list[0].brandId);
      } else {
        setActiveConversation(null);
        setMessages([]);
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to load messages.");
    } finally {
      setLoading(false);
    }
  }, [openConversation]);

  useEffect(() => {
    const timer = window.setTimeout(() => void fetchConversations(), 0);
    return () => window.clearTimeout(timer);
  }, [fetchConversations]);

  useEffect(() => {
    const history = historyRef.current;
    if (history) history.scrollTop = history.scrollHeight;
  }, [messages]);

  const sendMessage = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!activeConversation || !draft.trim() || sending) return;
    setSending(true);
    setError("");
    try {
      const response = await fetch("/api/creator/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ brandId: activeConversation.brandId, content: draft.trim() }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to send your message.");
      setMessages((current) => [...current, result.message]);
      setConversations((current) => current.map((conversation) => conversation.brandId === activeConversation.brandId
        ? { ...conversation, lastMessage: result.message, updatedAt: result.message.createdAt }
        : conversation));
      setDraft("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to send your message.");
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return <div className="space-y-5 px-4 py-6 sm:px-6 lg:px-8 lg:py-8"><PageHeader eyebrow="Creator workspace" title="Messages" subtitle="Keep campaign conversations and partnership updates together." /><LoadingSkeleton variant="table" count={4} /></div>;
  }

  return (
    <div className="space-y-5 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader eyebrow="Creator workspace" title="Messages" subtitle="Keep campaign conversations and partnership updates together." />
      {error && <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"><span>{error}</span><button type="button" onClick={() => void fetchConversations()} className="font-semibold underline">Try again</button></div>}
      <section aria-label="Messaging workspace" className="grid min-h-[min(32rem,65vh)] grid-cols-[minmax(0,1fr)] overflow-hidden rounded-2xl border border-[var(--color-rule)] bg-[var(--color-paper)] shadow-sm lg:grid-cols-[minmax(16rem,0.8fr)_minmax(0,1.4fr)]">
        <aside className="min-w-0 border-b border-[var(--color-rule)] bg-[var(--color-paper)] p-5 lg:border-b-0 lg:border-r">
          <div className="mb-4 flex items-center gap-2"><MessagesSquare className="h-4 w-4 text-[var(--color-accent)]" aria-hidden="true" /><h2 className="text-sm font-semibold text-[var(--color-ink)]">Conversations</h2></div>
          {conversations.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[var(--color-rule)] bg-[var(--color-paper-2)] px-4 py-5 text-sm leading-6 text-[var(--color-muted)]">No brand conversations yet. A brand can start a conversation from your creator profile or campaign application.</p>
          ) : (
            <div className="space-y-2" aria-label="Brand conversations">
              {conversations.map((conversation) => {
                const name = conversation.brand.companyName || "Brand";
                const active = activeConversation?.brandId === conversation.brandId;
                return <button key={conversation.id} type="button" onClick={() => void openConversation(conversation.brandId).catch((cause) => setError(cause instanceof Error ? cause.message : "Unable to load this conversation."))} aria-pressed={active} className={`w-full rounded-xl border p-3 text-left transition-colors ${active ? "border-[var(--color-accent)] bg-[var(--color-accent-soft)]" : "border-[var(--color-rule)] bg-white hover:bg-[var(--color-paper-2)]"}`}>
                  <span className="flex items-start justify-between gap-3"><span className="min-w-0"><span className="block truncate text-sm font-semibold text-[var(--color-ink)]">{name}</span><span className="mt-1 block truncate text-xs text-[var(--color-muted)]">{conversation.lastMessage?.content || conversation.brand.industry || "Conversation started"}</span></span><span className="shrink-0 text-[10px] text-[var(--color-muted)]">{new Date(conversation.updatedAt).toLocaleDateString()}</span></span>
                </button>;
              })}
            </div>
          )}
        </aside>
        <div className="flex min-h-64 min-w-0 flex-col p-4 sm:p-6">
          {activeConversation ? (
            <>
              <header className="border-b border-[var(--color-rule)] pb-4"><h2 className="text-sm font-semibold text-[var(--color-ink)]">{activeConversation.brand.companyName || "Brand"}</h2>{activeConversation.brand.industry && <p className="mt-1 text-xs text-[var(--color-muted)]">{activeConversation.brand.industry}</p>}</header>
              <div ref={historyRef} className="min-w-0 flex-1 space-y-3 overflow-y-auto py-5" role="log" aria-label="Message history">
                {messages.length === 0 ? <p className="py-8 text-center text-sm text-[var(--color-muted)]">No messages yet. Send a reply to start the conversation.</p> : messages.map((message) => <div key={message.id} className={`flex ${message.senderRole === "CREATOR" ? "justify-end" : "justify-start"}`}><div className={`min-w-0 max-w-[85%] rounded-2xl px-4 py-3 text-sm ${message.senderRole === "CREATOR" ? "rounded-br-sm bg-[var(--color-accent)] text-white" : "rounded-bl-sm bg-[var(--color-paper-2)] text-[var(--color-ink)]"}`}><p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{message.content}</p><time className="mt-1 block text-right text-[10px] opacity-70">{new Date(message.createdAt).toLocaleString()}</time></div></div>)}
              </div>
              <form onSubmit={sendMessage} className="flex items-center gap-2 border-t border-[var(--color-rule)] pt-4"><label className="sr-only" htmlFor="creator-message">Write a message</label><input id="creator-message" type="text" maxLength={4000} value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Write a reply…" className="h-11 min-w-0 flex-1 rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper)] px-4 text-sm text-[var(--color-ink)] outline-none focus:border-[var(--color-accent)] focus:ring-2 focus:ring-purple-100" /><button type="submit" disabled={!draft.trim() || sending} className="inline-flex h-11 items-center gap-2 rounded-xl bg-[var(--color-accent)] px-4 text-sm font-semibold text-white transition hover:bg-[var(--color-accent-deep)] disabled:cursor-not-allowed disabled:opacity-50"><Send className="h-4 w-4" aria-hidden="true" />{sending ? "Sending" : "Send"}</button></form>
            </>
          ) : <EmptyState icon={<MessageCircle className="h-6 w-6" aria-hidden="true" />} title="No conversation selected" description="Brand conversations will appear here when a brand contacts you." action={<Link href="/dashboard/creator/my-applications" className="inline-flex h-10 items-center rounded-xl bg-[var(--color-accent)] px-4 text-sm font-semibold text-white hover:bg-[var(--color-accent-deep)]">View applications</Link>} />}
        </div>
      </section>
    </div>
  );
}
