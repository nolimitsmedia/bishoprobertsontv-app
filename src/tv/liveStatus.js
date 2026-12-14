// src/tv/liveStatus.js — is the ministry live right now, and when is the next
// live service? Same sources as the website's Live page (StreamControl).
import { useEffect, useState } from "react";
import api from "../api";

function toDate(v) {
  if (!v) return null;
  let d = new Date(v);
  if (Number.isNaN(d.getTime()) && typeof v === "string") d = new Date(v.replace(" ", "T"));
  return Number.isNaN(d.getTime()) ? null : d;
}

// The StreamControl player for the TV: starts by itself, with sound.
export function liveEmbedUrl(id) {
  if (!id) return null;
  const s = String(id).trim();
  if (/^https:\/\//i.test(s)) return s;
  return `https://my.streamcontrol.live/player/${encodeURIComponent(s)}?autoplay=true&playsinline=1`;
}

const WINDOW_WITHOUT_END_MS = 3 * 60 * 60 * 1000; // a scheduled service with no end time

export async function fetchLive() {
  let ch = null;
  try {
    const r = await api.get("/streamcontrol/channels");
    ch = (Array.isArray(r.data) ? r.data : [])[0] || null;
  } catch {
    ch = null;
  }
  if (!ch) return { available: false, live: false, next: null };

  const uuid = ch.id || ch.uuid || null;
  const providerId =
    ch.streamcontrol_channel_id || ch.provider_channel_id || ch.handle || ch.slug || ch.channel_code || uuid;
  const statsId = uuid || providerId;

  let online = false;
  if (statsId) {
    try {
      const s = (await api.get(`/streamcontrol/${encodeURIComponent(statsId)}/stats?_=${Date.now()}`)).data || {};
      online = typeof s.online === "boolean" ? s.online : s.status === "online" || s.status === "broadcasting";
    } catch {
      online = false;
    }
  }

  let event = null;
  if (providerId) {
    try {
      const d = (await api.get(`/streamcontrol/${encodeURIComponent(providerId)}/next-live?_=${Date.now()}`)).data || {};
      const n = d.nextLive || d.next_event || d.event || null;
      const start = toDate(n?.start_at || d.next_live_at);
      if (start) event = { start, end: toDate(n?.end_at), title: String(n?.title || "") };
    } catch {
      event = null;
    }
  }

  const now = Date.now();
  const inWindow =
    !!event &&
    event.start.getTime() <= now &&
    now < (event.end ? event.end.getTime() : event.start.getTime() + WINDOW_WITHOUT_END_MS);

  return {
    available: !!providerId,
    online,
    live: online || inWindow,
    title: inWindow ? event.title : "",
    next: event && event.start.getTime() > now ? event : null,
    providerId,
    channelUuid: uuid,
  };
}

// Checks every `everyMs` while mounted. To avoid flicker, "live" only turns
// off after 3 checks in a row say it ended.
export function useLiveStatus(everyMs = 60000) {
  const [state, setState] = useState({ loaded: false, live: false, next: null });
  useEffect(() => {
    let alive = true;
    let offStreak = 0;
    const check = async () => {
      const s = await fetchLive();
      if (!alive) return;
      setState((prev) => {
        if (s.live) offStreak = 0;
        else offStreak += 1;
        const live = s.live || (prev.live && offStreak < 3);
        return { ...s, live, title: s.title || (live ? prev.title : ""), loaded: true };
      });
    };
    check();
    const t = window.setInterval(check, everyMs);
    return () => {
      alive = false;
      window.clearInterval(t);
    };
  }, [everyMs]);
  return state;
}

// "Sunday 10:00 AM" (this week) or "Dec 20, 10:00 AM".
export function whenLabel(date) {
  if (!date) return "";
  const days = (date.getTime() - Date.now()) / 86400000;
  const time = date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  if (days < 6) {
    const today = new Date().toDateString() === date.toDateString();
    return `${today ? "Today" : date.toLocaleDateString([], { weekday: "long" })} ${time}`;
  }
  return `${date.toLocaleDateString([], { month: "short", day: "numeric" })}, ${time}`;
}
