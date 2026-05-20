import { useState } from "react";
import { useListConversations, useCreateConversation, getListConversationsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { MessageSquarePlus, MessageSquare, ArrowRight } from "lucide-react";
import { Link, useLocation } from "wouter";
import { format } from "date-fns";

export default function Chat() {
  const [title, setTitle] = useState("");
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  
  const { data: conversations, isLoading } = useListConversations();
  const createConv = useCreateConversation();

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    
    createConv.mutate(
      { data: { title } },
      {
        onSuccess: (newConv) => {
          queryClient.invalidateQueries({ queryKey: getListConversationsQueryKey() });
          setLocation(`/chat/${newConv.id}`);
        }
      }
    );
  };

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold font-mono tracking-tight">Conversations</h1>
          <p className="text-muted-foreground mt-2">Chat with your AI assistant to explore ideas and build memory.</p>
        </div>
      </div>

      <Card className="border-primary/20 bg-primary/5">
        <CardContent className="pt-6">
          <form onSubmit={handleCreate} className="flex gap-4">
            <Input 
              placeholder="What's on your mind? (Conversation title)" 
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="bg-background"
            />
            <Button type="submit" disabled={!title.trim() || createConv.isPending}>
              <MessageSquarePlus className="w-4 h-4 mr-2" />
              New Chat
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="space-y-4">
        <h2 className="text-xl font-semibold font-mono">History</h2>
        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map(i => <Skeleton key={i} className="h-20 w-full" />)}
          </div>
        ) : conversations?.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground border border-dashed border-border rounded-lg bg-card/50">
            <MessageSquare className="w-12 h-12 mx-auto mb-4 opacity-20" />
            <p>No conversations yet. Start a new chat above.</p>
          </div>
        ) : (
          <div className="grid gap-4">
            {conversations?.map((conv) => (
              <Link key={conv.id} href={`/chat/${conv.id}`}>
                <Card className="hover-elevate cursor-pointer hover:border-primary/30 transition-all group bg-card">
                  <CardContent className="p-5 flex items-center justify-between">
                    <div>
                      <h3 className="font-medium text-lg text-foreground group-hover:text-primary transition-colors">
                        {conv.title}
                      </h3>
                      <p className="text-sm text-muted-foreground mt-1">
                        {format(new Date(conv.createdAt), "MMMM d, yyyy 'at' h:mm a")}
                      </p>
                    </div>
                    <ArrowRight className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors opacity-0 group-hover:opacity-100 translate-x-[-10px] group-hover:translate-x-0" />
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
