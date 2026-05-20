import { useState } from "react";
import {
  useListMemory,
  useSearchMemory,
  useGetMemoryStats,
  useCreateMemory,
  useDeleteMemory,
  getListMemoryQueryKey,
  getGetMemoryStatsQueryKey,
  getSearchMemoryQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Brain, Search, Trash2, Plus, Loader2 } from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { Form, FormControl, FormField, FormItem, FormLabel } from "@/components/ui/form";

interface MemoryFormValues {
  content: string;
  source: string;
  memoryType: string;
  emotionalTags: string;
  topicTags: string;
}

export default function Memory() {
  const [query, setQuery] = useState("");
  const [searchActive, setSearchActive] = useState(false);
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: memoryList, isLoading } = useListMemory();
  const { data: searchResults, isLoading: searching } = useSearchMemory(
    { q: query },
    { query: { enabled: searchActive && query.length > 2, queryKey: getSearchMemoryQueryKey({ q: query }) } }
  );
  const { data: stats } = useGetMemoryStats();
  const createMemory = useCreateMemory();
  const deleteMemory = useDeleteMemory();

  const form = useForm<MemoryFormValues>({
    defaultValues: { content: "", source: "manual", memoryType: "general", emotionalTags: "", topicTags: "" },
  });

  const displayed = searchActive ? (searchResults ?? []) : (memoryList ?? []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.length > 2) setSearchActive(true);
  };

  const clearSearch = () => {
    setQuery("");
    setSearchActive(false);
  };

  const handleDelete = (id: number) => {
    deleteMemory.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListMemoryQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetMemoryStatsQueryKey() });
        toast({ title: "Memory deleted" });
      },
    });
  };

  const onSubmit = (values: MemoryFormValues) => {
    createMemory.mutate(
      { data: { ...values, emotionalTags: values.emotionalTags || undefined, topicTags: values.topicTags || undefined } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListMemoryQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetMemoryStatsQueryKey() });
          setOpen(false);
          form.reset();
          toast({ title: "Memory saved" });
        },
      }
    );
  };

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold font-mono tracking-tight">Memory</h1>
          <p className="text-muted-foreground mt-2">
            {stats ? `${stats.total} memory chunks stored` : "Your semantic memory store"}
          </p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="w-4 h-4" />
              Add Memory
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-card border-border">
            <DialogHeader>
              <DialogTitle className="font-mono">Add Memory</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField control={form.control} name="content" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Content</FormLabel>
                    <FormControl>
                      <Textarea placeholder="What do you want to remember?" rows={4} className="bg-background" {...field} />
                    </FormControl>
                  </FormItem>
                )} />
                <div className="grid grid-cols-2 gap-4">
                  <FormField control={form.control} name="source" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Source</FormLabel>
                      <FormControl>
                        <Input placeholder="manual" className="bg-background" {...field} />
                      </FormControl>
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="memoryType" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Type</FormLabel>
                      <FormControl>
                        <Input placeholder="general" className="bg-background" {...field} />
                      </FormControl>
                    </FormItem>
                  )} />
                </div>
                <FormField control={form.control} name="emotionalTags" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Emotional tags</FormLabel>
                    <FormControl>
                      <Input placeholder="curious, anxious, hopeful..." className="bg-background" {...field} />
                    </FormControl>
                  </FormItem>
                )} />
                <FormField control={form.control} name="topicTags" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Topic tags</FormLabel>
                    <FormControl>
                      <Input placeholder="work, relationships, ideas..." className="bg-background" {...field} />
                    </FormControl>
                  </FormItem>
                )} />
                <Button type="submit" className="w-full" disabled={createMemory.isPending}>
                  {createMemory.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                  Save Memory
                </Button>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card className="bg-card border-border">
            <CardContent className="pt-4 pb-4">
              <p className="text-xs text-muted-foreground font-mono">Total</p>
              <p className="text-2xl font-bold font-mono text-foreground">{stats.total}</p>
            </CardContent>
          </Card>
          {stats.bySource?.slice(0, 3).map((s) => (
            <Card key={s.source} className="bg-card border-border">
              <CardContent className="pt-4 pb-4">
                <p className="text-xs text-muted-foreground font-mono capitalize">{s.source}</p>
                <p className="text-2xl font-bold font-mono text-foreground">{s.count}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <form onSubmit={handleSearch} className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            data-testid="input-search"
            placeholder="Semantic search your memory..."
            value={query}
            onChange={(e) => { setQuery(e.target.value); if (!e.target.value) clearSearch(); }}
            className="pl-10 bg-background"
          />
        </div>
        <Button type="submit" variant="secondary" disabled={query.length < 3}>
          {searching ? <Loader2 className="w-4 h-4 animate-spin" /> : "Search"}
        </Button>
        {searchActive && (
          <Button type="button" variant="ghost" onClick={clearSearch}>Clear</Button>
        )}
      </form>

      <div className="space-y-3">
        {isLoading ? (
          [1, 2, 3].map((i) => <Skeleton key={i} className="h-24" />)
        ) : displayed.length === 0 ? (
          <div className="text-center py-16 border border-dashed border-border rounded-lg text-muted-foreground bg-card/30">
            <Brain className="w-12 h-12 mx-auto mb-4 opacity-20" />
            <p className="font-mono text-sm">
              {searchActive ? "No memories match your search." : "No memories yet. Start chatting or add manually."}
            </p>
          </div>
        ) : (
          displayed.map((chunk) => (
            <Card key={chunk.id} data-testid={`card-memory-${chunk.id}`} className="bg-card border-border hover:border-primary/30 transition-colors">
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-foreground leading-relaxed">{chunk.content}</p>
                    <div className="flex flex-wrap items-center gap-2 mt-3">
                      <Badge variant="outline" className="text-xs font-mono capitalize">{chunk.source}</Badge>
                      <Badge variant="secondary" className="text-xs font-mono">{chunk.memoryType}</Badge>
                      {chunk.score != null && chunk.score > 0 && (
                        <Badge className="text-xs font-mono bg-primary/20 text-primary border-primary/30">
                          {(chunk.score * 100).toFixed(0)}% match
                        </Badge>
                      )}
                      {chunk.emotionalTags && (
                        <span className="text-xs text-muted-foreground">{chunk.emotionalTags}</span>
                      )}
                      <span className="text-xs text-muted-foreground ml-auto">
                        {format(new Date(chunk.createdAt), "MMM d, yyyy")}
                      </span>
                    </div>
                  </div>
                  <Button
                    data-testid={`button-delete-memory-${chunk.id}`}
                    variant="ghost"
                    size="icon"
                    className="text-muted-foreground hover:text-destructive flex-shrink-0"
                    onClick={() => handleDelete(chunk.id)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
