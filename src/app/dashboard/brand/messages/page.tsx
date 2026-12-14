"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, Search, MessageCircle } from "lucide-react";
import PageHeader from "@/components/shared/PageHeader";
import LoadingSkeleton from "@/components/shared/LoadingSkeleton";

interface Conversation {
  id: string;
  creatorId: string;
  creator: {
    id: string;
    username: string | null;
    displayName?: string | null;
    avatarUrl?: string | null;
    niche?: string | null;
  };
  lastMessage?: {
    id: string;
    content: string;
    senderRole: string;
    createdAt: string;
  };
  updatedAt: string;
}

interface Message {
  id: string;
  content: string;
  senderRole: string;
  createdAt: string;
}

export default function MessagesPage() {
  const searchParams = useSearchParams();
  const requestedCreatorId = searchParams.get("creatorId");
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversation, setActiveConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const historyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const history = historyRef.current;
    if (history) history.scrollTop = history.scrollHeight;
  }, [messages]);

  const fetchConversations = useCallback(async () => {
    try {
      const url = requestedCreatorId
        ? `/api/brand/messages?creatorId=${encodeURIComponent(requestedCreatorId)}`
        : "/api/brand/messages";
      const res = await fetch(url, {
        headers: { Accept: "application/json" },
        cache: "no-store",
      });
      if (!res.ok) throw new Error("Unable to load messages.");
      const data = await res.json();
      setConversations(data.conversations ?? []);
      if (data.activeConversation) {
        setActiveConversation({
          id: data.activeConversation.id,
          creatorId: data.activeConversation.creator.id,
          creator: data.activeConversation.creator,
          lastMessage: data.activeConversation.messages.at(-1),
          updatedAt: new Date().toISOString(),
        });
        setMessages(data.activeConversation.messages);
      } else if (requestedCreatorId) {
        const creatorResponse = await fetch(`/api/creators/${encodeURIComponent(requestedCreatorId)}`, { cache: "no-store" });
        if (!creatorResponse.ok) throw new Error("Creator conversation was not found.");
        const creatorData = await creatorResponse.json();
        const creator = creatorData.profile;
        if (creator?.id) {
          setActiveConversation({
            id: creator.id,
            creatorId: creator.id,
            creator: {
              id: creator.id,
              username: creator.username,
              displayName: creator.displayName,
              avatarUrl: creator.avatarUrl,
              niche: creator.niche,
            },
            updatedAt: new Date().toISOString(),
          });
          setMessages([]);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, [requestedCreatorId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchConversations();
  }, [fetchConversations]);

  const selectConversation = (conv: Conversation) => {
    setActiveConversation(conv);
    void fetch(`/api/brand/messages?creatorId=${encodeURIComponent(conv.creator.id)}`, { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Unable to load this conversation.");
        const data = await response.json();
        setMessages(data.activeConversation?.messages ?? []);
      })
      .catch((cause) => setError(cause instanceof Error ? cause.message : "Unable to load this conversation."));
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !activeConversation) return;

    try {
      const res = await fetch("/api/brand/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ creatorId: activeConversation.creatorId, content: newMessage.trim() }),
      });
      if (!res.ok) throw new Error("Unable to send message.");
      const data = await res.json();
      setMessages((prev) => [...prev, data.message]);
      setConversations((previous) => {
        const existing = previous.find((conversation) => conversation.creator.id === activeConversation.creator.id);
        const updated: Conversation = {
          id: data.message.conversationId,
          creatorId: activeConversation.creator.id,
          creator: activeConversation.creator,
          lastMessage: data.message,
          updatedAt: data.message.createdAt,
        };
        return [updated, ...previous.filter((conversation) => conversation.id !== existing?.id)];
      });
      setNewMessage("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to send message.");
    }
  };

  if (loading) {
    return (
      <div className="space-y-5 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <PageHeader eyebrow="Brand workspace" title="Messages" subtitle="Communicate with creators about collaborations and campaigns." />
        <LoadingSkeleton variant="table" count={5} />
      </div>
    );
  }

  return (
    <div className="space-y-5 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader eyebrow="Brand workspace" title="Messages" subtitle="Communicate with creators about collaborations and campaigns." action={<Link href="/dashboard/brand/discover-creators" className="inline-flex h-10 items-center gap-2 rounded-xl border border-[var(--color-rule)] px-4 text-sm font-semibold text-[var(--color-accent)] hover:bg-[var(--color-paper-2)]"><ArrowRight className="h-4 w-4" />Browse Creators</Link>} />

      <div className="flex flex-col lg:flex-row gap-6">
        <div className="min-w-0 flex-1 lg:w-1/3">
          <div className="rounded-card border border-[var(--color-rule)] bg-[var(--color-paper)] shadow-sm overflow-hidden flex flex-col h-[min(70vh,760px)] min-h-[420px]">
            <div className="p-4 border-b border-[var(--color-rule)]">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--color-muted)]" />
                <input
                  type="search"
                  placeholder="Search conversations..."
                  className="w-full h-9 pl-9 pr-3 rounded-pill border border-[var(--color-rule)] bg-[var(--color-paper-2)] text-sm text-[var(--color-ink)] outline-none focus:border-[var(--color-accent)] focus:ring-1 focus:ring-[var(--color-accent)] transition-colors"
                />
              </div>
            </div>
            <div className="flex-1 overflow-y-auto">
              {conversations.length === 0 ? (
                <div className="p-8 text-center">
                  <MessageCircle className="w-8 h-8 text-[var(--color-muted)] mb-3" />
                  <p className="text-sm text-[var(--color-muted)]">No conversations yet</p>
                  <p className="text-xs text-[var(--color-muted)] mt-1">
                    Start a conversation with a creator to collaborate.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-[var(--color-rule)]">
                  {conversations.map((conv) => (
                    <div
                      key={conv.id}
                      onClick={() => selectConversation(conv)}
                      className={`p-4 cursor-pointer transition-colors hover:bg-[var(--color-paper-2)] ${
                        !activeConversation || activeConversation.creator.id !== conv.creator.id
                          ? "bg-[var(--color-paper)]"
                          : "bg-[var(--color-paper-2)] border-l-2 border-[var(--color-accent)]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 rounded-full bg-[var(--color-paper-2)] flex items-center justify-center text-[var(--color-accent)] font-semibold text-sm">
                            {conv.creator.displayName?.charAt(0) || conv.creator.username?.charAt(0).toUpperCase() || "C"}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold text-[var(--color-ink)] truncate">
                              {conv.creator.displayName || conv.creator.username || "Creator"}
                            </p>
                            <p className="text-xs text-[var(--color-muted)] truncate">
                              {conv.creator.username ? `@${conv.creator.username}` : "Creator profile"}{conv.creator.niche ? ` · ${conv.creator.niche}` : ""}
                            </p>
                          </div>
                        </div>
                        <span className="text-xs text-[var(--color-muted)]">
                          {new Date(conv.updatedAt).toLocaleDateString()}
                        </span>
                      </div>
                      {conv.lastMessage && (
                        <p className="mt-1 text-xs text-[var(--color-muted)] truncate">
                          {conv.lastMessage.content}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="min-w-0 flex-1 lg:w-2/3">
          {activeConversation ? (
            <div className="rounded-card border border-[var(--color-rule)] bg-[var(--color-paper)] shadow-sm overflow-hidden flex flex-col h-[calc(100vh-120px)]">
              <div className="p-4 border-b border-[var(--color-rule)] flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-[var(--color-paper-2)] flex items-center justify-center text-[var(--color-accent)] font-semibold text-sm">
                    {activeConversation.creator.displayName?.charAt(0) || activeConversation.creator.username?.charAt(0).toUpperCase() || "C"}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[var(--color-ink)]">
                      {activeConversation.creator.displayName || activeConversation.creator.username || "Creator"}
                    </p>
                    <p className="text-xs text-[var(--color-muted)]">{activeConversation.creator.username ? `@${activeConversation.creator.username}` : "Creator profile"}</p>
                  </div>
                </div>
                {activeConversation.creator.username && <Link
                  href={`/dashboard/brand/creators/${activeConversation.creator.username}`}
                  className="text-xs font-display font-semibold text-[var(--color-accent)] hover:underline"
                >View Profile</Link>}
              </div>
              <div ref={historyRef} className="min-w-0 flex-1 space-y-4 overflow-y-auto p-4" role="log" aria-label="Message history">
                {messages.length === 0 ? (
                  <div className="text-center py-10">
                    <p className="text-sm text-[var(--color-muted)]">No messages yet</p>
                    <p className="text-xs text-[var(--color-muted)] mt-1">Start the conversation.</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {messages.map((msg) => (
                      <div
                        key={msg.id}
                        className={`flex ${
                          msg.senderRole === "BRAND" ? "justify-end" : "justify-start"
                        }`}
                      >
                        <div
                          className={`min-w-0 max-w-[80%] whitespace-pre-wrap p-3 text-sm [overflow-wrap:anywhere] ${
                            msg.senderRole === "BRAND"
                              ? "bg-[var(--color-accent)] text-[var(--color-accent-ink)] rounded-tr-none"
                              : "bg-[var(--color-paper-2)] text-[var(--color-ink)] rounded-tl-none"
                          }`}
                        >
                          {msg.content}
                          <div className="text-[10px] mt-1 opacity-60">
                            {msg.senderRole === "BRAND" ? "You" : activeConversation.creator.displayName}
                            • {new Date(msg.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <form onSubmit={sendMessage} className="p-4 border-t border-[var(--color-rule)] bg-[var(--color-paper-2)]">
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder="Type a message..."
                    className="min-w-0 flex-1 h-10 pl-4 pr-4 rounded-pill border border-[var(--color-rule)] bg-[var(--color-paper)] text-sm text-[var(--color-ink)] outline-none focus:border-[var(--color-accent)] focus:ring-1 focus:ring-[var(--color-accent)] transition-colors disabled:opacity-50"
                    disabled={!activeConversation}
                  />
                  <button
                    type="submit"
                    disabled={!newMessage.trim() || !activeConversation}
                    className="rounded-pill bg-[var(--color-accent)] px-4 py-2 text-xs font-semibold text-[var(--color-accent-ink)] transition disabled:opacity-50 disabled:cursor-not-allowed hover:bg-[var(--color-accent-deep)]"
                  >
                    Send
                  </button>
                </div>
                {error && (
                  <p className="mt-2 text-xs text-[var(--color-error)]">{error}</p>
                )}
              </form>
            </div>
          ) : (
            <div className="rounded-card border border-[var(--color-rule)] bg-[var(--color-paper)] p-12 text-center shadow-sm">
              <MessageCircle className="w-10 h-10 text-[var(--color-muted)] mb-4" />
              <p className="text-sm font-semibold text-[var(--color-ink)]">Select a conversation</p>
              <p className="text-xs text-[var(--color-muted)] mt-1">
                Choose a creator from the list to start messaging.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
