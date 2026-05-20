import { useState, useRef, useEffect } from "react";
import { useParams } from "wouter";
import { useGetConversation, getGetConversationQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, Send, User, Bot, Loader2 } from "lucide-react";
import { Link } from "wouter";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

export default function ChatDetail() {
  const { id } = useParams<{ id: string }>();
  const convId = parseInt(id ?? "0", 10);
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [streamText, setStreamText] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  const { data: conversation, isLoading } = useGetConversation(convId, {
    query: { enabled: !!convId, queryKey: getGetConversationQueryKey(convId) },
  });

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [conversation?.messages, streamText]);

  const send = async () => {
    if (!input.trim() || streaming) return;
    const content = input.trim();
    setInput("");
    setStreaming(true);
    setStreamText("");

    try {
      const base = import.meta.env.BASE_URL.replace(/\/$/, "");
      const response = await fetch(`${base}/api/chat/conversations/${convId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });

      if (!response.ok) {
        const err = await response.text();
        throw new Error(err || `Server error ${response.status}`);
      }
      if (!response.body) throw new Error("No response body");

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let full = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        for (const line of chunk.split("\n")) {
          if (line.startsWith("data: ")) {
            const payload = line.slice(6);
            if (payload === "[DONE]") break;
            try {
              const { text } = JSON.parse(payload);
              if (text) {
                full += text;
                setStreamText(full);
              }
            } catch {
              /* ignore parse errors */
            }
          }
        }
      }
    } catch (err) {
      toast({ title: "Failed to send message", description: String(err), variant: "destructive" });
    } finally {
      setStreaming(false);
      setStreamText("");
      queryClient.invalidateQueries({ queryKey: getGetConversationQueryKey(convId) });
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col h-full p-6 space-y-4">
        <Skeleton className="h-8 w-48" />
        <div className="flex-1 space-y-4">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-16 w-3/4" />)}
        </div>
      </div>
    );
  }

  if (!conversation) return (
    <div className="p-8 text-center text-muted-foreground">Conversation not found.</div>
  );

  const messages = conversation.messages ?? [];

  return (
    <div className="flex flex-col h-full">
      <div className="border-b border-border px-6 py-4 flex items-center gap-4 bg-card/30">
        <Link href="/chat">
          <Button variant="ghost" size="sm" className="gap-2 text-muted-foreground hover:text-foreground">
            <ArrowLeft className="w-4 h-4" />
            Back
          </Button>
        </Link>
        <div>
          <h1 className="font-mono font-semibold text-foreground">{conversation.title}</h1>
          <p className="text-xs text-muted-foreground">
            {format(new Date(conversation.createdAt), "MMMM d, yyyy")} · {messages.length} messages
          </p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
        {messages.length === 0 && !streaming && (
          <div className="text-center py-16 text-muted-foreground">
            <Bot className="w-12 h-12 mx-auto mb-4 opacity-20" />
            <p className="font-mono text-sm">Start the conversation below.</p>
          </div>
        )}

        {messages.map((msg) => (
          <div
            key={msg.id}
            data-testid={`message-${msg.id}`}
            className={cn(
              "flex gap-3 max-w-3xl",
              msg.role === "user" ? "ml-auto flex-row-reverse" : "mr-auto"
            )}
          >
            <div className={cn(
              "w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 mt-1",
              msg.role === "user" ? "bg-primary/20" : "bg-muted"
            )}>
              {msg.role === "user"
                ? <User className="w-3.5 h-3.5 text-primary" />
                : <Bot className="w-3.5 h-3.5 text-muted-foreground" />
              }
            </div>
            <div className={cn(
              "rounded-lg px-4 py-3 text-sm leading-relaxed max-w-[75%] whitespace-pre-wrap",
              msg.role === "user"
                ? "bg-primary/15 text-foreground border border-primary/20"
                : "bg-card border border-border text-foreground"
            )}>
              {msg.content}
              <p className="text-[10px] text-muted-foreground mt-2 opacity-60">
                {format(new Date(msg.createdAt), "h:mm a")}
              </p>
            </div>
          </div>
        ))}

        {streaming && (
          <div className="flex gap-3 max-w-3xl mr-auto">
            <div className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 mt-1 bg-muted">
              <Bot className="w-3.5 h-3.5 text-muted-foreground" />
            </div>
            <div className="rounded-lg px-4 py-3 text-sm leading-relaxed bg-card border border-border text-foreground max-w-[75%] whitespace-pre-wrap">
              {streamText || <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />}
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      <div className="border-t border-border px-6 py-4 bg-card/20">
        <div className="flex gap-3 max-w-3xl mx-auto">
          <Textarea
            data-testid="input-message"
            placeholder="Send a message... (Enter to send, Shift+Enter for newline)"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={2}
            className="resize-none bg-background border-border focus:border-primary/50"
            disabled={streaming}
          />
          <Button
            data-testid="button-send"
            onClick={send}
            disabled={!input.trim() || streaming}
            className="self-end"
          >
            {streaming
              ? <Loader2 className="w-4 h-4 animate-spin" />
              : <Send className="w-4 h-4" />
            }
          </Button>
        </div>
      </div>
    </div>
  );
}
