// src/tv/TvLive.js — the live service, full screen. OK shows the info bar,
// Back returns home. When the stream ends, says so instead of a black screen.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";
import { SITE } from "../config/site";
import { keyIs, useSpatialNav } from "./spatialNav";
import { isSignedIn } from "./tvAuth";
import { liveEmbedUrl, useLiveStatus } from "./liveStatus";

const PING_SECONDS = 15;

function sendLive(eventType, meta) {
  if (!isSignedIn()) return; // live analytics are for members, as on the website
  api
    .post("/analytics/event", {
      event_type: eventType,
      video_id: null,
      duration_seconds: eventType === "live_progress" ? PING_SECONDS : null,
      position_seconds: null,
      page: "/tv/live",
      meta: { kind: "live", device: "tv", delta_seconds: eventType === "live_progress" ? PING_SECONDS : 0, ...meta },
    })
    .catch(() => {});
}

export default function TvLive() {
  const navigate = useNavigate();
  const status = useLiveStatus(30000);
  const [src, setSrc] = useState(null);
  const [bar, setBar] = useState(true);
  const frame = useRef(null);
  const hideT = useRef(null);

  const showBar = useCallback(() => {
    setBar(true);
    window.clearTimeout(hideT.current);
    hideT.current = window.setTimeout(() => setBar(false), 5000);
  }, []);
  useEffect(() => {
    showBar();
    return () => window.clearTimeout(hideT.current);
  }, [showBar]);

  // Load the player once, as soon as the stream is on.
  useEffect(() => {
    if (!src && status.live && status.providerId) setSrc(liveEmbedUrl(status.providerId));
  }, [src, status.live, status.providerId]);

  const ended = status.loaded && !status.live;
  const playing = !!src && !ended;

  // Keep the TV awake while the service plays (installable TV app).
  useEffect(() => {
    const app = window.MinistryTVApp;
    if (!app || typeof app.keepAwake !== "function") return undefined;
    try {
      app.keepAwake(playing);
    } catch (_) {}
    return () => {
      try {
        app.keepAwake(false);
      } catch (_) {}
    };
  }, [playing]);

  // Watch time, like the website's Live page.
  useEffect(() => {
    if (!playing) return undefined;
    const meta = { channel_uuid: status.channelUuid || null, provider_channel_id: status.providerId || null };
    sendLive("live_open", meta);
    const t = window.setInterval(() => {
      if (document.visibilityState === "visible") sendLive("live_progress", meta);
    }, PING_SECONDS * 1000);
    return () => {
      window.clearInterval(t);
      sendLive("live_leave", { ...meta, reason: "back" });
    };
  }, [playing, status.channelUuid, status.providerId]);

  const leave = useCallback(() => {
    navigate("/tv");
    return true;
  }, [navigate]);

  const onKey = useCallback(
    (e) => {
      // Keep the remote's keys with the TV app, not inside the player frame.
      if (frame.current && document.activeElement === frame.current) frame.current.blur();
      if (playing && (keyIs(e, "ok") || keyIs(e, "up") || keyIs(e, "down") || keyIs(e, "left") || keyIs(e, "right"))) {
        e.preventDefault();
        showBar();
        return true;
      }
      return false;
    },
    [playing, showBar],
  );
  useSpatialNav({ onBack: leave, onKey });

  const title = status.title || `${SITE.name} Live`;

  if (ended || (status.loaded && !status.available)) {
    return (
      <div className="tv-player tv-live-ended">
        <div className="tv-empty">
          <p className="tv-kicker">{SITE.name}</p>
          <h1 className="tv-hero-title">{src ? "The live service has ended" : "We're not live right now"}</h1>
          <p className="tv-meta">Messages are added to the library after the service.</p>
          <button data-tv data-tv-autofocus className="tv-btn" autoFocus onClick={leave}>
            Back to home
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="tv-player">
      {src ? (
        <iframe
          ref={frame}
          className="tv-player-frame"
          src={src}
          title={title}
          tabIndex={-1}
          allow="autoplay; encrypted-media; fullscreen"
          allowFullScreen
        />
      ) : (
        <div className="tv-empty" aria-busy="true">
          <div className="tv-spinner" />
        </div>
      )}
      <div className={`tv-player-bar${bar ? " is-on" : ""}`}>
        <div className="tv-live-row">
          <span className="tv-live-badge">● LIVE</span>
          <span className="tv-player-title">{title}</span>
        </div>
        <div className="tv-player-hint">Back: return to home</div>
      </div>
    </div>
  );
}
