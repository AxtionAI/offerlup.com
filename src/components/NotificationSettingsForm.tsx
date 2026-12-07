"use client";

import { useEffect, useState } from "react";

type Preferences = {
  email: string;
  phone: string | null;
  notifyEmailEnabled: boolean;
  notifySmsEnabled: boolean;
  notifyWhatsappEnabled: boolean;
  whatsappPhone: string | null;
};

function Toggle({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint: string }) {
  return (
    <label className="flex items-start justify-between gap-4 py-3">
      <span>
        <span className="block text-sm font-semibold text-ink-900">{label}</span>
        <span className="block text-xs text-ink-500">{hint}</span>
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${checked ? "bg-brand-600" : "bg-ink-200"}`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${checked ? "translate-x-5" : "translate-x-0.5"}`}
        />
      </button>
    </label>
  );
}

export function NotificationSettingsForm() {
  const [prefs, setPrefs] = useState<Preferences | null>(null);
  const [whatsappPhone, setWhatsappPhone] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch("/api/settings/notifications")
      .then((res) => res.json())
      .then((data) => {
        setPrefs(data.preferences);
        setWhatsappPhone(data.preferences?.whatsappPhone ?? "");
        setLoading(false);
      });
  }, []);

  async function save(next: Partial<Preferences>) {
    if (!prefs) return;
    const merged = { ...prefs, ...next };
    setPrefs(merged);
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      const res = await fetch("/api/settings/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          notifyEmailEnabled: merged.notifyEmailEnabled,
          notifySmsEnabled: merged.notifySmsEnabled,
          notifyWhatsappEnabled: merged.notifyWhatsappEnabled,
          whatsappPhone: merged.whatsappPhone ?? "",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save");
      setPrefs(data.preferences);
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  }

  if (loading || !prefs) {
    return <p className="text-sm text-ink-400">Loading notification settings…</p>;
  }

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-extrabold text-ink-900">Notifications</h1>
      <p className="text-sm text-ink-500">
        Choose how you want to hear about bids, outbids, auction results, new matches, and status updates.
      </p>

      <div className="mt-6 divide-y divide-ink-50 rounded-2xl border border-ink-100 bg-white px-6">
        <Toggle
          checked={prefs.notifyEmailEnabled}
          onChange={(v) => save({ notifyEmailEnabled: v })}
          label="Email"
          hint={`Sent to ${prefs.email}`}
        />
        <Toggle
          checked={prefs.notifySmsEnabled}
          onChange={(v) => save({ notifySmsEnabled: v })}
          label="Text message (SMS)"
          hint={prefs.phone ? `Sent to ${prefs.phone}` : "Add a phone number to your profile to enable this"}
        />
        <div className="py-3">
          <Toggle
            checked={prefs.notifyWhatsappEnabled}
            onChange={(v) => save({ notifyWhatsappEnabled: v })}
            label="WhatsApp"
            hint="Uses the number below, or falls back to your SMS number"
          />
          {prefs.notifyWhatsappEnabled && (
            <div className="mt-2 flex items-center gap-2">
              <input
                type="tel"
                value={whatsappPhone}
                onChange={(e) => setWhatsappPhone(e.target.value)}
                placeholder="+1 555 555 5555"
                className="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
              />
              <button
                type="button"
                onClick={() => save({ whatsappPhone })}
                className="shrink-0 rounded-lg bg-ink-900 px-3 py-2 text-xs font-semibold text-white hover:bg-ink-700"
              >
                Save number
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="mt-3 h-5 text-xs">
        {saving && <span className="text-ink-400">Saving…</span>}
        {!saving && saved && <span className="text-cash-700">Saved.</span>}
        {error && <span className="font-medium text-red-600">{error}</span>}
      </div>
    </div>
  );
}
