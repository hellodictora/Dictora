import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { prepareIdentityLink } from "@/lib/app/linking.functions";
import { useLocale } from "@/lib/app/locale";
export function AccountLinking() {
  const { locale } = useLocale();
  const es = locale === "es";
  const call = useServerFn(prepareIdentityLink);
  const [password, setPassword] = useState(""),
    [provider, setProvider] = useState<"google" | "apple">("google"),
    [busy, setBusy] = useState(false),
    [status, setStatus] = useState("");
  return (
    <section className="mt-8 border-t border-border pt-6">
      <h2 className="font-serif text-2xl">
        {es ? "Cuentas de inicio de sesión" : "Sign-in accounts"}
      </h2>
      <p className="mt-3 text-sm text-muted-foreground">
        {es
          ? "Google y Apple están disponibles para iniciar sesión. Vincular cuentas existentes no está disponible; nunca las combinamos por correo electrónico."
          : "Google and Apple sign-in are available. Linking existing accounts is unavailable; we never merge accounts by email."}
      </p>
      <form
        className="mt-4 max-w-md space-y-3"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setStatus("");
          try {
            await call({ data: { provider, password } });
            setStatus(
              es
                ? "Identidad verificada. La vinculación requiere soporte del servicio de inicio de sesión."
                : "Identity verified. Linking requires support from the sign-in service.",
            );
          } catch {
            setStatus(
              es
                ? "Verifica tu contraseña actual y que tu correo esté confirmado."
                : "Check your current password and confirm your email first.",
            );
          } finally {
            setPassword("");
            setBusy(false);
          }
        }}
      >
        <label className="block text-sm" htmlFor="link-provider">
          {es ? "Cuenta" : "Account"}
        </label>
        <select
          id="link-provider"
          className="min-h-11 rounded-md border border-input bg-background px-3"
          value={provider}
          onChange={(e) => setProvider(e.target.value === "apple" ? "apple" : "google")}
        >
          <option value="google">Google</option>
          <option value="apple">Apple</option>
        </select>
        <label className="block text-sm" htmlFor="link-password">
          {es ? "Contraseña actual" : "Current password"}
        </label>
        <Input
          id="link-password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          maxLength={256}
        />
        <Button disabled={busy}>{es ? "Verificar identidad" : "Verify identity"}</Button>
      </form>
      {status && (
        <p role="status" className="mt-3 text-sm">
          {status}
        </p>
      )}
    </section>
  );
}
