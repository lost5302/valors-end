import * as SEA from './sea/voyage.js'
import { sea as water } from './sea/water.js'
import * as SW from './game/swim.js'
import * as ACT from './game/acts.js'
import * as FUN from './game/fun.js'
import * as SKY from './game/sky.js'
import * as GP from './game/gardenplay.js'
import React from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/pt-sans/cyrillic-400.css'
import '@fontsource/pt-sans/cyrillic-700.css'
import '@fontsource/pt-sans/latin-400.css'
import '@fontsource/pt-sans/latin-700.css'
import './styles.css'
import App from './App.jsx'
import { dbg, G, travel, act } from './game/engine.js'
import { S, set } from './store.js'

async function telegram() { // SDK Telegram грузим только внутри Telegram
  if (!/tgWebApp/.test(location.hash + location.search) && !window.TelegramWebviewProxy) return
  await new Promise(r => { const s = document.createElement('script'); s.src = 'https://telegram.org/js/telegram-web-app.js'; s.onload = s.onerror = r; document.head.append(s); setTimeout(r, 4000) })
  const t = window.Telegram?.WebApp; if (!t?.initData) return
  t.ready(); t.expand(); try { t.disableVerticalSwipes?.(); t.setHeaderColor?.('#17121d'); t.setBackgroundColor?.('#17121d'); t.enableClosingConfirmation?.() } catch { }
  const inset = () => { const a = t.safeAreaInset || {}, b = t.contentSafeAreaInset || {}, r = document.documentElement.style; r.setProperty('--sat', (a.top || 0) + (b.top || 0) + 'px'); r.setProperty('--sab', (a.bottom || 0) + (b.bottom || 0) + 'px') }
  inset(); t.onEvent?.('safeAreaChanged', inset); t.onEvent?.('contentSafeAreaChanged', inset)
}
if (import.meta.env.DEV || import.meta.env.VITE_DEBUG) window.__game = { dbg, G, S, set, travel, act, SW, GP, SEA, water, ACT, FUN }; window.__sky = SKY
telegram().finally(() => createRoot(document.getElementById('root')).render(<App />))
