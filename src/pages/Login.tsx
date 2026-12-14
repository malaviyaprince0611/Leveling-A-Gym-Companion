import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { Mail, Lock, Eye, EyeOff, Zap } from "lucide-react";

const Login = () => {
  const [isSignup, setIsSignup] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);
  const auth = useAuth();
  const navigate = useNavigate();

  // Trigger entrance animation
  useEffect(() => {
    const timer = window.setTimeout(() => setLoaded(true), 50);
    return () => window.clearTimeout(timer);
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    
    if (!email.includes("@")) {
      setError("Enter a valid email");
      return;
    }
    if (password.length < 4) {
      setError("Password must be at least 4 characters");
      return;
    }

    const success = isSignup ? auth.signup(email, password) : auth.login(email, password);
    if (success) {
      navigate(auth.hasCompletedOnboarding ? "/" : "/onboarding");
    } else {
      setError("Something went wrong");
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6"
      style={{ background: "linear-gradient(180deg, hsl(230 40% 8%) 0%, hsl(230 15% 8%) 50%, hsl(250 20% 10%) 100%)" }}>
      
      <div className={`w-full max-w-sm space-y-8 transition-all duration-700 ${loaded ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"}`}>
        {/* Logo */}
        <div className="flex flex-col items-center gap-3">
          <div className="p-3 rounded-2xl bg-primary/15 glow-primary">
            <Zap size={32} className="text-primary" />
          </div>
          <div className="text-center">
            <p className="text-sm text-muted-foreground">Local demo mode</p>
            <h1 className="text-3xl font-semibold mt-1">{isSignup ? "Create Demo Profile" : "Open Demo"}</h1>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Email */}
          <div className="relative">
            <Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="Email address"
              className="w-full bg-card rounded-[20px] pl-11 pr-4 py-3.5 text-sm placeholder:text-muted-foreground outline-none border border-border focus:border-primary focus:shadow-[0_0_20px_hsl(145_70%_50%/0.15)] transition-all"
            />
          </div>

          {/* Password */}
          <div className="relative">
            <Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type={showPass ? "text" : "password"}
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Password"
              className="w-full bg-card rounded-[20px] pl-11 pr-11 py-3.5 text-sm placeholder:text-muted-foreground outline-none border border-border focus:border-primary focus:shadow-[0_0_20px_hsl(145_70%_50%/0.15)] transition-all"
            />
            <button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground">
              {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>

          {error && <p className="text-xs text-destructive text-center">{error}</p>}

          {/* Submit */}
          <button type="submit"
            className="w-full py-3.5 rounded-[20px] bg-primary text-primary-foreground font-semibold text-sm glow-primary transition-all active:scale-[0.97] hover:opacity-90">
            {isSignup ? "Continue to onboarding" : "Continue to app"}
          </button>
        </form>

        <p className="text-center text-xs leading-relaxed text-muted-foreground">
          This is a local prototype. Email and password are not verified or stored; any valid email and a 4+ character password opens the app. App data stays on this device and is not protected by an account.
        </p>

        {/* Toggle */}
        <p className="text-center text-sm text-muted-foreground">
          {isSignup ? "Already have an account?" : "Don't have an account?"}{" "}
          <button onClick={() => { setIsSignup(!isSignup); setError(""); }} className="text-primary font-medium">
            {isSignup ? "Sign In" : "Create Account"}
          </button>
        </p>
      </div>
    </div>
  );
};

export default Login;
