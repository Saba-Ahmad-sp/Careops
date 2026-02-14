"use client";

import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useSupabase } from "@/hooks/use-supabase";
import { useRealtimeInvalidation } from "@/hooks/use-realtime-invalidation";
import { conversationQueries } from "@/lib/queries/conversations";
import { sendReply } from "@/actions/conversations";
import type { Conversation, Message } from "@/types";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Inbox, Send, MessageSquare, ArrowLeft } from "lucide-react";
import { toast } from "sonner";

const avatarColors = [
  "bg-indigo-500/40 text-indigo-300 border border-indigo-500/30",
  "bg-pink-500/40 text-pink-300 border border-pink-500/30",
  "bg-teal/40 text-teal border border-teal/30",
  "bg-purple-500/40 text-purple-300 border border-purple-500/30",
  "bg-amber-500/40 text-amber-300 border border-amber-500/30",
];

function getAvatarColor(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return avatarColors[Math.abs(hash) % avatarColors.length];
}

function relativeTime(dateStr: string) {
  const now = Date.now();
  const then = new Date(dateStr).getTime();
  const diffMs = now - then;
  const diffMin = Math.floor(diffMs / 60_000);
  if (diffMin < 1) return "just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

function formatMessageTime(dateStr: string) {
  return new Date(dateStr).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function InboxPage() {
  const supabase = useSupabase();
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Fetch conversations
  const { data: conversations, isLoading: convsLoading } = useQuery(
    conversationQueries.all(supabase)
  );

  useRealtimeInvalidation("conversations", ["conversations"]);

  // Fetch messages for selected conversation
  const { data: messages, isLoading: msgsLoading } = useQuery({
    ...conversationQueries.messages(supabase, selectedId ?? ""),
    enabled: !!selectedId,
  });

  useRealtimeInvalidation(
    "messages",
    selectedId ? ["conversations", selectedId, "messages"] : ["__noop__"]
  );

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Send reply mutation
  const replyMutation = useMutation({
    mutationFn: async () => {
      if (!selectedId || !replyText.trim()) throw new Error("Missing data");
      const result = await sendReply(selectedId, replyText.trim());
      if ("error" in result && result.error) throw new Error(result.error);
      return result;
    },
    onSuccess: () => {
      setReplyText("");
      toast.success("Reply sent");
      queryClient.invalidateQueries({
        queryKey: ["conversations", selectedId, "messages"],
      });
      queryClient.invalidateQueries({ queryKey: ["conversations"] });
    },
    onError: () => {
      toast.error("Failed to send reply");
    },
  });

  const convList = (conversations ?? []) as Conversation[];
  const selectedConversation = convList.find((c) => c.id === selectedId);

  function handleSend() {
    if (!replyText.trim() || replyMutation.isPending) return;
    replyMutation.mutate();
  }

  function handleBack() {
    setSelectedId(null);
  }

  // ---------- Conversation list component ----------
  function renderConversationList() {
    return (
      <>
        <div className="border-b border-white/[0.08] px-4 py-3 flex items-center justify-between">
          <p className="text-sm font-medium text-muted-foreground">
            Conversations ({convList.length})
          </p>
        </div>
        <ScrollArea className="h-[calc(100%-49px)]">
          {convList.map((conv) => {
            const contactName = conv.contact?.name ?? "Unknown";
            return (
              <button
                key={conv.id}
                type="button"
                onClick={() => setSelectedId(conv.id)}
                className={cn(
                  "flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-white/[0.03]",
                  selectedId === conv.id &&
                    "bg-white/[0.05] border-l-2 border-l-teal"
                )}
              >
                <div
                  className={cn(
                    "flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-medium",
                    getAvatarColor(contactName)
                  )}
                >
                  {contactName.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-sm font-medium">
                      {contactName}
                    </p>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {relativeTime(conv.last_message_at)}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    {conv.status === "open" && (
                      <Badge className="h-4 px-1.5 text-[10px] bg-green-500/20 text-green-400 border border-green-500/30">
                        Open
                      </Badge>
                    )}
                    {conv.automation_paused && (
                      <Badge className="h-4 px-1.5 text-[10px] bg-yellow-500/20 text-yellow-400 border border-yellow-500/30">
                        Paused
                      </Badge>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </ScrollArea>
      </>
    );
  }

  // ---------- Message thread component ----------
  function renderMessageThread() {
    return (
      <div className="flex flex-1 flex-col h-full">
        {/* Header with back button on mobile */}
        <div className="flex items-center gap-3 border-b border-white/[0.08] px-4 py-3">
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden shrink-0 text-gray-400 hover:text-white size-8"
            onClick={handleBack}
          >
            <ArrowLeft className="size-4" />
            <span className="sr-only">Back</span>
          </Button>
          <div
            className={cn(
              "flex size-8 items-center justify-center rounded-full text-sm font-medium",
              getAvatarColor(selectedConversation?.contact?.name ?? "?")
            )}
          >
            {selectedConversation?.contact?.name
              ?.charAt(0)
              .toUpperCase() ?? "?"}
          </div>
          <div>
            <p className="text-sm font-medium">
              {selectedConversation?.contact?.name ?? "Unknown"}
            </p>
            {selectedConversation?.contact?.email && (
              <p className="text-xs text-muted-foreground">
                {selectedConversation.contact.email}
              </p>
            )}
          </div>
        </div>

        {/* Messages */}
        <ScrollArea className="flex-1 px-4 py-4">
          {msgsLoading && (
            <div className="space-y-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <div
                  key={i}
                  className={cn(
                    "flex",
                    i % 2 === 0 ? "justify-start" : "justify-end"
                  )}
                >
                  <Skeleton className="h-10 w-52 rounded-xl" />
                </div>
              ))}
            </div>
          )}

          {!msgsLoading && messages && (
            <div className="space-y-3">
              {(messages as Message[]).map((msg) => {
                if (msg.sender_type === "system") {
                  return (
                    <div key={msg.id} className="flex justify-center">
                      <p className="max-w-md rounded-md px-3 py-1.5 text-center text-xs italic text-muted-foreground">
                        {msg.content}
                      </p>
                    </div>
                  );
                }

                if (msg.sender_type === "contact") {
                  return (
                    <div key={msg.id} className="flex justify-start">
                      <div className="max-w-[75%] space-y-1">
                        <div className="rounded-2xl rounded-tl-sm bg-white/[0.06] border border-white/[0.08] px-3.5 py-2.5">
                          <p className="text-sm whitespace-pre-wrap">
                            {msg.content}
                          </p>
                        </div>
                        <p className="px-1 text-[10px] text-muted-foreground">
                          {formatMessageTime(msg.created_at)}
                        </p>
                      </div>
                    </div>
                  );
                }

                // staff
                return (
                  <div key={msg.id} className="flex justify-end">
                    <div className="max-w-[75%] space-y-1">
                      <div className="rounded-2xl rounded-tr-sm bg-primary px-3.5 py-2.5 text-primary-foreground">
                        <p className="text-sm whitespace-pre-wrap">
                          {msg.content}
                        </p>
                      </div>
                      <p className="px-1 text-right text-[10px] text-muted-foreground">
                        {formatMessageTime(msg.created_at)}
                      </p>
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>
          )}

          {!msgsLoading &&
            messages &&
            (messages as Message[]).length === 0 && (
              <div className="flex h-full items-center justify-center">
                <p className="text-sm text-muted-foreground">
                  No messages yet.
                </p>
              </div>
            )}
        </ScrollArea>

        {/* Reply box */}
        <div className="border-t border-white/[0.08] p-4">
          <div className="flex gap-2">
            <Textarea
              placeholder="Type a reply..."
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              rows={2}
              className="min-h-[60px] resize-none"
            />
            <Button
              size="icon"
              className="shrink-0 self-end bg-teal text-black hover:bg-teal-dark"
              onClick={handleSend}
              disabled={!replyText.trim() || replyMutation.isPending}
            >
              <Send className="size-4" />
              <span className="sr-only">Send</span>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // ---------- Empty / placeholder for right panel on desktop ----------
  function renderEmptyThread() {
    return (
      <div className="flex flex-1 items-center justify-center">
        <div className="text-center">
          <MessageSquare className="mx-auto size-10 text-muted-foreground/50" />
          <p className="mt-3 text-sm text-muted-foreground">
            Select a conversation to view messages
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Loading state */}
      {convsLoading && (
        <Card>
          <CardContent className="p-6">
            <div className="space-y-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex items-start gap-3">
                  <Skeleton className="size-10 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-3 w-48" />
                  </div>
                  <Skeleton className="h-3 w-12" />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Empty state */}
      {!convsLoading && convList.length === 0 && (
        <Card>
          <CardContent className="flex h-64 items-center justify-center">
            <div className="text-center">
              <Inbox className="mx-auto size-12 text-muted-foreground/50" />
              <p className="mt-4 text-muted-foreground">
                Your inbox is empty. New messages will appear here.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Desktop: split view */}
      {!convsLoading && convList.length > 0 && (
        <Card className="overflow-hidden hidden md:block">
          <div className="flex h-[calc(100vh-220px)] min-h-[500px]">
            {/* Left panel: conversation list */}
            <div className="w-80 shrink-0 border-r border-white/[0.08]">
              {renderConversationList()}
            </div>

            {/* Right panel: message thread */}
            <div className="flex flex-1 flex-col">
              {!selectedId ? renderEmptyThread() : renderMessageThread()}
            </div>
          </div>
        </Card>
      )}

      {/* Mobile: conversation list OR chat view */}
      {!convsLoading && convList.length > 0 && (
        <div className="md:hidden">
          {!selectedId ? (
            /* Mobile: conversation list */
            <Card className="overflow-hidden">
              <div className="h-[calc(100vh-220px)] min-h-[400px]">
                {renderConversationList()}
              </div>
            </Card>
          ) : (
            /* Mobile: full-screen chat view */
            <Card className="overflow-hidden">
              <div className="h-[calc(100vh-180px)] min-h-[400px] flex flex-col">
                {renderMessageThread()}
              </div>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
