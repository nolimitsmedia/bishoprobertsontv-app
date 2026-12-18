// src/tv/TvPlayer.js — full-screen video, controlled with the remote:
// OK / Play-Pause: pause or play · ← →: 10 s back / forward
// ⏪ ⏩: 30 s · ↑ ↓: show the info bar · Back: return (keeps your place)
import React, { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api";
import { keyIs, useSpatialNav } from "./spatialNav";
import { isSignedIn } from "./tvAuth";

function embedUrl(v, start) {
  let url = String(
    v?.signed_embed_url || v?.embed_url || v?.bunny_embed_url || v?.metadata?.embed_url || v?.metadata?.bunny_embed_url || "",
  ).trim();
  const lib = v?.bunny_library_id || v?.library_id || v?.metadata?.bunny_library_id || v?.metadata?.library_id;
  const vid =
    v?.bunny_video_id ||
    v?.bunny_stream_id ||
    v?.provider_key ||
    v?.stream_video_id ||
    v?.metadata?.bunny_video_id ||
    v?.metadata?.bunny_stream_id ||
    v?.metadata?.provider_key;
  if (!url && lib && vid) url = `https://iframe.mediadelivery.net/embed/${lib}/${vid}`;
  if (!url) return "";
  try {
    const u = new URL(url);
    u.searchParams.set("autoplay", "true");
    u.searchParams.set("preload", "true");
    u.searchParams.set("responsive", "true");
    u.searchParams.delete("muted");
    if (start > 0) u.searchParams.set("t", String(Math.floor(start)));
    return u.toString();
  } catch {
    return url;
  }
}
const clock = (s) => {
  s = Math.max(0, Math.floor(s || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`;
};

export default function TvPlayer() {
  const { id } = useParams();
  const navigate = useNavigate();
  const signed = isSignedIn();
  const [video, setVideo] = useState(null);
  const [src, setSrc] = useState("");
  const [err, setErr] = useState("");
  const [paused, setPaused] = useState(false);
  const [time, setTime] = useState({ s: 0, d: 0 });
  const [bar, setBar] = useState(true);
  const frame = useRef(null);
  const timeRef = useRef({ s: 0, d: 0 });
  const hideTimer = useRef(null);

  // Load the video (and where this viewer stopped last time)
  useEffect(() => {
    let alive = true;
    (async () => {
      const urls = signed ? [`/videos/${id}`, `/videos/public/${id}`] : [`/videos/public/${id}`];
      let v = null;
      for (const u of urls) {
        try {
          v = (await api.get(u)).data;
          if (v) break;
        } catch {
          /* try the next */
        }
      }
      if (!alive) return;
      if (!v) return setErr("This video isn't available.");
      const needsLogin = !signed && (v.requires_login || v.is_premium !== false);
      if (needsLogin) return navigate(`/tv/signin?next=/tv/watch/${id}`, { replace: true });
      // Viewer group (e.g. Partners): signed in, but this video is for a group
      // this viewer isn't in. The server sent only the public details.
      if (signed && v.requires_group)
        return setErr(`This video is for ${v.requires_group_label || "Partners"}.`);
      let start = 0;
      if (signed) {
        try {
          const p = (await api.get(`/videos/${id}/progress`)).data || {};
          const pos = Number(p.position_seconds) || 0;
          const dur = Number(p.duration_seconds) || Number(v.duration_seconds) || 0;
          if (pos > 15 && (!dur || pos < dur - 30)) start = pos;
        } catch {
          /* start from the beginning */
        }
      }
      if (!alive) return;
      const url = embedUrl(v, start);
      if (!url) return setErr("This video can't be played on the TV yet.");
      setVideo(v);
      setSrc(url);
    })();
    return () => {
      alive = false;
    };
  }, [id, signed, navigate]);

  // Talk to the Bunny player (player.js messages)
  const send = useCallback((method, value) => {
    const w = frame.current?.contentWindow;
    if (!w) return;
    w.postMessage(JSON.stringify({ context: "player.js", version: "0.0.11", method, value }), "*");
  }, []);
  useEffect(() => {
    if (!src) return undefined;
    const onMsg = (e) => {
      if (!frame.current || e.source !== frame.current.contentWindow) return;
      let d = e.data;
      if (typeof d === "string") {
        try {
          d = JSON.parse(d);
        } catch {
          return;
        }
      }
      if (!d || d.context !== "player.js") return;
      if (d.event === "ready")
        ["timeupdate", "play", "pause", "ended"].forEach((ev) => send("addEventListener", ev));
      else if (d.event === "timeupdate" && d.value) {
        const t = { s: Number(d.value.seconds) || 0, d: Number(d.value.duration) || 0 };
        timeRef.current = t;
        setTime(t);
      } else if (d.event === "play") setPaused(false);
      else if (d.event === "pause") setPaused(true);
      else if (d.event === "ended") {
        setPaused(true);
        save(true);
      }
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src, send]);

  // Keep the viewer's place (signed in): every 30 s and when leaving
  const save = useCallback(
    (completed = false) => {
      const t = timeRef.current;
      if (!signed || !(t.s > 0)) return;
      api
        .post(`/videos/${id}/progress`, {
          position_seconds: Math.floor(t.s),
          duration_seconds: t.d ? Math.floor(t.d) : null,
          completed: !!completed,
        })
        .catch(() => {});
    },
    [id, signed],
  );
  useEffect(() => {
    if (!src) return undefined;
    const t = window.setInterval(() => save(false), 30000);
    return () => {
      window.clearInterval(t);
      save(false);
    };
  }, [src, save]);

  // In the installable TV app (Fire TV / Android TV): keep the screen awake
  // while a video plays, let the screensaver back once it pauses or ends.
  useEffect(() => {
    const app = window.MinistryTVApp;
    if (!app || typeof app.keepAwake !== "function") return undefined;
    try {
      app.keepAwake(!!src && !paused);
    } catch (_) {}
    return () => {
      try {
        app.keepAwake(false);
      } catch (_) {}
    };
  }, [src, paused]);

  const showBar = useCallback(() => {
    setBar(true);
    window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => setBar(false), 4000);
  }, []);
  useEffect(() => {
    showBar();
    return () => window.clearTimeout(hideTimer.current);
  }, [src, showBar]);

  const seek = (delta) => {
    const t = timeRef.current;
    const to = Math.max(0, t.d ? Math.min(t.d - 1, t.s + delta) : t.s + delta);
    send("setCurrentTime", to);
    timeRef.current = { ...t, s: to };
    setTime(timeRef.current);
  };
  const leave = useCallback(() => {
    save(false);
    if ((window.history.state?.idx || 0) > 0) navigate(-1);
    else navigate("/tv", { replace: true });
  }, [navigate, save]);

  const onKey = useCallback(
    (e) => {
      if (err || !src) return false;
      // The remote must keep talking to this page, not the player frame.
      if (document.activeElement === frame.current) frame.current.blur();
      if (keyIs(e, "ok") || keyIs(e, "playPause")) send(paused ? "play" : "pause");
      else if (keyIs(e, "left")) seek(-10);
      else if (keyIs(e, "right")) seek(10);
      else if (keyIs(e, "rewind")) seek(-30);
      else if (keyIs(e, "forward")) seek(30);
      else if (!(keyIs(e, "up") || keyIs(e, "down"))) return false;
      e.preventDefault();
      showBar();
      return true;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [err, src, paused, send, showBar],
  );
  useSpatialNav({ onBack: leave, onKey });

  if (err)
    return (
      <div className="tv-page tv-empty">
        <p>{err}</p>
        <button data-tv data-tv-autofocus className="tv-btn" autoFocus onClick={leave}>
          Back
        </button>
      </div>
    );

  return (
    <div className="tv-player">
      {src ? (
        <iframe
          ref={frame}
          className="tv-player-frame"
          src={src}
          title={video?.title || "Video"}
          tabIndex={-1}
          allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
          allowFullScreen
        />
      ) : (
        <div className="tv-empty" aria-busy="true">
          <div className="tv-spinner" />
        </div>
      )}
      <div className={`tv-player-bar${bar || paused ? " is-on" : ""}`} aria-live="polite">
        <div className="tv-player-title">{video?.title || ""}</div>
        <div className="tv-player-track">
          <span style={{ width: time.d ? `${(100 * time.s) / time.d}%` : "0%" }} />
        </div>
        <div className="tv-player-row">
          <span>{paused ? "Paused" : "Playing"}</span>
          <span>
            {clock(time.s)}
            {time.d ? ` / ${clock(time.d)}` : ""}
          </span>
        </div>
        <div className="tv-player-hint">OK: pause / play · ◀ ▶: 10 seconds · Back: return</div>
      </div>
    </div>
  );
}
