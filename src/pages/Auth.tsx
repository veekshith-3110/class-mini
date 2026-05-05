import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { GraduationCap, Mail, Lock, User, ArrowRight, Sparkles, BookOpen, Users, KeyRound, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import GlitchText from "@/components/GlitchText";
import GridDistortion from "@/components/GridDistortion";
import TextPressure from "@/components/TextPressure";

type SignupRole = "teacher" | "student";
type AuthView = "login" | "signup" | "forgot" | "reset-code" | "reset-password" | "teacher-secret";

const TEACHER_SECRET = "REVAMINI";
const TEACHER_EMAIL_SUFFIX = ".insforge";

// Strip .insforge suffix to get the real email for auth
const getRealEmail = (raw: string) =>
  raw.trim().toLowerCase().endsWith(TEACHER_EMAIL_SUFFIX)
    ? raw.trim().slice(0, -TEACHER_EMAIL_SUFFIX.length)
    : raw.trim();

const isTeacherEmail = (raw: string) =>
  raw.trim().toLowerCase().endsWith(TEACHER_EMAIL_SUFFIX);

const Auth = () => {
  const [view, setView] = useState<AuthView>("login");
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [resetCode, setResetCode] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [fullName, setFullName] = useState("");
  const [signupRole, setSignupRole] = useState<SignupRole>("student");
  const [teacherSecretInput, setTeacherSecretInput] = useState("");
  const [pendingUserId, setPendingUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const assignRole = async (userId: string, role: SignupRole) => {
    // Try to update first (returning user already has a row)
    const { error: updateError } = await supabase.database
      .from("user_roles")
      .update([{ role }])
      .eq("user_id", userId);
    // If no row existed yet, insert a new one
    if (updateError) {
      await supabase.database
        .from("user_roles")
        .insert([{ user_id: userId, role }]);
    }
  };

  const goToDashboard = () => {
    window.location.replace("/");
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    // Teacher must use .insforge email
    if (signupRole === "teacher" && !isTeacherEmail(email)) {
      toast.error("You are not authorized to sign in as a Teacher.");
      setLoading(false);
      return;
    }
    // Student cannot use .insforge email
    if (signupRole === "student" && isTeacherEmail(email)) {
      toast.error("Invalid email format.");
      setLoading(false);
      return;
    }

    const realEmail = getRealEmail(email);

    try {
      if (isLogin) {
        const { data: signInData, error } = await (supabase.auth as any).signInWithPassword({
          email: realEmail,
          password,
        });
        if (error) throw error;

        const uid = signInData?.user?.id ?? signInData?.session?.user?.id;

        if (isTeacherEmail(email)) {
          // Show secret code prompt — store uid for after verification
          setPendingUserId(uid ?? null);
          setLoading(false);
          setView("teacher-secret");
          return;
        }

        // Student — assign role then go
        if (uid) await assignRole(uid, "student");
        toast.success("Welcome back!");
        goToDashboard();
      } else {
        // Signup
        const { data, error } = await (supabase.auth as any).signUp({
          email: realEmail,
          password,
          name: fullName,
        });
        if (error) throw error;

        const uid = data?.user?.id;
        if (uid) {
          if (signupRole === "teacher") {
            // Assign teacher role first, then ask for secret
            await assignRole(uid, "teacher");
            setPendingUserId(uid);
            setLoading(false);
            setView("teacher-secret");
            return;
          }
          await assignRole(uid, "student");
          toast.success("Account created! Welcome.");
          goToDashboard();
        } else {
          toast.success("Account created! You can now sign in.");
          setIsLogin(true);
          setView("login");
        }
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "An error occurred";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const handleTeacherSecretSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (teacherSecretInput.trim().toUpperCase() !== TEACHER_SECRET) {
      toast.error("Incorrect secret code. Access denied.");
      setTeacherSecretInput("");
      return;
    }
    setLoading(true);
    try {
      // Role already assigned before showing this screen — mark as verified teacher
      localStorage.setItem("isVerifiedTeacher", "true");
      toast.success("Welcome, Teacher!");
      goToDashboard();
    } catch {
      toast.error("Something went wrong.");
      setLoading(false);
    }
  };

  const handleTeacherSecretDeny = async () => {
    // Sign out completely
    await supabase.auth.signOut();
    setView("login");
    setSignupRole("student");
    setTeacherSecretInput("");
    setPendingUserId(null);
    toast.info("Signed out.");
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const realEmail = getRealEmail(email);
      const { error } = await (supabase.auth as any).sendResetPasswordEmail({ email: realEmail });
      if (error) throw error;
      toast.success("Reset code sent! Check your email.");
      setView("reset-code");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to send reset email");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyResetCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const realEmail = getRealEmail(email);
      const { data, error } = await (supabase.auth as any).exchangeResetPasswordToken({
        email: realEmail,
        code: resetCode,
      });
      if (error) throw error;
      setResetToken(data.token);
      setView("reset-password");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Invalid or expired code");
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) { toast.error("Passwords don't match"); return; }
    setLoading(true);
    try {
      const { error } = await (supabase.auth as any).resetPassword({ newPassword, otp: resetToken });
      if (error) throw error;
      toast.success("Password reset! You can now sign in.");
      setView("login");
      setIsLogin(true);
      setEmail(""); setNewPassword(""); setConfirmPassword(""); setResetCode(""); setResetToken("");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to reset password");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    localStorage.setItem("pending_role", signupRole);
    if (signupRole === "teacher") localStorage.setItem("pending_teacher_verify", "true");
    else localStorage.removeItem("pending_teacher_verify");
    setLoading(true);
    try {
      const { error } = await (supabase.auth as any).signInWithOAuth({
        provider: "google",
        redirectTo: window.location.origin,
        queryParams: { prompt: "select_account" },
      });
      if (error) throw error;
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Google sign-in failed");
      localStorage.removeItem("pending_role");
      localStorage.removeItem("pending_teacher_verify");
      setLoading(false);
    }
  };

  const handleGithubLogin = async () => {
    localStorage.setItem("pending_role", signupRole);
    if (signupRole === "teacher") localStorage.setItem("pending_teacher_verify", "true");
    else localStorage.removeItem("pending_teacher_verify");
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "github",
        redirectTo: window.location.origin,
      });
      if (error) throw error;
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "GitHub sign-in failed");
      localStorage.removeItem("pending_role");
      localStorage.removeItem("pending_teacher_verify");
      setLoading(false);
    }
  };

  const ic = "w-full pl-11 pr-4 py-3 rounded-xl border border-input bg-background text-foreground text-sm placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-ring";
  const bp = "w-full py-3.5 gradient-primary text-primary-foreground rounded-2xl font-bold text-sm hover-lift disabled:opacity-50 flex items-center justify-center gap-2 shadow-lg";
  const sp = <div className="w-5 h-5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />;

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden"
      style={{ background: "hsl(var(--background))" }}>
      <div className="fixed inset-0 pointer-events-none" style={{ zIndex: 0 }}>
        <GridDistortion imageSrc="https://images.unsplash.com/photo-1519681393784-d120267933ba?w=1920&q=80&auto=format&fit=crop"
          grid={12} mouse={0.12} strength={0.12} relaxation={0.92} />
        <div className="absolute inset-0" style={{ background: "hsl(var(--background) / 0.82)" }} />
      </div>

      <div className="w-full max-w-md relative z-10">
        <div style={{ position: 'relative', height: '80px', marginBottom: '8px' }}>
          <TextPressure text="Academic Suite" flex alpha={false} stroke={false} width weight italic
            textColor="hsl(268 70% 80%)" minFontSize={20} />
        </div>

        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl gradient-primary shadow-lg mb-4">
            <GraduationCap className="w-8 h-8 text-primary-foreground" />
          </div>
          <h1 className="text-3xl font-bold text-foreground">
            <GlitchText speed={1.5} enableShadows enableOnHover className="text-3xl font-bold">Academic Suite</GlitchText>
          </h1>
          <p className="text-muted-foreground mt-2 text-sm">
            {view === "teacher-secret" ? "Verify your teacher access" :
             view === "forgot" ? "Enter your email to receive a reset code" :
             view === "reset-code" ? "Enter the 6-digit code from your email" :
             view === "reset-password" ? "Choose a new password" :
             isLogin ? "Sign in to your account" : "Create your account to get started"}
          </p>
        </div>

        <div className="glass-card rounded-3xl p-8">

          {/* Teacher Secret */}
          {view === "teacher-secret" && (
            <form onSubmit={handleTeacherSecretSubmit} className="space-y-5">
              <div className="flex flex-col items-center gap-3 mb-2">
                <div className="w-14 h-14 rounded-2xl gradient-primary flex items-center justify-center shadow-lg">
                  <ShieldCheck className="w-7 h-7 text-primary-foreground" />
                </div>
                <p className="text-sm text-muted-foreground text-center">
                  Enter the secret code to verify your <span className="font-bold text-foreground">Teacher</span> access.
                </p>
              </div>
              <div className="relative">
                <KeyRound className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input type="password" placeholder="Enter secret code" value={teacherSecretInput}
                  onChange={(e) => setTeacherSecretInput(e.target.value)} className={ic} required autoFocus />
              </div>
              <button type="submit" disabled={loading} className={bp}>
                {loading ? sp : <><ShieldCheck className="w-4 h-4" /> Verify & Enter as Teacher</>}
              </button>
              <button type="button" onClick={handleTeacherSecretDeny}
                className="w-full py-2.5 rounded-2xl border border-border text-sm text-muted-foreground hover:text-foreground transition-all">
                Cancel — Sign out
              </button>
            </form>
          )}

          {/* Forgot Password */}
          {view === "forgot" && (
            <form onSubmit={handleForgotPassword} className="space-y-4">
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input type="email" placeholder="Email address" value={email}
                  onChange={(e) => setEmail(e.target.value)} className={ic} required />
              </div>
              <button type="submit" disabled={loading} className={bp}>
                {loading ? sp : <><Mail className="w-4 h-4" /> Send Reset Code</>}
              </button>
              <p className="text-center text-sm text-muted-foreground mt-4">
                <button type="button" onClick={() => setView("login")} className="text-primary font-semibold hover:underline">Back to Sign In</button>
              </p>
            </form>
          )}

          {/* Reset Code */}
          {view === "reset-code" && (
            <form onSubmit={handleVerifyResetCode} className="space-y-4">
              <p className="text-sm text-muted-foreground text-center">We sent a code to <span className="font-semibold text-foreground">{getRealEmail(email)}</span></p>
              <div className="relative">
                <KeyRound className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input type="text" placeholder="6-digit code" value={resetCode}
                  onChange={(e) => setResetCode(e.target.value)}
                  className={`${ic} tracking-widest text-center`} maxLength={6} required />
              </div>
              <button type="submit" disabled={loading} className={bp}>
                {loading ? sp : <><ArrowRight className="w-4 h-4" /> Verify Code</>}
              </button>
              <p className="text-center text-sm text-muted-foreground">
                <button type="button" onClick={() => setView("forgot")} className="text-primary font-semibold hover:underline">Resend code</button>
              </p>
            </form>
          )}

          {/* Reset Password */}
          {view === "reset-password" && (
            <form onSubmit={handleResetPassword} className="space-y-4">
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input type="password" placeholder="New password" value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)} className={ic} required minLength={6} />
              </div>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input type="password" placeholder="Confirm new password" value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)} className={ic} required minLength={6} />
              </div>
              <button type="submit" disabled={loading} className={bp}>
                {loading ? sp : <><KeyRound className="w-4 h-4" /> Reset Password</>}
              </button>
            </form>
          )}

          {/* Login / Signup */}
          {(view === "login" || view === "signup") && (<>
            <div className="space-y-2 mb-6">
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground text-center">
                {isLogin ? "Sign in as…" : "I am a…"}
              </p>
              <div className="grid grid-cols-2 gap-3">
                <button type="button" onClick={() => setSignupRole("student")}
                  className={`flex flex-col items-center gap-2 px-4 py-4 rounded-2xl border-2 transition-all font-semibold text-sm
                    ${signupRole === "student" ? "border-primary bg-primary/10 text-primary shadow-sm" : "border-border bg-card text-foreground hover:border-primary/40"}`}>
                  <Users className="w-6 h-6" />
                  <span>Student</span>
                  <span className="text-[10px] font-normal text-muted-foreground leading-tight text-center">View class timetables</span>
                </button>
                <button type="button" onClick={() => setSignupRole("teacher")}
                  className={`flex flex-col items-center gap-2 px-4 py-4 rounded-2xl border-2 transition-all font-semibold text-sm
                    ${signupRole === "teacher" ? "border-primary bg-primary/10 text-primary shadow-sm" : "border-border bg-card text-foreground hover:border-primary/40"}`}>
                  <BookOpen className="w-6 h-6" />
                  <span>Teacher</span>
                  <span className="text-[10px] font-normal text-muted-foreground leading-tight text-center">Full access + teacher view</span>
                </button>
              </div>
            </div>

            <button onClick={handleGoogleLogin} disabled={loading}
              className="w-full flex items-center justify-center gap-3 px-6 py-3.5 rounded-2xl border-2 border-border bg-card hover:bg-secondary/60 transition-all font-semibold text-sm text-foreground disabled:opacity-50 mb-4">
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
              Continue with Google as {signupRole === "student" ? "Student" : "Teacher"}
            </button>

            <button onClick={handleGithubLogin} disabled={loading}
              className="w-full flex items-center justify-center gap-3 px-6 py-3.5 rounded-2xl border-2 border-border bg-card hover:bg-secondary/60 transition-all font-semibold text-sm text-foreground disabled:opacity-50 mb-6">
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
              </svg>
              Continue with GitHub as {signupRole === "student" ? "Student" : "Teacher"}
            </button>

            <div className="flex items-center gap-4 mb-6">
              <div className="flex-1 h-px bg-border" />
              <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider">or email</span>
              <div className="flex-1 h-px bg-border" />
            </div>

            <form onSubmit={handleEmailAuth} className="space-y-4">
              {!isLogin && (
                <div className="relative">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <input type="text" placeholder="Full Name" value={fullName}
                    onChange={(e) => setFullName(e.target.value)} className={ic} required />
                </div>
              )}
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input type="text" placeholder="Email address" value={email}
                  onChange={(e) => setEmail(e.target.value)} className={ic} required />
              </div>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input type="password" placeholder="Password" value={password}
                  onChange={(e) => setPassword(e.target.value)} className={ic} required minLength={6} />
              </div>
              <button type="submit" disabled={loading} className={bp}>
                {loading ? sp : <>{isLogin ? "Sign In" : "Create Account"}<ArrowRight className="w-4 h-4" /></>}
              </button>
            </form>

            {isLogin && (
              <p className="text-center text-sm text-muted-foreground mt-3">
                <button type="button" onClick={() => setView("forgot")} className="text-primary font-semibold hover:underline">
                  Forgot password?
                </button>
              </p>
            )}

            <p className="text-center text-sm text-muted-foreground mt-6">
              {isLogin ? "Don't have an account?" : "Already have an account?"}{" "}
              <button onClick={() => { setIsLogin(!isLogin); setView(isLogin ? "signup" : "login"); }}
                className="text-primary font-semibold hover:underline">
                {isLogin ? "Sign Up" : "Sign In"}
              </button>
            </p>
          </>)}
        </div>

        <p className="text-center text-xs text-muted-foreground mt-6 flex items-center justify-center gap-1">
          <Sparkles className="w-3 h-3" /> Timetable Manager + AI Study Assistant
        </p>
      </div>
    </div>
  );
};

export default Auth;
