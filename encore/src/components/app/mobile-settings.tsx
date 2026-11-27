import { useLocale } from "@/lib/app/locale";
import { useState } from "react";
import { useHydrated } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { isNativeEncore } from "@/lib/mobile";
import { registerMobileDevice, revokeMobileDevice } from "@/lib/app/mobile.functions";
import { defaultPushPreferences } from "@/lib/app/mobile";
import { notificationKinds } from "@/lib/app/phase-four";
import { Capacitor } from "@capacitor/core";
export function MobileSettings({ userId }: { userId: string }) {
  const { t, locale } = useLocale();
  const hydrated = useHydrated();
  const [prefs, setPrefs] = useState(defaultPushPreferences);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const save = useServerFn(registerMobileDevice);
  const revoke = useServerFn(revokeMobileDevice);
  const native = hydrated && isNativeEncore();
  function installation() {
    const key = `encore-installation:${userId}`;
    let id = localStorage.getItem(key);
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem(key, id);
    }
    return id;
  }
  async function enable() {
    setBusy(true);
    setMessage("");
    try {
      const { PushNotifications } = await import("@capacitor/push-notifications");
      let permission = await PushNotifications.checkPermissions();
      if (permission.receive === "prompt")
        permission = await PushNotifications.requestPermissions();
      if (permission.receive !== "granted") {
        setMessage("Notifications are blocked. Enable them in your phone’s Encore settings.");
        return;
      }
      const platform = Capacitor.getPlatform();
      if (platform !== "ios" && platform !== "android") return;
      const token = await new Promise<string>((resolve, reject) => {
        void (async () => {
          const handles: { remove: () => Promise<void> }[] = [];
          const cleanup = () => handles.forEach((h) => void h.remove());
          const timer = window.setTimeout(() => {
            cleanup();
            reject(new Error("Registration timed out."));
          }, 15000);
          handles.push(
            await PushNotifications.addListener("registration", ({ value }) => {
              window.clearTimeout(timer);
              cleanup();
              resolve(value);
            }),
          );
          handles.push(
            await PushNotifications.addListener("registrationError", () => {
              window.clearTimeout(timer);
              cleanup();
              reject(new Error("Push registration unavailable."));
            }),
          );
          await PushNotifications.register().catch((e) => {
            window.clearTimeout(timer);
            cleanup();
            reject(e);
          });
        })().catch(reject);
      });
      await save({
        data: {
          installationId: installation(),
          platform,
          token,
          enabled: true,
          preferences: prefs,
        },
      });
      setMessage(
        "Device preferences saved. Push delivery starts after Encore’s push setup is completed.",
      );
    } catch {
      setMessage("Push setup is pending or unavailable. In-app notifications still work.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="mt-8 border-t border-border pt-6">
      <h2 className="font-serif text-2xl">{t("Phone notifications")}</h2>
      <p className="my-3 text-sm text-muted-foreground">
        {t(
          "Push delivery awaits APNs and Firebase setup. Email remains deferred. In-app notifications continue normally.",
        )}
      </p>
      {native ? (
        <>
          <div className="max-w-md divide-y divide-border">
            {notificationKinds.map((kind) => (
              <label
                key={kind}
                className="flex min-h-14 items-center justify-between gap-3 capitalize"
              >
                {kind}
                <Switch
                  checked={prefs[kind]}
                  aria-label={`${kind} push notifications`}
                  onCheckedChange={(v) => setPrefs((p) => ({ ...p, [kind]: v }))}
                />
              </label>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button disabled={busy} onClick={() => void enable()}>
              {t("Enable / save push preferences")}
            </Button>
            <Button
              variant="outline"
              disabled={busy}
              onClick={async () => {
                try {
                  await revoke({ data: { installationId: installation() } });
                  const { PushNotifications } = await import("@capacitor/push-notifications");
                  await PushNotifications.unregister();
                  setMessage("This device is disconnected.");
                } catch {
                  setMessage("Device could not disconnect. Please retry.");
                }
              }}
            >
              {t("Disconnect this device")}
            </Button>
          </div>
        </>
      ) : (
        <p className="text-sm">
          {t("Device push controls are available in the native Encore app after native setup.")}
        </p>
      )}
      <p className="mt-4 text-sm text-muted-foreground">
        {t(
          "Face ID, Touch ID and fingerprint quick unlock await secure native implementation. Your password remains required.",
        )}
      </p>
      {message && (
        <p role="status" className="mt-3 text-sm">
          {message}
        </p>
      )}
    </section>
  );
}
