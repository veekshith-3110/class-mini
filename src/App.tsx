import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/hooks/useAuth";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { BookOpen, Users, ShieldCheck, KeyRound } from "lucide-react";
import { toast } from "sonner";
import Dashboard from "./pages/Dashboard";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import NotFound from "./pages/NotFound";
import { AppLockOverlay } from "@/components/AppLockOverlay";
import { PasskeyPrompt } from "@/components/PasskeyPrompt";
import { PasskeyRegistrationPrompt } from "@/components/PasskeyRegistrationPrompt";
import { usePasskey } from "@/hooks/usePasskey";
import { AIStudyAssistant } from "@/components/AIStudyAssistant";

const queryClient = new QueryClient();
const TEACHER_SECRET = "REVAMINI";

/**
 * Shown after OAuth when pending_teacher_verify=true.
 * User must enter secret code "REVA" to get teacher role.
 */
const TeacherSecretModal = () => {
  const { user, signOut } = useAuth();
  const [code, setCode] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (code.trim().toUpperCase() !== TEACHER_SECRET) {
      toast.error("Incorrect secret code. Access denied.");
      setCode("");
      return;
    }
    if (!user) return;
    setSaving(true);
    try {
      // Try update (returning user), then insert (new user)
      const { error: upErr } = await supabase.database
        .from("user_roles")
        .update([{ role: "teacher" }])
        .eq("user_id", user.id);
      if (upErr) {
        await supabase.database
          .from("user_roles")
          .insert([{ user_id: user.id, role: "teacher" }]);
      }
      localStorage.removeItem("pending_teacher_verify");
      localStorage.removeItem("pending_role");
      localStorage.setItem("isVerifiedTeacher", "true");
      toast.success("Welcome, Teacher! Access granted.");
      window.location.reload();
    } catch {
      toast.error("Could not save role. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = async () => {
    localStorage.removeItem("pending_teacher_verify");
    localStorage.removeItem("pending_role");
    localStorage.removeItem("isVerifiedTeacher");
    // Assign student role instead
    if (user) {
      const { error: upErr } = await supabase.database
        .from("user_roles")
        .update([{ role: "student" }])
        .eq("user_id", user.id);
      if (upErr) {
        await supabase.database
          .from("user_roles")
          .insert([{ user_id: user.id, role: "student" }]);
      }
    }
    toast.info("Continuing as Student.");
    window.location.reload();
  };

  return (
    <div className="fixed inset-0 z-50 bg-background/90 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="glass-card rounded-3xl p-8 w-full max-w-sm space-y-6">
        <div className="flex flex-col items-center gap-3">
          <div className="w-14 h-14 rounded-2xl gradient-primary flex items-center justify-center shadow-lg">
            <ShieldCheck className="w-7 h-7 text-primary-foreground" />
          </div>
          <h2 className="text-xl font-bold text-foreground">Teacher Verification</h2>
          <p className="text-sm text-muted-foreground text-center">
            You selected <span className="font-bold text-foreground">Teacher</span> role.<br />
            Enter the secret code to verify your access.
          </p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <KeyRound className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="password"
              placeholder="Enter secret code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="w-full pl-11 pr-4 py-3 rounded-xl border border-input bg-background text-foreground text-sm placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-ring"
              required
              autoFocus
            />
          </div>
          <button type="submit" disabled={saving}
            className="w-full py-3.5 gradient-primary text-primary-foreground rounded-2xl font-bold text-sm disabled:opacity-50 flex items-center justify-center gap-2 shadow-lg">
            {saving
              ? <div className="w-5 h-5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
              : <><ShieldCheck className="w-4 h-4" /> Verify & Continue as Teacher</>}
          </button>
          <button type="button" onClick={handleCancel}
            className="w-full py-2.5 rounded-2xl border border-border text-sm text-muted-foreground hover:text-foreground hover:border-foreground/30 transition-all">
            Continue as Student instead
          </button>
        </form>
      </div>
    </div>
  );
};

/** Shown to OAuth users who have no role yet (and didn't select teacher) */
const RoleSetupModal = () => {
  const { user } = useAuth();
  const [saving, setSaving] = useState(false);

  const pick = async (role: "teacher" | "student") => {
    if (!user) return;
    // Teacher via this modal requires secret — redirect to teacher secret flow
    if (role === "teacher") {
      localStorage.setItem("pending_teacher_verify", "true");
      window.location.reload();
      return;
    }
    setSaving(true);
    try {
      const { error: upErr } = await supabase.database
        .from("user_roles")
        .update([{ role }])
        .eq("user_id", user.id);
      if (upErr) {
        const { error: insErr } = await supabase.database
          .from("user_roles")
          .insert([{ user_id: user.id, role }]);
        if (insErr) {
          toast.error("Could not save role. Please try again.");
          setSaving(false);
          return;
        }
      }
      toast.success(`Role set to ${role}!`);
      await new Promise(r => setTimeout(r, 300));
      window.location.reload();
    } catch {
      toast.error("Could not save role. Please try again.");
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="glass-card rounded-3xl p-8 w-full max-w-sm space-y-6">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-foreground mb-1">Welcome!</h2>
          <p className="text-sm text-muted-foreground">Please choose your role to continue.</p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <button onClick={() => pick("student")} disabled={saving}
            className="flex flex-col items-center gap-2 px-4 py-5 rounded-2xl border-2 border-border bg-card hover:border-primary/50 hover:bg-primary/5 transition-all text-foreground disabled:opacity-50">
            <Users className="w-7 h-7 text-primary" />
            <span className="font-bold text-sm">Student</span>
            <span className="text-[10px] text-muted-foreground text-center">View class timetables</span>
          </button>
          <button onClick={() => pick("teacher")} disabled={saving}
            className="flex flex-col items-center gap-2 px-4 py-5 rounded-2xl border-2 border-border bg-card hover:border-primary/50 hover:bg-primary/5 transition-all text-foreground disabled:opacity-50">
            <BookOpen className="w-7 h-7 text-primary" />
            <span className="font-bold text-sm">Teacher</span>
            <span className="text-[10px] text-muted-foreground text-center">Requires secret code</span>
          </button>
        </div>
        {saving && <div className="flex justify-center"><div className="w-5 h-5 border-2 border-primary/30 border-t-primary rounded-full animate-spin" /></div>}
      </div>
    </div>
  );
};

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, loading, role, roleLoading, hasPasskey, passkeyLoading, isAppLocked } = useAuth();
  const { isSupported } = usePasskey();

  const [showPasskeyPrompt, setShowPasskeyPrompt] = useState(() => {
    return sessionStorage.getItem("passkey_prompt_dismissed") !== "true";
  });

  const dismissPasskeyPrompt = () => {
    sessionStorage.setItem("passkey_prompt_dismissed", "true");
    setShowPasskeyPrompt(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  // Not logged in → show Auth page directly (no redirect)
  if (!user) return <Auth />;

  // OAuth teacher verification pending → show secret code modal
  if (user && localStorage.getItem("pending_teacher_verify") === "true") return <TeacherSecretModal />;

  // Still loading role — show spinner, don't flash role picker
  if (roleLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  // OAuth users with no role yet → show role picker overlay
  if (!role) return <RoleSetupModal />;

  // AppLockOverlay handles the lock screen — it renders on top when isAppLocked=true
  // No need for a separate PasskeyVerificationModal in this route

  // Show registration prompt only when:
  // 1. Passkey check is complete
  // 2. User has NO passkey
  // 3. WebAuthn is supported
  // 4. User hasn't dismissed it this session
  // 5. App is not currently locked (avoid showing prompt behind lock screen)
  const showPrompt = !passkeyLoading && !hasPasskey && isSupported && showPasskeyPrompt && !isAppLocked;

  return (
    <>
      <AppLockOverlay />
      <PasskeyPrompt />
      {showPrompt && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-full max-w-md px-4">
          <PasskeyRegistrationPrompt onDismiss={dismissPasskeyPrompt} />
        </div>
      )}
      {children}
    </>
  );
};

const AuthRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, loading } = useAuth();
  if (loading) return null;
  return user ? <Navigate to="/" replace /> : <>{children}</>;
};

const AppHome = () => {
  const [feature, setFeature] = useState<"dashboard" | "timetable" | "ai-assistant">("dashboard");

  if (feature === "timetable") return <Index onBack={() => setFeature("dashboard")} />;
  if (feature === "ai-assistant") return <AIStudyAssistant onBack={() => setFeature("dashboard")} />;
  return <Dashboard onSelect={setFeature} />;
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/auth" element={<AuthRoute><Auth /></AuthRoute>} />
            <Route path="/" element={<ProtectedRoute><AppHome /></ProtectedRoute>} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
