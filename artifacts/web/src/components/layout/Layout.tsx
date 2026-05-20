import { useState, ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { Brain, MessageSquare, BookOpen, Users, Network, Activity, AlertTriangle, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useGetAppStatus, getGetAppStatusQueryKey } from "@workspace/api-client-react";

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const [location] = useLocation();
  const [bannerDismissed, setBannerDismissed] = useState(false);

  const { data: status } = useGetAppStatus({
    query: { staleTime: 60_000, queryKey: getGetAppStatusQueryKey() },
  });

  const showBanner = !bannerDismissed && status !== undefined && !status.aiEnabled;

  const navigation = [
    { name: "Dashboard", href: "/", icon: Activity },
    { name: "Chat", href: "/chat", icon: MessageSquare },
    { name: "Memory", href: "/memory", icon: Brain },
    { name: "Relationships", href: "/relationships", icon: Users },
    { name: "Journal", href: "/journal", icon: BookOpen },
    { name: "Analyze", href: "/analyze", icon: Network },
  ];

  return (
    <div className="flex min-h-screen bg-background text-foreground dark selection:bg-primary/30">
      {/* Sidebar */}
      <aside className="w-64 border-r border-border bg-sidebar flex-shrink-0 hidden md:flex flex-col">
        <div className="h-16 flex items-center px-6 border-b border-sidebar-border">
          <div className="flex items-center gap-2">
            <Brain className="w-5 h-5 text-primary" />
            <span className="font-mono font-bold tracking-tight text-sidebar-foreground">OpenHuman</span>
          </div>
        </div>
        <nav className="flex-1 px-4 py-6 space-y-1">
          {navigation.map((item) => {
            const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
            return (
              <Link
                key={item.name}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 px-3 py-2 text-sm rounded-md transition-colors",
                  isActive
                    ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                    : "text-sidebar-foreground hover:bg-sidebar-accent/50"
                )}
              >
                <item.icon className={cn("w-4 h-4", isActive ? "text-primary" : "text-muted-foreground")} />
                {item.name}
              </Link>
            );
          })}
        </nav>

        {/* AI status indicator in sidebar footer */}
        <div className="px-4 py-4 border-t border-sidebar-border">
          <div className="flex items-center gap-2 px-3 py-2 rounded-md">
            <div className={cn(
              "w-2 h-2 rounded-full flex-shrink-0",
              status?.aiEnabled ? "bg-primary animate-pulse" : "bg-muted-foreground"
            )} />
            <span className="text-xs font-mono text-muted-foreground">
              {status?.aiEnabled ? "AI connected" : "AI offline"}
            </span>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        {/* AI missing banner */}
        {showBanner && (
          <div className="flex-shrink-0 flex items-center gap-3 px-5 py-3 bg-amber-500/10 border-b border-amber-500/20 text-amber-400">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
            <p className="text-sm flex-1">
              <span className="font-medium font-mono">AI features are offline.</span>
              {" "}Set the{" "}
              <code className="bg-amber-500/15 px-1.5 py-0.5 rounded text-xs font-mono">OPENAI_API_KEY</code>
              {" "}environment variable to enable chat, memory embeddings, reflections, and analysis.
            </p>
            <button
              onClick={() => setBannerDismissed(true)}
              className="p-1 rounded hover:bg-amber-500/15 transition-colors flex-shrink-0"
              aria-label="Dismiss"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
        <div className="flex-1 overflow-y-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
