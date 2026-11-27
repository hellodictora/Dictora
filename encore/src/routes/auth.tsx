import { createFileRoute, Link, redirect, useNavigate, useRouter } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { authenticateEncore, demoEnabled, enterEncoreDemo } from "@/lib/app/hardening.functions";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Brand } from "@/components/app/brand";
import { appHead } from "@/lib/app/schemas";
import { LegalFooter } from "@/components/app/legal-footer";
import { Music, CalendarDays, Mail, ArrowLeft } from "lucide-react";
import { safeReturnTo } from "@/lib/app/phase-three";
import { supabasePublicConfigured } from "@/lib/app/sample-catalog";
import {
  readReturnDestination,
  clearReturnDestination,
  saveReturnDestination,
} from "@/lib/app/browser-storage";
export const Route = createFileRoute("/auth")({
  staticData: { sitemap: false },
  validateSearch: (search: Record<string, unknown>) => ({
    returnTo: typeof search["returnTo"] === "string" ? safeReturnTo(search["returnTo"]) : undefined,
    demo: search["demo"] === "1" || search["demo"] === 1 || search["demo"] === true ? 1 : undefined,
  }),
  beforeLoad: ({ search }) => {
    if (!supabasePublicConfigured()) {
      throw redirect({ href: search.returnTo || "/app" });
    }
  },
  head: () => ({
    ...appHead("Welcome", "Sign in or create your Encore account to book New Orleans artists."),
    meta: [
      ...appHead("Welcome", "Sign in or create your Encore account to book New Orleans artists.")
        .meta,
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Auth,
});
function Auth() {
  const authenticate = useServerFn(authenticateEncore);
  const enterDemo = useServerFn(enterEncoreDemo);
  const checkDemo = useServerFn(demoEnabled);
  const navigate = useNavigate();
  const router = useRouter();
  const { returnTo, demo } = Route.useSearch();
  const finish = useCallback(async () => {
    const destination = safeReturnTo(returnTo || readReturnDestination());
    clearReturnDestination();
    await navigate({ to: destination });
  }, [navigate, returnTo]);
  const [legalAcknowledged, setLegal] = useState(false);
  const [privacyAcknowledged, setPrivacy] = useState(false);
  const [artistAcknowledged, setArtist] = useState(false);
  const [mode, setMode] = useState<"signin" | "signup" | "magic" | "forgot">("signin");
  const [accountType, setAccountType] = useState<"client" | "artist">("client");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [demoReady, setDemoReady] = useState(false);
  const demoStarted = useRef(false);
  const runDemo = useCallback(async () => {
    setBusy(true);
    setError("");
    try {
      const result = await enterDemo();
      if (!result.session) throw new Error("no session");
      const applied = await supabase.auth.setSession(result.session);
      if (applied.error) throw applied.error;
      await router.invalidate();
      await finish();
    } catch {
      setError("Demo preview is unavailable right now. Please sign in.");
      setBusy(false);
    }
  }, [enterDemo, finish, router]);
  useEffect(() => {
    void checkDemo().then(({ enabled }) => setDemoReady(enabled));
  }, [checkDemo]);
  useEffect(() => {
    if (demo === 1 && demoReady && !demoStarted.current) {
      demoStarted.current = true;
      void runDemo();
    }
  }, [demo, demoReady, runDemo]);
  useEffect(() => {
    void supabase.auth.getUser().then(({ data }) => {
      if (data.user) void finish();
    });
  }, [finish]);
  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await authenticate({
        data: {
          mode,
          email,
          password,
          displayName,
          accountType,
          legalAcknowledged,
          privacyAcknowledged,
          artistAcknowledged,
          origin: window.location.origin,
        },
      });
      if (result.session) {
        const r = await supabase.auth.setSession(result.session);
        if (r.error) throw r.error;
        await router.invalidate();
        await finish();
      } else
        setNotice(
          mode === "signup"
            ? "Check your email to confirm your Encore account. Then return here to sign in."
            : mode === "forgot"
              ? "Check your email for a password reset link."
              : "If you have an Encore account, a sign-in link is on its way to your email.",
        );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "We couldn’t complete your request. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  function change(value: typeof mode) {
    setMode(value);
    setError("");
    setNotice("");
  }
  async function social(provider: "google" | "lovable" | "apple") {
    setBusy(true);
    setError("");
    saveReturnDestination(returnTo || "/app");
    try {
      const result = await lovable.auth.signInWithOAuth(provider, {
        redirect_uri: `${window.location.origin}/auth?returnTo=${encodeURIComponent(returnTo || "/app")}`,
      });
      if (result.error) throw result.error;
      const { data } = await supabase.auth.getUser();
      if (data.user) await finish();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign-in is unavailable. Please try email.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="encore-theme encore-app min-h-dvh bg-background text-foreground">
      <header className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5">
        <Link to="/" aria-label="Encore home">
          <Brand />
        </Link>
        <Button asChild variant="ghost">
          <Link to="/designs">
            <ArrowLeft />
            Canvas
          </Link>
        </Button>
      </header>
      <main className="mx-auto grid max-w-7xl gap-12 px-5 pb-16 pt-8 lg:grid-cols-[1fr_1fr] lg:pt-12">
        <section className="hidden lg:block">
          <img
            src="/encore/assets/photos/tasha.jpg"
            alt="Tasha Monroe, New Orleans jazz vocalist"
            className="aspect-[4/3] w-full rounded-md object-cover"
          />
          <p className="mt-5 text-sm text-muted-foreground">Tasha Monroe · Seventh Ward</p>
          <h1 className="mt-4 font-serif text-4xl leading-tight">
            The talent that they will ask for again.
          </h1>
        </section>
        <section className="mx-auto w-full max-w-md">
          <p className="mb-3 text-sm text-muted-foreground">NEW ORLEANS · ENCORE</p>
          <h1 className="font-serif text-4xl">
            {mode === "signup"
              ? "Make it an Encore."
              : mode === "magic"
                ? "A link, and you’re in."
                : mode === "forgot"
                  ? "Reset your password."
                  : "Welcome back."}
          </h1>
          <p className="mb-8 mt-3 text-muted-foreground">
            {mode === "signup"
              ? "Your next unforgettable event starts here."
              : mode === "signin"
                ? "Good nights deserve an encore."
                : "Enter the email you use for Encore."}
          </p>
          {demoReady && (
            <div className="mb-6 rounded-md border border-border bg-accent/40 p-4">
              <p className="text-sm font-medium">Just looking around?</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Open Encore with a demo account — no sign-in, no password.
              </p>
              <Button
                type="button"
                variant="secondary"
                className="mt-3 h-11 w-full"
                onClick={() => void runDemo()}
                disabled={busy}
              >
                Preview Encore
              </Button>
            </div>
          )}
          {(mode === "signin" || mode === "signup") && (
            <div className="mb-6 grid grid-cols-2 gap-2">
              <Button
                variant={mode === "signin" ? "default" : "outline"}
                onClick={() => change("signin")}
                aria-pressed={mode === "signin"}
              >
                Sign in
              </Button>
              <Button
                variant={mode === "signup" ? "default" : "outline"}
                onClick={() => change("signup")}
                aria-pressed={mode === "signup"}
              >
                Create account
              </Button>
            </div>
          )}
          <form onSubmit={submit} className="space-y-5">
            {mode === "signup" && (
              <>
                <fieldset>
                  <legend className="mb-3 text-sm font-medium">
                    Are you booking talent or are you an artist?
                  </legend>
                  <div className="grid grid-cols-2 gap-3">
                    <Button
                      type="button"
                      variant={accountType === "client" ? "secondary" : "outline"}
                      className="h-16 whitespace-normal"
                      onClick={() => setAccountType("client")}
                      aria-pressed={accountType === "client"}
                    >
                      <CalendarDays />
                      Booking talent
                    </Button>
                    <Button
                      type="button"
                      variant={accountType === "artist" ? "secondary" : "outline"}
                      className="h-16"
                      onClick={() => setAccountType("artist")}
                      aria-pressed={accountType === "artist"}
                    >
                      <Music />
                      I’m an artist
                    </Button>
                  </div>
                </fieldset>
                <div>
                  <label htmlFor="display-name" className="mb-2 block text-sm">
                    Your name
                  </label>
                  <Input
                    id="display-name"
                    autoComplete="name"
                    required
                    maxLength={100}
                    value={displayName}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
              </>
            )}
            <div>
              <label htmlFor="email" className="mb-2 block text-sm">
                Email address
              </label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                required
                maxLength={254}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            {(mode === "signin" || mode === "signup") && (
              <div>
                <label htmlFor="password" className="mb-2 block text-sm">
                  Password
                </label>
                <Input
                  id="password"
                  type="password"
                  autoComplete={mode === "signup" ? "new-password" : "current-password"}
                  required
                  minLength={mode === "signup" ? 12 : 1}
                  maxLength={128}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                {mode === "signup" && (
                  <p className="mt-2 text-xs text-muted-foreground">At least 12 characters.</p>
                )}
              </div>
            )}
            {mode === "signup" && (
              <fieldset className="space-y-3 text-sm">
                <legend className="mb-3 font-medium">
                  DRAFT — requires attorney review before launch
                </legend>
                <label className="flex min-h-11 items-start gap-3">
                  <input
                    type="checkbox"
                    required
                    checked={legalAcknowledged}
                    onChange={(e) => setLegal(e.target.checked)}
                  />
                  <span>
                    I acknowledge the draft{" "}
                    <Link className="underline" to="/app/legal/$slug" params={{ slug: "terms" }}>
                      Terms of Service
                    </Link>{" "}
                    and{" "}
                    <Link
                      className="underline"
                      to="/app/legal/$slug"
                      params={{ slug: "cancellation" }}
                    >
                      Cancellation Policy
                    </Link>
                    .
                  </span>
                </label>
                <label className="flex min-h-11 items-start gap-3">
                  <input
                    type="checkbox"
                    required
                    checked={privacyAcknowledged}
                    onChange={(e) => setPrivacy(e.target.checked)}
                  />
                  <span>
                    I acknowledge the draft{" "}
                    <Link className="underline" to="/app/legal/$slug" params={{ slug: "privacy" }}>
                      Privacy Policy
                    </Link>{" "}
                    and{" "}
                    <Link className="underline" to="/app/legal/$slug" params={{ slug: "cookies" }}>
                      Cookie Notice
                    </Link>
                    .
                  </span>
                </label>
                {accountType === "artist" && (
                  <label className="flex min-h-11 items-start gap-3">
                    <input
                      type="checkbox"
                      required
                      checked={artistAcknowledged}
                      onChange={(e) => setArtist(e.target.checked)}
                    />
                    <span>
                      I acknowledge the draft{" "}
                      <Link
                        className="underline"
                        to="/app/legal/$slug"
                        params={{ slug: "artist-agreement" }}
                      >
                        Artist Agreement
                      </Link>
                      .
                    </span>
                  </label>
                )}
              </fieldset>
            )}
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            {notice && (
              <p role="status" className="border-l-2 border-secondary pl-4 text-sm leading-relaxed">
                {notice}
              </p>
            )}
            <Button disabled={busy} className="h-11 w-full" type="submit">
              {busy
                ? "Please wait…"
                : mode === "signup"
                  ? "Create account"
                  : mode === "signin"
                    ? "Sign in"
                    : mode === "magic"
                      ? "Email me a sign-in link"
                      : "Send reset link"}
            </Button>
          </form>
          {mode === "signin" && (
            <div className="mt-3 flex justify-between gap-2">
              <Button variant="link" className="px-0" onClick={() => change("magic")}>
                <Mail />
                Use a magic link
              </Button>
              <Button variant="link" className="px-0" onClick={() => change("forgot")}>
                Forgot password?
              </Button>
            </div>
          )}
          {(mode === "magic" || mode === "forgot") && (
            <Button variant="link" className="mt-4 px-0" onClick={() => change("signin")}>
              <ArrowLeft />
              Back to sign in
            </Button>
          )}
          {mode === "signin" && (
            <div className="mt-7 border-t border-border pt-6">
              <div className="grid gap-3">
                <Button
                  variant="outline"
                  className="google-sign-in"
                  disabled={busy}
                  onClick={() => social("google")}
                >
                  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                    />
                  </svg>
                  Continue with Google
                </Button>
                <Button
                  variant="outline"
                  className="apple-sign-in"
                  disabled={busy}
                  onClick={() => social("apple")}
                >
                  Sign in with Apple
                </Button>
              </div>
            </div>
          )}
        </section>
      </main>
      <LegalFooter />
    </div>
  );
}
