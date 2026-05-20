import { useState } from "react";
import {
  useListAnalyzedConversations,
  useAnalyzeConversation,
  useGetAnalyzedConversation,
  useDeleteAnalyzedConversation,
  getListAnalyzedConversationsQueryKey,
  getGetAnalyzedConversationQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Network, Plus, ArrowLeft, Trash2, Loader2, ChevronDown, X } from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { cn } from "@/lib/utils";

const formSchema = z.object({
  title: z.string().min(1, "Title is required"),
  rawContent: z.string().min(10, "Paste the conversation text"),
  platform: z.string().optional(),
  participantNames: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

function AnalysisDetail({ id }: { id: number }) {
  const { data, isLoading } = useGetAnalyzedConversation(id, {
    query: { enabled: true, queryKey: getGetAnalyzedConversationQueryKey(id) },
  });
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const deleteAnalysis = useDeleteAnalyzedConversation();

  const handleDelete = () => {
    deleteAnalysis.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListAnalyzedConversationsQueryKey() });
        toast({ title: "Analysis deleted" });
      },
    });
  };

  if (isLoading) return <Skeleton className="h-48" />;
  if (!data) return null;

  const sections = [
    { label: "Summary", value: data.summary },
    { label: "Emotional Progression", value: data.emotionalProgression },
    { label: "Tone Shifts", value: data.toneShifts },
    { label: "Communication Patterns", value: data.communicationPatterns },
    { label: "Key Insights", value: data.keyInsights },
    { label: "Suggestions", value: data.suggestions },
    { label: "Conflict Indicators", value: data.conflictIndicators },
  ].filter((s) => s.value);

  return (
    <Card className="bg-card border-border">
      <CardHeader>
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="font-mono text-foreground">{data.title}</CardTitle>
            <div className="flex items-center gap-2 mt-2 flex-wrap">
              {data.platform && <Badge variant="outline" className="text-xs font-mono">{data.platform}</Badge>}
              {data.participantNames && (
                <span className="text-xs text-muted-foreground">{data.participantNames}</span>
              )}
              {data.overallSentiment && (
                <Badge className="bg-primary/20 text-primary border-primary/30 text-xs font-mono">{data.overallSentiment}</Badge>
              )}
              <span className="text-xs text-muted-foreground ml-auto">
                {format(new Date(data.createdAt), "MMM d, yyyy")}
              </span>
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="text-muted-foreground hover:text-destructive"
            onClick={handleDelete}
            disabled={deleteAnalysis.isPending}
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {sections.map((s) => (
          <div key={s.label}>
            <p className="text-xs font-mono text-muted-foreground uppercase tracking-wide mb-1">{s.label}</p>
            <p className="text-sm text-foreground leading-relaxed">{s.value}</p>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

export default function Analyze() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [showForm, setShowForm] = useState(false);
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const { data: analyses, isLoading } = useListAnalyzedConversations();
  const analyzeConv = useAnalyzeConversation();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { title: "", rawContent: "", platform: "", participantNames: "" },
  });

  const onSubmit = (values: FormValues) => {
    analyzeConv.mutate(
      { data: { ...values, platform: values.platform || undefined, participantNames: values.participantNames || undefined } },
      {
        onSuccess: (analysis) => {
          queryClient.invalidateQueries({ queryKey: getListAnalyzedConversationsQueryKey() });
          setShowForm(false);
          setExpandedId(analysis.id);
          form.reset();
          toast({ title: "Analysis complete" });
        },
        onError: () => toast({ title: "Analysis failed", variant: "destructive" }),
      }
    );
  };

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold font-mono tracking-tight">Analyze</h1>
          <p className="text-muted-foreground mt-2">Paste any conversation for deep communication analysis</p>
        </div>
        <Button className="gap-2" onClick={() => setShowForm(!showForm)}>
          <Plus className="w-4 h-4" />
          Analyze Conversation
        </Button>
      </div>

      {showForm && (
        <Card className="bg-card border-primary/20">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="font-mono text-sm text-muted-foreground uppercase">New Analysis</CardTitle>
              <Button variant="ghost" size="icon" onClick={() => setShowForm(false)}>
                <ArrowLeft className="w-4 h-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <FormField control={form.control} name="title" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Title *</FormLabel>
                      <FormControl>
                        <Input placeholder="Describe this conversation" className="bg-background" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="platform" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Platform</FormLabel>
                      <FormControl>
                        <Input placeholder="iMessage, Slack, email..." className="bg-background" {...field} />
                      </FormControl>
                    </FormItem>
                  )} />
                </div>
                <FormField control={form.control} name="participantNames" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Participants</FormLabel>
                    <FormControl>
                      <Input placeholder="You, Alex, Sam..." className="bg-background" {...field} />
                    </FormControl>
                  </FormItem>
                )} />
                <FormField control={form.control} name="rawContent" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Conversation text *</FormLabel>
                    <FormControl>
                      <Textarea
                        data-testid="input-conversation-text"
                        placeholder="Paste the full conversation here..."
                        rows={12}
                        className="bg-background resize-none font-mono text-xs leading-relaxed"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <Button
                  data-testid="button-analyze"
                  type="submit"
                  className="w-full gap-2"
                  disabled={analyzeConv.isPending}
                >
                  {analyzeConv.isPending
                    ? <><Loader2 className="w-4 h-4 animate-spin" /> Analyzing...</>
                    : <><Network className="w-4 h-4" /> Run Analysis</>
                  }
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>
      )}

      <div className="space-y-4">
        {isLoading ? (
          [1, 2].map((i) => <Skeleton key={i} className="h-32" />)
        ) : analyses?.length === 0 ? (
          <div className="text-center py-20 border border-dashed border-border rounded-lg text-muted-foreground bg-card/30">
            <Network className="w-14 h-14 mx-auto mb-4 opacity-20" />
            <p className="font-mono text-sm">No analyses yet. Paste a conversation to get started.</p>
          </div>
        ) : (
          analyses?.map((analysis) => (
            <div key={analysis.id}>
              <button
                data-testid={`button-expand-analysis-${analysis.id}`}
                className="w-full text-left p-4 rounded-lg bg-card border border-border hover:border-primary/30 transition-colors flex items-center justify-between gap-4"
                onClick={() => setExpandedId(analysis.id)}
              >
                <div>
                  <p className="font-mono font-medium text-foreground">{analysis.title}</p>
                  <div className="flex items-center gap-2 mt-1">
                    {analysis.platform && (
                      <Badge variant="outline" className="text-xs">{analysis.platform}</Badge>
                    )}
                    {analysis.overallSentiment && (
                      <Badge className="bg-primary/20 text-primary border-primary/30 text-xs">{analysis.overallSentiment}</Badge>
                    )}
                    <span className="text-xs text-muted-foreground">
                      {format(new Date(analysis.createdAt), "MMM d, yyyy")}
                    </span>
                  </div>
                </div>
                <ChevronDown className={`w-4 h-4 text-muted-foreground flex-shrink-0 transition-transform ${expandedId === analysis.id ? "rotate-180" : ""}`} />
              </button>
              {expandedId === analysis.id && (
                <div className="mt-2 relative">
                  <button
                    className="absolute top-3 right-3 z-10 p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                    onClick={() => setExpandedId(null)}
                    aria-label="Close detail"
                  >
                    <X className="w-4 h-4" />
                  </button>
                  <AnalysisDetail id={analysis.id} />
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
