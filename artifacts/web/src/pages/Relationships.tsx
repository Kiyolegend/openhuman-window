import { useState } from "react";
import {
  useListRelationships,
  useCreateRelationship,
  getListRelationshipsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Users, ArrowRight, Plus, Loader2 } from "lucide-react";
import { Link } from "wouter";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { Form, FormControl, FormField, FormItem, FormLabel } from "@/components/ui/form";

const RELATIONSHIP_TYPES = ["friend", "colleague", "partner", "family", "mentor", "acquaintance", "other"];

interface RelationshipFormValues {
  name: string;
  relationshipType: string;
  handle: string;
  context: string;
  communicationStyle: string;
}

export default function Relationships() {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: relationships, isLoading } = useListRelationships();
  const createRelationship = useCreateRelationship();

  const form = useForm<RelationshipFormValues>({
    defaultValues: { name: "", relationshipType: "friend", handle: "", context: "", communicationStyle: "" },
  });

  const onSubmit = (values: RelationshipFormValues) => {
    createRelationship.mutate(
      { data: { ...values, handle: values.handle || undefined, context: values.context || undefined, communicationStyle: values.communicationStyle || undefined } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListRelationshipsQueryKey() });
          setOpen(false);
          form.reset();
          toast({ title: "Profile created" });
        },
      }
    );
  };

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold font-mono tracking-tight">Relationships</h1>
          <p className="text-muted-foreground mt-2">
            {relationships ? `${relationships.length} profiles` : "People profiles and relationship context"}
          </p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="w-4 h-4" />
              Add Person
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-card border-border">
            <DialogHeader>
              <DialogTitle className="font-mono">New Profile</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <FormField control={form.control} name="name" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Name *</FormLabel>
                      <FormControl>
                        <Input placeholder="Full name" className="bg-background" {...field} />
                      </FormControl>
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="relationshipType" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Type *</FormLabel>
                      <FormControl>
                        <select className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring" {...field}>
                          {RELATIONSHIP_TYPES.map((t) => (
                            <option key={t} value={t} className="bg-card capitalize">{t}</option>
                          ))}
                        </select>
                      </FormControl>
                    </FormItem>
                  )} />
                </div>
                <FormField control={form.control} name="handle" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Handle / Username</FormLabel>
                    <FormControl>
                      <Input placeholder="@username or email" className="bg-background" {...field} />
                    </FormControl>
                  </FormItem>
                )} />
                <FormField control={form.control} name="context" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Context</FormLabel>
                    <FormControl>
                      <Textarea placeholder="How do you know them? What's their situation?" rows={3} className="bg-background" {...field} />
                    </FormControl>
                  </FormItem>
                )} />
                <FormField control={form.control} name="communicationStyle" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Communication style</FormLabel>
                    <FormControl>
                      <Input placeholder="Direct, empathetic, formal..." className="bg-background" {...field} />
                    </FormControl>
                  </FormItem>
                )} />
                <Button type="submit" className="w-full" disabled={createRelationship.isPending}>
                  {createRelationship.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                  Create Profile
                </Button>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-36" />)}
        </div>
      ) : relationships?.length === 0 ? (
        <div className="text-center py-20 border border-dashed border-border rounded-lg text-muted-foreground bg-card/30">
          <Users className="w-14 h-14 mx-auto mb-4 opacity-20" />
          <p className="font-mono text-sm">No profiles yet. Add the people in your life.</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {relationships?.map((rel) => (
            <Link key={rel.id} href={`/relationships/${rel.id}`}>
              <Card data-testid={`card-relationship-${rel.id}`} className="cursor-pointer hover:border-primary/30 transition-all group bg-card border-border hover-elevate">
                <CardContent className="p-5">
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2">
                        <h3 className="font-semibold text-foreground group-hover:text-primary transition-colors truncate">
                          {rel.name}
                        </h3>
                        <Badge variant="outline" className="text-xs font-mono capitalize flex-shrink-0">{rel.relationshipType}</Badge>
                      </div>
                      {rel.handle && (
                        <p className="text-xs text-muted-foreground font-mono mb-1">{rel.handle}</p>
                      )}
                      {rel.context && (
                        <p className="text-sm text-muted-foreground line-clamp-2">{rel.context}</p>
                      )}
                      <p className="text-xs text-muted-foreground mt-3">
                        Added {format(new Date(rel.createdAt), "MMM d, yyyy")}
                      </p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-all opacity-0 group-hover:opacity-100 ml-2 flex-shrink-0" />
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
