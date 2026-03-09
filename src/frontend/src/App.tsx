import { Toaster } from "@/components/ui/sonner";
import { RouterProvider, createRouter } from "@tanstack/react-router";
import {
  Outlet,
  createRootRoute,
  createRoute,
  redirect,
} from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import AppLayout from "./components/AppLayout";
import { useInternetIdentity } from "./hooks/useInternetIdentity";
import { useCallerProfile, useCallerRole } from "./hooks/useQueries";
import AdminPage from "./pages/AdminPage";
import DashboardPage from "./pages/DashboardPage";
import LoginPage from "./pages/LoginPage";
import OpenPositionsPage from "./pages/OpenPositionsPage";
import ProfilePage from "./pages/ProfilePage";
import TradeHistoryPage from "./pages/TradeHistoryPage";

// Auth guard component
function AuthGuard({ children }: { children: React.ReactNode }) {
  const { identity, isInitializing } = useInternetIdentity();

  if (isInitializing) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <div
          data-ocid="loading_state"
          className="flex flex-col items-center gap-4"
        >
          <Loader2 className="h-8 w-8 animate-spin text-profit" />
          <p className="font-mono text-sm text-muted-foreground">
            Initializing...
          </p>
        </div>
      </div>
    );
  }

  if (!identity) {
    return <LoginPage />;
  }

  return <>{children}</>;
}

// Role router - redirects based on profile
function RoleRouter() {
  const { data: role, isLoading: roleLoading } = useCallerRole();
  const { data: profile, isLoading: profileLoading } = useCallerProfile();

  if (roleLoading || profileLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <div
          data-ocid="loading_state"
          className="flex flex-col items-center gap-4"
        >
          <Loader2 className="h-8 w-8 animate-spin text-profit" />
          <p className="font-mono text-sm text-muted-foreground">
            Loading profile...
          </p>
        </div>
      </div>
    );
  }

  // If no profile or name is empty, show profile setup
  if (!profile || !profile.name) {
    return <ProfilePage isSetup />;
  }

  return (
    <AppLayout role={role ?? null}>
      <Outlet />
    </AppLayout>
  );
}

// Create routes
const rootRoute = createRootRoute({
  component: () => (
    <>
      <Outlet />
      <Toaster theme="dark" />
    </>
  ),
});

const authRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: "auth",
  component: () => (
    <AuthGuard>
      <RoleRouter />
    </AuthGuard>
  ),
});

const dashboardRoute = createRoute({
  getParentRoute: () => authRoute,
  path: "/",
  component: DashboardPage,
});

const dashboardAltRoute = createRoute({
  getParentRoute: () => authRoute,
  path: "/dashboard",
  component: DashboardPage,
});

const tradesRoute = createRoute({
  getParentRoute: () => authRoute,
  path: "/trades",
  component: TradeHistoryPage,
});

const positionsRoute = createRoute({
  getParentRoute: () => authRoute,
  path: "/positions",
  component: OpenPositionsPage,
});

const profileRoute = createRoute({
  getParentRoute: () => authRoute,
  path: "/profile",
  component: () => <ProfilePage isSetup={false} />,
});

const adminRoute = createRoute({
  getParentRoute: () => authRoute,
  path: "/admin",
  component: AdminPage,
});

const routeTree = rootRoute.addChildren([
  authRoute.addChildren([
    dashboardRoute,
    dashboardAltRoute,
    tradesRoute,
    positionsRoute,
    profileRoute,
    adminRoute,
  ]),
]);

const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

export default function App() {
  return <RouterProvider router={router} />;
}
