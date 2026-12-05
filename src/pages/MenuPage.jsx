import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bot, Wifi } from "lucide-react";
import { COPY } from "../i18n";
import MenuCard from "../components/MenuCard";
import DuckAnimation from "../components/DuckAnimation";
import LangToggle from "../components/LangToggle";

function DomoreOledMark() {
  const [mood, setMood] = useState("normal");

  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    let timeoutId;
    const iv = setInterval(() => {
      setMood((prev) => (prev === "normal" ? "blink" : prev));
      timeoutId = setTimeout(() => {
        setMood((prev) => (prev === "blink" ? "normal" : prev));
      }, 160);
    }, 3800);
    return () => {
      clearInterval(iv);
      clearTimeout(timeoutId);
    };
  }, []);

  return (
    <button
      type="button"
      onClick={() =>
        setMood((prev) => (prev === "happy" ? "wink" : prev === "wink" ? "normal" : "happy"))
      }
      onMouseEnter={() => setMood("happy")}
      onMouseLeave={() => setMood("normal")}
      aria-label="Domore robot face"
      className="group relative mb-5 flex flex-col items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-200/50 rounded-lg"
    >
      <span className="h-2.5 w-0.5 bg-lime-300/60" aria-hidden="true" />
      <span className="h-1.5 w-1.5 rounded-full bg-amber-300 shadow-[0_0_8px_rgba(252,211,77,0.75)]" aria-hidden="true" />
      <span className="mt-0.5 flex h-12 w-20 items-center justify-center rounded-md border-2 border-lime-300/35 bg-[#0b0e09] px-2 shadow-[0_10px_28px_rgba(0,0,0,0.55)] transition group-hover:border-lime-300/70">
        <svg
          width="56"
          height="28"
          viewBox="0 0 56 28"
          fill="none"
          aria-hidden="true"
        >
          {mood === "blink" ? (
            <>
              <rect x="11" y="10" width="8" height="2" rx="1" fill="#bef264" />
              <rect x="37" y="10" width="8" height="2" rx="1" fill="#bef264" />
            </>
          ) : mood === "happy" ? (
            <>
              <path d="M11 12 L15 7 L19 12" stroke="#bef264" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M37 12 L41 7 L45 12" stroke="#bef264" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            </>
          ) : mood === "wink" ? (
            <>
              <rect x="12" y="7" width="6" height="6" rx="1.5" fill="#bef264" />
              <path d="M37 11 Q41 8 45 11" stroke="#bef264" strokeWidth="2.4" strokeLinecap="round" />
            </>
          ) : (
            <>
              <rect x="12" y="7" width="6" height="6" rx="1.5" fill="#bef264" />
              <rect x="38" y="7" width="6" height="6" rx="1.5" fill="#bef264" />
            </>
          )}
          <path
            d={mood === "happy" ? "M21 19 Q28 25 35 19" : "M23 20 Q28 23.5 33 20"}
            stroke="#bef264"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      </span>
    </button>
  );
}

export default function MenuPage({ lang, setLang }) {
  const navigate = useNavigate();
  const t = COPY[lang] || COPY.en;

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#080907] text-white">
      <div className="console-backdrop absolute inset-0" />
      <div className="signal-sweep" />

      <header className="relative z-20 mx-auto flex max-w-6xl items-center justify-end px-5 pt-5">
        <LangToggle lang={lang} setLang={setLang} />
      </header>

      <div className="relative z-10 flex min-h-[calc(100vh-64px)] w-full flex-col items-center justify-center px-5 pb-28 pt-8 sm:pb-20">
        <div className="rise-in flex flex-col items-center text-center">
          <DomoreOledMark />
          <h1 className="text-5xl font-black leading-none text-white sm:text-7xl">
            ROBODESK
          </h1>
          <p className="mt-3 text-sm font-medium text-lime-100/75 sm:text-base">
            {t.menu.subtitle}
          </p>
        </div>

        <div className="rise-in-delay mt-10 grid w-full max-w-2xl grid-cols-1 gap-4 sm:grid-cols-2">
          <MenuCard
            title={t.menu.wifiTitle}
            subtitle={t.menu.wifiSubtitle}
            color="green"
            icon={Wifi}
            onClick={() => navigate("/wifi")}
          />

          <MenuCard
            title={t.menu.domoreTitle}
            subtitle={t.menu.domoreSubtitle}
            color="amber"
            icon={Bot}
            onClick={() => navigate("/domore")}
          />
        </div>
      </div>

      <DuckAnimation />
    </div>
  );
}
