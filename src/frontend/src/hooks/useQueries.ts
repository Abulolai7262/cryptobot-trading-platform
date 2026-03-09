import type { Principal } from "@icp-sdk/core/principal";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  RiskSummary,
  TradingPairConfig,
  UserProfile,
  UserRole,
} from "../backend.d";
import { useActor } from "./useActor";

// ---- Auth / User ----

export function useCallerRole() {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["callerRole"],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getCallerUserRole();
    },
    enabled: !!actor && !isFetching,
    staleTime: 30_000,
  });
}

export function useCallerProfile() {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["callerProfile"],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getCallerUserProfile();
    },
    enabled: !!actor && !isFetching,
    staleTime: 30_000,
  });
}

export function useIsAdmin() {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["isAdmin"],
    queryFn: async () => {
      if (!actor) return false;
      return actor.isAdminQuery();
    },
    enabled: !!actor && !isFetching,
    staleTime: 30_000,
  });
}

// ---- Trading Pairs ----

export function useTradingPairs() {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["tradingPairs"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getTradingPairs();
    },
    enabled: !!actor && !isFetching,
    refetchInterval: 30_000,
  });
}

// ---- Bot Status ----

export function useAllBotStatuses() {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["allBotStatuses"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getAllBotStatuses();
    },
    enabled: !!actor && !isFetching,
    refetchInterval: 30_000,
  });
}

export function useBotStatus(user: Principal | null, pair: string) {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["botStatus", user?.toString(), pair],
    queryFn: async () => {
      if (!actor || !user) return null;
      return actor.getBotStatus(user, pair);
    },
    enabled: !!actor && !isFetching && !!user && !!pair,
    refetchInterval: 15_000,
  });
}

// Fetch bot statuses for all trading pairs for the current user (non-admin)
export function useMyBotStatuses(user: Principal | null, pairs: string[]) {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["myBotStatuses", user?.toString(), pairs.join(",")],
    queryFn: async () => {
      if (!actor || !user || pairs.length === 0) return [];
      const results = await Promise.all(
        pairs.map((pair) => actor.getBotStatus(user, pair)),
      );
      // Use type predicate to ensure TypeScript infers BotStatus[] (not (BotStatus | null)[])
      return results.filter(
        (s): s is NonNullable<typeof s> => s !== null && s !== undefined,
      );
    },
    enabled: !!actor && !isFetching && !!user && pairs.length > 0,
    refetchInterval: 15_000,
  });
}

// ---- Trades ----

export function useTradeHistory() {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["tradeHistory"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getTradeHistory();
    },
    enabled: !!actor && !isFetching,
    refetchInterval: 30_000,
  });
}

export function useAllTradeHistory() {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["allTradeHistory"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getAllTradeHistory();
    },
    enabled: !!actor && !isFetching,
    refetchInterval: 30_000,
  });
}

// ---- Open Positions ----

export function useOpenPositions() {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["openPositions"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getOpenPositions();
    },
    enabled: !!actor && !isFetching,
    refetchInterval: 30_000,
  });
}

export function useAllOpenPositions() {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["allOpenPositions"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getAllOpenPositions();
    },
    enabled: !!actor && !isFetching,
    refetchInterval: 30_000,
  });
}

// ---- P&L ----

export function useProfitLoss() {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["profitLoss"],
    queryFn: async () => {
      if (!actor) return 0;
      return actor.getProfitLossSummary();
    },
    enabled: !!actor && !isFetching,
    refetchInterval: 30_000,
  });
}

export function usePlatformProfitLoss() {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["platformProfitLoss"],
    queryFn: async () => {
      if (!actor) return 0;
      return actor.getPlatformProfitLossSummary();
    },
    enabled: !!actor && !isFetching,
    refetchInterval: 30_000,
  });
}

export function useAllUsers() {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["allUsers"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getAllUsers();
    },
    enabled: !!actor && !isFetching,
    staleTime: 30_000,
  });
}

// ---- Mutations ----

export function useSaveProfile() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (profile: UserProfile) => {
      if (!actor) throw new Error("Not connected");
      return actor.saveCallerUserProfile(profile);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["callerProfile"] });
    },
  });
}

export function useAddTradingPair() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (config: TradingPairConfig) => {
      if (!actor) throw new Error("Not connected");
      return actor.addTradingPair(config);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tradingPairs"] });
    },
  });
}

export function useUpdateTradingPair() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      symbol,
      config,
    }: { symbol: string; config: TradingPairConfig }) => {
      if (!actor) throw new Error("Not connected");
      return actor.updateTradingPair(symbol, config);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tradingPairs"] });
    },
  });
}

export function useStartBot() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ user, pair }: { user: Principal; pair: string }) => {
      if (!actor) throw new Error("Not connected");
      return actor.startBot(user, pair);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["allBotStatuses"] });
      queryClient.invalidateQueries({ queryKey: ["botStatus"] });
      queryClient.invalidateQueries({ queryKey: ["myBotStatuses"] });
    },
  });
}

export function useStopBot() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ user, pair }: { user: Principal; pair: string }) => {
      if (!actor) throw new Error("Not connected");
      return actor.stopBot(user, pair);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["allBotStatuses"] });
      queryClient.invalidateQueries({ queryKey: ["botStatus"] });
      queryClient.invalidateQueries({ queryKey: ["myBotStatuses"] });
    },
  });
}

