import { type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import { Route, Switch, useLocation, Router as WouterRouter } from 'wouter';
import { StoreProvider } from '@/lib/store';
import { ThemeProvider } from '@/lib/theme';
import { Shell } from '@/components/shell';
import HomePage from '@/pages/home';
import AthletesPage from '@/pages/athletes';
import FeedbackPage from '@/pages/feedback';
import ProgramsPage from '@/pages/programs';
import ProgramDetailPage from '@/pages/program-detail';
import WeekEditorPage from '@/pages/week-editor';
import BillingPage from '@/pages/billing';
import ProfilePage from '@/pages/profile';
import WelcomePage from '@/pages/welcome';
import InvitePage from '@/pages/invite';

const queryClient = new QueryClient();

function Router() {
  const [loc] = useLocation();
  const standalone = loc === '/welcome' || loc.startsWith('/invite');
  if (standalone) {
    return (
      <RoutedErrorBoundary>
        <Switch>
          <Route path="/welcome" component={WelcomePage} />
          <Route path="/invite" component={InvitePage} />
          <Route path="/invite/:athleteId" component={InvitePage} />
        </Switch>
      </RoutedErrorBoundary>
    );
  }
  return (
    <Shell>
      <RoutedErrorBoundary>
        <Switch>
          <Route path="/" component={HomePage} />
          <Route path="/athletes" component={AthletesPage} />
          <Route path="/athletes/:athleteId/feedback" component={FeedbackPage} />
          <Route path="/feedback" component={FeedbackPage} />
          <Route path="/programs" component={ProgramsPage} />
          <Route path="/programs/:programId" component={ProgramDetailPage} />
          <Route path="/programs/:programId/versions/:versionId/weeks/:weekId" component={WeekEditorPage} />
          <Route path="/billing" component={BillingPage} />
          <Route path="/profile" component={ProfilePage} />
          <Route component={NotFound} />
        </Switch>
      </RoutedErrorBoundary>
    </Shell>
  );
}

function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <TooltipProvider>
          <StoreProvider>
            <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
              <Router />
            </WouterRouter>
            <Toaster />
          </StoreProvider>
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
