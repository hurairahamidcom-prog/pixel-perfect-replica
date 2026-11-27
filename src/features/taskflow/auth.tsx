import { useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type AuthMode = "sign-in" | "sign-up";

export function AuthPage({ mode }: { mode: AuthMode }) {
  const isSignUp = mode === "sign-up";
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(false);
    if (isSignUp && !displayName.trim()) {
      setError("Enter your display name.");
      return;
    }
    if (!email.trim() || !email.includes("@")) {
      setError("Enter a valid email address.");
      return;
    }
    if (password.length < 8) {
      setError("Your password must contain at least 8 characters.");
      return;
    }
    if (isSignUp && password !== confirmation) {
      setError("The passwords do not match.");
      return;
    }
    setError("");
    setSubmitted(true);
  }

  return (
    <main className="auth-shell">
      <section className="auth-story" aria-label="TaskFlow introduction">
        <Link to="/" className="auth-brand" aria-label="TaskFlow home">
          <span className="brand-mark">
            <Check size={23} strokeWidth={3} />
          </span>
          <span>
            TaskFlow<span className="text-primary">.</span>
          </span>
        </Link>
        <div className="auth-story-content">
          <p className="eyebrow">Your work, thoughtfully organized</p>
          <h1>Make room for meaningful work.</h1>
          <p className="auth-story-copy">
            Bring tasks, plans and daily progress together in one calm, focused workspace.
          </p>
          <div className="auth-preview" aria-hidden="true">
            <div className="auth-preview-heading">
              <div>
                <span>Today’s plan</span>
                <strong>3 priorities</strong>
              </div>
              <span className="auth-preview-date">FRI 27</span>
            </div>
            <div className="auth-preview-task is-done">
              <CheckCircle2 />
              <span>Review weekly priorities</span>
              <small>09:00</small>
            </div>
            <div className="auth-preview-task">
              <span className="auth-preview-check" />
              <span>Finalize project proposal</span>
              <small>11:30</small>
            </div>
            <div className="auth-preview-task">
              <span className="auth-preview-check" />
              <span>Plan next week</span>
              <small>15:00</small>
            </div>
            <div className="auth-preview-progress">
              <span>Daily progress</span>
              <strong>1 of 3 complete</strong>
              <div>
                <span />
              </div>
            </div>
          </div>
        </div>
        <p className="auth-story-footer">A little progress, every day.</p>
      </section>

      <section className="auth-form-side">
        <div className="auth-mobile-heading">
          <Link to="/" className="auth-brand" aria-label="TaskFlow home">
            <span className="brand-mark">
              <Check size={23} strokeWidth={3} />
            </span>
            <span>
              TaskFlow<span className="text-primary">.</span>
            </span>
          </Link>
        </div>
        <div className="auth-card">
          <div className="auth-switch">
            {isSignUp ? "Already have an account?" : "New to TaskFlow?"}{" "}
            <Link to={isSignUp ? "/auth" : "/signup"}>
              {isSignUp ? "Sign in" : "Create account"}
            </Link>
          </div>
          <div className="auth-heading">
            <p className="eyebrow">{isSignUp ? "Start your workspace" : "Welcome back"}</p>
            <h2>{isSignUp ? "Create your account" : "Sign in to TaskFlow"}</h2>
            <p>
              {isSignUp
                ? "A clearer, more focused day starts here."
                : "Enter your details to continue to your workspace."}
            </p>
          </div>

          <div className="auth-setup" role="status">
            <ShieldCheck />
            <p>
              <strong>Supabase connection required</strong>
              Connect your external Supabase project to enable {isSignUp ? "account creation" : "sign in"}.
            </p>
          </div>

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            {isSignUp && (
              <div className="auth-field">
                <Label htmlFor="sign-up-name">Display name</Label>
                <div className="auth-input">
                  <UserRound />
                  <Input
                    id="sign-up-name"
                    type="text"
                    autoComplete="name"
                    placeholder="How should we call you?"
                    value={displayName}
                    onChange={(event) => setDisplayName(event.target.value)}
                  />
                </div>
              </div>
            )}
            <div className="auth-field">
              <Label htmlFor={`${mode}-email`}>Email address</Label>
              <div className="auth-input">
                <Mail />
                <Input
                  id={`${mode}-email`}
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
              </div>
            </div>
            <div className="auth-field">
              <Label htmlFor={`${mode}-password`}>Password</Label>
              <div className="auth-input">
                <LockKeyhole />
                <Input
                  id={`${mode}-password`}
                  type={showPassword ? "text" : "password"}
                  autoComplete={isSignUp ? "new-password" : "current-password"}
                  placeholder={isSignUp ? "At least 8 characters" : "Enter your password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="auth-password-toggle"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword((visible) => !visible)}
                >
                  {showPassword ? <EyeOff /> : <Eye />}
                </Button>
              </div>
            </div>
            {isSignUp && (
              <div className="auth-field">
                <Label htmlFor="sign-up-confirmation">Confirm password</Label>
                <div className="auth-input">
                  <LockKeyhole />
                  <Input
                    id="sign-up-confirmation"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Enter your password again"
                    value={confirmation}
                    onChange={(event) => setConfirmation(event.target.value)}
                  />
                </div>
              </div>
            )}
            {error && (
              <p className="auth-error" role="alert">
                {error}
              </p>
            )}
            {submitted && (
              <p className="auth-notice" role="status">
                Your details passed validation, but nothing was sent. Connect Supabase first.
              </p>
            )}
            <Button type="submit" className="auth-submit">
              {isSignUp ? "Create account" : "Sign in"}
              <ArrowRight />
            </Button>
          </form>
          <p className="auth-local-note">
            Your current tasks remain saved in this browser and have not been uploaded.
          </p>
        </div>
      </section>
    </main>
  );
}
