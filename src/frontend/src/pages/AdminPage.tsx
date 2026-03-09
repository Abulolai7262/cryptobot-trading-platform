import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import type { Principal } from "@icp-sdk/core/principal";
import { format } from "date-fns";
import {
  Activity,
  Bot,
  Cpu,
  DollarSign,
  FlaskConical,
  Key,
  Loader2,
  Play,
  Plus,
  RefreshCw,
  Settings,
  Shield,
  ShieldAlert,
  Square,
  Timer,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { toast } from "sonner";
import type { BotStatus, TradingPairConfig } from "../backend.d";
import { Variant_buy_sell } from "../backend.d";
import {
  useAddTradingPair,
  useAllBotStatuses,
  useAllDemoTradeHistory,
  useAllOpenPositions,
  useAllTradeHistory,
  useAllUsers,
  useBotTick,
  useInitializePlatform,
  usePlatformProfitLoss,
  useSetApiCredentials,
  useSetDemoBalance,
  useSetUserMaxDailyLoss,
  useStartBot,
  useStartBotTimer,
  useStopBot,
  useTradingPairs,
  useUserProfitLoss,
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

function shortPrincipal(p: Principal): string {
  const s = p.toString();
  return s.length > 16 ? `${s.slice(0, 8)}...${s.slice(-4)}` : s;
}

// ---- User P&L Row ----

function UserPnlRow({ user, index }: { user: Principal; index: number }) {
  const { data: pnl, isLoading } = useUserProfitLoss(user);
  return (
    <TableRow
      data-ocid={`admin.users.row.${index}`}
      className="border-border hover:bg-muted/20"
    >
      <TableCell className="font-mono text-xs text-muted-foreground">
        {shortPrincipal(user)}
      </TableCell>
      <TableCell>
        {isLoading ? (
          <Skeleton className="h-4 w-20 bg-muted/50" />
        ) : (
          <span
            className={cn(
              "font-mono text-sm font-semibold",
              (pnl ?? 0) >= 0 ? "text-profit" : "text-loss",
            )}
          >
            {formatPnl(pnl ?? 0)}
          </span>
        )}
      </TableCell>
    </TableRow>
  );
}

// ---- Add Trading Pair Form ----

interface PairFormState {
  symbol: string;
  rsiPeriod: string;
  shortMaPeriod: string;
  longMaPeriod: string;
  tradeAmount: string;
  gridLevels: string;
  gridSpacing: string;
  trailingStopPercent: string;
  scalingFactor: string;
  stopLossPercent: string;
  maxPositionSizeUSDT: string;
  takeProfitPercent: string;
  signalConfirmCount: string;
  cooldownSeconds: string;
}

function AddTradingPairForm({ onClose }: { onClose: () => void }) {
  const addPair = useAddTradingPair();
  const [form, setForm] = useState<PairFormState>({
    symbol: "BTCUSDT",
    rsiPeriod: "14",
    shortMaPeriod: "9",
    longMaPeriod: "21",
    tradeAmount: "100",
    gridLevels: "5",
    gridSpacing: "0.5",
    trailingStopPercent: "1.0",
    scalingFactor: "1.5",
    stopLossPercent: "2.0",
    maxPositionSizeUSDT: "500",
    takeProfitPercent: "3.0",
    signalConfirmCount: "2",
    cooldownSeconds: "300",
  });

  const set =
    (k: keyof PairFormState) => (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const pairConfig: TradingPairConfig = {
        symbol: form.symbol.toUpperCase(),
        rsiPeriod: BigInt(Number.parseInt(form.rsiPeriod, 10)),
        shortMaPeriod: BigInt(Number.parseInt(form.shortMaPeriod, 10)),
        longMaPeriod: BigInt(Number.parseInt(form.longMaPeriod, 10)),
        tradeAmount: Number.parseFloat(form.tradeAmount),
        gridLevels: BigInt(Number.parseInt(form.gridLevels, 10)),
        gridSpacing: Number.parseFloat(form.gridSpacing),
        trailingStopPercent: Number.parseFloat(form.trailingStopPercent),
        scalingFactor: Number.parseFloat(form.scalingFactor),
        stopLossPercent: Number.parseFloat(form.stopLossPercent),
        maxPositionSizeUSDT: Number.parseFloat(form.maxPositionSizeUSDT),
        takeProfitPercent: Number.parseFloat(form.takeProfitPercent),
        signalConfirmCount: BigInt(
          Number.parseInt(form.signalConfirmCount, 10),
        ),
        cooldownSeconds: BigInt(Number.parseInt(form.cooldownSeconds, 10)),
      };
      await addPair.mutateAsync(pairConfig);
      toast.success(`Trading pair ${form.symbol.toUpperCase()} added`);
      onClose();
    } catch {
      toast.error("Failed to add trading pair");
    }
  };

  const fields: Array<{
    key: keyof PairFormState;
    label: string;
    placeholder: string;
    hint?: string;
  }> = [
    {
      key: "symbol",
      label: "Symbol",
      placeholder: "BTCUSDT",
      hint: "e.g. BTCUSDT, ETHUSDT",
    },
    { key: "rsiPeriod", label: "RSI Period", placeholder: "14" },
    { key: "shortMaPeriod", label: "Short MA Period", placeholder: "9" },
    { key: "longMaPeriod", label: "Long MA Period", placeholder: "21" },
    { key: "tradeAmount", label: "Trade Amount (USDT)", placeholder: "100" },
    { key: "gridLevels", label: "Grid Levels", placeholder: "5" },
    { key: "gridSpacing", label: "Grid Spacing (%)", placeholder: "0.5" },
    {
      key: "trailingStopPercent",
      label: "Trailing Stop (%)",
      placeholder: "1.0",
    },
    { key: "scalingFactor", label: "Scaling Factor", placeholder: "1.5" },
    {
      key: "stopLossPercent",
      label: "Stop Loss (%)",
      placeholder: "2.0",
      hint: "Auto-sell if down by this %",
    },
    {
      key: "maxPositionSizeUSDT",
      label: "Max Position Size (USDT)",
      placeholder: "500",
      hint: "Max position cap",
    },
    {
      key: "takeProfitPercent",
      label: "Take Profit (%)",
      placeholder: "3.0",
      hint: "Auto-sell when profit reaches this %",
    },
    {
      key: "signalConfirmCount",
      label: "Signal Confirm Count",
      placeholder: "2",
      hint: "Consecutive signals needed",
    },
    {
      key: "cooldownSeconds",
      label: "Cooldown (seconds)",
      placeholder: "300",
      hint: "Min wait between trades (300=5min)",
    },
  ];

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {fields.map((f) => (
          <div
            key={f.key}
            className={f.key === "symbol" ? "sm:col-span-2" : ""}
          >
            <Label htmlFor={f.key} className="text-xs">
              {f.label}
              {f.hint && (
                <span className="ml-1 text-muted-foreground">({f.hint})</span>
              )}
            </Label>
            <Input
              id={f.key}
              data-ocid={`admin.add_pair.${f.key}.input`}
              placeholder={f.placeholder}
              value={form[f.key]}
              onChange={set(f.key)}
              className="mt-1 bg-input font-mono text-sm"
              required
            />
          </div>
        ))}
      </div>
      <div className="flex gap-3 pt-2">
        <Button
          type="submit"
          data-ocid="admin.add_pair.submit_button"
          disabled={addPair.isPending}
          className="flex-1 bg-profit text-primary-foreground hover:bg-profit/90 font-semibold"
        >
          {addPair.isPending ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Adding...
            </>
          ) : (
            <>
              <Plus className="mr-2 h-4 w-4" /> Add Pair
            </>
          )}
        </Button>
        <Button
          type="button"
          variant="outline"
          data-ocid="admin.add_pair.cancel_button"
          onClick={onClose}
          className="flex-1"
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}

