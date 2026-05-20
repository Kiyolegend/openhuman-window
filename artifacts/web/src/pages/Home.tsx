import { useGetHomeSummary, getGetHomeSummaryQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { MessageSquare, Brain, Users, BookOpen, Clock } from "lucide-react";
import { Link } from "wouter";
import { format } from "date-fns";

export default function Home() {
  const { data: summary, isLoading } = useGetHomeSummary();

  if (isLoading) {
    return (
      <div className="p-8 space-y-8">
        <Skeleton className="h-10 w-64" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-32" />)}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <Skeleton className="h-96" />
          <Skeleton className="h-96" />
        </div>
      </div>
    );
  }

  if (!summary) return null;

  const stats = [
    { title: "Conversations", value: summary.totalConversations, icon: MessageSquare, href: "/chat" },
    { title: "Memory Chunks", value: summary.totalMemoryChunks, icon: Brain, href: "/memory" },
    { title: "Relationships", value: summary.totalRelationships, icon: Users, href: "/relationships" },
    { title: "Journal Entries", value: summary.totalJournalEntries, icon: BookOpen, href: "/journal" }
  ];

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold font-mono tracking-tight text-foreground">Overview</h1>
        <p className="text-muted-foreground mt-2">Welcome back to your cognitive workspace.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map(stat => (
          <Link key={stat.title} href={stat.href}>
            <Card className="hover-elevate cursor-pointer border-border bg-card hover:bg-accent/5 transition-colors">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {stat.title}
                </CardTitle>
                <stat.icon className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold font-mono text-foreground">{stat.value}</div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle className="text-lg font-mono flex items-center gap-2">
              <Clock className="w-5 h-5 text-primary" />
              Recent Conversations
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {summary.recentConversations?.length === 0 ? (
              <p className="text-sm text-muted-foreground">No recent conversations.</p>
            ) : (
              summary.recentConversations?.map(conv => (
                <Link key={conv.id} href={`/chat/${conv.id}`}>
                  <div className="p-3 rounded-md bg-accent/30 hover:bg-accent transition-colors border border-border/50">
                    <div className="font-medium text-foreground">{conv.title}</div>
                    <div className="text-xs text-muted-foreground mt-1">
                      {format(new Date(conv.createdAt), 'MMM d, yyyy')}
                    </div>
                  </div>
                </Link>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle className="text-lg font-mono flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-primary" />
              Recent Journal Entries
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {summary.recentJournalEntries?.length === 0 ? (
              <p className="text-sm text-muted-foreground">No recent journal entries.</p>
            ) : (
              summary.recentJournalEntries?.map(entry => (
                <Link key={entry.id} href={`/journal/${entry.id}`}>
                  <div className="p-3 rounded-md bg-accent/30 hover:bg-accent transition-colors border border-border/50">
                    <div className="font-medium text-foreground">{entry.title || 'Untitled Entry'}</div>
                    <div className="text-xs text-muted-foreground mt-1 flex items-center gap-2">
                      <span>{format(new Date(entry.createdAt), 'MMM d, yyyy')}</span>
                      {entry.mood && (
                        <>
                          <span>•</span>
                          <span className="capitalize">{entry.mood}</span>
                        </>
                      )}
                    </div>
                  </div>
                </Link>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
