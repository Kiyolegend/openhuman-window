import { Layout } from "@/components/layout/Layout";
import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useEffect } from "react";
import NotFound from "@/pages/not-found";
import Home from "@/pages/Home";
import Chat from "@/pages/Chat";
import ChatDetail from "@/pages/ChatDetail";
import Memory from "@/pages/Memory";
import Relationships from "@/pages/Relationships";
import RelationshipDetail from "@/pages/RelationshipDetail";
import Journal from "@/pages/Journal";
import JournalNew from "@/pages/JournalNew";
import JournalDetail from "@/pages/JournalDetail";
import JournalInsights from "@/pages/JournalInsights";
import Analyze from "@/pages/Analyze";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
    },
  },
});

function Router() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/chat" component={Chat} />
        <Route path="/chat/:id" component={ChatDetail} />
        <Route path="/memory" component={Memory} />
        <Route path="/relationships" component={Relationships} />
        <Route path="/relationships/:id" component={RelationshipDetail} />
        <Route path="/journal/insights" component={JournalInsights} />
        <Route path="/journal/new" component={JournalNew} />
        <Route path="/journal/:id" component={JournalDetail} />
        <Route path="/journal" component={Journal} />
        <Route path="/analyze" component={Analyze} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  useEffect(() => {
    document.documentElement.classList.add("dark");
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
