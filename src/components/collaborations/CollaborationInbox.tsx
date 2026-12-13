"use client";

import { useMemo, useState } from "react";

export type CollaborationMessage = {
  id: string;
  senderId: string;
  text: string;
  createdAt: string;
};

export type CollaborationConversation = {
  id: string;
  participantId: string;
  participantName: string;
  participantRole: "Brand" | "Creator";
  participantHandle: string;
  campaignTitle?: string;
  preview: string;
  unread?: number;
  messages: CollaborationMessage[];
};

type CollaborationInboxProps = {
  currentUserId?: string;
  initialConversations?: CollaborationConversation[];
  onSendMessage?: (
    conversationId: string,
    message: string
  ) => void | Promise<void>;
};

const sampleConversations: CollaborationConversation[] = [
  {
    id: "conversation-1",
    participantId: "brand-1",
    participantName: "Luma Apparel",
    participantRole: "Brand",
    participantHandle: "@lumaapparel",
    campaignTitle: "Summer Style Campaign",
    preview: "We'd love to discuss a collaboration.",
    unread: 1,
    messages: [
      {
        id: "message-1",
        senderId: "brand-1",
        text: "Hi! We discovered your profile and love your content. Would you be interested in collaborating on our summer campaign?",
        createdAt: "10:30 AM",
      },
    ],
  },
  {
    id: "conversation-2",
    participantId: "creator-2",
    participantName: "Ananya Kapoor",
    participantRole: "Creator",
    participantHandle: "@ananyakapoor",
    campaignTitle: "Beauty Launch",
    preview: "I'd love to hear more about the brief.",
    messages: [
      {
        id: "message-2",
        senderId: "creator-2",
        text: "Hello! I'm interested in your upcoming campaign. Could you share the deliverables and timeline?",
        createdAt: "Yesterday",
      },
    ],
  },
];

