import { useCreateJournalEntry, getListJournalEntriesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";
import { ArrowLeft, Loader2, Save } from "lucide-react";
import { Link, useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

const MOODS = ["happy", "calm", "neutral", "sad", "anxious", "angry", "grateful", "excited"];

const formSchema = z.object({
  title: z.string().optional(),
  content: z.string().min(1, "Write something first"),
  mood: z.string().optional(),
  moodScore: z.number().min(1).max(10).optional(),
  tags: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

export default function JournalNew() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const createEntry = useCreateJournalEntry();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { title: "", content: "", mood: "", moodScore: 5, tags: "" },
  });

  const onSubmit = (values: FormValues) => {
    createEntry.mutate(
      {
        data: {
          content: values.content,
          title: values.title || undefined,
          mood: values.mood || undefined,
          moodScore: values.moodScore ?? undefined,
          tags: values.tags || undefined,
        },
      },
      {
        onSuccess: (entry) => {
          queryClient.invalidateQueries({ queryKey: getListJournalEntriesQueryKey() });
          toast({ title: "Entry saved" });
          setLocation(`/journal/${entry.id}`);
        },
        onError: () => toast({ title: "Failed to save entry", variant: "destructive" }),
      }
    );
  };

  const selectedMood = form.watch("mood");
  const moodScore = form.watch("moodScore");

  return (
    <div className="p-8 max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/journal">
          <Button variant="ghost" size="sm" className="gap-2 text-muted-foreground">
            <ArrowLeft className="w-4 h-4" /> Back
          </Button>
        </Link>
        <h1 className="text-2xl font-bold font-mono">New Entry</h1>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <FormField control={form.control} name="title" render={({ field }) => (
            <FormItem>
              <FormLabel className="text-muted-foreground font-mono text-xs uppercase">Title (optional)</FormLabel>
              <FormControl>
                <Input placeholder="Give this entry a title..." className="bg-background text-lg font-semibold border-border focus:border-primary/50" {...field} />
              </FormControl>
            </FormItem>
          )} />

          <FormField control={form.control} name="content" render={({ field }) => (
            <FormItem>
              <FormLabel className="text-muted-foreground font-mono text-xs uppercase">What's on your mind?</FormLabel>
              <FormControl>
                <Textarea
                  data-testid="input-journal-content"
                  placeholder="Start writing..."
                  rows={12}
                  className="bg-background border-border focus:border-primary/50 resize-none leading-relaxed"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )} />

          <Card className="bg-card border-border">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-mono text-muted-foreground uppercase tracking-wide">Mood</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField control={form.control} name="mood" render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <div className="flex flex-wrap gap-2">
                      {MOODS.map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => field.onChange(field.value === m ? "" : m)}
                          className={`px-3 py-1.5 rounded-md text-xs font-mono capitalize border transition-colors ${
                            field.value === m
                              ? "bg-primary/20 border-primary/40 text-primary"
                              : "border-border text-muted-foreground hover:border-primary/30 hover:text-foreground"
                          }`}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  </FormControl>
                </FormItem>
              )} />

              {selectedMood && (
                <FormField control={form.control} name="moodScore" render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs text-muted-foreground">
                      Intensity: <span className="text-primary font-mono">{moodScore}/10</span>
                    </FormLabel>
                    <FormControl>
                      <Slider
                        min={1} max={10} step={1}
                        value={[field.value ?? 5]}
                        onValueChange={(v) => field.onChange(v[0])}
                        className="mt-2"
                      />
                    </FormControl>
                  </FormItem>
                )} />
              )}
            </CardContent>
          </Card>

          <FormField control={form.control} name="tags" render={({ field }) => (
            <FormItem>
              <FormLabel className="text-muted-foreground font-mono text-xs uppercase">Tags</FormLabel>
              <FormControl>
                <Input placeholder="work, growth, relationships..." className="bg-background border-border" {...field} />
              </FormControl>
            </FormItem>
          )} />

          <Button
            data-testid="button-save-entry"
            type="submit"
            className="w-full gap-2"
            disabled={createEntry.isPending}
          >
            {createEntry.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save Entry
          </Button>
        </form>
      </Form>
    </div>
  );
}
