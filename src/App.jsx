import { useEffect, useState } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { MotionConfig } from "framer-motion";
import { LANG_STORAGE_KEY } from "./i18n";

import MenuPage from "./pages/MenuPage";
import WifiPage from "./pages/WifiPage";
import DomorePage from "./pages/DomorePage";
import TalkPage from "./pages/TalkPage";

const NICKNAME_STORAGE_KEY = "domore_robot_nickname";

const ROUTE_TITLES = {
  "/": "Domore — ROBODESK",
  "/wifi": "WiFi Setup — Domore",
  "/domore": "Pairing Room — Domore",
  "/talk": "Talk with Domore's — Domore",
};

export default function App() {
  const location = useLocation();
  const [lang, setLang] = useState(
    () => localStorage.getItem(LANG_STORAGE_KEY) || "en"
  );
  const [robotNickname, setRobotNickname] = useState(
    () => localStorage.getItem(NICKNAME_STORAGE_KEY) || ""
  );

  useEffect(() => {
    localStorage.setItem(LANG_STORAGE_KEY, lang);
  }, [lang]);

  useEffect(() => {
    if (robotNickname) {
      localStorage.setItem(NICKNAME_STORAGE_KEY, robotNickname);
    } else {
      localStorage.removeItem(NICKNAME_STORAGE_KEY);
    }
  }, [robotNickname]);

  useEffect(() => {
    document.title = ROUTE_TITLES[location.pathname] || "Domore — ROBODESK";
  }, [location.pathname]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#080907] text-white selection:bg-emerald-300/30 selection:text-white">
        <main key={location.pathname} className="page-enter">
          <Routes>
            <Route path="/" element={<MenuPage lang={lang} setLang={setLang} />} />
            <Route path="/wifi" element={<WifiPage lang={lang} setLang={setLang} />} />
            <Route
              path="/domore"
              element={
                <DomorePage
                  lang={lang}
                  setLang={setLang}
                  setRobotNickname={setRobotNickname}
                />
              }
            />
            <Route
              path="/talk"
              element={
                robotNickname ? (
                  <TalkPage
                    lang={lang}
                    setLang={setLang}
                    robotNickname={robotNickname}
                    onSwitchRobot={() => setRobotNickname("")}
                  />
                ) : (
                  <Navigate to="/domore" replace />
                )
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </MotionConfig>
  );
}
