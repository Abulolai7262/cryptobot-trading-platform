import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import type { Principal } from "@icp-sdk/core/principal";
import { format } from "date-fns";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Bot,
  DollarSign,
  FlaskConical,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
  Wallet,
  Zap,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef } from "react";
import { toast } from "sonner";
import type { BotStatus, Position, Trade } from "../backend.d";
import { Variant_buy_sell } from "../backend.d";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import {
  useAllBotStatuses,
  useCallerProfile,
  useDemoBalance,
  useDemoPnl,
  useDemoPositions,
  useDemoTradeHistory,
  useIsAdmin,
  useMyBotStatuses,
  useOpenPositions,
  useProfitLoss,
  useRunMyBotTick,
  useSetDemoMode,
  useStartBot,
  useStopBot,
  useTradeHistory,
  useTradingPairs,
  useUserRiskSummary,
} from "../hooks/useQueries";

// ---- Utility formatters ----

function formatPnl(val: number): string {
  const sign = val >= 0 ? "+" : "";
  return `${sign}$${Math.abs(val).toFixed(2)}`;
}

function formatPrice(val: number): string {
  return `$${val.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 6,
  })}`;
}

function formatTime(ts: bigint): string {
  try {
    const ms = Number(ts) / 1_000_000;
    return format(new Date(ms), "MMM dd, HH:mm");
  } catch {
    return "-";
  }
}

// ---- Shared small components ----

function SideSignalBadge({ side }: { side?: Variant_buy_sell }) {
  if (!side)
    return <span className="font-mono text-xs text-muted-foreground">-</span>;
  if (side === Variant_buy_sell.buy) {
    return (
      <Badge className="bg-profit/20 text-profit border-profit/30 font-mono text-xs uppercase">
        BUY
      </Badge>
    );
  }
  return (
    <Badge className="bg-loss/20 text-loss border-loss/30 font-mono text-xs uppercase">
      SELL
    </Badge>
  );
}

function BotStatusBadge({ running }: { running: boolean }) {
  if (running) {
    return (
      <Badge className="bg-profit/20 text-profit border-profit/30 font-mono text-xs">
        <span className="mr-1.5 h-1.5 w-1.5 rounded-full bg-profit inline-block animate-pulse-green" />
        RUNNING
      </Badge>
    );
  }
  return (
    <Badge className="bg-muted/50 text-muted-foreground border-border font-mono text-xs">
      STOPPED
    </Badge>
  );
}

// ---- Stats Card ----

interface StatsCardProps {
  title: string;
  value: string;
  icon: React.ElementType;
  positive?: boolean;
  loading?: boolean;
  index: number;
  demo?: boolean;
  badge?: string;
}

function StatsCard({
  title,
  value,
  icon: Icon,
  positive,
  loading,
  index,
  demo,
  badge,
}: StatsCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1 }}
      data-ocid="dashboard.stats.card"
    >
      <Card
        className={cn(
          "border-border bg-card card-glow",
          demo && "border-demo/30 bg-demo/5",
        )}
      >
        <CardContent className="p-5">
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-1.5">
                <p className="text-xs text-muted-foreground">{title}</p>
                {badge && (
                  <span className="rounded px-1 py-0.5 font-mono text-[9px] font-bold tracking-wider bg-demo/20 text-demo border border-demo/30">
                    {badge}
                  </span>
                )}
              </div>
              {loading ? (
                <Skeleton className="mt-2 h-7 w-28 bg-muted/50" />
              ) : (
                <p
                  className={cn(
                    "mt-1 font-mono text-2xl font-bold",
                    positive === true && "text-profit",
                    positive === false && "text-loss",
                    positive === undefined && "text-foreground",
                    demo && "text-demo",
                  )}
                >
                  {value}
                </p>
              )}
            </div>
            <div
              className={cn(
                "flex h-10 w-10 items-center justify-center rounded-xl",
                demo
                  ? "bg-demo/15"
                  : positive === true
                    ? "bg-profit/10"
                    : positive === false
                      ? "bg-loss/10"
                      : "bg-cyan-accent/10",
              )}
            >
              <Icon
                className={cn(
                  "h-5 w-5",
                  demo
                    ? "text-demo"
                    : positive === true
                      ? "text-profit"
                      : positive === false
                        ? "text-loss"
                        : "text-cyan-accent",
                )}
              />
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ---- Risk Summary Card ----

