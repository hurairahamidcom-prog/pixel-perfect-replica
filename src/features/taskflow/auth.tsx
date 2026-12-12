import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  LockKeyhole,
  LogIn,
  Mail,
  UserPlus,
  UserRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "./auth-context";
import {
  validateAlphabetName,
  validateConfirmPassword,
  validateEmail,
  validatePassword,
} from "./validation";

type AuthMode = "sign-in" | "sign-up";
type AuthField = "displayName" | "email" | "password" | "confirmation";
type AuthFieldErrors = Partial<Record<AuthField, string | undefined>>;

export function AuthPage({ mode }: { mode: AuthMode }) {
  const isSignUp = mode === "sign-up";
  const { user, loading: authLoading, signIn, signUp } = useAuth();
  const navigate = useNavigate();
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<AuthFieldErrors>({});
  const [touched, setTouched] = useState<Partial<Record<AuthField, boolean>>>({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    if (!authLoading && user) {
      navigate({ to: "/" });
    }
  }, [authLoading, user, navigate]);

  useEffect(() => {
    setFieldErrors({});
    setTouched({});
    setServerError("");
    setSuccessMessage("");
  }, [mode]);

  function validateField(
    field: AuthField,
    values = { displayName, email, password, confirmation },
  ): string | undefined {
    switch (field) {
      case "displayName":
        return isSignUp ? validateAlphabetName(values.displayName, "Display name") : undefined;
      case "email":
        return validateEmail(values.email);
      case "password":
        return validatePassword(values.password, isSignUp ? 8 : 6);
      case "confirmation":
        return isSignUp
          ? validateConfirmPassword(values.password, values.confirmation)
          : undefined;
    }
  }

  function handleFieldBlur(field: AuthField) {
    setTouched((prev) => ({ ...prev, [field]: true }));
    setFieldErrors((prev) => ({ ...prev, [field]: validateField(field) }));
  }

  function handleFieldChange(field: AuthField, value: string) {
    const nextValues = {
      displayName,
      email,
      password,
      confirmation,
      [field]: value,
    };
    if (field === "displayName") setDisplayName(value);
    if (field === "email") setEmail(value);
    if (field === "password") setPassword(value);
    if (field === "confirmation") setConfirmation(value);

    // Immediately validate display name characters so non-alphabets flag right away
    if (field === "displayName" && value.trim().length > 0) {
      setFieldErrors((prev) => ({
        ...prev,
        displayName: validateAlphabetName(value, "Display name"),
      }));
    } else if (touched[field]) {
      setFieldErrors((prev) => ({
        ...prev,
        [field]: validateField(field, nextValues),
      }));
    }

    if (field === "password" && isSignUp && touched.confirmation) {
      setFieldErrors((prev) => ({
        ...prev,
        confirmation: validateConfirmPassword(value, nextValues.confirmation),
      }));
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setServerError("");
    setSuccessMessage("");

    const errors: AuthFieldErrors = {
      email: validateEmail(email),
      password: validatePassword(password, isSignUp ? 8 : 6),
      ...(isSignUp
        ? {
          displayName: validateAlphabetName(displayName, "Display name"),
          confirmation: validateConfirmPassword(password, confirmation),
        }
        : {}),
    };

    setTouched({
      displayName: true,
      email: true,
      password: true,
      confirmation: true,
    });
    setFieldErrors(errors);

    if (Object.values(errors).some(Boolean)) {
      return;
    }

    setLoading(true);
    try {
      if (isSignUp) {
        const { error: err, hasSession } = await signUp(email.trim(), password, displayName.trim());
        if (err) {
          setServerError(err);
        } else if (hasSession) {
          navigate({ to: "/" });
        } else {
          setSuccessMessage(
            "Account created! Check your email to confirm your address, or disable 'Confirm email' in Supabase Auth settings to go straight to your dashboard.",
          );
        }
      } else {
        const { error: err } = await signIn(email.trim(), password);
        if (err) {
          setServerError(err);
        } else {
          navigate({ to: "/" });
        }
      }
    } finally {
      setLoading(false);
    }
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
          <div className="flex items-center gap-2 mb-8">
            <Button asChild variant={!isSignUp ? "default" : "outline"} className="flex-1 gap-1.5">
              <Link to="/auth">
                <LogIn size={16} />
                Sign in
              </Link>
            </Button>
            <Button asChild variant={isSignUp ? "default" : "outline"} className="flex-1 gap-1.5">
              <Link to="/signup">
                <UserPlus size={16} />
                Sign up
              </Link>
            </Button>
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
                    placeholder="Alphabets only (e.g. Alex Morgan)"
                    aria-invalid={Boolean(fieldErrors.displayName)}
                    value={displayName}
                    onChange={(event) => handleFieldChange("displayName", event.target.value)}
                    onBlur={() => handleFieldBlur("displayName")}
                  />
                </div>
                {fieldErrors.displayName && (
                  <p className="auth-error mt-1" role="alert">
                    {fieldErrors.displayName}
                  </p>
                )}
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
                  aria-invalid={Boolean(fieldErrors.email)}
                  value={email}
                  onChange={(event) => handleFieldChange("email", event.target.value)}
                  onBlur={() => handleFieldBlur("email")}
                />
              </div>
              {fieldErrors.email && (
                <p className="auth-error mt-1" role="alert">
                  {fieldErrors.email}
                </p>
              )}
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
                  aria-invalid={Boolean(fieldErrors.password)}
                  value={password}
                  onChange={(event) => handleFieldChange("password", event.target.value)}
                  onBlur={() => handleFieldBlur("password")}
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
              {fieldErrors.password && (
                <p className="auth-error mt-1" role="alert">
                  {fieldErrors.password}
                </p>
              )}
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
                    aria-invalid={Boolean(fieldErrors.confirmation)}
                    value={confirmation}
                    onChange={(event) => handleFieldChange("confirmation", event.target.value)}
                    onBlur={() => handleFieldBlur("confirmation")}
                  />
                </div>
                {fieldErrors.confirmation && (
                  <p className="auth-error mt-1" role="alert">
                    {fieldErrors.confirmation}
                  </p>
                )}
              </div>
            )}
            {serverError && (
              <div
                className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2.5 text-xs text-destructive"
                role="alert"
              >
                {serverError}
              </div>
            )}
            {successMessage && (
              <div
                className="rounded-md border border-primary/40 bg-accent px-3 py-2.5 text-xs text-primary"
                role="status"
              >
                {successMessage}
              </div>
            )}
            <Button type="submit" className="auth-submit" disabled={loading}>
              {loading ? "Please wait…" : isSignUp ? "Create account" : "Sign in"}
              {!loading && <ArrowRight />}
            </Button>
          </form>
        </div>
      </section>
    </main>
  );
}
