import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export type Time = bigint;
export interface Position {
    pair: string;
    user: Principal;
    timestamp: Time;
    quantity: number;
    entryPrice: number;
}
export interface Trade {
    pair: string;
    side: Variant_buy_sell;
    user: Principal;
    profitLoss: number;
    timestamp: Time;
    quantity: number;
    price: number;
}
export interface TradingPairConfig {
    rsiPeriod: bigint;
    takeProfitPercent: number;
    signalConfirmCount: bigint;
    longMaPeriod: bigint;
    stopLossPercent: number;
    cooldownSeconds: bigint;
    shortMaPeriod: bigint;
    trailingStopPercent: number;
    scalingFactor: number;
    gridSpacing: number;
    tradeAmount: number;
    maxPositionSizeUSDT: number;
    gridLevels: bigint;
    symbol: string;
}
export interface RiskSummary {
    maxDailyLossUSDT: number;
    remainingBudget: number;
    currentDailyLoss: number;
    isLimitReached: boolean;
}
export interface UserProfile {
    maxDailyLossUSDT: number;
    name: string;
    demoMode: boolean;
    binanceApiSecret?: string;
    demoBalance: number;
    binanceApiKey?: string;
}
export interface BotStatus {
    lastPrice?: number;
    pair: string;
    user: Principal;
    lastUpdated: Time;
    lastSignal?: Variant_buy_sell;
    lastRsi?: number;
    lastAction?: Variant_buy_sell;
    running: boolean;
}
export enum UserRole {
    admin = "admin",
    user = "user",
    guest = "guest"
}
export enum Variant_buy_sell {
    buy = "buy",
    sell = "sell"
}
export interface backendInterface {
    addPosition(position: Position): Promise<void>;
    addTrade(trade: Trade): Promise<void>;
    addTradingPair(config: TradingPairConfig): Promise<void>;
    assignCallerUserRole(user: Principal, role: UserRole): Promise<void>;
    botTick(): Promise<void>;
    closePosition(user: Principal, pair: string): Promise<void>;
    getAllBotStatuses(): Promise<Array<BotStatus>>;
    getAllDemoTradeHistory(): Promise<Array<Trade>>;
    getAllOpenPositions(): Promise<Array<Position>>;
    getAllTradeHistory(): Promise<Array<Trade>>;
    getAllUsers(): Promise<Array<Principal>>;
    getBotStatus(user: Principal, pair: string): Promise<BotStatus | null>;
    getCallerUserProfile(): Promise<UserProfile | null>;
    getCallerUserRole(): Promise<UserRole>;
    getDemoBalance(): Promise<number>;
    getDemoPnl(): Promise<number>;
    getDemoPositions(): Promise<Array<Position>>;
    getDemoTradeHistory(): Promise<Array<Trade>>;
    getLatestBotData(user: Principal, pair: string): Promise<{
        rsi: number;
        price: number;
    } | null>;
    getOpenPositions(): Promise<Array<Position>>;
    getPlatformProfitLossSummary(): Promise<number>;
    getProfitLossSummary(): Promise<number>;
    getTradeHistory(): Promise<Array<Trade>>;
    getTradingPairs(): Promise<Array<TradingPairConfig>>;
    getUserDemoPositions(user: Principal): Promise<Array<Position>>;
    getUserDemoTradeHistory(user: Principal): Promise<Array<Trade>>;
    getUserOpenPositions(user: Principal): Promise<Array<Position>>;
    getUserProfile(user: Principal): Promise<UserProfile | null>;
    getUserProfitLossSummary(user: Principal): Promise<number>;
    getUserRiskSummary(user: Principal): Promise<RiskSummary>;
    getUserTradeHistory(user: Principal): Promise<Array<Trade>>;
    initialize(): Promise<void>;
    isAdminQuery(): Promise<boolean>;
    isCallerAdmin(): Promise<boolean>;
    recordDailyLoss(user: Principal, amount: number): Promise<void>;
    runMyBotTick(): Promise<void>;
    saveCallerUserProfile(profile: UserProfile): Promise<void>;
    setDemoBalance(user: Principal, balance: number): Promise<void>;
    setDemoMode(enabled: boolean): Promise<void>;
    setUserApiCredentials(user: Principal, apiKey: string, apiSecret: string): Promise<void>;
    setUserMaxDailyLoss(user: Principal, maxLoss: number): Promise<void>;
    startBot(user: Principal, pair: string): Promise<void>;
    startBotTimer(): Promise<bigint>;
    stopBot(user: Principal, pair: string): Promise<void>;
    updateTradingPair(symbol: string, config: TradingPairConfig): Promise<void>;
}
