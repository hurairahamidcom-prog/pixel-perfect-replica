import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";

type AuthState = {
  session: Session | null;
  user: User | null;
  loading: boolean;
  configured: boolean;
  authError: string | null;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (
    email: string,
    password: string,
    displayName: string,
  ) => Promise<{ error: string | null; hasSession: boolean }>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

function formatAuthError(err: { message?: string; name?: string } | null | undefined, fallback: string): string {
  const msg = err?.message?.trim() ?? "";
  if (
    !msg ||
    msg.toLowerCase().includes("failed to fetch") ||
    err?.name === "AuthRetryableFetchError"
  ) {
    return "Cannot connect to Supabase Auth server (network timeout or blocked). Please check your internet/DNS (try 1.1.1.1 or VPN) and confirm your Supabase project is active.";
  }
  return msg || fallback;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    let mounted = true;

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!mounted) return;
        if (error) {
          setAuthError(error.message);
        }
        setSession(data.session);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (!mounted) return;
        setAuthError(err instanceof Error ? err.message : "Failed to restore session");
        setLoading(false);
      });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      setAuthError(null);
      setLoading(false);
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  async function signIn(email: string, password: string) {
    if (!isSupabaseConfigured) {
      return { error: "Supabase is not configured. Check your .env.local keys." };
    }
    setAuthError(null);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        const message = formatAuthError(error, "Sign in failed. Please try again.");
        setAuthError(message);
        return { error: message };
      }
      if (!data.session) {
        const message =
          "Sign in did not return an active session. Please confirm your email address first.";
        setAuthError(message);
        return { error: message };
      }
      setSession(data.session);
      return { error: null };
    } catch (err: unknown) {
      const message = formatAuthError(
        err instanceof Error ? { message: err.message, name: err.name } : null,
        "Sign in failed. Please try again.",
      );
      setAuthError(message);
      return { error: message };
    }
  }

  async function signUp(email: string, password: string, displayName: string) {
    if (!isSupabaseConfigured) {
      return {
        error: "Supabase is not configured. Check your .env.local keys.",
        hasSession: false,
      };
    }
    setAuthError(null);
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { display_name: displayName.trim() } },
      });
      if (error) {
        const message = formatAuthError(error, "Sign up failed. Please try again.");
        setAuthError(message);
        return { error: message, hasSession: false };
      }
      if (!data.user) {
        const message = "Account could not be created. Please try again.";
        setAuthError(message);
        return { error: message, hasSession: false };
      }
      if (data.session) {
        setSession(data.session);
      }
      return { error: null, hasSession: Boolean(data.session) };
    } catch (err: unknown) {
      const message = formatAuthError(
        err instanceof Error ? { message: err.message, name: err.name } : null,
        "Sign up failed. Please try again.",
      );
      setAuthError(message);
      return { error: message, hasSession: false };
    }
  }

  async function signOut() {
    if (isSupabaseConfigured) {
      const { error } = await supabase.auth.signOut();
      if (error) {
        setAuthError(error.message);
      }
    }
    setSession(null);
  }

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        loading,
        configured: isSupabaseConfigured,
        authError,
        signIn,
        signUp,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("AuthProvider is missing");
  return value;
}
