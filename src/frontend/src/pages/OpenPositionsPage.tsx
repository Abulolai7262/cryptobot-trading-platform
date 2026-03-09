import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FlaskConical, TrendingUp } from "lucide-react";
import { motion } from "motion/react";
import { useDemoPositions, useOpenPositions } from "../hooks/useQueries";
import { PositionTable } from "./DashboardPage";

function LoadingSkeleton() {
  return (
    <div data-ocid="positions.loading_state" className="space-y-3 p-4">
      {[1, 2, 3].map((i) => (
        <Skeleton key={i} className="h-12 w-full bg-muted/50" />
      ))}
    </div>
  );
}

export default function OpenPositionsPage() {
  const { data: livePositions, isLoading: liveLoading } = useOpenPositions();
  const { data: demoPositions, isLoading: demoLoading } = useDemoPositions();

  return (
    <div className="p-4 md:p-6 space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-foreground">
          Open Positions
        </h1>
        <p className="text-sm text-muted-foreground">
          Your currently active market positions across live and demo modes
        </p>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <Tabs defaultValue="live">
          <TabsList
            className="bg-muted/50 border border-border"
            data-ocid="positions.tab"
          >
            <TabsTrigger
              value="live"
              data-ocid="positions.live.tab"
              className="font-mono text-xs gap-1.5"
            >
              <TrendingUp className="h-3.5 w-3.5" />
              Live Positions
              {livePositions && livePositions.length > 0 && (
                <Badge className="ml-1 h-4 min-w-4 rounded-full bg-profit/20 text-profit border-0 font-mono text-[9px] px-1">
                  {livePositions.length}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger
              value="demo"
              data-ocid="positions.demo.tab"
              className="font-mono text-xs gap-1.5 data-[state=active]:bg-demo/20 data-[state=active]:text-demo"
            >
              <FlaskConical className="h-3.5 w-3.5" />
              Demo Positions
              {demoPositions && demoPositions.length > 0 && (
                <Badge className="ml-1 h-4 min-w-4 rounded-full bg-demo/20 text-demo border-0 font-mono text-[9px] px-1">
                  {demoPositions.length}
                </Badge>
              )}
            </TabsTrigger>
          </TabsList>

          {/* Live Positions */}
          <TabsContent value="live" className="mt-4">
            <Card className="border-border bg-card card-glow">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <TrendingUp className="h-4 w-4 text-warning" />
                  Live Positions ({livePositions?.length ?? 0})
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                {liveLoading ? (
                  <LoadingSkeleton />
                ) : !livePositions?.length ? (
                  <div
                    data-ocid="positions.live.empty_state"
                    className="flex h-48 flex-col items-center justify-center text-muted-foreground"
                  >
                    <TrendingUp className="mb-2 h-10 w-10 opacity-40" />
                    <p className="font-medium">No open positions</p>
                    <p className="text-xs">
                      Your active live trades will appear here
                    </p>
                  </div>
                ) : (
                  <PositionTable positions={livePositions} />
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Demo Positions */}
          <TabsContent value="demo" className="mt-4">
            <Card className="border-demo/30 bg-demo/5 card-glow">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <FlaskConical className="h-4 w-4 text-demo" />
                  Demo Positions ({demoPositions?.length ?? 0})
                  <Badge className="ml-1 bg-demo/20 text-demo border-demo/30 font-mono text-[10px]">
                    VIRTUAL
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                {demoLoading ? (
                  <LoadingSkeleton />
                ) : !demoPositions?.length ? (
                  <div
                    data-ocid="positions.demo.empty_state"
                    className="flex h-48 flex-col items-center justify-center text-muted-foreground"
                  >
                    <FlaskConical className="mb-2 h-10 w-10 opacity-40 text-demo/60" />
                    <p className="font-medium">No demo positions open</p>
                    <p className="text-xs">
                      Switch to Demo mode and start a bot to paper trade
                    </p>
                  </div>
                ) : (
                  <PositionTable positions={demoPositions} />
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </motion.div>
    </div>
  );
}
