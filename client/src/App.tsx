import { useState, type CSSProperties } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { Loader2 } from "lucide-react";
import { ThemeProvider, useTheme } from "@/hooks/useTheme";
import { ToastProvider } from "@/hooks/useToast";
import { AuthProvider, useAuth } from "@/hooks/useAuth";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import { AuthFlow } from "@/pages/AuthPages";
import { OverviewPage } from "@/pages/OverviewPage";
import { VaultPage } from "@/pages/VaultPage";
import { AddPasswordPage } from "@/pages/AddPasswordPage";
import { GeneratorPage } from "@/pages/GeneratorPage";
import { SecurityCenterPage } from "@/pages/SecurityCenterPage";
import { PasswordHealthPage } from "@/pages/PasswordHealthPage";
import { SettingsPage } from "@/pages/SettingsPage";
import { HelpSupportPage } from "@/pages/HelpSupportPage";
import { VaultifyLogo } from "@/components/ui/VaultifyLogo";
import { viewV } from "@/components/ui/MotionPrimitives";
import type { NavView } from "@/types/vault";

function VaultifyShell() {
  const { booting, isAuthenticated, isVaultUnlocked } = useAuth();
  const { theme, accent } = useTheme();
  const [view, setView] = useState<NavView>("overview");
  const [searchQuery, setSearchQuery] = useState("");

  const rootStyle = { "--fy-a": accent } as CSSProperties;

  return (
    <div
      className={`fy-root ${theme === "dark" ? "fy-dark" : ""} min-h-[100dvh] w-full`}
      style={rootStyle}
    >
      {booting ? (
        <div className="grid min-h-[100dvh] place-items-center p-6">
          <div className="grid justify-items-center gap-3 rounded-[26px] bg-card px-10 py-8 shadow-[var(--fy-shadow)]">
            <VaultifyLogo className="h-12 w-12 text-[var(--fy-mark)]" />
            <Loader2 className="h-5 w-5 animate-spin text-[var(--fy-mark)]" />
            <p className="text-sm font-medium text-muted-foreground">
              Initializing zero-knowledge session...
            </p>
          </div>
        </div>
      ) : !isAuthenticated || !isVaultUnlocked ? (
        <AuthFlow />
      ) : (
        <DashboardLayout
          view={view}
          onNavigate={setView}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={view}
              variants={viewV}
              initial="hidden"
              animate="show"
              exit="exit"
              className="lg:flex lg:min-h-full lg:flex-col"
            >
              {view === "overview" ? (
                <OverviewPage searchQuery={searchQuery} onNavigate={setView} />
              ) : view === "vault" ? (
                <VaultPage
                  searchQuery={searchQuery}
                  onSearchChange={setSearchQuery}
                  onNavigate={setView}
                />
              ) : view === "add-password" ? (
                <AddPasswordPage onNavigate={setView} />
              ) : view === "generator" ? (
                <GeneratorPage />
              ) : view === "security-center" ? (
                <SecurityCenterPage onNavigate={setView} />
              ) : view === "password-health" ? (
                <PasswordHealthPage onNavigate={setView} />
              ) : view === "settings" ? (
                <SettingsPage />
              ) : (
                <HelpSupportPage />
              )}
            </motion.div>
          </AnimatePresence>
        </DashboardLayout>
      )}
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <VaultifyShell />
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </MotionConfig>
  );
}
