import { useState, type FormEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Boxes } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { InventoryMark } from "@/components/InventoryMark";
import { useAuth } from "@/context/AuthContext";
import { ApiError } from "@/lib/api";

export default function AuthPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { login, signup } = useAuth();

  const [mode, setMode] = useState<"login" | "signup">(
    location.pathname === "/signup" ? "signup" : "login"
  );
  const isSignup = mode === "signup";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const switchMode = (next: "login" | "signup") => {
    if (loading) return;
    setMode(next);
    setError("");
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");

    if (isSignup) {
      if (password.length < 8) {
        setError("Password must be at least 8 characters.");
        return;
      }
      if (password !== confirmPassword) {
        setError("Passwords don't match.");
        return;
      }
    }

    setLoading(true);
    try {
      if (isSignup) {
        await signup(email, password);
      } else {
        await login(email, password);
      }
      navigate("/dashboard");
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : `Couldn't ${isSignup ? "create account" : "log in"}. Try again.`
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col md:flex-row bg-app-gradient">
      {/* Branded panel */}
      <div className="relative md:w-[42%] w-full h-40 sm:h-56 md:h-auto bg-base-950 overflow-hidden shrink-0">
        <div className="absolute inset-0 opacity-70 md:opacity-100">
          <InventoryMark mode={mode} />
        </div>
        <div className="relative z-10 h-full w-full flex flex-col justify-between p-6 sm:p-10 md:p-12">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-brand-indigo to-brand-violet flex items-center justify-center shadow-glow">
              <Boxes className="h-4.5 w-4.5 text-white" />
            </div>
            <span className="font-bold text-lg text-white tracking-tight">Inventory</span>
          </div>
          <div className="hidden md:block">
            <p className="font-bold text-3xl lg:text-4xl text-white leading-tight max-w-xs">
              Stock, sorted.
            </p>
            <p className="mt-4 text-sm text-white/55 max-w-xs">
              Track every item, every dispatch, every category — all in one colorful place.
            </p>
          </div>
        </div>
      </div>

      {/* Form panel */}
      <div className="flex-1 flex items-center justify-center px-5 sm:px-8 py-10 md:py-12">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: "easeOut" }}
          className="w-full max-w-md"
        >
          <div className="glass-card p-6 sm:p-9">
            {/* Tabs */}
            <div className="relative grid grid-cols-2 bg-white/[0.04] rounded-xl p-1 mb-7">
              <span
                className={`absolute top-1 bottom-1 w-[calc(50%-4px)] rounded-lg bg-gradient-to-r shadow-glow transition-transform duration-300 ease-out ${
                  isSignup
                    ? "translate-x-[calc(100%+8px)] from-brand-indigo to-brand-violet"
                    : "translate-x-0 from-brand-blue to-brand-indigo"
                }`}
                aria-hidden="true"
              />
              <button
                type="button"
                onClick={() => switchMode("login")}
                className={`relative z-10 py-2.5 text-sm font-semibold rounded-lg transition-colors ${
                  !isSignup ? "text-white" : "text-white/50"
                }`}
              >
                Log in
              </button>
              <button
                type="button"
                onClick={() => switchMode("signup")}
                className={`relative z-10 py-2.5 text-sm font-semibold rounded-lg transition-colors ${
                  isSignup ? "text-white" : "text-white/50"
                }`}
              >
                Sign up
              </button>
            </div>

            <h1 className="text-2xl font-bold text-white mb-1">
              {isSignup ? "Create your account" : "Welcome back"}
            </h1>
            <p className="text-sm text-white/50 mb-7">
              {isSignup ? "Takes less than a minute." : "Log in to manage your inventory."}
            </p>

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div>
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="you@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  required
                  autoComplete={isSignup ? "new-password" : "current-password"}
                  placeholder={isSignup ? "At least 8 characters" : "••••••••"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              {isSignup && (
                <div>
                  <Label htmlFor="confirmPassword">Confirm password</Label>
                  <Input
                    id="confirmPassword"
                    type="password"
                    required
                    autoComplete="new-password"
                    placeholder="Re-enter your password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                </div>
              )}

              {error && (
                <div role="alert" className="text-sm text-red-300 bg-red-500/10 border border-red-500/20 rounded-lg px-3.5 py-2.5">
                  {error}
                </div>
              )}

              <Button type="submit" disabled={loading} className="w-full">
                {loading && <Spinner className="h-4 w-4" />}
                {loading ? (isSignup ? "Creating account…" : "Logging in…") : isSignup ? "Create account" : "Log in"}
              </Button>
            </form>

            <p className="mt-6 text-center text-sm text-white/50">
              {isSignup ? "Already have an account?" : "New here?"}{" "}
              <button
                type="button"
                onClick={() => switchMode(isSignup ? "login" : "signup")}
                className="font-semibold text-white hover:underline"
              >
                {isSignup ? "Log in" : "Sign up"}
              </button>
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
