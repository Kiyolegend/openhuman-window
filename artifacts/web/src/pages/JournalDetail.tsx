import { useState } from "react";
import { useParams } from "wouter";
import {
  useGetJournalEntry,
  useUpdateJournalEntry,
  useDeleteJournalEntry,
  useReflectOnJournalEntry,
  getGetJournalEntryQueryKey,
  getListJournalEntriesQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, Sparkles, Trash2, Loader2, Edit2, Check, X } from "lucide-react";
import { Link, useLocation } from "wouter";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";

export default function JournalDetail() {
  const { id } = useParams<{ id: string }>();
  const entryId = parseInt(id ?? "0", 10);
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [editing, setEditing] = useState(false);
  const [editContent, setEditContent] = useState("");
  const [reflection, setReflection] = useState<{
    content: string; patterns: string; suggestions: string; emotionalTone?: string | null;
  } | null>(null);

  const { data: entry, isLoading } = useGetJournalEntry(entryId, {
    query: { enabled: !!entryId, queryKey: getGetJournalEntryQueryKey(entryId) },
  });

  const reflect = useReflectOnJournalEntry();
  const updateEntry = useUpdateJournalEntry();
  const deleteEntry = useDeleteJournalEntry();

  const handleReflect = () => {
    reflect.mutate({ id: entryId }, {
      onSuccess: (data) => {
        setReflection(data);
        queryClient.invalidateQueries({ queryKey: getGetJournalEntryQueryKey(entryId) });
      },
      onError: () => toast({ title: "Failed to generate reflection", variant: "destructive" }),
    });
  };

  const handleEdit = () => {
    setEditContent(entry?.content ?? "");
    setEditing(true);
  };

  const handleSaveEdit = () => {
    updateEntry.mutate({ id: entryId, data: { content: editContent } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetJournalEntryQueryKey(entryId) });
        setEditing(false);
        toast({ title: "Entry updated" });
      },
    });
  };

  const handleDelete = () => {
    deleteEntry.mutate({ id: entryId }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListJournalEntriesQueryKey() });
        setLocation("/journal");
        toast({ title: "Entry deleted" });
      },
      onError: () => toast({ title: "Failed to delete entry", variant: "destructive" }),
    });
  };

  if (isLoading) return (
    <div className="p-8 space-y-4">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-64 w-full" />
    </div>
  );

  if (!entry) return (
    <div className="p-8 text-center text-muted-foreground">Entry not found.</div>
  );

  const displayedReflection = reflection ?? (entry.aiReflection ? { content: entry.aiReflection, patterns: "", suggestions: "", emotionalTone: null } : null);

  return (
    <div className="p-8 max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/journal">
          <Button variant="ghost" size="sm" className="gap-2 text-muted-foreground">
            <ArrowLeft className="w-4 h-4" /> Back
          </Button>
        </Link>
        <div className="flex-1" />
        {!editing && (
          <Button variant="ghost" size="icon" className="text-muted-foreground" onClick={handleEdit}>
            <Edit2 className="w-4 h-4" />
          </Button>
        )}
        <Button
          data-testid="button-delete-entry"
          variant="ghost"
          size="icon"
          className="text-muted-foreground hover:text-destructive"
          onClick={handleDelete}
          disabled={deleteEntry.isPending}
        >
          <Trash2 className="w-4 h-4" />
        </Button>
      </div>

      <div>
        <h1 className="text-2xl font-bold font-mono">
          {entry.title || format(new Date(entry.createdAt), "MMMM d, yyyy")}
        </h1>
        <div className="flex items-center gap-3 mt-2 flex-wrap">
          <span className="text-sm text-muted-foreground">
            {format(new Date(entry.createdAt), "MMMM d, yyyy 'at' h:mm a")}
          </span>
          {entry.mood && (
            <Badge variant="outline" className="font-mono capitalize">{entry.mood}</Badge>
          )}
          {entry.moodScore != null && (
            <Badge variant="secondary" className="font-mono">{entry.moodScore}/10</Badge>
          )}
          {entry.tags && (
            <span className="text-xs text-muted-foreground">{entry.tags}</span>
          )}
        </div>
      </div>

      <Card className="bg-card border-border">
        <CardContent className="pt-6">
          {editing ? (
            <div className="space-y-3">
              <Textarea
                value={editContent}
                onChange={(e) => setEditContent(e.target.value)}
                rows={14}
                className="bg-background resize-none leading-relaxed"
              />
              <div className="flex gap-2">
                <Button size="sm" onClick={handleSaveEdit} disabled={updateEntry.isPending} className="gap-2">
                  {updateEntry.isPending ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3" />}
                  Save
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>
                  <X className="w-3 h-3 mr-1" /> Cancel
                </Button>
              </div>
            </div>
          ) : (
            <p className="text-foreground leading-relaxed whitespace-pre-wrap">{entry.content}</p>
          )}
        </CardContent>
      </Card>

      <div className="flex gap-3">
        <Button
          data-testid="button-reflect"
          onClick={handleReflect}
          disabled={reflect.isPending}
          className="gap-2"
        >
          {reflect.isPending
            ? <Loader2 className="w-4 h-4 animate-spin" />
            : <Sparkles className="w-4 h-4" />
          }
          {displayedReflection ? "Re-Reflect" : "Reflect"}
        </Button>
      </div>

      {displayedReflection && (
        <Card className="bg-primary/5 border-primary/20">
          <CardHeader>
            <CardTitle className="font-mono text-primary flex items-center gap-2 text-sm">
              <Sparkles className="w-4 h-4" /> Reflection
              {displayedReflection.emotionalTone && (
                <Badge className="ml-auto bg-primary/20 text-primary border-primary/30 font-mono capitalize">
                  {displayedReflection.emotionalTone}
                </Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-foreground leading-relaxed">{displayedReflection.content}</p>
            {displayedReflection.patterns && (
              <div>
                <p className="text-xs font-mono text-muted-foreground uppercase mb-1">Patterns</p>
                <p className="text-sm text-foreground leading-relaxed">{displayedReflection.patterns}</p>
              </div>
            )}
            {displayedReflection.suggestions && (
              <div>
                <p className="text-xs font-mono text-muted-foreground uppercase mb-1">Suggestions</p>
                <p className="text-sm text-foreground leading-relaxed">{displayedReflection.suggestions}</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
