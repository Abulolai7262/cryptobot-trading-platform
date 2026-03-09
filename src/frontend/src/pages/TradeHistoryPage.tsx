import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Activity, FlaskConical, History } from "lucide-react";
import { motion } from "motion/react";
import { useDemoTradeHistory, useTradeHistory } from "../hooks/useQueries";
import { TradeTable } from "./DashboardPage";

function LoadingSkeleton() {
  return (
    <div data-ocid="trades.loading_state" className="space-y-3 p-4">
      {[1, 2, 3, 4, 5].map((i) => (
        <Skeleton key={i} className="h-12 w-full bg-muted/50" />
      ))}
    </div>
  );
}

export default function TradeHistoryPage() {
  const { data: liveTrades, isLoading: liveLoading } = useTradeHistory();
  const { data: demoTrades, isLoading: demoLoading } = useDemoTradeHistory();

  return (
    <div className="p-4 md:p-6 space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-foreground">
          Trade History
        </h1>
        <p className="text-sm text-muted-foreground">
          All your executed trades across live and demo modes
        </p>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <Tabs defaultValue="live">
          <TabsList
            className="bg-muted/50 border border-border"
            data-ocid="trades.tab"
          >
            <TabsTrigger
              value="live"
              data-ocid="trades.live.tab"
              className="font-mono text-xs gap-1.5"
            >
              <Activity className="h-3.5 w-3.5" />
              Live Trades
              {liveTrades && liveTrades.length > 0 && (
                <Badge className="ml-1 h-4 min-w-4 rounded-full bg-profit/20 text-profit border-0 font-mono text-[9px] px-1">
                  {liveTrades.length}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger
              value="demo"
              data-ocid="trades.demo.tab"
              className="font-mono text-xs gap-1.5 data-[state=active]:bg-demo/20 data-[state=active]:text-demo"
            >
              <FlaskConical className="h-3.5 w-3.5" />
              Demo Trades
              {demoTrades && demoTrades.length > 0 && (
                <Badge className="ml-1 h-4 min-w-4 rounded-full bg-demo/20 text-demo border-0 font-mono text-[9px] px-1">
                  {demoTrades.length}
                </Badge>
              )}
            </TabsTrigger>
          </TabsList>

          {/* Live Trades */}
          <TabsContent value="live" className="mt-4">
            <Card className="border-border bg-card card-glow">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <History className="h-4 w-4 text-cyan-accent" />
                  Live Trades ({liveTrades?.length ?? 0})
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                {liveLoading ? (
                  <LoadingSkeleton />
                ) : !liveTrades?.length ? (
                  <div
                    data-ocid="trades.live.empty_state"
                    className="flex h-48 flex-col items-center justify-center text-muted-foreground"
                  >
                    <Activity className="mb-2 h-10 w-10 opacity-40" />
                    <p className="font-medium">No live trade history yet</p>
                    <p className="text-xs">Start a bot to begin live trading</p>
                  </div>
                ) : (
                  <TradeTable trades={liveTrades} />
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Demo Trades */}
          <TabsContent value="demo" className="mt-4">
            <Card className="border-demo/30 bg-demo/5 card-glow">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <FlaskConical className="h-4 w-4 text-demo" />
                  Demo Trades ({demoTrades?.length ?? 0})
                  <Badge className="ml-1 bg-demo/20 text-demo border-demo/30 font-mono text-[10px]">
                    SIMULATED
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                {demoLoading ? (
                  <LoadingSkeleton />
                ) : !demoTrades?.length ? (
                  <div
                    data-ocid="trades.demo.empty_state"
                    className="flex h-48 flex-col items-center justify-center text-muted-foreground"
                  >
                    <FlaskConical className="mb-2 h-10 w-10 opacity-40 text-demo/60" />
                    <p className="font-medium">No demo trades yet</p>
                    <p className="text-xs">
                      Switch to Demo mode and start a bot to paper trade
                    </p>
                  </div>
                ) : (
                  <TradeTable trades={demoTrades} />
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </motion.div>
    </div>
  );
}
