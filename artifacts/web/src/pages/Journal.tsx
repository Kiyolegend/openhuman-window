import { useState } from "react";
import {
  useListJournalEntries,
  useDeleteJournalEntry,
  getListJournalEntriesQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { BookOpen, Plus, Lightbulb, Trash2, ArrowRight } from "lucide-react";
import { Link } from "wouter";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";

const MOOD_COLORS: Record<string, string> = {
  happy: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
  sad: "bg-blue-500/20 text-blue-400 border-blue-500/30",
  anxious: "bg-orange-500/20 text-orange-400 border-orange-500/30",
  calm: "bg-teal-500/20 text-teal-400 border-teal-500/30",
  angry: "bg-red-500/20 text-red-400 border-red-500/30",
  grateful: "bg-green-500/20 text-green-400 border-green-500/30",
  excited: "bg-purple-500/20 text-purple-400 border-purple-500/30",
  neutral: "bg-muted text-muted-foreground",
};

export default function Journal() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [filterMood, setFilterMood] = useState<string>("");

  const { data: entries, isLoading } = useListJournalEntries(
    filterMood ? { mood: filterMood } : undefined
  );
  const deleteEntry = useDeleteJournalEntry();

  const handleDelete = (id: number, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    deleteEntry.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListJournalEntriesQueryKey() });
        toast({ title: "Entry deleted" });
      },
    });
  };

  const moods = Object.keys(MOOD_COLORS);

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold font-mono tracking-tight">Journal</h1>
          <p className="text-muted-foreground mt-2">
            {entries ? `${entries.length} entries` : "Your private reflection space"}
          </p>
        </div>
        <div className="flex gap-3">
          <Link href="/journal/insights">
            <Button variant="outline" className="gap-2 border-border">
              <Lightbulb className="w-4 h-4" /> Insights
            </Button>
          </Link>
          <Link href="/journal/new">
            <Button className="gap-2">
              <Plus className="w-4 h-4" /> New Entry
            </Button>
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button
          variant={filterMood === "" ? "secondary" : "ghost"}
          size="sm"
          className="text-xs font-mono"
          onClick={() => setFilterMood("")}
        >
          All
        </Button>
        {moods.map((m) => (
          <Button
            key={m}
            variant={filterMood === m ? "secondary" : "ghost"}
            size="sm"
            className="text-xs font-mono capitalize"
            onClick={() => setFilterMood(filterMood === m ? "" : m)}
          >
            {m}
          </Button>
        ))}
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-32" />)}
        </div>
      ) : entries?.length === 0 ? (
        <div className="text-center py-20 border border-dashed border-border rounded-lg text-muted-foreground bg-card/30">
          <BookOpen className="w-14 h-14 mx-auto mb-4 opacity-20" />
          <p className="font-mono text-sm mb-4">
            {filterMood ? `No ${filterMood} entries.` : "Nothing written yet."}
          </p>
          <Link href="/journal/new">
            <Button size="sm">Write your first entry</Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {entries?.map((entry) => (
            <Link key={entry.id} href={`/journal/${entry.id}`}>
              <Card data-testid={`card-journal-${entry.id}`} className="cursor-pointer hover:border-primary/30 transition-all group bg-card border-border hover-elevate">
                <CardContent className="p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2 flex-wrap">
                        <h3 className="font-semibold text-foreground group-hover:text-primary transition-colors">
                          {entry.title || format(new Date(entry.createdAt), "MMMM d, yyyy")}
                        </h3>
                        {entry.mood && (
                          <span className={`text-xs px-2 py-0.5 rounded-full border font-mono capitalize ${MOOD_COLORS[entry.mood] ?? "bg-muted text-muted-foreground"}`}>
                            {entry.mood}
                          </span>
                        )}
                        {entry.moodScore != null && (
                          <Badge variant="outline" className="text-xs font-mono">{entry.moodScore}/10</Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground line-clamp-2 leading-relaxed">
                        {entry.content}
                      </p>
                      <p className="text-xs text-muted-foreground mt-3">
                        {format(new Date(entry.createdAt), "MMMM d, yyyy 'at' h:mm a")}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <Button
                        data-testid={`button-delete-entry-${entry.id}`}
                        variant="ghost"
                        size="icon"
                        className="text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={(e) => handleDelete(entry.id, e)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                      <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-all opacity-0 group-hover:opacity-100" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