export function useSetApiCredentials() {
  const { actor } = useActor();
  return useMutation({
    mutationFn: async ({
      user,
      apiKey,
      apiSecret,
    }: {
      user: Principal;
      apiKey: string;
      apiSecret: string;
    }) => {
      if (!actor) throw new Error("Not connected");
      return actor.setUserApiCredentials(user, apiKey, apiSecret);
    },
  });
}

export function useAssignUserRole() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ user, role }: { user: Principal; role: UserRole }) => {
      if (!actor) throw new Error("Not connected");
      return actor.assignCallerUserRole(user, role);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["allUsers"] });
    },
  });
}

export function useInitializePlatform() {
  const { actor } = useActor();
  return useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error("Not connected");
      return actor.initialize();
    },
  });
}

export function useStartBotTimer() {
  const { actor } = useActor();
  return useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error("Not connected");
      return actor.startBotTimer();
    },
  });
}

export function useBotTick() {
  const { actor } = useActor();
  return useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error("Not connected");
      return actor.botTick();
    },
  });
}

export function useUserProfitLoss(user: Principal | null) {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["userProfitLoss", user?.toString()],
    queryFn: async () => {
      if (!actor || !user) return 0;
      return actor.getUserProfitLossSummary(user);
    },
    enabled: !!actor && !isFetching && !!user,
    refetchInterval: 30_000,
  });
}

// ---- Risk Management ----

export function useUserRiskSummary(user: Principal | null) {
  const { actor, isFetching } = useActor();
  return useQuery<RiskSummary | null>({
    queryKey: ["userRiskSummary", user?.toString()],
    queryFn: async () => {
      if (!actor || !user) return null;
      return actor.getUserRiskSummary(user);
    },
    enabled: !!actor && !isFetching && !!user,
    refetchInterval: 30_000,
  });
}

export function useSetUserMaxDailyLoss() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      user,
      maxLoss,
    }: {
      user: Principal;
      maxLoss: number;
    }) => {
      if (!actor) throw new Error("Not connected");
      return actor.setUserMaxDailyLoss(user, maxLoss);
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["userRiskSummary", variables.user.toString()],
      });
    },
  });
}

export function useRecordDailyLoss() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      user,
      amount,
    }: {
      user: Principal;
      amount: number;
    }) => {
      if (!actor) throw new Error("Not connected");
      return actor.recordDailyLoss(user, amount);
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["userRiskSummary", variables.user.toString()],
      });
    },
  });
}

// ---- Demo / Paper Trading ----

export function useSetDemoMode() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (enabled: boolean) => {
      if (!actor) throw new Error("Not connected");
      return actor.setDemoMode(enabled);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["callerProfile"] });
      queryClient.invalidateQueries({ queryKey: ["demoBalance"] });
      queryClient.invalidateQueries({ queryKey: ["demoPnl"] });
    },
  });
}

export function useDemoBalance() {
  const { actor, isFetching } = useActor();
  return useQuery<number>({
    queryKey: ["demoBalance"],
    queryFn: async () => {
      if (!actor) return 0;
      return actor.getDemoBalance();
    },
    enabled: !!actor && !isFetching,
    refetchInterval: 30_000,
  });
}

export function useDemoPnl() {
  const { actor, isFetching } = useActor();
  return useQuery<number>({
    queryKey: ["demoPnl"],
    queryFn: async () => {
      if (!actor) return 0;
      return actor.getDemoPnl();
    },
    enabled: !!actor && !isFetching,
    refetchInterval: 30_000,
  });
}

export function useDemoTradeHistory() {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["demoTradeHistory"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getDemoTradeHistory();
    },
    enabled: !!actor && !isFetching,
    refetchInterval: 30_000,
  });
}

export function useDemoPositions() {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["demoPositions"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getDemoPositions();
    },
    enabled: !!actor && !isFetching,
    refetchInterval: 30_000,
  });
}

export function useSetDemoBalance() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      user,
      balance,
    }: {
      user: Principal;
      balance: number;
    }) => {
      if (!actor) throw new Error("Not connected");
      return actor.setDemoBalance(user, balance);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["demoBalance"] });
      queryClient.invalidateQueries({ queryKey: ["allUsers"] });
    },
  });
}

export function useAllDemoTradeHistory() {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["allDemoTradeHistory"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getAllDemoTradeHistory();
    },
    enabled: !!actor && !isFetching,
    refetchInterval: 30_000,
  });
}

export function useRunMyBotTick() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error("Not connected");
      return actor.runMyBotTick();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["allBotStatuses"] });
      queryClient.invalidateQueries({ queryKey: ["myBotStatuses"] });
      queryClient.invalidateQueries({ queryKey: ["botStatus"] });
      queryClient.invalidateQueries({ queryKey: ["demoTradeHistory"] });
      queryClient.invalidateQueries({ queryKey: ["demoPositions"] });
      queryClient.invalidateQueries({ queryKey: ["demoBalance"] });
      queryClient.invalidateQueries({ queryKey: ["demoPnl"] });
      queryClient.invalidateQueries({ queryKey: ["callerProfile"] });
    },
  });
}
