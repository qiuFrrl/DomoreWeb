import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { COPY } from "../i18n";
import WifiForm from "../components/WifiForm";
import LangToggle from "../components/LangToggle";

export default function WifiPage({ lang, setLang }) {
  const navigate = useNavigate();
  const t = COPY[lang] || COPY.en;

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#080907] px-4 text-white">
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
            {t.back}
          </button>
          <LangToggle lang={lang} setLang={setLang} />
        </header>

        <div className="flex flex-1 flex-col items-center justify-center py-10">
          <div className="rise-in mb-7 text-center">
            <h1 className="text-4xl font-black leading-tight sm:text-5xl">
              {t.wifi.title}
            </h1>
            <p className="mt-2 text-sm text-emerald-100/75">
              {t.wifi.subtitle}
            </p>
          </div>

          <WifiForm lang={lang} />
        </div>
      </div>
    </div>
  );
}
