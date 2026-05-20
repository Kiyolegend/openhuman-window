import { useState } from "react";
import { useParams } from "wouter";
import {
  useGetRelationship,
  useUpdateRelationship,
  useDeleteRelationship,
  useGenerateRelationshipInsights,
  useAddRelationshipNote,
  getGetRelationshipQueryKey,
  getListRelationshipsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, Sparkles, Plus, Trash2, Loader2, MessageSquare } from "lucide-react";
import { Link, useLocation } from "wouter";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

export default function RelationshipDetail() {
  const { id } = useParams<{ id: string }>();
  const relId = parseInt(id ?? "0", 10);
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [noteContent, setNoteContent] = useState("");
  const [insights, setInsights] = useState<{ insights: string; communicationPatterns: string; suggestions: string } | null>(null);
  const [showInsights, setShowInsights] = useState(false);

  const { data: relationship, isLoading } = useGetRelationship(relId, {
    query: { enabled: !!relId, queryKey: getGetRelationshipQueryKey(relId) },
  });

  const generateInsights = useGenerateRelationshipInsights();
  const addNote = useAddRelationshipNote();
  const deleteRel = useDeleteRelationship();

  const handleGenerateInsights = () => {
    generateInsights.mutate({ id: relId }, {
      onSuccess: (data) => {
        setInsights(data);
        setShowInsights(true);
      },
      onError: () => toast({ title: "Failed to generate insights", variant: "destructive" }),
    });
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteContent.trim()) return;
    addNote.mutate(
      { id: relId, data: { content: noteContent, noteType: "observation" } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetRelationshipQueryKey(relId) });
          setNoteContent("");
          toast({ title: "Note added" });
        },
      }
    );
  };

  const handleDelete = () => {
    deleteRel.mutate({ id: relId }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListRelationshipsQueryKey() });
        setLocation("/relationships");
        toast({ title: "Profile deleted" });
      },
      onError: () => toast({ title: "Failed to delete profile", variant: "destructive" }),
    });
  };

  if (isLoading) {
    return (
      <div className="p-8 space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (!relationship) return (
    <div className="p-8 text-center text-muted-foreground">Profile not found.</div>
  );

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-8">
      <div className="flex items-center gap-4">
        <Link href="/relationships">
          <Button variant="ghost" size="sm" className="gap-2 text-muted-foreground">
            <ArrowLeft className="w-4 h-4" /> Back
          </Button>
        </Link>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-bold font-mono">{relationship.name}</h1>
            <Badge variant="outline" className="font-mono capitalize">{relationship.relationshipType}</Badge>
          </div>
          {relationship.handle && (
            <p className="text-sm text-muted-foreground font-mono mt-1">{relationship.handle}</p>
          )}
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="text-muted-foreground hover:text-destructive"
          onClick={handleDelete}
          disabled={deleteRel.isPending}
        >
          <Trash2 className="w-4 h-4" />
        </Button>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {relationship.context && (
          <Card className="bg-card border-border">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-muted-foreground font-mono uppercase tracking-wide">Context</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-foreground leading-relaxed">{relationship.context}</p>
            </CardContent>
          </Card>
        )}
        {relationship.communicationStyle && (
          <Card className="bg-card border-border">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-muted-foreground font-mono uppercase tracking-wide">Communication Style</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-foreground leading-relaxed">{relationship.communicationStyle}</p>
            </CardContent>
          </Card>
        )}
      </div>

      <div className="flex gap-3">
        <Button
          data-testid="button-generate-insights"
          onClick={handleGenerateInsights}
          disabled={generateInsights.isPending}
          className="gap-2"
        >
          {generateInsights.isPending
            ? <Loader2 className="w-4 h-4 animate-spin" />
            : <Sparkles className="w-4 h-4" />
          }
          Generate Insights
        </Button>
      </div>

      {showInsights && insights && (
        <Card className="bg-primary/5 border-primary/20">
          <CardHeader>
            <CardTitle className="font-mono text-primary flex items-center gap-2">
              <Sparkles className="w-4 h-4" /> AI Insights
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-xs font-mono text-muted-foreground uppercase mb-2">Overview</p>
              <p className="text-sm text-foreground leading-relaxed">{insights.insights}</p>
            </div>
            <div>
              <p className="text-xs font-mono text-muted-foreground uppercase mb-2">Communication Patterns</p>
              <p className="text-sm text-foreground leading-relaxed">{insights.communicationPatterns}</p>
            </div>
            <div>
              <p className="text-xs font-mono text-muted-foreground uppercase mb-2">Suggestions</p>
              <p className="text-sm text-foreground leading-relaxed">{insights.suggestions}</p>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="space-y-4">
        <h2 className="text-lg font-semibold font-mono flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-primary" /> Notes & Observations
        </h2>

        <form onSubmit={handleAddNote} className="flex gap-3">
          <Input
            data-testid="input-note"
            placeholder="Add an observation or note..."
            value={noteContent}
            onChange={(e) => setNoteContent(e.target.value)}
            className="bg-background"
          />
          <Button type="submit" disabled={!noteContent.trim() || addNote.isPending} className="gap-2">
            {addNote.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            Add
          </Button>
        </form>

        <div className="space-y-3">
          {relationship.recentNotes?.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4 text-center">No notes yet.</p>
          ) : (
            relationship.recentNotes?.map((note) => (
              <div key={note.id} data-testid={`note-${note.id}`} className="flex items-start gap-3 p-4 rounded-lg bg-card border border-border">
                <div className="flex-1">
                  <p className="text-sm text-foreground leading-relaxed">{note.content}</p>
                  <div className="flex items-center gap-2 mt-2">
                    <Badge variant="outline" className="text-xs font-mono capitalize">{note.noteType}</Badge>
                    <span className="text-xs text-muted-foreground">
                      {format(new Date(note.createdAt), "MMM d, yyyy")}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
