import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useNavigate } from "@tanstack/react-router";
import {
  Bot,
  CheckCircle2,
  Eye,
  EyeOff,
  Key,
  Loader2,
  Shield,
  ShieldAlert,
  User,
} from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import { useCallerProfile, useSaveProfile } from "../hooks/useQueries";

interface ProfilePageProps {
  isSetup: boolean;
}

export default function ProfilePage({ isSetup }: ProfilePageProps) {
  const { identity } = useInternetIdentity();
  const {
    data: profile,
    isLoading,
    refetch: refetchProfile,
  } = useCallerProfile();
  const saveProfile = useSaveProfile();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [showSecret, setShowSecret] = useState(false);
  const [showKey, setShowKey] = useState(false);

  useEffect(() => {
    if (profile) {
      setName(profile.name || "");
    }
  }, [profile]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Please enter your name");
      return;
    }
    try {
      await saveProfile.mutateAsync({
        name: name.trim(),
        binanceApiKey: profile?.binanceApiKey,
        binanceApiSecret: profile?.binanceApiSecret,
        maxDailyLossUSDT: profile?.maxDailyLossUSDT ?? 0,
        demoMode: profile?.demoMode ?? false,
        demoBalance: profile?.demoBalance ?? 10000,
      });
      toast.success(
        isSetup
          ? "Profile created! Welcome to CryptoBot."
          : "Profile saved successfully",
      );
      if (isSetup) {
        await refetchProfile();
        navigate({ to: "/dashboard" });
      }
    } catch {
      toast.error("Failed to save profile");
    }
  };

  if (isLoading && !isSetup) {
    return (
      <div className="flex h-full items-center justify-center">
        <div
          data-ocid="profile.loading_state"
          className="flex items-center gap-2 text-muted-foreground"
        >
          <Loader2 className="h-5 w-5 animate-spin" />
          <span className="font-mono text-sm">Loading profile...</span>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`${isSetup ? "flex min-h-screen items-center justify-center bg-background p-4" : "p-6"}`}
    >
      {isSetup && <div className="absolute inset-0 terminal-grid opacity-30" />}

      <div
        className={`relative z-10 ${isSetup ? "w-full max-w-lg" : "max-w-2xl"}`}
      >
        {isSetup && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8 text-center"
          >
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-card ring-1 ring-border">
              <Bot className="h-8 w-8 text-profit" />
            </div>
            <h1 className="font-display text-2xl font-bold text-foreground">
              Setup Your Profile
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Complete your profile to start automated trading
            </p>
          </motion.div>
        )}

        {!isSetup && (
          <div className="mb-6">
            <h1 className="font-display text-2xl font-bold text-foreground">
              Profile Settings
            </h1>
            <p className="text-sm text-muted-foreground">
              Manage your account settings
            </p>
          </div>
        )}

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: isSetup ? 0.1 : 0 }}
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Profile card */}
            <Card className="border-border bg-card card-glow">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <User className="h-4 w-4 text-profit" />
                  Personal Info
                </CardTitle>
                <CardDescription>
                  Your display name on the platform
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Display Name</Label>
                  <Input
                    id="name"
                    data-ocid="profile.name.input"
                    placeholder="e.g. John Trader"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="bg-input font-mono"
                    required
                  />
                </div>

                {identity && (
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">
                      Principal ID
                    </Label>
                    <div className="rounded-lg bg-muted/30 px-3 py-2 font-mono text-xs text-muted-foreground break-all">
                      {identity.getPrincipal().toString()}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* API credentials (read-only display) */}
            {!isSetup && (
              <Card className="border-border bg-card card-glow">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Key className="h-4 w-4 text-cyan-accent" />
                    Binance API Credentials
                  </CardTitle>
                  <CardDescription>
                    Manage your Binance API keys from the admin panel or ask
                    your platform admin to set them.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="rounded-lg border border-warning/20 bg-warning/5 px-4 py-3">
                    <div className="flex items-start gap-2">
                      <Shield className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
                      <p className="text-xs text-muted-foreground">
                        Enable{" "}
                        <strong className="text-foreground">
                          Spot & Margin Trading
                        </strong>{" "}
                        permissions for your API key. Credentials are stored
                        securely on-chain.
                      </p>
                    </div>
                  </div>

                  {profile?.binanceApiKey ? (
                    <div
                      data-ocid="profile.api.success_state"
                      className="flex items-center gap-2 text-sm text-profit"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      API credentials are configured
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="space-y-1">
                        <Label className="text-xs text-muted-foreground">
                          API Key
                        </Label>
                        <div className="relative">
                          <Input
                            type={showKey ? "text" : "password"}
                            value={profile?.binanceApiKey ?? ""}
                            readOnly
                            placeholder="Not set — contact admin"
                            className="bg-input/50 font-mono text-sm pr-10 cursor-not-allowed opacity-60"
                          />
                          <button
                            type="button"
                            onClick={() => setShowKey((v) => !v)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                          >
                            {showKey ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs text-muted-foreground">
                          API Secret
                        </Label>
                        <div className="relative">
                          <Input
                            type={showSecret ? "text" : "password"}
                            value={profile?.binanceApiSecret ?? ""}
                            readOnly
                            placeholder="Not set — contact admin"
                            className="bg-input/50 font-mono text-sm pr-10 cursor-not-allowed opacity-60"
                          />
                          <button
                            type="button"
                            onClick={() => setShowSecret((v) => !v)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                          >
                            {showSecret ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Risk Management card (non-setup only) */}
            {!isSetup && (
              <Card className="border-border bg-card card-glow">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <ShieldAlert className="h-4 w-4 text-warning" />
                    Risk Management
                  </CardTitle>
                  <CardDescription>
                    Your current risk limit settings (managed by admin).
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="rounded-lg bg-muted/30 px-3 py-2">
                    <p className="text-xs text-muted-foreground">
                      Max Daily Loss Limit
                    </p>
                    <p className="mt-0.5 font-mono text-sm font-bold text-foreground">
                      {profile?.maxDailyLossUSDT && profile.maxDailyLossUSDT > 0
                        ? `$${profile.maxDailyLossUSDT.toFixed(2)} USDT`
                        : "No limit set"}
                    </p>
                  </div>
                </CardContent>
              </Card>
            )}

            <Button
              type="submit"
              data-ocid="profile.save.submit_button"
              disabled={saveProfile.isPending}
              className="w-full h-11 bg-profit text-primary-foreground hover:bg-profit/90 font-semibold hover:shadow-glow-green transition-all"
            >
              {saveProfile.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <CheckCircle2 className="mr-2 h-4 w-4" />
                  {isSetup ? "Create Profile & Start Trading" : "Save Profile"}
                </>
              )}
            </Button>
          </form>
        </motion.div>

        {isSetup && (
          <p className="mt-4 text-center text-xs text-muted-foreground">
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
        )}
      </div>
    </div>
  );
}
