import { useGetJournalInsights } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { ArrowLeft, TrendingUp, Hash, RefreshCw, Lightbulb } from "lucide-react";
import { Link } from "wouter";

export default function JournalInsights() {
  const { data: insights, isLoading, refetch, isFetching } = useGetJournalInsights();

  return (
    <div className="p-8 max-w-3xl mx-auto space-y-8">
      <div className="flex items-center gap-4">
        <Link href="/journal">
          <Button variant="ghost" size="sm" className="gap-2 text-muted-foreground">
            <ArrowLeft className="w-4 h-4" /> Back
          </Button>
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl font-bold font-mono">Journal Insights</h1>
          <p className="text-muted-foreground text-sm mt-1">Patterns and themes across your entries</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="gap-2 border-border"
          onClick={() => refetch()}
          disabled={isFetching}
        >
          <RefreshCw className={`w-4 h-4 ${isFetching ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-36" />)}
        </div>
      ) : !insights ? (
        <div className="text-center py-16 text-muted-foreground border border-dashed border-border rounded-lg">
          <Lightbulb className="w-12 h-12 mx-auto mb-4 opacity-20" />
          <p className="font-mono text-sm">No insights available yet. Write a few journal entries first.</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <Card className="bg-card border-border">
              <CardContent className="pt-4 pb-4">
                <p className="text-xs text-muted-foreground font-mono">Total Entries</p>
                <p className="text-3xl font-bold font-mono text-foreground mt-1">{insights.totalEntries}</p>
              </CardContent>
            </Card>
            {insights.averageMoodScore != null && (
              <Card className="bg-primary/5 border-primary/20">
                <CardContent className="pt-4 pb-4">
                  <p className="text-xs text-muted-foreground font-mono">Avg Mood Score</p>
                  <p className="text-3xl font-bold font-mono text-primary mt-1">
                    {insights.averageMoodScore.toFixed(1)}<span className="text-base text-muted-foreground">/10</span>
                  </p>
                </CardContent>
              </Card>
            )}
          </div>

          <Card className="bg-card border-border">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-mono text-muted-foreground uppercase tracking-wide flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-primary" /> Recent Trend
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-foreground leading-relaxed">{insights.recentTrend}</p>
            </CardContent>
          </Card>

          <Card className="bg-card border-border">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-mono text-muted-foreground uppercase tracking-wide flex items-center gap-2">
                <Hash className="w-4 h-4 text-primary" /> Common Themes
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-foreground leading-relaxed">{insights.commonThemes}</p>
            </CardContent>
          </Card>

          <Card className="bg-card border-border">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-mono text-muted-foreground uppercase tracking-wide flex items-center gap-2">
                <RefreshCw className="w-4 h-4 text-primary" /> Recurring Patterns
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-foreground leading-relaxed">{insights.recurringPatterns}</p>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
