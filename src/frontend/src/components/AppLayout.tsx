import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  Bot,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Shield,
  TrendingUp,
  User,
  X,
  Zap,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { UserRole } from "../backend.d";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import { useCallerProfile } from "../hooks/useQueries";

interface AppLayoutProps {
  children: React.ReactNode;
  role: UserRole | null;
}

const navItems = [
  {
    to: "/dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    ocid: "nav.dashboard.link",
  },
  {
    to: "/trades",
    label: "Trade History",
    icon: History,
    ocid: "nav.trades.link",
  },
  {
    to: "/positions",
    label: "Open Positions",
    icon: TrendingUp,
    ocid: "nav.positions.link",
  },
  { to: "/profile", label: "Profile", icon: User, ocid: "nav.profile.link" },
];

const adminNavItem = {
  to: "/admin",
  label: "Admin Panel",
  icon: Shield,
  ocid: "nav.admin.link",
};

export default function AppLayout({ children, role }: AppLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { clear } = useInternetIdentity();
  const { data: profile } = useCallerProfile();
  const routerState = useRouterState();
  const currentPath = routerState.location.pathname;

  const isAdmin = role === UserRole.admin;
  const displayItems = isAdmin ? [...navItems, adminNavItem] : navItems;

  const SidebarContent = () => (
    <div className="flex h-full flex-col">
      {/* Logo */}
      <div className="flex items-center gap-3 border-b border-border px-6 py-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-profit/10 ring-1 ring-profit/30">
          <Bot className="h-5 w-5 text-profit" />
        </div>
        <div>
          <h1 className="font-display text-lg font-bold tracking-tight text-foreground">
            CryptoBot
          </h1>
          <p className="font-mono text-[10px] text-muted-foreground">
            Trading Terminal
          </p>
        </div>
      </div>

      {/* Nav Items */}
      <nav className="flex-1 space-y-1 px-3 py-4">
        {displayItems.map((item) => {
          const isActive =
            currentPath === item.to ||
            (item.to === "/dashboard" && currentPath === "/");
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              data-ocid={item.ocid}
              onClick={() => setSidebarOpen(false)}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all",
                isActive
                  ? "bg-profit/10 text-profit ring-1 ring-profit/20"
                  : "text-muted-foreground hover:bg-accent hover:text-foreground",
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {item.label}
              {item.to === "/admin" && (
                <span className="ml-auto rounded-sm bg-cyan-accent/20 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-cyan-accent">
                  ADMIN
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* User Info + Logout */}
      <div className="border-t border-border px-3 py-4">
        <div className="mb-3 rounded-lg bg-muted/50 px-3 py-2.5">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-profit/20">
              <User className="h-4 w-4 text-profit" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-foreground">
                {profile?.name || "Trader"}
              </p>
              <p className="font-mono text-[10px] text-muted-foreground">
                {isAdmin ? "Administrator" : "User"}
              </p>
            </div>
          </div>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={clear}
          data-ocid="auth.logout.button"
          className="w-full justify-start gap-2 text-muted-foreground hover:text-loss hover:bg-loss/10"
        >
          <LogOut className="h-4 w-4" />
          Logout
        </Button>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-border bg-sidebar md:flex">
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar Overlay */}
      <AnimatePresence>
        {sidebarOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-40 bg-background/80 backdrop-blur-sm md:hidden"
              onClick={() => setSidebarOpen(false)}
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="fixed inset-y-0 left-0 z-50 w-64 border-r border-border bg-sidebar md:hidden"
            >
              <SidebarContent />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Top Header */}
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-border bg-card/50 px-4 backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground md:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 md:hidden">
              <Bot className="h-5 w-5 text-profit" />
              <span className="font-display text-base font-bold">
                CryptoBot
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-profit animate-pulse-green" />
              <span className="font-mono text-xs text-muted-foreground">
                LIVE
              </span>
            </div>
            <div className="hidden items-center gap-1.5 rounded-lg bg-muted/50 px-3 py-1.5 md:flex">
              <Zap className="h-3.5 w-3.5 text-warning" />
              <span className="font-mono text-xs text-muted-foreground">
                {profile?.binanceApiKey ? "API Connected" : "API Not Set"}
              </span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={clear}
              data-ocid="auth.logout.button"
              className="hidden gap-2 text-muted-foreground hover:text-loss hover:bg-loss/10 md:flex"
            >
              <LogOut className="h-4 w-4" />
              Logout
            </Button>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}
