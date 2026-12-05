import { useRef, useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { ref, set, get, onValue } from "firebase/database";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eraser,
  Home,
  Loader2,
  MonitorOff,
  Paintbrush,
  Redo2,
  Search,
  Send,
  Trash2,
  Undo2,
} from "lucide-react";
import { db } from "../firebase";
import { COPY, formatFirebaseError } from "../i18n";
import SittingBmos from "../components/SittingBmos";
import LangToggle from "../components/LangToggle";

const MAX_HISTORY = 20;
const HEARTBEAT_TIMEOUT_MS = 120000;
const RECENT_TARGETS_KEY = "domore_recent_targets";
const EMPTY_HEX_128X64 = "00".repeat((128 * 64) / 8);

function findAccountByNickname(accountsObj, target) {
  if (!accountsObj) return null;
  const clean = target.trim();
  if (!clean) return null;
  const list = Object.values(accountsObj);
  return (
    list.find((a) => a?.nickname === clean) ||
    list.find((a) => a?.nickname?.toLowerCase() === clean.toLowerCase()) ||
    null
  );
}

export default function TalkPage({ lang, setLang, robotNickname, onSwitchRobot }) {
  const navigate = useNavigate();
  const c = COPY[lang] || COPY.en;
  const t = c.talk;

  const canvasRef = useRef(null);
  const previewRef = useRef(null);
  const activePointerId = useRef(null);
  const undoStack = useRef([]);
  const redoStack = useRef([]);

  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [hasDrawing, setHasDrawing] = useState(false);
  const [targetNickname, setTargetNickname] = useState("");
  const [activeTarget, setActiveTarget] = useState("");
  const [recentTargets, setRecentTargets] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(RECENT_TARGETS_KEY) || "[]");
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });
  const [tool, setTool] = useState("brush");
  const [oledSize, setOledSize] = useState(1);
  const [targetStatus, setTargetStatus] = useState(null);
  const [lastSeenMs, setLastSeenMs] = useState(0);
  const [isChecking, setIsChecking] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isClearingRobot, setIsClearingRobot] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const canvasBrushSize = oledSize * 10;

  const saveRecentTarget = useCallback((nick) => {
    setRecentTargets((prev) => {
      const next = [nick, ...prev.filter((n) => n.toLowerCase() !== nick.toLowerCase())].slice(0, 5);
      localStorage.setItem(RECENT_TARGETS_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const syncHistoryFlags = () => {
    setCanUndo(undoStack.current.length > 0);
    setCanRedo(redoStack.current.length > 0);
  };

  const updatePreview = useCallback(() => {
    const canvas = canvasRef.current;
    const preview = previewRef.current;
    if (!canvas || !preview) return;
    const pCtx = preview.getContext("2d", { willReadFrequently: true });
    pCtx.clearRect(0, 0, 128, 64);
    pCtx.drawImage(canvas, 0, 0, 128, 64);
    const img = pCtx.getImageData(0, 0, 128, 64);
    let anyPixel = false;
    for (let i = 0; i < img.data.length; i += 4) {
      const on = img.data[i + 3] > 128;
      if (on) anyPixel = true;
      img.data[i] = on ? 217 : 8;
      img.data[i + 1] = on ? 249 : 9;
      img.data[i + 2] = on ? 157 : 7;
      img.data[i + 3] = 255;
    }
    pCtx.putImageData(img, 0, 0);
    setHasDrawing(anyPixel);
  }, []);

  const pushUndoSnapshot = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    const snap = ctx.getImageData(0, 0, canvas.width, canvas.height);
    undoStack.current.push(snap);
    if (undoStack.current.length > MAX_HISTORY) {
      undoStack.current.shift();
    }
    redoStack.current = [];
    syncHistoryFlags();
  }, []);

  const handleUndo = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || undoStack.current.length === 0) return;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    const current = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const prev = undoStack.current.pop();
    if (prev) {
      redoStack.current.push(current);
      if (redoStack.current.length > MAX_HISTORY) redoStack.current.shift();
      ctx.putImageData(prev, 0, 0);
      updatePreview();
    }
    syncHistoryFlags();
  }, [updatePreview]);

  const handleRedo = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || redoStack.current.length === 0) return;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    const current = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const next = redoStack.current.pop();
    if (next) {
      undoStack.current.push(current);
      if (undoStack.current.length > MAX_HISTORY) undoStack.current.shift();
      ctx.putImageData(next, 0, 0);
      updatePreview();
    }
    syncHistoryFlags();
  }, [updatePreview]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    updatePreview();
  }, [updatePreview]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      const key = e.key.toLowerCase();
      if (key === "z" && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if (key === "y" || (key === "z" && e.shiftKey)) {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleUndo, handleRedo]);

  useEffect(() => {
    const cancelGesture = () => {
      activePointerId.current = null;
    };
    window.addEventListener("blur", cancelGesture);
    return () => window.removeEventListener("blur", cancelGesture);
  }, []);

  useEffect(() => {
    let unsubscribe = null;
    let interval = null;

    if (!activeTarget.trim()) {
      return;
    }

    const accountsRef = ref(db, "robot/account");
    let currentUpdatedAt = 0;

    const evaluateStatus = () => {
      if (!currentUpdatedAt) return;
      const elapsed = Date.now() - currentUpdatedAt;
      setTargetStatus(elapsed < HEARTBEAT_TIMEOUT_MS ? "online" : "offline");
      setLastSeenMs(elapsed);
    };

    unsubscribe = onValue(
      accountsRef,
      (snapshot) => {
        setIsChecking(false);
        if (!snapshot.exists()) {
          setTargetStatus("notfound");
          currentUpdatedAt = 0;
          return;
        }
        const matched = findAccountByNickname(snapshot.val(), activeTarget);
        if (!matched) {
          setTargetStatus("notfound");
          currentUpdatedAt = 0;
          return;
        }
        if (matched.updatedAt) {
          currentUpdatedAt = matched.updatedAt;
          evaluateStatus();
        } else {
          setTargetStatus(matched.status === "online" ? "online" : "offline");
        }
      },
      (error) => {
        setIsChecking(false);
        setTargetStatus(null);
        setFeedback({ type: "error", message: formatFirebaseError(error, lang) });
      }
    );

    interval = setInterval(evaluateStatus, 30000);

    return () => {
      if (unsubscribe) unsubscribe();
      if (interval) clearInterval(interval);
    };
  }, [activeTarget, lang]);

  const getCtx = () => {
    const ctx = canvasRef.current.getContext("2d", { willReadFrequently: true });
    ctx.lineWidth = canvasBrushSize;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = tool === "eraser" ? "#000000" : "#ffffff";
    ctx.fillStyle = tool === "eraser" ? "#000000" : "#ffffff";
    ctx.globalCompositeOperation = tool === "eraser" ? "destination-out" : "source-over";
    return ctx;
  };

  const getPos = (e, canvas) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const startDraw = (e) => {
    if (activePointerId.current !== null) return;
    activePointerId.current = e.pointerId;
    e.currentTarget.setPointerCapture?.(e.pointerId);

    pushUndoSnapshot();
    const canvas = canvasRef.current;
    const { x, y } = getPos(e, canvas);
    const ctx = getCtx();
    ctx.beginPath();
    ctx.arc(x, y, canvasBrushSize / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x, y);
    updatePreview();
  };

  const draw = (e) => {
    if (activePointerId.current !== e.pointerId) return;
    const canvas = canvasRef.current;
    const { x, y } = getPos(e, canvas);
    const ctx = getCtx();
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y);
    updatePreview();
  };

  const endDraw = (e) => {
    if (activePointerId.current !== e.pointerId) return;
    activePointerId.current = null;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    const ctx = canvasRef.current?.getContext("2d");
    ctx?.beginPath();
  };

  const clearCanvas = () => {
    pushUndoSnapshot();
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    updatePreview();
    if (feedback) setFeedback(null);
  };

  const checkTarget = (e) => {
    e?.preventDefault();
    const clean = targetNickname.trim();
    if (!clean) {
      setFeedback({ type: "error", message: t.errNoTarget });
      return;
    }
    setFeedback(null);
    setIsChecking(true);
    setActiveTarget(clean);
  };

  const resolveOnlineTarget = async (cleanTarget) => {
    const accountsSnap = await get(ref(db, "robot/account"));
    const matched = accountsSnap.exists()
      ? findAccountByNickname(accountsSnap.val(), cleanTarget)
      : null;

    if (!matched) {
      setTargetStatus("notfound");
      setFeedback({ type: "error", message: t.errNotFound(cleanTarget) });
      return null;
    }

    const elapsed = matched.updatedAt ? Date.now() - matched.updatedAt : Infinity;
    const isOnline = matched.updatedAt
      ? elapsed < HEARTBEAT_TIMEOUT_MS
      : matched.status === "online";

    if (!isOnline) {
      setTargetStatus("offline");
      setFeedback({ type: "error", message: t.errTargetOffline(matched.nickname) });
      return null;
    }

    return matched;
  };

  const sendDrawing = async () => {
    if (isSending || isClearingRobot) return;
    const cleanTarget = targetNickname.trim();
    if (!cleanTarget) {
      setFeedback({ type: "error", message: t.errNoTarget });
      return;
    }
    if (!hasDrawing) {
      setFeedback({ type: "error", message: t.errBlankCanvas });
      return;
    }
    if (targetStatus === "offline") {
      setFeedback({ type: "error", message: t.errOffline });
      return;
    }

    setIsSending(true);
    setFeedback(null);

    try {
      const matched = await resolveOnlineTarget(cleanTarget);
      if (!matched) return;

      const targetPairCode = matched.pairedWith;

      const canvas = canvasRef.current;
      const offscreen = document.createElement("canvas");
      offscreen.width = 128;
      offscreen.height = 64;
      const ctx2 = offscreen.getContext("2d");
      ctx2.drawImage(canvas, 0, 0, 128, 64);

      const imageData = ctx2.getImageData(0, 0, 128, 64);

      const bits = [];
      for (let i = 0; i < imageData.data.length; i += 4) {
        bits.push(imageData.data[i + 3] > 128 ? 1 : 0);
      }

      let hexStr = "";
      for (let i = 0; i < bits.length; i += 8) {
        let byte = 0;
        for (let b = 0; b < 8; b++) {
          byte |= (bits[i + b] || 0) << b;
        }
        hexStr += byte.toString(16).padStart(2, "0");
      }

      await set(ref(db, `robot/canvas/${targetPairCode}`), {
        from: robotNickname,
        to: targetPairCode,
        pixels: hexStr,
        width: 128,
        height: 64,
        updatedAt: Date.now(),
      });

      saveRecentTarget(matched.nickname);
      setFeedback({ type: "success", message: t.successSent(matched.nickname) });
    } catch (e) {
      setFeedback({ type: "error", message: formatFirebaseError(e, lang) });
    } finally {
      setIsSending(false);
    }
  };

  const clearRobotScreen = async () => {
    if (isSending || isClearingRobot) return;
    const cleanTarget = targetNickname.trim();
    if (!cleanTarget) {
      setFeedback({ type: "error", message: t.errNoTarget });
      return;
    }

    setIsClearingRobot(true);
    setFeedback(null);

    try {
      const matched = await resolveOnlineTarget(cleanTarget);
      if (!matched) return;

      const targetPairCode = matched.pairedWith;
      await set(ref(db, `robot/canvas/${targetPairCode}`), {
        from: robotNickname,
        to: targetPairCode,
        pixels: EMPTY_HEX_128X64,
        width: 128,
        height: 64,
        updatedAt: Date.now(),
      });

      saveRecentTarget(matched.nickname);
      setFeedback({ type: "success", message: t.successCleared(matched.nickname) });
    } catch (e) {
      setFeedback({ type: "error", message: formatFirebaseError(e, lang) });
    } finally {
      setIsClearingRobot(false);
    }
  };

  const statusConfig = {
    online: { label: t.statusOnline, dot: "bg-green-400", text: "text-green-400" },
    offline: { label: t.statusOffline, dot: "bg-red-400", text: "text-red-400" },
    notfound: { label: t.statusNotFound, dot: "bg-gray-400", text: "text-gray-300" },
  };

  const canSendTarget =
    Boolean(targetNickname.trim()) &&
    targetStatus !== "offline" &&
    targetStatus !== "notfound";

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#080907] text-white">
      <div className="console-backdrop absolute inset-0" />
      <div className="signal-sweep" />
      <div className="absolute inset-x-0 top-0 h-px bg-lime-400/50" />

      <div className="relative z-10 mx-auto flex min-h-screen max-w-6xl flex-col px-4 py-5 sm:px-6 md:py-8">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-3 md:mb-10">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigate("/")}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-white/10 bg-white/[0.06] px-3.5 py-2 text-sm text-white/85 backdrop-blur transition hover:border-lime-200/40 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-200/40"
            >
              <Home className="h-4 w-4" aria-hidden="true" />
              {c.home}
            </button>
            <button
              type="button"
              onClick={() => {
                onSwitchRobot?.();
                navigate("/domore");
              }}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-white/10 bg-white/[0.06] px-3.5 py-2 text-sm text-white/85 backdrop-blur transition hover:border-lime-200/40 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-200/40"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              {c.switchRobot}
            </button>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-xs text-white/70 md:text-sm">{t.pairedAs}</p>
              <h2 className="text-sm font-black text-lime-200 md:text-lg">{robotNickname}</h2>
            </div>
            <LangToggle lang={lang} setLang={setLang} />
          </div>
        </header>

        <div className="rise-in mb-14">
          <h1 className="text-4xl font-black leading-tight text-lime-400 sm:text-5xl md:text-6xl">
            {t.title}
          </h1>
          <p className="mt-3 text-base text-white/75 md:text-lg">
            {t.subtitle}
          </p>
        </div>

        <div className="relative rise-in-delay">
          <SittingBmos lang={lang} />
          <div className="console-panel rounded-lg border border-white/10 bg-white/[0.07] p-4 shadow-[0_24px_80px_rgba(0,0,0,0.45)] backdrop-blur-xl md:p-8">
            <form onSubmit={checkTarget} className="mb-6">
              <label htmlFor="target-nickname" className="text-sm font-medium text-white/80">
                {t.targetLabel}
              </label>
              <div className="mt-2.5 flex gap-2.5">
                <input
                  id="target-nickname"
                  type="text"
                  autoComplete="off"
                  placeholder={t.targetPlaceholder}
                  value={targetNickname}
                  onChange={(e) => {
                    setTargetNickname(e.target.value);
                    setTargetStatus(null);
                    setActiveTarget("");
                    if (feedback) setFeedback(null);
                  }}
                  onBlur={(e) => {
                    const v = e.target.value.trim();
                    if (v && v !== activeTarget) {
                      setIsChecking(true);
                      setActiveTarget(v);
                    }
                  }}
                  className="min-w-0 flex-1 rounded-md border border-white/10 bg-black/45 px-4 py-3.5 text-white outline-none transition placeholder:text-white/50 focus:border-emerald-300/70 focus:ring-2 focus:ring-emerald-300/25"
                />
                <button
                  type="submit"
                  disabled={isChecking}
                  className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-md border border-white/15 bg-white/10 px-4 py-3 text-sm font-bold text-white transition hover:border-lime-200/40 hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-200/40 disabled:opacity-60"
                >
                  {isChecking ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Search className="h-4 w-4" aria-hidden="true" />
                  )}
                  {t.checkBtn}
                </button>
              </div>

              {recentTargets.length > 0 && (
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <span className="text-xs text-white/65">{t.recentLabel}</span>
                  {recentTargets.map((nick) => (
                    <button
                      key={nick}
                      type="button"
                      onClick={() => {
                        setTargetNickname(nick);
                        setFeedback(null);
                        setIsChecking(true);
                        setActiveTarget(nick);
                      }}
                      className="min-h-[32px] rounded border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-medium text-white/85 transition hover:border-lime-300/45 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-200/40"
                    >
                      {nick}
                    </button>
                  ))}
                </div>
              )}

              <p className="mt-2 text-xs text-white/65">{t.heartbeatHint}</p>

              {targetStatus && statusConfig[targetStatus] && (
                <div className="mt-3 flex items-center gap-2 px-1" role="status">
                  <span className={`h-2.5 w-2.5 rounded-full ${statusConfig[targetStatus].dot}`} />
                  <span className={`text-sm font-semibold ${statusConfig[targetStatus].text}`}>
                    {statusConfig[targetStatus].label}
                    {targetStatus === "offline" && lastSeenMs > 0 && (
                      <span className="ml-2 text-xs font-normal text-white/70">
                        {t.lastSeenMin(Math.floor(lastSeenMs / 60000))}
                      </span>
                    )}
                  </span>
                </div>
              )}
            </form>

            <div className="mb-4 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setTool("brush")}
                className={`inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-md border px-4 py-2 text-sm font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-200/40 sm:flex-none ${
                  tool === "brush"
                    ? "border-emerald-300 bg-emerald-300 text-black"
                    : "border-white/10 bg-white/5 hover:border-white/25 hover:bg-white/10"
                }`}
              >
                <Paintbrush className="h-4 w-4" aria-hidden="true" />
                {t.brush}
              </button>
              <button
                type="button"
                onClick={() => setTool("eraser")}
                className={`inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-md border px-4 py-2 text-sm font-bold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-200/40 sm:flex-none ${
                  tool === "eraser"
                    ? "border-amber-300 bg-amber-300 text-black"
                    : "border-white/10 bg-white/5 hover:border-white/25 hover:bg-white/10"
                }`}
              >
                <Eraser className="h-4 w-4" aria-hidden="true" />
                {t.eraser}
              </button>
              <button
                type="button"
                onClick={handleUndo}
                disabled={!canUndo}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-md border border-white/10 bg-white/5 px-3.5 py-2 text-sm font-semibold text-white/85 transition hover:border-white/25 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-200/40 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Undo2 className="h-4 w-4" aria-hidden="true" />
                {t.undo}
              </button>
              <button
                type="button"
                onClick={handleRedo}
                disabled={!canRedo}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-md border border-white/10 bg-white/5 px-3.5 py-2 text-sm font-semibold text-white/85 transition hover:border-white/25 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-200/40 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Redo2 className="h-4 w-4" aria-hidden="true" />
                {t.redo}
              </button>
              <span className="hidden text-xs text-white/55 lg:inline">
                {t.shortcutHint}
              </span>

              <div className="flex w-full items-center gap-3 sm:ml-auto sm:w-auto">
                <label htmlFor="brush-size" className="text-sm text-white/75">
                  {t.size}: <span className="font-mono">{t.oledPx(oledSize)}</span>
                </label>
                <input
                  id="brush-size"
                  type="range"
                  aria-label="Brush size"
                  min={1}
                  max={5}
                  step={1}
                  value={oledSize}
                  onChange={(e) => setOledSize(Number(e.target.value))}
                  className="min-w-0 flex-1 accent-lime-300 sm:w-28 sm:flex-none"
                />
                <div
                  aria-hidden="true"
                  className="rounded-full bg-white shadow-[0_0_18px_rgba(255,255,255,0.4)]"
                  style={{ width: oledSize * 4 + 4, height: oledSize * 4 + 4 }}
                />
              </div>
            </div>

            <div className="relative overflow-hidden rounded-lg border border-lime-200/20 bg-black shadow-[0_20px_60px_rgba(0,0,0,0.46)]">
              <canvas
                ref={canvasRef}
                width={1280}
                height={640}
                aria-label={t.canvasLabel}
                className="aspect-[2/1] w-full touch-none cursor-crosshair bg-black"
                onPointerDown={startDraw}
                onPointerMove={draw}
                onPointerUp={endDraw}
                onPointerCancel={endDraw}
                onLostPointerCapture={endDraw}
              />
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-md border border-white/10 bg-black/35 px-4 py-3">
              <div className="flex items-center gap-3">
                <canvas
                  ref={previewRef}
                  width={128}
                  height={64}
                  aria-label={t.previewTitle}
                  className="h-10 w-20 rounded border border-lime-200/30 bg-[#080907]"
                  style={{ imageRendering: "pixelated" }}
                />
                <div className="text-xs text-white/75">
                  <p className="font-semibold text-white/90">{t.previewTitle}</p>
                  <p>{t.previewDesc}</p>
                </div>
              </div>
            </div>

            {feedback && (
              <div
                role={feedback.type === "error" ? "alert" : "status"}
                className={`mt-4 flex items-start gap-2.5 rounded-md border px-3.5 py-2.5 text-sm ${
                  feedback.type === "error"
                    ? "border-red-300/30 bg-red-400/10 text-red-200"
                    : "border-emerald-300/30 bg-emerald-400/10 text-emerald-100"
                }`}
              >
                {feedback.type === "error" ? (
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                <span>{feedback.message}</span>
              </div>
            )}

            <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={clearCanvas}
                disabled={!hasDrawing}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-md border border-white/15 bg-white/5 px-5 py-3 text-sm font-bold text-white/85 transition hover:border-white/30 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-200/40 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                {t.clearCanvas}
              </button>
              <button
                type="button"
                onClick={clearRobotScreen}
                disabled={!canSendTarget || isSending || isClearingRobot}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-md border border-red-300/30 bg-red-400/10 px-5 py-3 text-sm font-bold text-red-100 transition hover:border-red-200/45 hover:bg-red-400/18 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-200/30 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {isClearingRobot ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <MonitorOff className="h-4 w-4" aria-hidden="true" />
                )}
                {isClearingRobot ? t.clearingRobot : t.clearRobot}
              </button>
              <button
                type="button"
                disabled={!hasDrawing || !canSendTarget || isSending || isClearingRobot}
                onClick={sendDrawing}
                className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-md bg-lime-400 py-4 text-lg font-black text-black shadow-[0_14px_34px_rgba(163,230,53,0.18)] transition hover:-translate-y-0.5 hover:brightness-110 active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-200/50 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
              >
                {isSending ? (
                  <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                ) : (
                  <Send className="h-5 w-5" aria-hidden="true" />
                )}
                {isSending ? t.sendingBtn : t.sendBtn}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
