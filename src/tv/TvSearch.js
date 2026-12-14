// src/tv/TvSearch.js — search by title with the remote: an on-screen keyboard
// on the left, matching messages on the right. A keyboard (TV browser,
// emulator) can type directly. The search is kept in the address (?q=), so
// Back from a video returns to the same results.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import api from "../api";
import { mediaSrc } from "../lib/mediaApi";
import { BrandLogo, DEFAULT_THUMB } from "../lib/brand";
import { SITE } from "../config/site";
import { useSpatialNav } from "./spatialNav";

const KEYS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ1234567890".split("");
const LAST_KEY = "tv_search_last"; // the result last opened, to return focus to it
const thumb = (v) => (v?.thumbnail ? mediaSrc(v.thumbnail) : DEFAULT_THUMB);

function readLast() {
  try {
    return sessionStorage.getItem(LAST_KEY) || "";
  } catch {
    return "";
  }
}
function writeLast(id) {
  try {
    if (!id) sessionStorage.removeItem(LAST_KEY);
    else sessionStorage.setItem(LAST_KEY, String(id));
  } catch {
    /* private mode: focus starts on the keyboard instead */
  }
}

export default function TvSearch() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get("q") || "");
  const [state, setState] = useState({ status: "idle", items: [], for: "" });
  const firstKey = useRef(null);
  const resultsRef = useRef(null);
  const restored = useRef(false);
  // A fresh search (from Home) forgets the result opened last time.
  const [fresh] = useState(() => {
    if (!params.get("q")) writeLast("");
    return !params.get("q");
  });

  // Keep ?q= in step, so Back from a video comes back to these results.
  useEffect(() => {
    const t = window.setTimeout(() => setParams(q ? { q } : {}, { replace: true }), 300);
    return () => window.clearTimeout(t);
  }, [q, setParams]);

  // Search 350 ms after the last letter.
  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) {
      setState({ status: "idle", items: [], for: term });
      return undefined;
    }
    let alive = true;
    setState((s) => ({ ...s, status: "loading" }));
    const t = window.setTimeout(async () => {
      try {
        const { data } = await api.get("/viewer/search", { params: { q: term } });
        if (alive) setState({ status: "done", items: Array.isArray(data?.videos) ? data.videos : [], for: term });
      } catch {
        if (alive) setState({ status: "error", items: [], for: term });
      }
    }, 350);
    return () => {
      alive = false;
      window.clearTimeout(t);
    };
  }, [q]);

  // Coming back from a video: focus the result that was played.
  useEffect(() => {
    if (restored.current || state.status !== "done") return;
    restored.current = true;
    const last = readLast();
    const el = last && resultsRef.current?.querySelector(`[data-id="${CSS.escape(last)}"]`);
    if (el) el.focus();
  }, [state.status]);

  useEffect(() => {
    if (!document.activeElement || document.activeElement === document.body) firstKey.current?.focus();
  }, []);

  const type = useCallback((ch) => setQ((s) => (s + ch).replace(/^\s+/, "").slice(0, 60)), []);
  const del = useCallback(() => setQ((s) => s.slice(0, -1)), []);

  const leave = useCallback(() => navigate("/tv", { replace: true }), [navigate]);
  const onKey = useCallback(
    (e) => {
      // A real keyboard types straight in.
      if (e.key && e.key.length === 1 && /[\p{L}\p{N} '’-]/u.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        type(e.key.toUpperCase());
        return true;
      }
      // Backspace deletes a letter while there is text; otherwise it's Back.
      if (e.key === "Backspace" && q) {
        e.preventDefault();
        del();
        return true;
      }
      return false;
    },
    [q, type, del],
  );
  useSpatialNav({ onBack: leave, onKey });

  const play = (v) => {
    writeLast(v.id);
    navigate(`/tv/watch/${v.id}`);
  };

  const term = q.trim();
  let message = "";
  if (term.length < 2) message = "Type at least 2 letters of a message title.";
  else if (state.status === "error") message = "Search isn't available right now. Try again in a moment.";
  else if (state.status === "done" && state.for === term && !state.items.length) message = `No messages found for “${term}”.`;

  return (
    <div className="tv-page tv-search" data-tv-page>
      <header className="tv-top" data-tv-top>
        <BrandLogo name={SITE.name} className="tv-logo" />
        <div className="tv-top-actions">
          <button data-tv className="tv-btn tv-btn--ghost" onClick={leave}>
            Back
          </button>
        </div>
      </header>

      <div className="tv-search-body">
        <div className="tv-search-left">
          <div className="tv-search-box" aria-live="polite">
            <span className="tv-search-icon" aria-hidden="true">
              ⌕
            </span>
            <span className={q ? "" : "tv-search-placeholder"}>{q || "Search messages"}</span>
            <span className="tv-search-caret" aria-hidden="true" />
          </div>
          <div className="tv-keys" role="group" aria-label="Keyboard">
            {KEYS.map((k, i) => (
              <button
                key={k}
                ref={i === 0 ? firstKey : undefined}
                data-tv
                data-tv-autofocus={i === 0 && (fresh || !readLast()) ? "" : undefined}
                className="tv-key"
                onClick={() => type(k)}
              >
                {k}
              </button>
            ))}
            <button data-tv className="tv-key tv-key--wide" onClick={() => type(" ")} aria-label="Space">
              Space
            </button>
            <button data-tv className="tv-key tv-key--wide" onClick={del} aria-label="Delete">
              ⌫ Delete
            </button>
            <button data-tv className="tv-key tv-key--wide" onClick={() => setQ("")} aria-label="Clear">
              Clear
            </button>
          </div>
        </div>

        <div className="tv-search-right" ref={resultsRef}>
          {message ? <p className="tv-search-msg">{message}</p> : null}
          {state.status === "loading" && !state.items.length ? <div className="tv-spinner" /> : null}
          {state.items.length ? (
            <>
              <h2 className="tv-row-title">
                {state.items.length === 24 ? "Top results" : `${state.items.length} result${state.items.length === 1 ? "" : "s"}`}
              </h2>
              <div className="tv-results">
                {state.items.map((v) => (
                  <button
                    key={v.id}
                    data-tv
                    data-id={v.id}
                    className="tv-tile"
                    onClick={() => play(v)}
                    aria-label={v.title}
                  >
                    <img
                      src={thumb(v)}
                      alt=""
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.src = DEFAULT_THUMB;
                      }}
                    />
                    <span className="tv-tile-title">{v.title}</span>
                  </button>
                ))}
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
