import { Button } from "@/components/ui/button";
import {
  Activity,
  ArrowRight,
  BarChart3,
  Bot,
  Shield,
  TrendingUp,
  Zap,
} from "lucide-react";
import { Loader2 } from "lucide-react";
import { motion } from "motion/react";
import { useInternetIdentity } from "../hooks/useInternetIdentity";

const features = [
  {
    icon: Bot,
    title: "Automated Trading",
    desc: "AI-powered bot executes trades based on RSI & Moving Average signals",
  },
  {
    icon: TrendingUp,
    title: "Real-time P&L",
    desc: "Track your profit and loss across all trading pairs in real time",
  },
  {
    icon: Shield,
    title: "Secure & Decentralized",
    desc: "Your API keys and data secured on Internet Computer blockchain",
  },
  {
    icon: Zap,
    title: "Binance Integration",
    desc: "Direct connection to Binance API for fast order execution",
  },
];

const tickers = [
  { pair: "BTC/USDT", price: "67,432.10", change: "+2.34%" },
  { pair: "ETH/USDT", price: "3,512.88", change: "+1.87%" },
  { pair: "BNB/USDT", price: "412.55", change: "-0.42%" },
  { pair: "SOL/USDT", price: "178.34", change: "+5.21%" },
  { pair: "XRP/USDT", price: "0.6423", change: "+0.98%" },
  { pair: "ADA/USDT", price: "0.4521", change: "-1.23%" },
  { pair: "DOGE/USDT", price: "0.1823", change: "+3.45%" },
  { pair: "AVAX/USDT", price: "38.67", change: "+2.12%" },
];

export default function LoginPage() {
  const { login, isLoggingIn, isLoginError } = useInternetIdentity();

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-background">
      {/* Background grid */}
      <div className="absolute inset-0 terminal-grid opacity-40" />
      <div className="absolute inset-0 bg-gradient-to-br from-profit/5 via-transparent to-cyan-accent/5" />

      {/* Ticker strip */}
      <div className="relative z-10 border-b border-border bg-card/40 backdrop-blur-sm py-2 overflow-hidden">
        <div className="flex animate-ticker whitespace-nowrap">
          {[...tickers, ...tickers].map((t, i) => (
            <span
              key={`${t.pair}-${i}`}
              className="flex items-center gap-3 px-6"
            >
              <span className="font-mono text-xs font-bold text-foreground">
                {t.pair}
              </span>
              <span className="font-mono text-xs text-muted-foreground">
                ${t.price}
              </span>
              <span
                className={`font-mono text-xs font-semibold ${t.change.startsWith("+") ? "text-profit" : "text-loss"}`}
              >
                {t.change}
              </span>
              <span className="text-border">|</span>
            </span>
          ))}
        </div>
      </div>

      {/* Main content */}
      <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-4 py-16">
        {/* Logo */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-10 flex flex-col items-center gap-4"
        >
          <div className="relative flex h-20 w-20 items-center justify-center rounded-2xl bg-card ring-1 ring-border card-glow">
            <div className="absolute inset-0 rounded-2xl bg-profit/5" />
            <Bot className="h-10 w-10 text-profit" />
          </div>
          <div className="text-center">
            <h1 className="font-display text-4xl font-bold tracking-tight text-foreground md:text-5xl">
              Crypto<span className="text-profit">Bot</span>
            </h1>
            <p className="mt-2 font-mono text-sm text-muted-foreground">
              Automated Trading Terminal
            </p>
          </div>
        </motion.div>

        {/* Stats strip */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="mb-10 grid grid-cols-3 gap-4 w-full max-w-md"
        >
          {[
            { label: "Active Bots", value: "24/7", icon: Bot },
            { label: "Accuracy", value: "~78%", icon: Activity },
            { label: "Pairs", value: "20+", icon: BarChart3 },
          ].map((s) => (
            <div
              key={s.label}
              className="flex flex-col items-center gap-1 rounded-xl bg-card/60 border border-border p-3"
            >
              <s.icon className="h-4 w-4 text-profit" />
              <span className="font-mono text-lg font-bold text-foreground">
                {s.value}
              </span>
              <span className="text-[10px] text-muted-foreground">
                {s.label}
              </span>
            </div>
          ))}
        </motion.div>

        {/* Login card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="w-full max-w-md"
        >
          <div className="rounded-2xl border border-border bg-card p-8 card-glow">
            <h2 className="mb-2 text-xl font-bold text-foreground">
              Connect Your Wallet
            </h2>
            <p className="mb-6 text-sm text-muted-foreground">
              Use Internet Identity to securely access your trading dashboard.
              No password required.
            </p>

            {isLoginError && (
              <div
                data-ocid="auth.login.error_state"
                className="mb-4 rounded-lg border border-loss/30 bg-loss/10 px-4 py-3 text-sm text-loss"
              >
                Login failed. Please try again.
              </div>
            )}

            <Button
              onClick={login}
              disabled={isLoggingIn}
              data-ocid="auth.login.button"
              className="w-full h-12 bg-profit text-primary-foreground hover:bg-profit/90 font-semibold text-base transition-all hover:shadow-glow-green"
            >
              {isLoggingIn ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Connecting...
                </>
              ) : (
                <>
                  <Shield className="mr-2 h-4 w-4" />
                  Login with Internet Identity
                  <ArrowRight className="ml-2 h-4 w-4" />
                </>
              )}
            </Button>

            <p className="mt-4 text-center text-xs text-muted-foreground">
              New users will be prompted to set up their profile after login.
            </p>
          </div>
        </motion.div>

        {/* Features */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="mt-10 grid w-full max-w-2xl grid-cols-1 gap-4 sm:grid-cols-2"
        >
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.4 + i * 0.1 }}
              className="flex items-start gap-3 rounded-xl border border-border bg-card/40 p-4"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-profit/10">
                <f.icon className="h-4 w-4 text-profit" />
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">
                  {f.title}
                </p>
                <p className="text-xs text-muted-foreground">{f.desc}</p>
              </div>
            </motion.div>
          ))}
        </motion.div>
      </div>

      {/* Footer */}
      <footer className="relative z-10 border-t border-border py-4 text-center">
        <p className="text-xs text-muted-foreground">
          © {new Date().getFullYear()}. Built with love using{" "}
          <a
            href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(typeof window !== "undefined" ? window.location.hostname : "")}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-profit hover:underline"
          >
            caffeine.ai
          </a>
        </p>
      </footer>
    </div>
  );
}