function RiskSummaryCard({ principal }: { principal: Principal | null }) {
  const { data: risk, isLoading } = useUserRiskSummary(principal);

  const usedPercent =
    risk && risk.maxDailyLossUSDT > 0
      ? Math.min((risk.currentDailyLoss / risk.maxDailyLossUSDT) * 100, 100)
      : 0;

  const remainingColor = risk?.isLimitReached
    ? "text-loss"
    : usedPercent >= 80
      ? "text-loss"
      : usedPercent >= 50
        ? "text-warning"
        : "text-profit";

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.4 }}
      data-ocid="dashboard.risk.card"
      className="col-span-2 lg:col-span-4"
    >
      <Card className="border-border bg-card card-glow">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            {risk?.isLimitReached ? (
              <ShieldAlert className="h-4 w-4 text-loss" />
            ) : (
              <ShieldCheck className="h-4 w-4 text-profit" />
            )}
            Risk Management
            {risk?.isLimitReached && (
              <span className="ml-auto flex items-center gap-1.5 rounded-full bg-loss/20 px-3 py-0.5 font-mono text-xs font-bold text-loss ring-1 ring-loss/30">
                <AlertTriangle className="h-3 w-3" />
                LIMIT REACHED — Bot Paused
              </span>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div
              data-ocid="dashboard.risk.loading_state"
              className="grid grid-cols-2 gap-4 sm:grid-cols-4"
            >
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="space-y-1">
                  <div className="h-3 w-20 rounded bg-muted/50 animate-pulse" />
                  <div className="h-6 w-24 rounded bg-muted/50 animate-pulse" />
                </div>
              ))}
            </div>
          ) : !risk ? (
            <div
              data-ocid="dashboard.risk.empty_state"
              className="flex h-12 items-center gap-2 text-sm text-muted-foreground"
            >
              <ShieldAlert className="h-4 w-4" />
              No risk data available
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
              <div>
                <p className="text-xs text-muted-foreground">
                  Daily Loss Limit
                </p>
                <p className="mt-1 font-mono text-lg font-bold text-foreground">
                  {risk.maxDailyLossUSDT > 0
                    ? `$${risk.maxDailyLossUSDT.toFixed(2)}`
                    : "No limit"}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Used Today</p>
                <p className="mt-1 font-mono text-lg font-bold text-loss">
                  ${risk.currentDailyLoss.toFixed(2)}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">
                  Remaining Budget
                </p>
                <p
                  className={cn(
                    "mt-1 font-mono text-lg font-bold",
                    remainingColor,
                  )}
                >
                  {risk.maxDailyLossUSDT > 0
                    ? `$${risk.remainingBudget.toFixed(2)}`
                    : "Unlimited"}
                </p>
              </div>
              {risk.maxDailyLossUSDT > 0 && (
                <div>
                  <p className="text-xs text-muted-foreground">Usage</p>
                  <p
                    className={cn(
                      "mt-1 font-mono text-lg font-bold",
                      usedPercent >= 80
                        ? "text-loss"
                        : usedPercent >= 50
                          ? "text-warning"
                          : "text-profit",
                    )}
                  >
                    {usedPercent.toFixed(0)}%
                  </p>
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-muted/40">
                    <div
                      className={cn(
                        "h-full rounded-full transition-all",
                        usedPercent >= 80
                          ? "bg-loss"
                          : usedPercent >= 50
                            ? "bg-warning"
                            : "bg-profit",
                      )}
                      style={{ width: `${usedPercent}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ---- Demo Balance Card ----

function DemoBalanceCard() {
  const { data: balance, isLoading: balanceLoading } = useDemoBalance();
  const { data: demoPnl, isLoading: pnlLoading } = useDemoPnl();

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.2 }}
      data-ocid="dashboard.demo_balance.card"
      className="col-span-2 lg:col-span-4"
    >
      <Card className="border-demo/40 bg-demo/5 card-glow">
        <CardContent className="p-5">
          <div className="flex flex-wrap items-center gap-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-demo/15">
                <Wallet className="h-5 w-5 text-demo" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <p className="text-xs text-muted-foreground">
                    Virtual Balance
                  </p>
                  <span className="rounded px-1 py-0.5 font-mono text-[9px] font-bold tracking-wider bg-demo/20 text-demo border border-demo/30">
                    VIRTUAL
                  </span>
                </div>
                {balanceLoading ? (
                  <Skeleton className="mt-1.5 h-7 w-28 bg-muted/50" />
                ) : (
                  <p className="mt-0.5 font-mono text-2xl font-bold text-demo">
                    $
                    {(balance ?? 0).toLocaleString("en-US", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </p>
                )}
              </div>
            </div>
            <div className="border-l border-demo/20 pl-6">
              <p className="text-xs text-muted-foreground">Demo P&L</p>
              {pnlLoading ? (
                <Skeleton className="mt-1.5 h-7 w-24 bg-muted/50" />
              ) : (
                <p
                  className={cn(
                    "mt-0.5 font-mono text-2xl font-bold",
                    (demoPnl ?? 0) >= 0 ? "text-profit" : "text-loss",
                  )}
                >
                  {formatPnl(demoPnl ?? 0)}
                </p>
              )}
            </div>
            <div className="ml-auto flex items-center gap-2 rounded-full bg-demo/10 px-4 py-2 border border-demo/20">
              <FlaskConical className="h-4 w-4 text-demo" />
              <span className="font-mono text-xs font-bold text-demo">
                Paper Trading Active
              </span>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ---- Demo Performance Card ----

function DemoPerformanceCard({
  trades,
  loading,
}: {
  trades: Trade[];
  loading?: boolean;
}) {
  const totalTrades = trades.length;
  const winTrades = trades.filter((t) => t.profitLoss > 0).length;
  const winRate = totalTrades > 0 ? (winTrades / totalTrades) * 100 : 0;

  const pnlValues = trades.map((t) => t.profitLoss);
  const bestTrade = pnlValues.length > 0 ? Math.max(...pnlValues) : null;
  const worstTrade = pnlValues.length > 0 ? Math.min(...pnlValues) : null;
  const avgPnl =
    pnlValues.length > 0
      ? pnlValues.reduce((a, b) => a + b, 0) / pnlValues.length
      : null;

  const winRateColor =
    totalTrades === 0
      ? "text-muted-foreground"
      : winRate >= 60
        ? "text-profit"
        : winRate >= 40
          ? "text-warning"
          : "text-loss";

  const progressColor = winRate >= 50 ? "bg-profit" : "bg-loss";

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.2, delay: 0.05 }}
      data-ocid="dashboard.demo_performance.card"
      className="col-span-2 lg:col-span-4"
    >
      <Card className="border-demo/40 bg-demo/5 card-glow">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-demo/15">
              <TrendingUp className="h-4 w-4 text-demo" />
            </div>
            Demo Performance Stats
            <span className="rounded px-1.5 py-0.5 font-mono text-[9px] font-bold tracking-wider bg-demo/20 text-demo border border-demo/30 ml-0.5">
              DEMO
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div
              data-ocid="dashboard.demo_performance.loading_state"
              className="grid grid-cols-2 gap-4 sm:grid-cols-5"
            >
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="space-y-1.5">
                  <Skeleton className="h-3 w-16 bg-muted/50" />
                  <Skeleton className="h-6 w-20 bg-muted/50" />
                </div>
              ))}
            </div>
          ) : totalTrades === 0 ? (
            <div
              data-ocid="dashboard.demo_performance.empty_state"
              className="flex h-16 items-center gap-2.5 text-sm text-muted-foreground"
            >
              <FlaskConical className="h-4 w-4 shrink-0 text-demo/60" />
              No demo trades yet — start a bot to see performance stats
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-6 sm:grid-cols-5">
              {/* Win Rate */}
              <div className="col-span-2 sm:col-span-1">
                <p className="text-xs text-muted-foreground">Win Rate</p>
                <p
                  className={cn(
                    "mt-1 font-mono text-2xl font-bold",
                    winRateColor,
                  )}
                >
                  {winRate.toFixed(1)}%
                </p>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted/40">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all duration-500",
                      progressColor,
                    )}
                    style={{ width: `${winRate}%` }}
                  />
                </div>
                <p className="mt-1 font-mono text-[10px] text-muted-foreground">
                  {winTrades}W / {totalTrades - winTrades}L
                </p>
              </div>

              {/* Total Trades */}
              <div>
                <p className="text-xs text-muted-foreground">Total Trades</p>
                <p className="mt-1 font-mono text-2xl font-bold text-foreground">
                  {totalTrades}
                </p>
                <p className="mt-1 font-mono text-[10px] text-muted-foreground">
                  Completed
                </p>
              </div>

              {/* Best Trade */}
              <div>
                <p className="text-xs text-muted-foreground">Best Trade</p>
                <p className="mt-1 font-mono text-2xl font-bold text-profit">
                  {bestTrade !== null
                    ? `+$${Math.abs(bestTrade).toFixed(2)}`
                    : "--"}
                </p>
                <p className="mt-1 font-mono text-[10px] text-muted-foreground">
                  Max profit
                </p>
              </div>

              {/* Worst Trade */}
              <div>
                <p className="text-xs text-muted-foreground">Worst Trade</p>
                <p className="mt-1 font-mono text-2xl font-bold text-loss">
                  {worstTrade !== null ? formatPnl(worstTrade) : "--"}
                </p>
                <p className="mt-1 font-mono text-[10px] text-muted-foreground">
                  Max loss
                </p>
              </div>

              {/* Avg P&L */}
              <div>
                <p className="text-xs text-muted-foreground">Avg P&L / Trade</p>
                <p
                  className={cn(
                    "mt-1 font-mono text-2xl font-bold",
                    avgPnl === null
                      ? "text-muted-foreground"
                      : avgPnl >= 0
                        ? "text-profit"
                        : "text-loss",
                  )}
                >
                  {avgPnl !== null ? formatPnl(avgPnl) : "--"}
                </p>
                <p className="mt-1 font-mono text-[10px] text-muted-foreground">
                  Per trade
                </p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ---- Demo Mode Toggle ----

function DemoModeToggle() {
  const { data: profile, isLoading: profileLoading } = useCallerProfile();
  const setDemoMode = useSetDemoMode();
  const isDemoMode = profile?.demoMode ?? false;

  const handleToggle = async (checked: boolean) => {
    try {
      await setDemoMode.mutateAsync(checked);
      toast.success(
        checked
          ? "Switched to Paper Trading (Demo) mode"
          : "Switched to Live Trading mode",
        {
          description: checked
            ? "No real money will be used"
            : "Real trades will now be executed",
        },
      );
    } catch {
      toast.error("Failed to switch trading mode");
    }
  };

  if (profileLoading) {
    return <Skeleton className="h-8 w-36 bg-muted/50" />;
  }

  return (
    <div className="flex items-center gap-2.5">
      <Label
        className={cn(
          "font-mono text-xs font-bold transition-colors",
          !isDemoMode ? "text-profit" : "text-muted-foreground",
        )}
      >
        LIVE
      </Label>
      <Switch
        checked={isDemoMode}
        onCheckedChange={handleToggle}
        disabled={setDemoMode.isPending}
        data-ocid="dashboard.demo_toggle.switch"
        className="data-[state=checked]:bg-demo data-[state=unchecked]:bg-profit/70"
      />
      <Label
        className={cn(
          "font-mono text-xs font-bold transition-colors",
          isDemoMode ? "text-demo" : "text-muted-foreground",
        )}
      >
        DEMO
      </Label>
      {setDemoMode.isPending && (
        <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" />
      )}
      {isDemoMode && (
        <Badge className="bg-demo/20 text-demo border-demo/40 font-mono text-xs animate-pulse">
          DEMO MODE
        </Badge>
      )}
    </div>
  );
}

// ---- Trade Table (exported for reuse) ----

export function TradeTable({ trades }: { trades: Trade[] }) {
  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow className="border-border hover:bg-transparent">
            <TableHead className="font-mono text-xs text-muted-foreground">
              TIME
            </TableHead>
            <TableHead className="font-mono text-xs text-muted-foreground">
              PAIR
            </TableHead>
            <TableHead className="font-mono text-xs text-muted-foreground">
              SIDE
            </TableHead>
            <TableHead className="font-mono text-xs text-muted-foreground">
              PRICE
            </TableHead>
            <TableHead className="font-mono text-xs text-muted-foreground">
              QTY
            </TableHead>
            <TableHead className="font-mono text-xs text-muted-foreground">
              P&L
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {trades.map((t, idx) => (
            <TableRow
              key={`${t.pair}-${String(t.timestamp)}-${idx}`}
              data-ocid={`trade.item.${idx + 1}`}
              className="border-border hover:bg-muted/20"
            >
              <TableCell className="font-mono text-xs text-muted-foreground">
                {formatTime(t.timestamp)}
              </TableCell>
              <TableCell className="font-mono text-sm font-bold text-foreground">
                {t.pair}
              </TableCell>
              <TableCell>
                {t.side === Variant_buy_sell.buy ? (
                  <Badge className="bg-profit/20 text-profit border-profit/30 font-mono text-xs">
                    BUY
                  </Badge>
                ) : (
                  <Badge className="bg-loss/20 text-loss border-loss/30 font-mono text-xs">
                    SELL
                  </Badge>
                )}
              </TableCell>
              <TableCell className="font-mono text-sm text-foreground">
                {formatPrice(t.price)}
              </TableCell>
              <TableCell className="font-mono text-sm text-muted-foreground">
                {t.quantity.toFixed(4)}
              </TableCell>
              <TableCell
                className={cn(
                  "font-mono text-sm font-semibold",
                  t.profitLoss >= 0 ? "text-profit" : "text-loss",
                )}
              >
                {formatPnl(t.profitLoss)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

// ---- Position Table (exported for reuse) ----

export function PositionTable({ positions }: { positions: Position[] }) {
  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow className="border-border hover:bg-transparent">
            <TableHead className="font-mono text-xs text-muted-foreground">
              PAIR
            </TableHead>
            <TableHead className="font-mono text-xs text-muted-foreground">
              ENTRY PRICE
            </TableHead>
            <TableHead className="font-mono text-xs text-muted-foreground">
              QUANTITY
            </TableHead>
            <TableHead className="font-mono text-xs text-muted-foreground">
              OPENED
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {positions.map((p, idx) => (
            <TableRow
              key={`${p.pair}-${String(p.user)}-${String(p.timestamp)}`}
              data-ocid={`position.item.${idx + 1}`}
              className="border-border hover:bg-muted/20"
            >
              <TableCell className="font-mono text-sm font-bold text-foreground">
                {p.pair}
              </TableCell>
              <TableCell className="font-mono text-sm text-cyan-accent">
                {formatPrice(p.entryPrice)}
              </TableCell>
              <TableCell className="font-mono text-sm text-muted-foreground">
                {p.quantity.toFixed(4)}
              </TableCell>
              <TableCell className="font-mono text-xs text-muted-foreground">
                {formatTime(p.timestamp)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

// ---- Main Dashboard Page ----

export default function DashboardPage() {
  const { identity } = useInternetIdentity();
  const principal = identity?.getPrincipal() ?? null;

  const { data: profile } = useCallerProfile();
  const isDemoMode = profile?.demoMode ?? false;

  const { data: isAdmin } = useIsAdmin();
  const { data: tradingPairs, isLoading: pairsLoading } = useTradingPairs();

  // Admin uses getAllBotStatuses; regular users use per-pair getBotStatus
  const pairSymbols = (tradingPairs ?? []).map((p) => p.symbol);
  const { data: adminBotStatuses, isLoading: adminBotLoading } =
    useAllBotStatuses();
  const { data: userBotStatuses, isLoading: userBotLoading } = useMyBotStatuses(
    principal,
    pairSymbols,
  );

  const botStatuses = isAdmin ? adminBotStatuses : (userBotStatuses ?? []);
  const botLoading = isAdmin ? adminBotLoading : userBotLoading;

  // Live data
  const { data: liveTrades, isLoading: liveTradesLoading } = useTradeHistory();
  const { data: livePositions, isLoading: livePositionsLoading } =
    useOpenPositions();
  const { data: livePnl, isLoading: livePnlLoading } = useProfitLoss();

  // Demo data
  const { data: demoTrades, isLoading: demoTradesLoading } =
    useDemoTradeHistory();
  const { data: demoPositions, isLoading: demoPositionsLoading } =
    useDemoPositions();
  const { data: demoPnl, isLoading: demoPnlLoading } = useDemoPnl();

  const setDemoMode = useSetDemoMode();
  const startBot = useStartBot();
  const stopBot = useStopBot();
  const runMyBotTick = useRunMyBotTick();

  // For non-admin: all returned statuses are already for current user
  // For admin: filter by current user's principal
  const myBotStatuses = isAdmin
    ? (botStatuses?.filter((b: BotStatus) => {
        if (!principal) return false;
        try {
          return b.user.toString() === principal.toString();
        } catch {
          return false;
        }
      }) ?? [])
    : (botStatuses ?? []);

  const activeBotCount = myBotStatuses.filter(
    (b: BotStatus) => b.running,
  ).length;

  // Periodic bot tick: runs every 20s when in demo mode and at least one bot is running
  const hasActiveBots = activeBotCount > 0;

  const tickIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  // Keep stable refs so interval callback always reads latest values without needing re-create
  const isDemoModeRef = useRef(isDemoMode);
  const hasActiveBotsRef = useRef(hasActiveBots);
  const runMyBotTickRef = useRef(runMyBotTick);
  isDemoModeRef.current = isDemoMode;
  hasActiveBotsRef.current = hasActiveBots;
  runMyBotTickRef.current = runMyBotTick;

  const triggerBotTick = useCallback(async () => {
    if (!isDemoModeRef.current || !hasActiveBotsRef.current) return;
    try {
      await runMyBotTickRef.current.mutateAsync();
    } catch {
      // Silently ignore tick errors
    }
  }, []);

  // Always-running interval: starts once on mount, reads latest values via refs each tick.
  // triggerBotTick is stable (useCallback with empty deps) so it is safe to omit here.
  // biome-ignore lint/correctness/useExhaustiveDependencies: intentional mount-only effect, refs keep values fresh
  useEffect(() => {
    // Fire immediately if conditions are already met
    if (isDemoModeRef.current && hasActiveBotsRef.current) {
      triggerBotTick();
    }
    // Set up a persistent interval that checks conditions via refs
    tickIntervalRef.current = setInterval(() => {
      if (isDemoModeRef.current && hasActiveBotsRef.current) {
        triggerBotTick();
      }
    }, 20_000);
    return () => {
      if (tickIntervalRef.current) {
        clearInterval(tickIntervalRef.current);
        tickIntervalRef.current = null;
      }
    };
  }, []);

  // Also trigger a tick immediately whenever a bot becomes active in demo mode.
  // triggerBotTick is stable; biome-ignore below is intentional.
  // biome-ignore lint/correctness/useExhaustiveDependencies: triggerBotTick is stable (empty-dep useCallback)
  useEffect(() => {
    if (isDemoMode && hasActiveBots) {
      triggerBotTick();
    }
  }, [isDemoMode, hasActiveBots]);

  // Use demo or live data based on mode
  const trades = isDemoMode ? demoTrades : liveTrades;
  const tradesLoading = isDemoMode ? demoTradesLoading : liveTradesLoading;
  const positions = isDemoMode ? demoPositions : livePositions;
  const positionsLoading = isDemoMode
    ? demoPositionsLoading
    : livePositionsLoading;
  const pnl = isDemoMode ? demoPnl : livePnl;
  const pnlLoading = isDemoMode ? demoPnlLoading : livePnlLoading;

  const getBotStatus = (pair: string): BotStatus | undefined => {
    return myBotStatuses.find((b: BotStatus) => b.pair === pair);
  };

  const handleToggleBot = async (
    pair: string,
    currentlyRunning: boolean,
  ): Promise<void> => {
    if (!principal) return;
    try {
      if (currentlyRunning) {
        await stopBot.mutateAsync({ user: principal, pair });
        toast.success(`Bot stopped for ${pair}`);
      } else {
        await startBot.mutateAsync({ user: principal, pair });
        toast.success(`Bot started for ${pair}`, {
          description: isDemoMode ? "Running first trade..." : undefined,
        });
        // In demo mode: fire TWO ticks -- one immediately and one after 3s
        // to ensure the bot trade appears quickly after start.
        if (isDemoMode) {
          // First tick: immediately after start completes
          try {
            await runMyBotTick.mutateAsync();
          } catch {
            // ignore
          }
          // Second tick: after 3 seconds (backend cooldown may block first)
          setTimeout(async () => {
            try {
              await runMyBotTick.mutateAsync();
            } catch {
              // ignore
            }
          }, 3000);
        }
      }
    } catch {
      toast.error("Failed to toggle bot");
    }
  };

  const pnlPositive = (pnl ?? 0) >= 0;

  return (
    <div className="p-4 md:p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground">
            Dashboard
          </h1>
          <p className="text-sm text-muted-foreground">Your trading overview</p>
        </div>
        <div className="flex items-center gap-4">
          <DemoModeToggle />
          <div className="hidden sm:flex items-center gap-2 text-xs text-muted-foreground">
            <span className="h-2 w-2 rounded-full bg-profit animate-pulse-green" />
            <span className="font-mono">Auto-refresh: 30s</span>
          </div>
        </div>
      </div>

      {/* Demo Mode Banner */}
      <AnimatePresence>
        {isDemoMode && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            data-ocid="dashboard.demo_mode.banner"
          >
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-demo/40 bg-demo/8 px-4 py-3">
              <div className="flex items-center gap-2.5">
                <FlaskConical className="h-4 w-4 shrink-0 text-demo" />
                <p className="text-sm font-medium text-demo">
                  Paper Trading (Demo) Mode —{" "}
                  <span className="font-normal text-demo/80">
                    No real money is used. All trades are simulated with virtual
                    USDT balance.
                  </span>
                </p>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={async () => {
                  try {
                    await setDemoMode.mutateAsync(false);
                    toast.success("Switched to Live Trading mode");
                  } catch {
                    toast.error("Failed to switch mode");
                  }
                }}
                disabled={setDemoMode.isPending}
                data-ocid="dashboard.demo_switch_live.button"
                className="shrink-0 border-profit/50 text-profit hover:bg-profit/10 font-mono text-xs"
              >
                {setDemoMode.isPending ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <>
                    <Zap className="mr-1.5 h-3.5 w-3.5" />
                    Switch to Live
                  </>
                )}
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatsCard
          title={isDemoMode ? "Demo P&L" : "Total P&L"}
          value={pnlLoading ? "..." : formatPnl(pnl ?? 0)}
          icon={pnlPositive ? TrendingUp : TrendingDown}
          positive={isDemoMode ? undefined : pnlPositive}
          loading={pnlLoading}
          index={0}
          demo={isDemoMode}
          badge={isDemoMode ? "DEMO" : undefined}
        />
        <StatsCard
          title="Open Positions"
          value={positionsLoading ? "..." : String(positions?.length ?? 0)}
          icon={Activity}
          index={1}
        />
        <StatsCard
          title="Active Bots"
          value={botLoading ? "..." : String(activeBotCount)}
          icon={Bot}
          positive={activeBotCount > 0 ? true : undefined}
          loading={botLoading}
          index={2}
        />
        <StatsCard
          title="Total Trades"
          value={tradesLoading ? "..." : String(trades?.length ?? 0)}
          icon={BarChart3}
          index={3}
        />

        {/* Demo balance + performance cards - only in demo mode */}
        <AnimatePresence>
          {isDemoMode && <DemoBalanceCard />}
          {isDemoMode && (
            <DemoPerformanceCard
              trades={demoTrades ?? []}
              loading={demoTradesLoading}
            />
          )}
        </AnimatePresence>

        {/* Risk summary - only in live mode */}
        {!isDemoMode && <RiskSummaryCard principal={principal} />}
      </div>

      {/* Trading Pairs Table */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        data-ocid="dashboard.pairs.table"
      >
        <Card className="border-border bg-card card-glow">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Bot className="h-4 w-4 text-profit" />
              Trading Pairs & Bot Control
              {isDemoMode && (
                <Badge className="ml-auto bg-demo/20 text-demo border-demo/40 font-mono text-[10px]">
                  PAPER TRADING
                </Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {pairsLoading ? (
              <div
                data-ocid="dashboard.pairs.loading_state"
                className="space-y-3 p-4"
              >
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-12 w-full bg-muted/50" />
                ))}
              </div>
            ) : !tradingPairs?.length ? (
              <div
                data-ocid="dashboard.pairs.empty_state"
                className="flex h-32 flex-col items-center justify-center text-muted-foreground"
              >
                <Bot className="mb-2 h-8 w-8 opacity-40" />
                <p className="text-sm">No trading pairs configured</p>
                <p className="text-xs">Ask admin to add trading pairs</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="border-border hover:bg-transparent">
                      <TableHead className="font-mono text-xs text-muted-foreground">
                        PAIR
                      </TableHead>
                      <TableHead className="font-mono text-xs text-muted-foreground">
                        STATUS
                      </TableHead>
                      <TableHead className="font-mono text-xs text-muted-foreground">
                        SIGNAL
                      </TableHead>
                      <TableHead className="font-mono text-xs text-muted-foreground">
                        LAST ACTION
                      </TableHead>
                      <TableHead className="font-mono text-xs text-muted-foreground">
                        LIVE PRICE
                      </TableHead>
                      <TableHead className="font-mono text-xs text-muted-foreground">
                        RSI
                      </TableHead>
                      <TableHead className="font-mono text-xs text-muted-foreground">
                        STOP LOSS
                      </TableHead>
                      <TableHead className="font-mono text-xs text-muted-foreground">
                        TAKE PROFIT
                      </TableHead>
                      <TableHead className="font-mono text-xs text-muted-foreground">
                        MAX POS
                      </TableHead>
                      <TableHead className="font-mono text-xs text-muted-foreground">
                        CONTROL
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {tradingPairs.map((pair, idx) => {
                      const status = getBotStatus(pair.symbol);
                      const isRunning = status?.running ?? false;
                      return (
                        <TableRow
                          key={pair.symbol}
                          data-ocid={`pair.item.${idx + 1}`}
                          className="border-border hover:bg-muted/20"
                        >
                          <TableCell>
                            <span className="font-mono text-sm font-bold text-foreground">
                              {pair.symbol}
                            </span>
                          </TableCell>
                          <TableCell>
                            <BotStatusBadge running={isRunning} />
                          </TableCell>
                          <TableCell>
                            <SideSignalBadge side={status?.lastSignal} />
                          </TableCell>
                          <TableCell>
                            <SideSignalBadge side={status?.lastAction} />
                          </TableCell>
                          <TableCell className="font-mono text-sm text-foreground">
                            {status?.lastPrice != null
                              ? `$${status.lastPrice.toLocaleString("en-US", {
                                  minimumFractionDigits: 2,
                                  maximumFractionDigits: 2,
                                })}`
                              : "--"}
                          </TableCell>
                          <TableCell
                            className={cn(
                              "font-mono text-sm font-semibold",
                              status?.lastRsi != null && status.lastRsi < 35
                                ? "text-profit"
                                : status?.lastRsi != null && status.lastRsi > 65
                                  ? "text-loss"
                                  : "text-muted-foreground",
                            )}
                          >
                            {status?.lastRsi != null
                              ? status.lastRsi.toFixed(1)
                              : "--"}
                          </TableCell>
                          <TableCell className="font-mono text-sm text-loss">
                            {pair.stopLossPercent.toFixed(1)}%
                          </TableCell>
                          <TableCell className="font-mono text-sm text-profit">
                            {pair.takeProfitPercent.toFixed(1)}%
                          </TableCell>
                          <TableCell className="font-mono text-sm text-warning">
                            ${pair.maxPositionSizeUSDT.toFixed(0)}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <Switch
                                checked={isRunning}
                                onCheckedChange={(v) =>
                                  handleToggleBot(pair.symbol, !v)
                                }
                                data-ocid="bot.toggle.switch"
                                disabled={
                                  startBot.isPending || stopBot.isPending
                                }
                                className="data-[state=checked]:bg-profit"
                              />
                              <Button
                                size="sm"
                                variant={isRunning ? "destructive" : "default"}
                                onClick={() =>
                                  handleToggleBot(pair.symbol, isRunning)
                                }
                                data-ocid={
                                  isRunning
                                    ? "bot.stop.button"
                                    : "bot.start.button"
                                }
                                disabled={
                                  startBot.isPending || stopBot.isPending
                                }
                                className={cn(
                                  "h-7 font-mono text-xs",
                                  !isRunning &&
                                    "bg-profit text-primary-foreground hover:bg-profit/90",
                                )}
                              >
                                {startBot.isPending || stopBot.isPending ? (
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                ) : isRunning ? (
                                  "STOP"
                                ) : (
                                  "START"
                                )}
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Trade History */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        data-ocid="dashboard.trades.table"
      >
        <Card className="border-border bg-card card-glow">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <BarChart3 className="h-4 w-4 text-cyan-accent" />
              {isDemoMode ? "Demo Trades" : "Recent Trades"}
              {isDemoMode && (
                <Badge className="bg-demo/20 text-demo border-demo/40 font-mono text-[10px]">
                  SIMULATED
                </Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {tradesLoading ? (
              <div
                data-ocid="dashboard.trades.loading_state"
                className="space-y-3 p-4"
              >
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-12 w-full bg-muted/50" />
                ))}
              </div>
            ) : !trades?.length ? (
              <div
                data-ocid="dashboard.trades.empty_state"
                className="flex h-32 flex-col items-center justify-center text-muted-foreground"
              >
                <Activity className="mb-2 h-8 w-8 opacity-40" />
                <p className="text-sm">
                  {isDemoMode ? "No demo trades yet" : "No trades yet"}
                </p>
                {isDemoMode && (
                  <p className="text-xs mt-1">
                    Start a bot to begin paper trading
                  </p>
                )}
              </div>
            ) : (
              <TradeTable trades={trades.slice(0, 10)} />
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Open Positions */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
        data-ocid="dashboard.positions.table"
      >
        <Card className="border-border bg-card card-glow">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <DollarSign className="h-4 w-4 text-warning" />
              {isDemoMode ? "Demo Positions" : "Open Positions"}
              {isDemoMode && (
                <Badge className="bg-demo/20 text-demo border-demo/40 font-mono text-[10px]">
                  VIRTUAL
                </Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {positionsLoading ? (
              <div
                data-ocid="dashboard.positions.loading_state"
                className="space-y-3 p-4"
              >
                {[1, 2].map((i) => (
                  <Skeleton key={i} className="h-12 w-full bg-muted/50" />
                ))}
              </div>
            ) : !positions?.length ? (
              <div
                data-ocid="dashboard.positions.empty_state"
                className="flex h-32 flex-col items-center justify-center text-muted-foreground"
              >
                <TrendingUp className="mb-2 h-8 w-8 opacity-40" />
                <p className="text-sm">
                  {isDemoMode ? "No demo positions open" : "No open positions"}
                </p>
              </div>
            ) : (
              <PositionTable positions={positions.slice(0, 10)} />
            )}
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
