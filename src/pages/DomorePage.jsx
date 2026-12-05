import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ref, set, get } from "firebase/database";
import { AlertCircle, ArrowLeft, Loader2 } from "lucide-react";
import { db } from "../firebase";
import { COPY, formatFirebaseError, hasInvalidRtdbChars } from "../i18n";
import BmoAnimation from "../components/BmoAnimation";
import LangToggle from "../components/LangToggle";

export default function DomorePage({ lang, setLang, setRobotNickname }) {
  const navigate = useNavigate();
  const c = COPY[lang] || COPY.en;
  const t = c.domore;
  const [nickname, setNickname] = useState("");
  const [pairCode, setPairCode] = useState("");
  const [isPairing, setIsPairing] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const pairAndEnter = async (e) => {
    e.preventDefault();
    if (isPairing) return;

    const cleanNick = nickname.trim();
    const cleanCode = pairCode.trim();

    if (!cleanNick || !cleanCode) {
      setErrorMsg(t.errEmpty);
      return;
    }

    if (hasInvalidRtdbChars(cleanCode)) {
      setErrorMsg(t.errInvalidCode);
      return;
    }

    setIsPairing(true);
    setErrorMsg("");

    try {
      const snap = await get(ref(db, `robot/account`));
      if (snap.exists()) {
        const allAccounts = Object.values(snap.val());
        const nickLower = cleanNick.toLowerCase();

        const existingMatch = allAccounts.find(
          (a) => a.nickname?.toLowerCase() === nickLower && a.pairedWith === cleanCode
        );
        if (existingMatch) {
          setRobotNickname(existingMatch.nickname);
          navigate("/talk");
          return;
        }

        const nickTaken = allAccounts.find(
          (a) => a.nickname?.toLowerCase() === nickLower && a.pairedWith !== cleanCode
        );
        if (nickTaken) {
          setErrorMsg(t.errNickTaken);
          return;
        }

        const codeTaken = allAccounts.find(
          (a) => a.pairedWith === cleanCode && a.nickname?.toLowerCase() !== nickLower
        );
        if (codeTaken) {
          setErrorMsg(t.errCodeTaken);
          return;
        }
      }

      await set(ref(db, `robot/account/${cleanCode}`), {
        nickname: cleanNick,
        status: "offline",
        pairedWith: cleanCode,
        updatedAt: Date.now(),
      });

      setRobotNickname(cleanNick);
      navigate("/talk");
    } catch (error) {
      setErrorMsg(formatFirebaseError(error, lang));
    } finally {
      setIsPairing(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#080907] px-4 text-white">
      <BmoAnimation lang={lang} />
      <div className="console-backdrop absolute inset-0" />
      <div className="signal-sweep" />

      <div className="relative z-10 mx-auto flex min-h-screen max-w-6xl flex-col py-5">
        <header className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => navigate("/")}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-white/10 bg-white/[0.06] px-4 py-2 text-sm text-white/85 backdrop-blur transition hover:border-lime-200/40 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-200/40"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {c.back}
          </button>
          <LangToggle lang={lang} setLang={setLang} />
        </header>

        <div className="flex flex-1 items-center justify-center py-10">
          <form
            onSubmit={pairAndEnter}
            noValidate
            className="console-panel rise-in w-full max-w-md rounded-lg border border-white/10 bg-white/[0.07] p-6 shadow-[0_24px_80px_rgba(0,0,0,0.45)] backdrop-blur-xl sm:p-8"
          >
            <div className="mb-10 text-center">
              <div className="relative inline-block">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-emerald-100/75">
                  {t.subtitle}
                </p>
                <h1 className="text-4xl font-black text-lime-400 sm:text-5xl">
                  DOMORE&apos;S
                </h1>
                <svg
                  className="absolute"
                  style={{ left: "38%", transform: "translateX(-50%)", top: "100%" }}
                  width="40"
                  height="20"
                  viewBox="0 0 40 20"
                  aria-hidden="true"
                >
                  <path
                    d="M5 5 Q20 18 35 5"
                    stroke="#a3e635"
                    strokeWidth="3"
                    fill="none"
                    strokeLinecap="round"
                    style={{
                      strokeDasharray: 40,
                      strokeDashoffset: 40,
                      animation: "drawMouth 0.7s cubic-bezier(0.22, 1, 0.36, 1) 0.4s forwards",
                    }}
                  />
                </svg>
              </div>
            </div>

            <div className="mb-4">
              <label htmlFor="domore-nickname" className="mb-2 block text-sm font-medium text-white/80">
                {t.nickLabel}
              </label>
              <input
                id="domore-nickname"
                type="text"
                autoComplete="off"
                required
                value={nickname}
                onChange={(e) => {
                  setNickname(e.target.value);
                  if (errorMsg) setErrorMsg("");
                }}
                placeholder={t.nickPlaceholder}
                className="w-full rounded-md border border-white/10 bg-black/45 px-5 py-3.5 text-white outline-none transition placeholder:text-white/50 focus:border-emerald-300/70 focus:ring-2 focus:ring-emerald-300/25"
              />
            </div>

            <div className="mb-6">
              <label htmlFor="domore-pair-code" className="mb-2 block text-sm font-medium text-white/80">
                {t.codeLabel}
              </label>
              <input
                id="domore-pair-code"
                type="text"
                autoComplete="off"
                required
                value={pairCode}
                onChange={(e) => {
                  setPairCode(e.target.value);
                  if (errorMsg) setErrorMsg("");
                }}
                placeholder={t.codePlaceholder}
                className="w-full rounded-md border border-white/10 bg-black/45 px-5 py-3.5 font-mono text-white outline-none transition placeholder:font-sans placeholder:text-white/50 focus:border-emerald-300/70 focus:ring-2 focus:ring-emerald-300/25"
              />
              <p className="mt-1.5 text-xs text-white/65">
                {t.codeHint}
              </p>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="mb-5 flex items-start gap-2.5 rounded-md border border-red-300/30 bg-red-400/10 px-3.5 py-2.5 text-sm text-red-200"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isPairing}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-md bg-lime-400 py-4 text-lg font-black text-black shadow-[0_14px_34px_rgba(163,230,53,0.18)] transition hover:-translate-y-0.5 hover:brightness-110 active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-200/50 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
            >
              {isPairing && <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />}
              {isPairing ? t.pairingBtn : t.pairBtn}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
