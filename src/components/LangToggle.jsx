export default function LangToggle({ lang, setLang }) {
  return (
    <div
      role="group"
      aria-label="Language"
      className="inline-flex min-h-[44px] items-center rounded-md border border-white/10 bg-white/[0.06] p-1 backdrop-blur"
    >
      {["en", "id"].map((code) => (
        <button
          key={code}
          type="button"
          onClick={() => setLang(code)}
          aria-pressed={lang === code}
          className={`min-h-[36px] min-w-[40px] rounded px-2.5 text-xs font-bold uppercase transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-200/40 ${
            lang === code
              ? "bg-lime-400 text-black"
              : "text-white/75 hover:text-white"
          }`}
        >
          {code}
        </button>
      ))}
    </div>
  );
}
