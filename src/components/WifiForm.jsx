import { ref, set, get } from "firebase/database";
import { db } from "../firebase";
import { useState } from "react";
import { AlertCircle, CheckCircle2, Eye, EyeOff, Info, Loader2 } from "lucide-react";
import { COPY, encodeRtdbKey, formatFirebaseError } from "../i18n";
import WifiBmo from "./WifiBmo";

export default function WifiForm({ lang = "en" }) {
  const t = (COPY[lang] || COPY.en).wifi;
  const [ssid, setSsid] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const send = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const cleanSsid = ssid.trim();
    if (!cleanSsid || !password) {
      setFeedback({ type: "error", message: t.errEmpty });
      return;
    }

    setIsSubmitting(true);
    setFeedback(null);

    try {
      const snap = await get(ref(db, `robot/wifi`));
      if (snap.exists()) {
        const allWifi = Object.values(snap.val());
        const duplicate = allWifi.find(
          (w) => w.ssid === cleanSsid && w.password === password
        );
        if (duplicate) {
          setFeedback({ type: "info", message: t.infoDuplicate });
          return;
        }
      }

      const safeKey = encodeRtdbKey(cleanSsid);
      await set(ref(db, `robot/wifi/${safeKey}`), {
        ssid: cleanSsid,
        password,
        updatedAt: Date.now(),
      });

      setFeedback({ type: "success", message: t.successSaved });
    } catch (error) {
      setFeedback({ type: "error", message: formatFirebaseError(error, lang) });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={send}
      noValidate
      className="console-panel rise-in-delay w-full max-w-md rounded-lg border border-white/10 bg-white/[0.07] p-5 shadow-[0_24px_80px_rgba(0,0,0,0.45)] backdrop-blur-xl sm:p-6"
    >
      <h2 className="mb-10 text-center text-xl font-black">{t.panelTitle}</h2>

      <div className="mb-4">
        <div className="relative flex items-center justify-between">
          <label htmlFor="wifi-ssid" className="text-sm font-medium text-white/80">
            {t.ssidLabel}
          </label>
          <div className="pointer-events-none absolute bottom-0 right-2 translate-y-[6px]">
            <WifiBmo />
          </div>
        </div>
        <input
          id="wifi-ssid"
          type="text"
          autoComplete="off"
          required
          className="mt-2 w-full rounded-md border border-white/10 bg-black/45 p-3 font-mono text-white outline-none transition placeholder:font-sans placeholder:text-white/50 focus:border-emerald-300/70 focus:ring-2 focus:ring-emerald-300/25"
          placeholder={t.ssidPlaceholder}
          value={ssid}
          onChange={(e) => {
            setSsid(e.target.value);
            if (feedback) setFeedback(null);
          }}
        />
      </div>

      <div className="mb-5">
        <label htmlFor="wifi-password" className="text-sm font-medium text-white/80">
          {t.passLabel}
        </label>
        <div className="relative mt-2">
          <input
            id="wifi-password"
            type={showPassword ? "text" : "password"}
            autoComplete="off"
            required
            className="w-full rounded-md border border-white/10 bg-black/45 p-3 pr-12 text-white outline-none transition placeholder:text-white/50 focus:border-emerald-300/70 focus:ring-2 focus:ring-emerald-300/25"
            placeholder={t.passPlaceholder}
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (feedback) setFeedback(null);
            }}
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? t.hidePass : t.showPass}
            className="absolute right-1 top-1/2 flex h-[40px] w-[40px] -translate-y-1/2 items-center justify-center rounded text-white/70 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300/40"
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Eye className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
        <p className="mt-1.5 text-xs text-white/65">{t.hint24}</p>
      </div>

      {feedback && (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={`mb-5 flex items-start gap-2.5 rounded-md border px-3.5 py-2.5 text-sm ${
            feedback.type === "error"
              ? "border-red-300/30 bg-red-400/10 text-red-200"
              : feedback.type === "info"
                ? "border-sky-300/30 bg-sky-400/10 text-sky-100"
                : "border-emerald-300/30 bg-emerald-400/10 text-emerald-100"
          }`}
        >
          {feedback.type === "error" ? (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          ) : feedback.type === "info" ? (
            <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      <button
        type="submit"
        disabled={isSubmitting}
        className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-md bg-lime-400 py-3 font-black text-black shadow-[0_14px_34px_rgba(163,230,53,0.18)] transition hover:-translate-y-0.5 hover:brightness-110 active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-200/50 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
      >
        {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
        {isSubmitting ? t.savingBtn : t.saveBtn}
      </button>
    </form>
  );
}