// ---- Set API Credentials Form ----

function SetCredentialsForm({ users }: { users: Principal[] }) {
  const [selectedUser, setSelectedUser] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [apiSecret, setApiSecret] = useState("");
  const [open, setOpen] = useState(false);
  const setCredentials = useSetApiCredentials();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) {
      toast.error("Please select a user");
      return;
    }
    const user = users.find((u) => u.toString() === selectedUser);
    if (!user) return;
    try {
      await setCredentials.mutateAsync({ user, apiKey, apiSecret });
      toast.success("API credentials updated");
      setApiKey("");
      setApiSecret("");
      setOpen(false);
    } catch {
      toast.error("Failed to set credentials");
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          data-ocid="admin.set_credentials.open_modal_button"
          variant="outline"
          size="sm"
          className="gap-2"
        >
          <Key className="h-4 w-4" />
          Set API Credentials
        </Button>
      </DialogTrigger>
      <DialogContent
        data-ocid="admin.set_credentials.dialog"
        className="border-border bg-card"
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Key className="h-4 w-4 text-cyan-accent" />
            Set User API Credentials
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>Select User</Label>
            <Select onValueChange={setSelectedUser}>
              <SelectTrigger
                data-ocid="admin.set_credentials.select"
                className="bg-input font-mono text-sm"
              >
                <SelectValue placeholder="Choose a user..." />
              </SelectTrigger>
              <SelectContent className="bg-popover border-border">
                {users.map((u) => (
                  <SelectItem
                    key={u.toString()}
                    value={u.toString()}
                    className="font-mono text-xs"
                  >
                    {shortPrincipal(u)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Binance API Key</Label>
            <Input
              data-ocid="admin.set_credentials.api_key.input"
              placeholder="API Key"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              className="bg-input font-mono text-sm"
              required
            />
          </div>
          <div className="space-y-2">
            <Label>Binance API Secret</Label>
            <Input
              data-ocid="admin.set_credentials.api_secret.input"
              type="password"
              placeholder="API Secret"
              value={apiSecret}
              onChange={(e) => setApiSecret(e.target.value)}
              className="bg-input font-mono text-sm"
              required
            />
          </div>
          <div className="flex gap-3">
            <Button
              type="submit"
              data-ocid="admin.set_credentials.submit_button"
              disabled={setCredentials.isPending}
              className="flex-1 bg-profit text-primary-foreground hover:bg-profit/90"
            >
              {setCredentials.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...
                </>
              ) : (
                <>
                  <Key className="mr-2 h-4 w-4" /> Save Credentials
                </>
              )}
            </Button>
            <Button
              type="button"
              variant="outline"
              data-ocid="admin.set_credentials.cancel_button"
              onClick={() => setOpen(false)}
              className="flex-1"
            >
              Cancel
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ---- Set User Max Daily Loss Form ----

function SetUserMaxDailyLossForm({ users }: { users: Principal[] }) {
  const [selectedUser, setSelectedUser] = useState("");
  const [maxLoss, setMaxLoss] = useState("");
  const [open, setOpen] = useState(false);
  const setMaxDailyLoss = useSetUserMaxDailyLoss();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) {
      toast.error("Please select a user");
      return;
    }
    const user = users.find((u) => u.toString() === selectedUser);
    if (!user) return;
    try {
      await setMaxDailyLoss.mutateAsync({
        user,
        maxLoss: Number.parseFloat(maxLoss) || 0,
      });
      toast.success("Risk limits updated");
      setMaxLoss("");
      setOpen(false);
    } catch {
      toast.error("Failed to set risk limits");
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          data-ocid="admin.set_risk_limits.open_modal_button"
          variant="outline"
          size="sm"
          className="gap-2"
        >
          <ShieldAlert className="h-4 w-4 text-warning" />
          Set Risk Limits
        </Button>
      </DialogTrigger>
      <DialogContent
        data-ocid="admin.set_risk_limits.dialog"
        className="border-border bg-card"
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-warning" />
            Set User Risk Limits
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="rounded-lg border border-warning/20 bg-warning/5 px-4 py-3">
            <div className="flex items-start gap-2">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
              <p className="text-xs text-muted-foreground">
                Set <strong className="text-foreground">0</strong> for no daily
                loss limit. Bot will auto-pause when limit is reached.
              </p>
            </div>
          </div>
          <div className="space-y-2">
            <Label>Select User</Label>
            <Select onValueChange={setSelectedUser}>
              <SelectTrigger
                data-ocid="admin.set_risk_limits.select"
                className="bg-input font-mono text-sm"
              >
                <SelectValue placeholder="Choose a user..." />
              </SelectTrigger>
              <SelectContent className="bg-popover border-border">
                {users.map((u) => (
                  <SelectItem
                    key={u.toString()}
                    value={u.toString()}
                    className="font-mono text-xs"
                  >
                    {shortPrincipal(u)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="maxDailyLoss">Max Daily Loss (USDT)</Label>
            <Input
              id="maxDailyLoss"
              data-ocid="admin.set_risk_limits.input"
              type="number"
              placeholder="e.g. 100 (0 = no limit)"
              value={maxLoss}
              onChange={(e) => setMaxLoss(e.target.value)}
              className="bg-input font-mono text-sm"
              min="0"
              step="0.01"
              required
            />
          </div>
          <div className="flex gap-3">
            <Button
              type="submit"
              data-ocid="admin.set_risk_limits.submit_button"
              disabled={setMaxDailyLoss.isPending}
              className="flex-1 bg-warning text-background hover:bg-warning/90"
            >
              {setMaxDailyLoss.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...
                </>
              ) : (
                <>
                  <ShieldAlert className="mr-2 h-4 w-4" /> Save Risk Limits
                </>
              )}
            </Button>
            <Button
              type="button"
              variant="outline"
              data-ocid="admin.set_risk_limits.cancel_button"
              onClick={() => setOpen(false)}
              className="flex-1"
            >
              Cancel
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ---- Set Demo Balance Form ----

function SetDemoBalanceForm({ users }: { users: Principal[] }) {
  const [selectedUser, setSelectedUser] = useState("");
  const [balance, setBalance] = useState("10000");
  const [open, setOpen] = useState(false);
  const setDemoBalance = useSetDemoBalance();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) {
      toast.error("Please select a user");
      return;
    }
    const user = users.find((u) => u.toString() === selectedUser);
    if (!user) return;
    try {
      await setDemoBalance.mutateAsync({
        user,
        balance: Number.parseFloat(balance) || 10000,
      });
      toast.success("Demo balance reset successfully");
      setBalance("10000");
      setOpen(false);
    } catch {
      toast.error("Failed to reset demo balance");
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          data-ocid="admin.set_demo_balance.open_modal_button"
          variant="outline"
          size="sm"
          className="gap-2 border-demo/40 text-demo hover:bg-demo/10"
        >
          <Wallet className="h-4 w-4" />
          Reset Demo Balance
        </Button>
      </DialogTrigger>
      <DialogContent
        data-ocid="admin.set_demo_balance.dialog"
        className="border-border bg-card"
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FlaskConical className="h-4 w-4 text-demo" />
            Reset User Demo Balance
          </DialogTitle>
        </DialogHeader>
        <div className="rounded-lg border border-demo/20 bg-demo/5 px-4 py-3 mb-2">
          <div className="flex items-start gap-2">
            <FlaskConical className="mt-0.5 h-4 w-4 shrink-0 text-demo" />
            <p className="text-xs text-muted-foreground">
              This resets the user's virtual USDT balance for paper trading. No
              real money is affected.
            </p>
          </div>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>Select User</Label>
            <Select onValueChange={setSelectedUser}>
              <SelectTrigger
                data-ocid="admin.set_demo_balance.select"
                className="bg-input font-mono text-sm"
              >
                <SelectValue placeholder="Choose a user..." />
              </SelectTrigger>
              <SelectContent className="bg-popover border-border">
                {users.map((u) => (
                  <SelectItem
                    key={u.toString()}
                    value={u.toString()}
                    className="font-mono text-xs"
                  >
                    {shortPrincipal(u)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="demoBalance">Demo Balance (USDT)</Label>
            <Input
              id="demoBalance"
              data-ocid="admin.set_demo_balance.input"
              type="number"
              placeholder="10000"
              value={balance}
              onChange={(e) => setBalance(e.target.value)}
              className="bg-input font-mono text-sm"
              min="0"
              step="100"
              required
            />
          </div>
          <div className="flex gap-3">
            <Button
              type="submit"
              data-ocid="admin.set_demo_balance.submit_button"
              disabled={setDemoBalance.isPending}
              className="flex-1 bg-demo text-background hover:bg-demo/90"
            >
              {setDemoBalance.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Resetting...
                </>
              ) : (
                <>
                  <Wallet className="mr-2 h-4 w-4" /> Reset Balance
                </>
              )}
            </Button>
            <Button
              type="button"
              variant="outline"
              data-ocid="admin.set_demo_balance.cancel_button"
              onClick={() => setOpen(false)}
              className="flex-1"
            >
              Cancel
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ---- Trading Pairs Table ----

function TradingPairsTable({
  pairs,
  loading,
  onAddPair,
}: {
  pairs: TradingPairConfig[] | undefined;
  loading: boolean;
  onAddPair: () => void;
}) {
  return (
    <Card className="border-border bg-card card-glow">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-base">
            <Activity className="h-4 w-4 text-profit" />
            Trading Pairs Configuration
          </CardTitle>
          <Button
            data-ocid="admin.add_pair.button"
            size="sm"
            onClick={onAddPair}
            className="gap-2 bg-profit text-primary-foreground hover:bg-profit/90"
          >
            <Plus className="h-4 w-4" />
            Add Pair
          </Button>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        {loading ? (
          <div data-ocid="admin.pairs.loading_state" className="space-y-3 p-4">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-12 w-full bg-muted/50" />
            ))}
          </div>
        ) : !pairs?.length ? (
          <div
            data-ocid="admin.pairs.empty_state"
            className="flex h-32 flex-col items-center justify-center text-muted-foreground"
          >
            <Activity className="mb-2 h-8 w-8 opacity-40" />
            <p className="text-sm">No trading pairs configured</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-border hover:bg-transparent">
                  <TableHead className="font-mono text-xs text-muted-foreground">
                    SYMBOL
                  </TableHead>
                  <TableHead className="font-mono text-xs text-muted-foreground">
                    RSI
                  </TableHead>
                  <TableHead className="font-mono text-xs text-muted-foreground">
                    SHORT MA
                  </TableHead>
                  <TableHead className="font-mono text-xs text-muted-foreground">
                    LONG MA
                  </TableHead>
                  <TableHead className="font-mono text-xs text-muted-foreground">
                    AMOUNT
                  </TableHead>
                  <TableHead className="font-mono text-xs text-muted-foreground">
                    GRID LVL
                  </TableHead>
                  <TableHead className="font-mono text-xs text-muted-foreground">
                    STOP LOSS
                  </TableHead>
                  <TableHead className="font-mono text-xs text-muted-foreground">
                    TAKE PROFIT
                  </TableHead>
                  <TableHead className="font-mono text-xs text-muted-foreground">
                    COOLDOWN
                  </TableHead>
                  <TableHead className="font-mono text-xs text-muted-foreground">
                    MAX POS
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pairs.map((p, idx) => (
                  <TableRow
                    key={p.symbol}
                    data-ocid={`admin.pair.item.${idx + 1}`}
                    className="border-border hover:bg-muted/20"
                  >
                    <TableCell className="font-mono text-sm font-bold text-foreground">
                      {p.symbol}
                    </TableCell>
                    <TableCell className="font-mono text-sm text-muted-foreground">
                      {p.rsiPeriod.toString()}
                    </TableCell>
                    <TableCell className="font-mono text-sm text-muted-foreground">
                      {p.shortMaPeriod.toString()}
                    </TableCell>
                    <TableCell className="font-mono text-sm text-muted-foreground">
                      {p.longMaPeriod.toString()}
                    </TableCell>
                    <TableCell className="font-mono text-sm text-cyan-accent">
                      ${p.tradeAmount}
                    </TableCell>
                    <TableCell className="font-mono text-sm text-muted-foreground">
                      {p.gridLevels.toString()}
                    </TableCell>
                    <TableCell className="font-mono text-sm text-loss">
                      {p.stopLossPercent.toFixed(1)}%
                    </TableCell>
                    <TableCell className="font-mono text-sm text-profit">
                      {p.takeProfitPercent.toFixed(1)}%
                    </TableCell>
                    <TableCell className="font-mono text-sm text-muted-foreground">
                      {p.cooldownSeconds.toString()}s
                    </TableCell>
                    <TableCell className="font-mono text-sm text-warning">
                      ${p.maxPositionSizeUSDT.toFixed(0)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ---- Bots Table ----

function BotsTable({
  bots,
  loading,
  onToggle,
  startPending,
  stopPending,
}: {
  bots: BotStatus[] | undefined;
  loading: boolean;
  onToggle: (user: Principal, pair: string, running: boolean) => Promise<void>;
  startPending: boolean;
  stopPending: boolean;
}) {
  return (
    <Card className="border-border bg-card card-glow">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Bot className="h-4 w-4 text-profit" />
          All Bot Statuses
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        {loading ? (
          <div data-ocid="admin.bots.loading_state" className="space-y-3 p-4">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-12 w-full bg-muted/50" />
            ))}
          </div>
        ) : !bots?.length ? (
          <div
            data-ocid="admin.bots.empty_state"
            className="flex h-32 flex-col items-center justify-center text-muted-foreground"
          >
            <Bot className="mb-2 h-8 w-8 opacity-40" />
            <p className="text-sm">No bots configured</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-border hover:bg-transparent">
                  <TableHead className="font-mono text-xs text-muted-foreground">
                    USER
                  </TableHead>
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
                    PRICE
                  </TableHead>
                  <TableHead className="font-mono text-xs text-muted-foreground">
                    RSI
                  </TableHead>
                  <TableHead className="font-mono text-xs text-muted-foreground">
                    LAST UPDATED
                  </TableHead>
                  <TableHead className="font-mono text-xs text-muted-foreground">
                    ACTION
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {bots.map((bot, idx) => (
                  <TableRow
                    key={`${bot.user.toString()}-${bot.pair}`}
                    data-ocid={`admin.bot.item.${idx + 1}`}
                    className="border-border hover:bg-muted/20"
                  >
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {shortPrincipal(bot.user)}
                    </TableCell>
                    <TableCell className="font-mono text-sm font-bold text-foreground">
                      {bot.pair}
                    </TableCell>
                    <TableCell>
                      {bot.running ? (
                        <Badge className="bg-profit/20 text-profit border-profit/30 font-mono text-xs">
                          <span className="mr-1.5 h-1.5 w-1.5 rounded-full bg-profit inline-block animate-pulse-green" />
                          RUNNING
                        </Badge>
                      ) : (
                        <Badge className="bg-muted/50 text-muted-foreground border-border font-mono text-xs">
                          STOPPED
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      {bot.lastSignal != null ? (
                        <Badge
                          className={cn(
                            "font-mono text-xs",
                            bot.lastSignal === Variant_buy_sell.buy
                              ? "bg-profit/20 text-profit border-profit/30"
                              : "bg-loss/20 text-loss border-loss/30",
                          )}
                        >
                          {bot.lastSignal === Variant_buy_sell.buy
                            ? "BUY"
                            : "SELL"}
                        </Badge>
                      ) : (
                        <span className="font-mono text-xs text-muted-foreground">
                          -
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="font-mono text-sm text-foreground">
                      {bot.lastPrice != null
                        ? `$${bot.lastPrice.toLocaleString("en-US", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}`
                        : "-"}
                    </TableCell>
                    <TableCell
                      className={cn(
                        "font-mono text-sm font-semibold",
                        bot.lastRsi != null && bot.lastRsi < 35
                          ? "text-profit"
                          : bot.lastRsi != null && bot.lastRsi > 65
                            ? "text-loss"
                            : "text-muted-foreground",
                      )}
                    >
                      {bot.lastRsi != null ? bot.lastRsi.toFixed(1) : "-"}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {formatTime(bot.lastUpdated)}
                    </TableCell>
                    <TableCell>
                      <Button
                        size="sm"
                        variant={bot.running ? "destructive" : "default"}
                        onClick={() =>
                          onToggle(bot.user, bot.pair, bot.running)
                        }
                        data-ocid={
                          bot.running
                            ? `admin.bot.stop.button.${idx + 1}`
                            : `admin.bot.start.button.${idx + 1}`
                        }
                        disabled={startPending || stopPending}
                        className={cn(
                          "h-7 font-mono text-xs",
                          !bot.running &&
                            "bg-profit text-primary-foreground hover:bg-profit/90",
                        )}
                      >
                        {bot.running ? (
                          <>
                            <Square className="mr-1 h-3 w-3" /> STOP
                          </>
                        ) : (
                          <>
                            <Play className="mr-1 h-3 w-3" /> START
                          </>
                        )}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ---- Trades Table (Admin) ----

function AdminTradesTable({
  title,
  trades,
  loading,
  emptyOcid,
  isDemo,
}: {
  title: string;
  trades:
    | {
        pair: string;
        side: Variant_buy_sell;
        profitLoss: number;
        timestamp: bigint;
        quantity: number;
        price: number;
      }[]
    | undefined;
  loading: boolean;
  emptyOcid: string;
  isDemo?: boolean;
}) {
  return (
    <Card
      className={cn(
        "border-border bg-card card-glow",
        isDemo && "border-demo/30 bg-demo/5",
      )}
    >
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Activity
            className={cn("h-4 w-4", isDemo ? "text-demo" : "text-cyan-accent")}
          />
          {title} ({trades?.length ?? 0})
          {isDemo && (
            <Badge className="ml-1 bg-demo/20 text-demo border-demo/30 font-mono text-[10px]">
              SIMULATED
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        {loading ? (
          <div data-ocid="admin.trades.loading_state" className="space-y-3 p-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-12 w-full bg-muted/50" />
            ))}
          </div>
        ) : !trades?.length ? (
          <div
            data-ocid={emptyOcid}
            className="flex h-32 flex-col items-center justify-center text-muted-foreground"
          >
            <Activity className="mb-2 h-8 w-8 opacity-40" />
            <p className="text-sm">No trades recorded yet</p>
          </div>
        ) : (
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
                    data-ocid={`admin.trade.item.${idx + 1}`}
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
        )}
      </CardContent>
    </Card>
  );
}

// ---- Stats Card ----

function AdminStatsCard({
  title,
  value,
  icon: Icon,
  positive,
  loading,
  ocid,
}: {
  title: string;
  value: string;
  icon: React.ElementType;
  positive?: boolean;
  loading?: boolean;
  ocid: string;
}) {
  return (
    <Card data-ocid={ocid} className="border-border bg-card card-glow">
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs text-muted-foreground">{title}</p>
            {loading ? (
              <Skeleton className="mt-2 h-7 w-24 bg-muted/50" />
            ) : (
              <p
                className={cn(
                  "mt-1 font-mono text-2xl font-bold",
                  positive === true && "text-profit",
                  positive === false && "text-loss",
                  positive === undefined && "text-foreground",
                )}
              >
                {value}
              </p>
            )}
          </div>
          <div
            className={cn(
              "flex h-10 w-10 items-center justify-center rounded-xl",
              positive === true
                ? "bg-profit/10"
                : positive === false
                  ? "bg-loss/10"
                  : "bg-cyan-accent/10",
            )}
          >
            <Icon
              className={cn(
                "h-5 w-5",
                positive === true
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
  );
}

// ---- Main Admin Page ----

export default function AdminPage() {
  const [addPairOpen, setAddPairOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("overview");

  const { data: platformPnl, isLoading: pnlLoading } = usePlatformProfitLoss();
  const { data: allUsers, isLoading: usersLoading } = useAllUsers();
  const { data: allTrades, isLoading: tradesLoading } = useAllTradeHistory();
  const { data: allDemoTrades, isLoading: demoTradesLoading } =
    useAllDemoTradeHistory();
  const { data: botStatuses, isLoading: botLoading } = useAllBotStatuses();
  const { data: openPositions, isLoading: positionsLoading } =
    useAllOpenPositions();
  const { data: tradingPairs, isLoading: pairsLoading } = useTradingPairs();

  const startBot = useStartBot();
  const stopBot = useStopBot();
  const initPlatform = useInitializePlatform();
  const startTimer = useStartBotTimer();
  const botTick = useBotTick();

  const handleToggleBot = async (
    user: Principal,
    pair: string,
    running: boolean,
  ): Promise<void> => {
    try {
      if (running) {
        await stopBot.mutateAsync({ user, pair });
        toast.success(`Bot stopped for ${pair}`);
      } else {
        await startBot.mutateAsync({ user, pair });
        toast.success(`Bot started for ${pair}`);
      }
    } catch {
      toast.error("Failed to toggle bot");
    }
  };

  const activeBots =
    botStatuses?.filter((b: BotStatus) => b.running).length ?? 0;
  const pnlPositive = (platformPnl ?? 0) >= 0;

  return (
    <div className="p-4 md:p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-cyan-accent" />
            <h1 className="font-display text-2xl font-bold text-foreground">
              Admin Panel
            </h1>
          </div>
          <p className="text-sm text-muted-foreground">
            Platform management and control
          </p>
        </div>

        {/* Platform Controls */}
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={async () => {
              try {
                await initPlatform.mutateAsync();
                toast.success("Platform initialized");
              } catch {
                toast.error("Failed to initialize");
              }
            }}
            disabled={initPlatform.isPending}
            data-ocid="admin.initialize.button"
            className="gap-2 text-xs"
          >
            {initPlatform.isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" />
            )}
            Initialize
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={async () => {
              try {
                await startTimer.mutateAsync();
                toast.success("Bot timer started");
              } catch {
                toast.error("Failed to start timer");
              }
            }}
            disabled={startTimer.isPending}
            data-ocid="admin.start_timer.button"
            className="gap-2 text-xs"
          >
            {startTimer.isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Timer className="h-3.5 w-3.5 text-profit" />
            )}
            Start Timer
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={async () => {
              try {
                await botTick.mutateAsync();
                toast.success("Bot tick executed");
              } catch {
                toast.error("Failed to execute tick");
              }
            }}
            disabled={botTick.isPending}
            data-ocid="admin.manual_tick.button"
            className="gap-2 text-xs"
          >
            {botTick.isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Cpu className="h-3.5 w-3.5 text-warning" />
            )}
            Manual Tick
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          {
            title: "Platform P&L",
            value: pnlLoading ? "..." : formatPnl(platformPnl ?? 0),
            icon: DollarSign,
            positive: pnlPositive,
            loading: pnlLoading,
            ocid: "admin.platform_pnl.card",
          },
          {
            title: "Total Users",
            value: usersLoading ? "..." : String(allUsers?.length ?? 0),
            icon: Users,
            positive: undefined as boolean | undefined,
            loading: usersLoading,
            ocid: "admin.total_users.card",
          },
          {
            title: "Active Bots",
            value: botLoading ? "..." : String(activeBots),
            icon: Bot,
            positive: (activeBots > 0 ? true : undefined) as
              | boolean
              | undefined,
            loading: botLoading,
            ocid: "admin.active_bots.card",
          },
          {
            title: "Total Trades",
            value: tradesLoading ? "..." : String(allTrades?.length ?? 0),
            icon: Activity,
            positive: undefined as boolean | undefined,
            loading: tradesLoading,
            ocid: "admin.total_trades.card",
          },
        ].map((s, i) => (
          <motion.div
            key={s.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
          >
            <AdminStatsCard
              title={s.title}
              value={s.value}
              icon={s.icon}
              positive={s.positive}
              loading={s.loading}
              ocid={s.ocid}
            />
          </motion.div>
        ))}
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="bg-muted/50 border border-border">
          <TabsTrigger
            value="overview"
            data-ocid="admin.overview.tab"
            className="font-mono text-xs"
          >
            Overview
          </TabsTrigger>
          <TabsTrigger
            value="pairs"
            data-ocid="admin.pairs.tab"
            className="font-mono text-xs"
          >
            Trading Pairs
          </TabsTrigger>
          <TabsTrigger
            value="users"
            data-ocid="admin.users.tab"
            className="font-mono text-xs"
          >
            Users
          </TabsTrigger>
          <TabsTrigger
            value="bots"
            data-ocid="admin.bots.tab"
            className="font-mono text-xs"
          >
            Bots
          </TabsTrigger>
          <TabsTrigger
            value="trades"
            data-ocid="admin.trades.tab"
            className="font-mono text-xs"
          >
            All Trades
          </TabsTrigger>
          <TabsTrigger
            value="demo-trades"
            data-ocid="admin.demo_trades.tab"
            className="font-mono text-xs data-[state=active]:bg-demo/20 data-[state=active]:text-demo"
          >
            <FlaskConical className="mr-1.5 h-3 w-3" />
            Demo Trades
          </TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-4 mt-4">
          <div className="grid gap-4 md:grid-cols-2">
            {/* Quick Actions */}
            <Card className="border-border bg-card card-glow">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Settings className="h-4 w-4 text-cyan-accent" />
                  Quick Actions
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Dialog open={addPairOpen} onOpenChange={setAddPairOpen}>
                  <DialogTrigger asChild>
                    <Button
                      data-ocid="admin.add_pair.open_modal_button"
                      className="w-full justify-start gap-2 bg-profit/10 text-profit border border-profit/20 hover:bg-profit/20"
                      variant="outline"
                    >
                      <Plus className="h-4 w-4" />
                      Add New Trading Pair
                    </Button>
                  </DialogTrigger>
                  <DialogContent
                    data-ocid="admin.add_pair.dialog"
                    className="border-border bg-card max-w-lg"
                  >
                    <DialogHeader>
                      <DialogTitle className="flex items-center gap-2">
                        <Plus className="h-4 w-4 text-profit" />
                        Add Trading Pair
                      </DialogTitle>
                    </DialogHeader>
                    <AddTradingPairForm onClose={() => setAddPairOpen(false)} />
                  </DialogContent>
                </Dialog>
                {allUsers && <SetCredentialsForm users={allUsers} />}
              </CardContent>
            </Card>

            {/* Open Positions Summary */}
            <Card className="border-border bg-card card-glow">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <TrendingUp className="h-4 w-4 text-warning" />
                  Open Positions ({openPositions?.length ?? 0})
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                {positionsLoading ? (
                  <div
                    data-ocid="admin.positions.loading_state"
                    className="space-y-2 p-4"
                  >
                    {[1, 2].map((i) => (
                      <Skeleton key={i} className="h-8 w-full bg-muted/50" />
                    ))}
                  </div>
                ) : !openPositions?.length ? (
                  <div
                    data-ocid="admin.positions.empty_state"
                    className="flex h-24 items-center justify-center text-sm text-muted-foreground"
                  >
                    No open positions
                  </div>
                ) : (
                  <div className="divide-y divide-border">
                    {openPositions.slice(0, 5).map((p, idx) => (
                      <div
                        key={`${p.pair}-${p.user.toString()}-${String(p.timestamp)}-${idx}`}
                        className="flex items-center justify-between px-4 py-2.5"
                      >
                        <span className="font-mono text-sm font-bold text-foreground">
                          {p.pair}
                        </span>
                        <span className="font-mono text-xs text-cyan-accent">
                          {formatPrice(p.entryPrice)} × {p.quantity.toFixed(4)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Trading Pairs Tab */}
        <TabsContent value="pairs" className="mt-4">
          <TradingPairsTable
            pairs={tradingPairs}
            loading={pairsLoading}
            onAddPair={() => setAddPairOpen(true)}
          />
          {/* Add pair dialog also wired here from tabs */}
          <Dialog open={addPairOpen} onOpenChange={setAddPairOpen}>
            <DialogContent
              data-ocid="admin.add_pair.dialog"
              className="border-border bg-card max-w-lg"
            >
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <Plus className="h-4 w-4 text-profit" />
                  Add Trading Pair
                </DialogTitle>
              </DialogHeader>
              <AddTradingPairForm onClose={() => setAddPairOpen(false)} />
            </DialogContent>
          </Dialog>
        </TabsContent>

        {/* Users Tab */}
        <TabsContent value="users" className="mt-4">
          <Card className="border-border bg-card card-glow">
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Users className="h-4 w-4 text-cyan-accent" />
                  All Users ({allUsers?.length ?? 0})
                </CardTitle>
                <div className="flex flex-wrap gap-2">
                  {allUsers && <SetCredentialsForm users={allUsers} />}
                  {allUsers && <SetUserMaxDailyLossForm users={allUsers} />}
                  {allUsers && <SetDemoBalanceForm users={allUsers} />}
                </div>
              </div>
              <CardDescription>
                Manage user API credentials, risk limits, and view P&amp;L
                summaries
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {usersLoading ? (
                <div
                  data-ocid="admin.users.loading_state"
                  className="space-y-3 p-4"
                >
                  {[1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-12 w-full bg-muted/50" />
                  ))}
                </div>
              ) : !allUsers?.length ? (
                <div
                  data-ocid="admin.users.empty_state"
                  className="flex h-32 flex-col items-center justify-center text-muted-foreground"
                >
                  <Users className="mb-2 h-8 w-8 opacity-40" />
                  <p className="text-sm">No users registered</p>
                </div>
              ) : (
                <div data-ocid="admin.users.table" className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-border hover:bg-transparent">
                        <TableHead className="font-mono text-xs text-muted-foreground">
                          PRINCIPAL
                        </TableHead>
                        <TableHead className="font-mono text-xs text-muted-foreground">
                          P&L
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {allUsers.map((user, idx) => (
                        <UserPnlRow
                          key={user.toString()}
                          user={user}
                          index={idx + 1}
                        />
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Bots Tab */}
        <TabsContent value="bots" className="mt-4">
          <BotsTable
            bots={botStatuses}
            loading={botLoading}
            onToggle={handleToggleBot}
            startPending={startBot.isPending}
            stopPending={stopBot.isPending}
          />
        </TabsContent>

        {/* All Trades Tab */}
        <TabsContent value="trades" className="mt-4">
          <AdminTradesTable
            title="All Platform Trades"
            trades={allTrades}
            loading={tradesLoading}
            emptyOcid="admin.all_trades.empty_state"
          />
        </TabsContent>

        {/* Demo Trades Tab */}
        <TabsContent value="demo-trades" className="mt-4">
          <AdminTradesTable
            title="All Demo Trades"
            trades={allDemoTrades}
            loading={demoTradesLoading}
            emptyOcid="admin.demo_trades.empty_state"
            isDemo
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
