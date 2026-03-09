import Map "mo:core/Map";
import Text "mo:core/Text";
import Time "mo:core/Time";
import Float "mo:core/Float";
import Timer "mo:core/Timer";
import Runtime "mo:core/Runtime";
import Iter "mo:core/Iter";
import Principal "mo:core/Principal";
import Array "mo:core/Array";
import Order "mo:core/Order";
import Nat "mo:core/Nat";
import Int "mo:core/Int";


import MixinAuthorization "authorization/MixinAuthorization";
import AccessControl "authorization/access-control";

// Use with-clause to enable data migration on upgrade

actor {
  // Types
  type Position = {
    user : Principal;
    pair : Text;
    entryPrice : Float;
    quantity : Float;
    timestamp : Time.Time;
  };

  module Position {
    public func compare(p1 : Position, p2 : Position) : Order.Order {
      switch (Text.compare(p1.pair, p2.pair)) {
        case (#equal) { Float.compare(p1.entryPrice, p2.entryPrice) };
        case (order) { order };
      };
    };
  };

  type UserProfile = {
    name : Text;
    binanceApiKey : ?Text;
    binanceApiSecret : ?Text;
    maxDailyLossUSDT : Float;
    demoMode : Bool;
    demoBalance : Float;
  };

  type Trade = {
    user : Principal;
    timestamp : Time.Time;
    pair : Text;
    side : {
      #buy;
      #sell;
    };
    price : Float;
    quantity : Float;
    profitLoss : Float;
  };

  type TradingPairConfig = {
    symbol : Text;
    rsiPeriod : Nat;
    shortMaPeriod : Nat;
    longMaPeriod : Nat;
    tradeAmount : Float;
    trailingStopPercent : Float;
    gridLevels : Nat;
    gridSpacing : Float;
    scalingFactor : Float;
    stopLossPercent : Float;
    maxPositionSizeUSDT : Float;
    takeProfitPercent : Float;
    signalConfirmCount : Nat;
    cooldownSeconds : Nat;
  };

  type BotStatus = {
    user : Principal;
    pair : Text;
    running : Bool;
    lastSignal : ?{ #buy; #sell };
    lastAction : ?{ #buy; #sell };
    lastUpdated : Time.Time;
    lastPrice : ?Float;
    lastRsi : ?Float;
  };

  module BotStatus {
    public func compare(bot1 : BotStatus, bot2 : BotStatus) : Order.Order {
      switch (Text.compare(bot1.pair, bot2.pair)) {
        case (#equal) { Principal.compare(bot1.user, bot2.user) };
        case (order) { order };
      };
    };
  };

  type RiskSummary = {
    maxDailyLossUSDT : Float;
    currentDailyLoss : Float;
    remainingBudget : Float;
    isLimitReached : Bool;
  };

  // State
  let tradingPairConfigs = Map.empty<Text, TradingPairConfig>();
  let userBotStatuses = Map.empty<Principal, Map.Map<Text, BotStatus>>();
  let tradeHistory = Map.empty<Principal, Map.Map<Time.Time, Trade>>();
  let userPositions = Map.empty<Principal, Map.Map<Text, Position>>();
  let demoTradeHistory = Map.empty<Principal, Map.Map<Time.Time, Trade>>();
  let demoUserPositions = Map.empty<Principal, Map.Map<Text, Position>>();
  let userProfiles = Map.empty<Principal, UserProfile>();
  let userDailyLoss = Map.empty<Principal, Float>();

  // New state for bot cooldowns and signal tracking
  let lastTickTime = Map.empty<Text, Time.Time>();
  let signalConsecutive = Map.empty<Text, Nat>();

  // Authorization
  let accessControlState = AccessControl.initState();
  include MixinAuthorization(accessControlState);

  // User Profile Management
  public query ({ caller }) func getCallerUserProfile() : async ?UserProfile {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view profiles");
    };
    userProfiles.get(caller);
  };

  public query ({ caller }) func getUserProfile(user : Principal) : async ?UserProfile {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view profiles");
    };
    if (caller != user and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Can only view your own profile unless you are an admin");
    };
    userProfiles.get(user);
  };

  public shared ({ caller }) func saveCallerUserProfile(profile : UserProfile) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can save profiles");
    };
    userProfiles.add(caller, profile);
  };

  public shared ({ caller }) func setUserApiCredentials(user : Principal, apiKey : Text, apiSecret : Text) : async () {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins can set API credentials for users");
    };

    let existingProfile = switch (userProfiles.get(user)) {
      case (null) { { name = ""; binanceApiKey = null; binanceApiSecret = null; maxDailyLossUSDT = 0.0; demoMode = false; demoBalance = 10000.0 } };
      case (?profile) { profile };
    };

    let updatedProfile = {
      existingProfile with
      binanceApiKey = ?apiKey;
      binanceApiSecret = ?apiSecret;
    };

    userProfiles.add(user, updatedProfile);
  };

  public shared ({ caller }) func setUserMaxDailyLoss(user : Principal, maxLoss : Float) : async () {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins can set max daily loss");
    };

    let existingProfile = switch (userProfiles.get(user)) {
      case (null) {
        Runtime.trap("User profile not found");
      };
      case (?profile) { profile };
    };

    let updatedProfile = { existingProfile with maxDailyLossUSDT = maxLoss };

    userProfiles.add(user, updatedProfile);
  };

  public query ({ caller }) func getAllUsers() : async [Principal] {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins can view all users");
    };
    userProfiles.keys().toArray();
  };

  public shared ({ caller }) func initialize() : async () {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins can initialize");
    };
  };

  // Trading Pair Management
  public shared ({ caller }) func addTradingPair(config : TradingPairConfig) : async () {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins can add trading pairs");
    };
    tradingPairConfigs.add(config.symbol, config);
  };

  public shared ({ caller }) func updateTradingPair(symbol : Text, config : TradingPairConfig) : async () {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins can update trading pairs");
    };
    tradingPairConfigs.add(symbol, config);
  };

  public query ({ caller }) func getTradingPairs() : async [TradingPairConfig] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view trading pairs");
    };
    tradingPairConfigs.values().toArray();
  };

  // Helper Functions
  func getDefaultPrice(symbol : Text) : Float {
    if (symbol.contains(#text "BTC")) { 65000.0 } 
    else if (symbol.contains(#text "ETH")) { 3500.0 } 
    else if (symbol.contains(#text "BNB")) { 420.0 } 
    else if (symbol.contains(#text "SOL")) { 180.0 } 
    else { 100.0 };
  };

  func generatePriceHistory(symbol : Text, length : Nat) : [Float] {
    let base = getDefaultPrice(symbol);
    let nowSecs = Int.abs(Time.now()) / 1_000_000_000;
    // Phase-based trending: every 180s the market cycles through phases
    // This ensures RSI reliably goes above 60 and below 40 so signals fire
    let phase = (nowSecs / 180) % 4;
    Array.tabulate<Float>(
      length,
      func(i) {
        let trendMag = if (phase == 0 or phase == 1) { 0.08 } else { 0.04 };
        let trend = if (phase == 0 or phase == 2) {
          // uptrend: prices[i] increases with i (older = lower = already rose)
          (i.toFloat() / 100.0) * trendMag;
        } else {
          // downtrend: prices[i] decreases with i (older = higher = already fell)
          -((i.toFloat() / 100.0) * trendMag);
        };
        let noiseSeed = (nowSecs + i * 17 + 3) % 21;
        let noise = (noiseSeed.toInt() - 10).toFloat() * 0.0001;
        base * (1.0 + trend + noise);
      },
    );
  };

  func calculateRsi(prices : [Float], period : Nat) : Float {
    if (prices.size() <= period) { return 50.0 };

    var gains = 0.0;
    var losses = 0.0;

    for (i in Nat.range(1, period)) {
      let diff = prices[i - 1] - prices[i];
      if (diff > 0.0) { gains += diff } else if (diff < 0.0) { losses -= diff };
    };

    if (gains + losses == 0.0) { return 50.0 };

    let rs = gains / (if (losses > 0.0) { losses } else { 1.0 });
    100.0 - (100.0 / (1.0 + rs));
  };

  func calculateMa(prices : [Float], period : Nat) : Float {
    if (prices.size() < period or period == 0) { return 0.0 };
    var sum = 0.0;
    for (i in Nat.range(0, period - 1)) { sum += prices[i] };
    sum / period.toFloat();
  };

  func shouldBuy(rsi : Float, shortMa : Float, longMa : Float) : Bool {
    // For demo trading: RSI-only signal ensures trades actually fire
    // RSI oversold < 40 means price recently fell -> likely to recover -> BUY
    rsi < 40.0;
  };

  func shouldSell(rsi : Float, shortMa : Float, longMa : Float, position : Position, config : TradingPairConfig, currentPrice : Float) : Bool {
    let pnlPercent = ((currentPrice - position.entryPrice) / position.entryPrice) * 100.0;
    // RSI overbought OR take-profit/stop-loss hit
    rsi > 60.0 or pnlPercent >= config.takeProfitPercent or pnlPercent <= -config.stopLossPercent;
  };

  // Demo Bot Logic
  func processDemoBot(user : Principal, pair : Text) {
    let config = switch (tradingPairConfigs.get(pair)) {
      case (null) { return () };
      case (?c) { c };
    };

    let profile = switch (userProfiles.get(user)) {
      case (null) { return () };
      case (?p) { p };
    };

    let priceHistory = generatePriceHistory(pair, 100);
    let currentPrice = priceHistory[0];
    let rsi = calculateRsi(priceHistory, config.rsiPeriod);
    let shortMa = calculateMa(priceHistory, config.shortMaPeriod);
    let longMa = calculateMa(priceHistory, config.longMaPeriod);

    let lastKey = user.toText() # "_" # pair;
    let now = Int.abs(Time.now());

    let lastTick = switch (lastTickTime.get(lastKey)) {
      case (null) { 0 };
      case (?t) { t };
    };

    // Demo mode: enforce max 30s cooldown so ticks every 30s can always execute
    let effectiveCooldown = if (config.cooldownSeconds < 30) config.cooldownSeconds else 30;
    if (now - lastTick < (effectiveCooldown * 1_000_000_000).toInt()) { return () };

    let userPositionsMap = switch (demoUserPositions.get(user)) {
      case (null) { Map.empty<Text, Position>() };
      case (?positions) { positions };
    };

    let hasPosition = switch (userPositionsMap.get(pair)) {
      case (null) { false };
      case (?_) { true };
    };

    var signal : ?{ #buy; #sell } = null;
    var action : ?{ #buy; #sell } = null;

    if (shouldBuy(rsi, shortMa, longMa) and not hasPosition) {
      signal := ?#buy;
      let effectiveAmount = if (config.tradeAmount > 0.0) config.tradeAmount
        else if (config.maxPositionSizeUSDT > 0.0) config.maxPositionSizeUSDT * 0.5
        else 50.0;
      let tradeAmount = if (effectiveAmount > profile.demoBalance) profile.demoBalance else effectiveAmount;
      if (tradeAmount >= 10.0) {
        action := ?#buy;
        let position : Position = {
          user;
          pair;
          entryPrice = currentPrice;
          quantity = tradeAmount / currentPrice;
          timestamp = now;
        };

        userPositionsMap.add(pair, position);
        demoUserPositions.add(user, userPositionsMap);

        let newBalance = if (profile.demoBalance > tradeAmount) profile.demoBalance - tradeAmount else 0.0;
        userProfiles.add(user, { profile with demoBalance = newBalance });

        let trade : Trade = {
          user;
          timestamp = now;
          pair;
          side = #buy;
          price = currentPrice;
          quantity = position.quantity;
          profitLoss = 0.0;
        };

        let userTradeHistory = switch (demoTradeHistory.get(user)) {
          case (null) { Map.empty<Time.Time, Trade>() };
          case (?trades) { trades };
        };
        userTradeHistory.add(now, trade);
        demoTradeHistory.add(user, userTradeHistory);
      };
    } else if (hasPosition) {
      let currentPosition = switch (userPositionsMap.get(pair)) {
        case (null) { return () };
        case (?pos) { pos };
      };

      if (shouldSell(rsi, shortMa, longMa, currentPosition, config, currentPrice)) {
        signal := ?#sell;
        action := ?#sell;
        let profitLoss = (currentPrice - currentPosition.entryPrice) * currentPosition.quantity;
        let newBalance = profile.demoBalance + (currentPosition.quantity * currentPrice);

        let userTradeHistory = switch (demoTradeHistory.get(user)) {
          case (null) { Map.empty<Time.Time, Trade>() };
          case (?trades) { trades };
        };

        let trade : Trade = {
          user;
          timestamp = now;
          pair;
          side = #sell;
          price = currentPrice;
          quantity = currentPosition.quantity;
          profitLoss;
        };

        userTradeHistory.add(now, trade);
        demoTradeHistory.add(user, userTradeHistory);

        userPositionsMap.remove(pair);
        demoUserPositions.add(user, userPositionsMap);

        userProfiles.add(user, { profile with demoBalance = newBalance });
      };
    };

    lastTickTime.add(lastKey, now);

    // Update bot status
    let userStatuses = switch (userBotStatuses.get(user)) {
      case (null) { Map.empty<Text, BotStatus>() };
      case (?statuses) { statuses };
    };

    switch (userStatuses.get(pair)) {
      case (null) { () };
      case (?status) {
        let updatedStatus : BotStatus = {
          status with
          lastSignal = signal;
          lastAction = action;
          lastUpdated = now;
          lastPrice = ?currentPrice;
          lastRsi = ?rsi;
        };
        userStatuses.add(pair, updatedStatus);
        userBotStatuses.add(user, userStatuses);
      };
    };
  };

  // Bot Control
  public shared ({ caller }) func startBot(user : Principal, pair : Text) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can start bots");
    };

    if (caller != user and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Can only start bot for yourself unless you are an admin");
    };

    let userStatuses = switch (userBotStatuses.get(user)) {
      case (null) { Map.empty<Text, BotStatus>() };
      case (?statuses) { statuses };
    };

    let newStatus : BotStatus = {
      user;
      pair;
      running = true;
      lastSignal = null;
      lastAction = null;
      lastUpdated = Time.now();
      lastPrice = null;
      lastRsi = null;
    };

    userStatuses.add(pair, newStatus);
    userBotStatuses.add(user, userStatuses);

    // Reset cooldown so first tick runs immediately (not blocked)
    let resetKey = user.toText() # "_" # pair;
    lastTickTime.add(resetKey, 0);
    // Immediately run one demo tick for this user's pair
    processDemoBot(user, pair);
  };

  public shared ({ caller }) func stopBot(user : Principal, pair : Text) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can stop bots");
    };

    if (caller != user and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Can only stop bot for yourself unless you are an admin");
    };

    let userStatuses = switch (userBotStatuses.get(user)) {
      case (null) { Runtime.trap("No active bots for user") };
      case (?statuses) { statuses };
    };

    switch (userStatuses.get(pair)) {
      case (null) { Runtime.trap("Bot not running for this pair") };
      case (?status) {
        let updatedStatus = {
          status with
          running = false;
          lastUpdated = Time.now();
          lastPrice = null;
          lastRsi = null;
        };
        userStatuses.add(pair, updatedStatus);
        userBotStatuses.add(user, userStatuses);
      };
    };
  };

  public query ({ caller }) func getBotStatus(user : Principal, pair : Text) : async ?BotStatus {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view bot status");
    };

    if (caller != user and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Can only view your own bot status unless you are an admin");
    };

    switch (userBotStatuses.get(user)) {
      case (null) { null };
      case (?statuses) { statuses.get(pair) };
    };
  };

  public query ({ caller }) func getAllBotStatuses() : async [BotStatus] {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins can view all bot statuses");
    };

    userBotStatuses.entries()
      .map<((Principal, Map.Map<Text, BotStatus>)), [BotStatus]>(
        func((user, pairs)) {
          pairs.values().toArray();
        }
      ).concat<BotStatus>(Iter.empty<BotStatus>()).toArray();
  };

  // New function: Run bot tick for caller's own bots only (user-level access)
  public shared ({ caller }) func runMyBotTick() : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can run their demo bot");
    };
    
    switch (userBotStatuses.get(caller)) {
      case (null) { () };
      case (?statuses) {
        for ((pair, status) in statuses.entries()) {
          if (status.running) { 
            processDemoBot(caller, pair);
          };
        };
      };
    };
  };

  // Admin-only bot tick for all users
  public shared ({ caller }) func botTick() : async () {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Only admins or internal timer can trigger bot tick");
    };

    for ((user, pairs) in userBotStatuses.entries()) {
      for (status in pairs.values()) {
        if (status.running) {
          processDemoBot(user, status.pair);
        };
      };
    };
  };

  // Trade History Management - Admin only to prevent manual manipulation
  public shared ({ caller }) func addTrade(trade : Trade) : async () {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins can add trades");
    };

    let userTrades = switch (tradeHistory.get(trade.user)) {
      case (null) { Map.empty<Time.Time, Trade>() };
      case (?trades) { trades };
    };

    userTrades.add(trade.timestamp, trade);
    tradeHistory.add(trade.user, userTrades);
  };

  public query ({ caller }) func getTradeHistory() : async [Trade] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view trade history");
    };

    switch (tradeHistory.get(caller)) {
      case (null) { [] };
      case (?trades) { trades.values().toArray() };
    };
  };

  public query ({ caller }) func getUserTradeHistory(user : Principal) : async [Trade] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view trade history");
    };

    if (caller != user and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Can only view your own trade history unless you are an admin");
    };

    switch (tradeHistory.get(user)) {
      case (null) { [] };
      case (?trades) { trades.values().toArray() };
    };
  };

  public query ({ caller }) func getAllTradeHistory() : async [Trade] {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins can access all trade history");
    };

    tradeHistory.entries()
      .map<((Principal, Map.Map<Time.Time, Trade>)), [Trade]>(
        func((user, trades)) {
          trades.values().toArray();
        }
      ).concat<Trade>(Iter.empty<Trade>()).toArray();
  };

  // Position Management - Admin only to prevent manual manipulation
  public shared ({ caller }) func addPosition(position : Position) : async () {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins can add positions");
    };

    let userPos = switch (userPositions.get(position.user)) {
      case (null) { Map.empty<Text, Position>() };
      case (?pos) { pos };
    };

    userPos.add(position.pair, position);
    userPositions.add(position.user, userPos);
  };

  public shared ({ caller }) func closePosition(user : Principal, pair : Text) : async () {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins can close positions");
    };

    let userPos = switch (userPositions.get(user)) {
      case (null) { Runtime.trap("No positions found for user") };
      case (?pos) { pos };
    };

    if (not userPos.containsKey(pair)) {
      Runtime.trap("No position found for this pair");
    };

    userPos.remove(pair);
    if (userPos.isEmpty()) {
      userPositions.remove(user);
    };
  };

  public query ({ caller }) func getOpenPositions() : async [Position] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view positions");
    };

    switch (userPositions.get(caller)) {
      case (null) { [] };
      case (?positions) { positions.values().toArray() };
    };
  };

  public query ({ caller }) func getUserOpenPositions(user : Principal) : async [Position] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view positions");
    };

    if (caller != user and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Can only view your own positions unless you are an admin");
    };

    switch (userPositions.get(user)) {
      case (null) { [] };
      case (?positions) { positions.values().toArray() };
    };
  };

  public query ({ caller }) func getAllOpenPositions() : async [Position] {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins can access all open positions");
    };

    userPositions.entries()
      .map<((Principal, Map.Map<Text, Position>)), [Position]>(
        func((user, positions)) {
          positions.values().toArray();
        }
      ).concat<Position>(Iter.empty<Position>()).toArray();
  };

  // Dashboard Data - Profit/Loss Summary
  public query ({ caller }) func getProfitLossSummary() : async Float {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view P&L summary");
    };

    switch (tradeHistory.get(caller)) {
      case (null) { 0.0 };
      case (?trades) {
        var total : Float = 0.0;
        for (trade in trades.values()) {
          total += trade.profitLoss;
        };
        total;
      };
    };
  };

  public query ({ caller }) func getUserProfitLossSummary(user : Principal) : async Float {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view P&L summary");
    };

    if (caller != user and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Can only view your own P&L unless you are an admin");
    };

    switch (tradeHistory.get(user)) {
      case (null) { 0.0 };
      case (?trades) {
        var total : Float = 0.0;
        for (trade in trades.values()) {
          total += trade.profitLoss;
        };
        total;
      };
    };
  };

  public query ({ caller }) func getPlatformProfitLossSummary() : async Float {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins can view platform-wide P&L");
    };

    var total : Float = 0.0;
    for ((user, trades) in tradeHistory.entries()) {
      for (trade in trades.values()) {
        total += trade.profitLoss;
      };
    };
    total;
  };

  // Timer for periodic tasks
  public shared ({ caller }) func startBotTimer() : async Nat {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins can start the bot timer");
    };

    Timer.setTimer<system>(
      #seconds 60,
      func() : async () {
        await botTick();
      },
    );
  };

  public query ({ caller }) func isAdminQuery() : async Bool {
    AccessControl.isAdmin(accessControlState, caller);
  };

  // Risk Management
  public query ({ caller }) func getUserRiskSummary(user : Principal) : async RiskSummary {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view risk summary");
    };

    if (caller != user and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Can only view your own risk summary unless you are an admin");
    };

    let profile = switch (userProfiles.get(user)) {
      case (null) { Runtime.trap("User profile not found") };
      case (?p) { p };
    };

    let maxDailyLoss = profile.maxDailyLossUSDT;
    let currentDailyLoss = switch (userDailyLoss.get(user)) {
      case (null) { 0.0 };
      case (?d) { d };
    };

    let remainingBudget = if (maxDailyLoss > 0.0) {
      maxDailyLoss - currentDailyLoss;
    } else { -1.0 };

    let isLimitReached = maxDailyLoss > 0.0 and currentDailyLoss >= maxDailyLoss;

    {
      maxDailyLossUSDT = maxDailyLoss;
      currentDailyLoss;
      remainingBudget;
      isLimitReached;
    };
  };

  public shared ({ caller }) func recordDailyLoss(user : Principal, amount : Float) : async () {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins can record daily loss");
    };

    let profile = switch (userProfiles.get(user)) {
      case (null) { Runtime.trap("User profile not found") };
      case (?p) { p };
    };

    let maxDailyLoss = profile.maxDailyLossUSDT;
    let currentDailyLoss = switch (userDailyLoss.get(user)) {
      case (null) { 0.0 };
      case (?d) { d };
    };

    let newTotalLoss = currentDailyLoss + amount;

    userDailyLoss.add(user, newTotalLoss);

    if (maxDailyLoss > 0.0 and newTotalLoss >= maxDailyLoss) {
      let userStatuses = switch (userBotStatuses.get(user)) {
        case (null) { Map.empty<Text, BotStatus>() };
        case (?statuses) { statuses };
      };

      for ((pair, status) in userStatuses.entries()) {
        if (status.running) {
          let updatedStatus = {
            status with
            running = false;
            lastUpdated = Time.now();
          };
          userStatuses.add(pair, updatedStatus);
        };
      };

      userBotStatuses.add(user, userStatuses);
    };
  };

  // New query function for latest bot data
  public query ({ caller }) func getLatestBotData(user : Principal, pair : Text) : async ?{ price : Float; rsi : Float } {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view bot data");
    };

    if (caller != user and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Can only view your own bot data unless you are an admin");
    };

    switch (userBotStatuses.get(user)) {
      case (null) { null };
      case (?statuses) {
        switch (statuses.get(pair)) {
          case (null) { null };
          case (?status) {
            switch (status.lastPrice, status.lastRsi) {
              case (?price, ?rsi) { ?{ price; rsi } };
              case _ { null };
            };
          };
        };
      };
    };
  };

  // Paper Trading Functions
  public shared ({ caller }) func setDemoMode(enabled : Bool) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can set demo mode");
    };

    let profile = switch (userProfiles.get(caller)) {
      case (null) { Runtime.trap("User profile not found") };
      case (?p) { p };
    };
    userProfiles.add(caller, { profile with demoMode = enabled });
  };

  public query ({ caller }) func getDemoBalance() : async Float {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view demo balance");
    };

    let profile = switch (userProfiles.get(caller)) {
      case (null) { Runtime.trap("User profile not found") };
      case (?p) { p };
    };
    profile.demoBalance;
  };

  public query ({ caller }) func getDemoPnl() : async Float {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view demo P&L");
    };

    var total : Float = 0.0;
    switch (demoTradeHistory.get(caller)) {
      case (null) { 0.0 };
      case (?trades) {
        for (trade in trades.values()) {
          total += trade.profitLoss;
        };
        total;
      };
    };
  };

  public query ({ caller }) func getDemoTradeHistory() : async [Trade] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view demo trade history");
    };

    switch (demoTradeHistory.get(caller)) {
      case (null) { [] };
      case (?trades) { trades.values().toArray() };
    };
  };

  public query ({ caller }) func getDemoPositions() : async [Position] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view demo positions");
    };

    switch (demoUserPositions.get(caller)) {
      case (null) { [] };
      case (?positions) { positions.values().toArray() };
    };
  };

  public query ({ caller }) func getUserDemoTradeHistory(user : Principal) : async [Trade] {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins can view other users' demo history");
    };
    switch (demoTradeHistory.get(user)) {
      case (null) { [] };
      case (?trades) { trades.values().toArray() };
    };
  };

  public query ({ caller }) func getUserDemoPositions(user : Principal) : async [Position] {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins can view other users' demo positions");
    };
    switch (demoUserPositions.get(user)) {
      case (null) { [] };
      case (?positions) { positions.values().toArray() };
    };
  };

  public query ({ caller }) func getAllDemoTradeHistory() : async [Trade] {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins can view all demo trade history");
    };

    var allTrades : [Trade] = [];
    for ((user, trades) in demoTradeHistory.entries()) {
      allTrades := allTrades.concat(trades.values().toArray());
    };
    allTrades;
  };

  public shared ({ caller }) func setDemoBalance(user : Principal, balance : Float) : async () {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admin can reset demo balances");
    };
    let profile = switch (userProfiles.get(user)) {
      case (null) { Runtime.trap("User profile not found") };
      case (?p) { p };
    };
    userProfiles.add(user, { profile with demoBalance = balance });
  };
};

