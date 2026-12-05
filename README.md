# Domore Web (ROBODESK)

A web console for physical **Domore** desktop companion robots. Configure your robot's WiFi, pair using a nickname and pairing code, and send live `128×64` monochrome doodles to another Domore robot's OLED display.

## Features

- **WiFi Setup (`/wifi`)** — Save 2.4 GHz WiFi credentials to Firebase Realtime Database (`robot/wifi/<encodedSsid>`) with password visibility toggle and duplicate-network detection.
- **Pairing Room (`/domore`)** — Pair your robot using a nickname and pairing code (`robot/account/<pairCode>`) with zero account/login friction.
- **Talk with Domore's (`/talk`)** — Look up a friend's robot by nickname, monitor its live online/offline heartbeat (2-minute timeout), and draw on a `2:1` monochrome canvas with:
  - Brush, Eraser, Undo (`Ctrl+Z`), and Redo (`Ctrl+Y` / `Ctrl+Shift+Z`)
  - `1–5px OLED` brush sizing and a live pixelated `128×64 OLED Preview`
  - 1-bit `128×64` hexadecimal encoding (`pixels`) written to `robot/canvas/<targetPairCode>` (overwrites the previous frame to save robot memory)
  - Explicit **Clear Robot Screen** action and recent target nickname chips
- **Bilingual UI (`EN / ID`)** — Switch between English and Indonesian across all labels, validation messages, and companion dialogue.
- **Companion Animations** — Custom SVG companions (`DomoreOledMark`, `DuckAnimation`, `WifiBmo`, `BmoAnimation`, `SittingBmos`) that respect `prefers-reduced-motion`.

## Tech Stack

- **Frontend:** React 19, Vite, Tailwind CSS v4, React Router (`react-router-dom`)
- **Backend / Realtime State:** Firebase Realtime Database
- **UI & Motion:** Lucide React, Framer Motion

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Run the development server

```bash
npm run dev
```

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the Vite development server |
| `npm run build` | Build the production bundle into `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint across the project |

## Project Structure

```text
src/
├── App.jsx                  # Router, language & pairing state
├── main.jsx                 # BrowserRouter entry point
├── firebase.js              # Firebase Realtime Database initialization
├── i18n.js                  # EN/ID translations, RTDB key helpers, error mapping
├── index.css                # Tailwind v4 & console animations
├── pages/
│   ├── MenuPage.jsx         # Home launchpad & DomoreOledMark
│   ├── WifiPage.jsx         # WiFi configuration view
│   ├── DomorePage.jsx       # Robot pairing room
│   └── TalkPage.jsx         # Target lookup, 128×64 canvas & hex sender
└── components/
    ├── WifiForm.jsx         # WiFi credential form
    ├── MenuCard.jsx         # Navigation cards
    ├── LangToggle.jsx       # EN / ID language switcher
    ├── BmoAnimation.jsx     # Interactive walking BMO companion
    ├── SittingBmos.jsx      # Canvas-side chatting companions
    ├── WifiBmo.jsx          # WiFi form companion
    └── DuckAnimation.jsx    # Menu page ducklings & BMO
```