export default function CollaborationInbox({
  currentUserId = "current-user",
  initialConversations = sampleConversations,
  onSendMessage,
}: CollaborationInboxProps) {
  const [conversations, setConversations] =
    useState<CollaborationConversation[]>(initialConversations);
  const [selectedId, setSelectedId] = useState(
    initialConversations[0]?.id ?? ""
  );
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);

  const selectedConversation = useMemo(
    () => conversations.find((conversation) => conversation.id === selectedId),
    [conversations, selectedId]
  );

  async function handleSendMessage() {
    const text = draft.trim();

    if (!text || !selectedConversation || sending) return;

    const conversationId = selectedConversation.id;

    setSending(true);

    try {
      // When the backend is ready, pass an API request through this callback.
      await onSendMessage?.(conversationId, text);

      const newMessage: CollaborationMessage = {
        id: `local-${Date.now()}`,
        senderId: currentUserId,
        text,
        createdAt: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      };

      setConversations((previous) =>
        previous.map((conversation) =>
          conversation.id === conversationId
            ? {
                ...conversation,
                preview: text,
                messages: [...conversation.messages, newMessage],
              }
            : conversation
        )
      );

      setDraft("");
    } catch {
      // Keep the draft so the user can retry if the API request fails.
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="overflow-hidden rounded-3xl border border-purple-100 bg-white shadow-[0_16px_50px_-35px_rgba(80,50,150,0.3)]">
      <div className="border-b border-purple-100 px-5 py-5 sm:px-6">
        <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#7545ED]">
          Collaboration hub
        </span>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-[#171326]">
              Your inbox
            </h2>
            <p className="mt-1 text-sm text-[#777187]">
              Manage brand and creator conversations in one place.
            </p>
          </div>

          <span className="rounded-full bg-purple-50 px-3 py-1.5 text-xs font-semibold text-[#7545ED]">
            {conversations.length} conversations
          </span>
        </div>
      </div>

      <div className="grid min-h-[440px] md:grid-cols-[280px_minmax(0,1fr)]">
        <aside className="border-b border-purple-100 md:border-b-0 md:border-r">
          <div className="p-4">
            <label htmlFor="conversation-search" className="sr-only">
              Search conversations
            </label>
            <input
              id="conversation-search"
              placeholder="Search conversations..."
              className="w-full rounded-xl border border-purple-100 bg-[#FCFAFF] px-3 py-2.5 text-sm text-[#171326] outline-none placeholder:text-[#A39AAF] focus:border-[#7545ED] focus:ring-2 focus:ring-purple-100"
              onChange={(event) => {
                const query = event.target.value.toLowerCase();
                const match = conversations.find(
                  (conversation) =>
                    conversation.participantName.toLowerCase().includes(query) ||
                    conversation.participantHandle.toLowerCase().includes(query)
                );

                if (match) setSelectedId(match.id);
              }}
            />
          </div>

          <div className="flex gap-2 overflow-x-auto px-3 pb-3 md:flex-col md:overflow-visible">
            {conversations.map((conversation) => {
              const active = conversation.id === selectedId;

              return (
                <button
                  key={conversation.id}
                  type="button"
                  onClick={() => setSelectedId(conversation.id)}
                  className={`min-w-56 rounded-xl border p-3 text-left transition md:min-w-0 ${
                    active
                      ? "border-purple-200 bg-[#F8F3FF]"
                      : "border-transparent hover:bg-[#FCFAFF]"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#9561FF] to-[#6632D9] font-bold text-white">
                      {conversation.participantName.charAt(0)}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[#171326]">
                        {conversation.participantName}
                      </p>
                      <p className="mt-0.5 text-xs text-[#898397]">
                        {conversation.participantRole}
                      </p>
                    </div>

                    {(conversation.unread ?? 0) > 0 && (
                      <span className="grid h-5 min-w-5 place-items-center rounded-full bg-[#7545ED] px-1 text-[10px] font-bold text-white">
                        {conversation.unread}
                      </span>
                    )}
                  </div>

                  <p className="mt-3 truncate text-xs text-[#777187]">
                    {conversation.preview}
                  </p>

                  {conversation.campaignTitle && (
                    <p className="mt-2 truncate text-[11px] font-medium text-[#7545ED]">
                      {conversation.campaignTitle}
                    </p>
                  )}
                </button>
              );
            })}
          </div>
        </aside>

        <div className="flex min-w-0 flex-col">
          {selectedConversation ? (
            <>
              <div className="flex items-center gap-3 border-b border-purple-100 px-5 py-4">
                <div className="grid h-10 w-10 place-items-center rounded-xl bg-purple-100 font-bold text-[#7545ED]">
                  {selectedConversation.participantName.charAt(0)}
                </div>

                <div className="min-w-0">
                  <h3 className="truncate font-bold text-[#171326]">
                    {selectedConversation.participantName}
                  </h3>
                  <p className="text-xs text-[#898397]">
                    {selectedConversation.participantHandle} ·{" "}
                    {selectedConversation.participantRole}
                  </p>
                </div>

                {selectedConversation.campaignTitle && (
                  <span className="ml-auto hidden max-w-48 truncate rounded-full bg-purple-50 px-3 py-1.5 text-xs text-[#7545ED] sm:inline-block">
                    {selectedConversation.campaignTitle}
                  </span>
                )}
              </div>

              <div
                aria-live="polite"
                className="flex flex-1 flex-col gap-4 bg-[#FCFAFF] p-5"
              >
                {selectedConversation.messages.map((message) => {
                  const isMine = message.senderId === currentUserId;

                  return (
                    <div
                      key={message.id}
                      className={`flex ${isMine ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-6 ${
                          isMine
                            ? "rounded-br-md bg-[#7545ED] text-white"
                            : "rounded-bl-md border border-purple-100 bg-white text-[#393149]"
                        }`}
                      >
                        <p>{message.text}</p>
                        <p
                          className={`mt-2 text-[10px] ${
                            isMine ? "text-purple-100" : "text-[#A39AAF]"
                          }`}
                        >
                          {message.createdAt}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <form
                className="flex gap-2 border-t border-purple-100 p-4"
                onSubmit={(event) => {
                  event.preventDefault();
                  void handleSendMessage();
                }}
              >
                <label htmlFor="message-draft" className="sr-only">
                  Write a message
                </label>

                <input
                  id="message-draft"
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  placeholder="Write a message..."
                  className="min-w-0 flex-1 rounded-xl border border-purple-100 px-4 py-3 text-sm outline-none placeholder:text-[#A39AAF] focus:border-[#7545ED] focus:ring-2 focus:ring-purple-100"
                />

                <button
                  type="submit"
                  disabled={!draft.trim() || sending}
                  className="rounded-xl bg-[#7545ED] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#6535DD] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {sending ? "Sending..." : "Send"}
                </button>
              </form>
            </>
          ) : (
            <div className="grid flex-1 place-items-center p-8 text-center">
              <div>
                <p className="font-semibold text-[#171326]">
                  Your conversations will appear here
                </p>
                <p className="mt-2 text-sm text-[#777187]">
                  Select a conversation to start collaborating.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}