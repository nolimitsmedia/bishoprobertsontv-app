// src/tv/TvHome.js — featured message + rows of tiles.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { fetchBrowse } from "../lib/browseData";
import { mediaSrc } from "../lib/mediaApi";
import { BrandLogo, DEFAULT_THUMB } from "../lib/brand";
import { SITE } from "../config/site";
import { focusFirst, useSpatialNav } from "./spatialNav";
import { isSignedIn, signOut } from "./tvAuth";
import { useLiveStatus, whenLabel } from "./liveStatus";

const thumb = (v) => (v?.thumbnail ? mediaSrc(v.thumbnail) : DEFAULT_THUMB);
function duration(sec) {
  const s = Number(sec) || 0;
  if (!s) return "";
  const h = Math.floor(s / 3600);
  const m = Math.round((s % 3600) / 60);
  return h ? `${h} hr ${m} min` : `${m} min`;
}

export default function TvHome() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const [signed, setSigned] = useState(isSignedIn());
  const [hero, setHero] = useState(null);
  const pageRef = useRef(null);
  const liveBtn = useRef(null);
  const live = useLiveStatus(60000);

  const load = useCallback(() => {
    setErr("");
    fetchBrowse()
      .then((d) => {
        setData(d);
        setHero((d.featured || [])[0] || d.rows?.find((r) => r.items?.length)?.items?.[0] || null);
      })
      .catch(() => setErr("We couldn't load the videos. Check the internet connection."));
  }, []);
  useEffect(load, [load]);
  useEffect(() => {
    if (data || err) window.setTimeout(() => focusFirst(pageRef.current || document), 0);
  }, [data, err]);

  // When the service starts while someone is on the home screen, offer it
  // first (unless they are already browsing the rows).
  useEffect(() => {
    if (!live.live || !liveBtn.current) return;
    const cur = document.activeElement;
    if (!cur || cur === document.body || cur.hasAttribute("data-tv-hero-play")) liveBtn.current.focus();
  }, [live.live, data]);

  useSpatialNav({ onBack: () => false }); // Back on Home: leave the app as usual

  const play = (v) => navigate(`/tv/watch/${v.id}`);
  const rows = (data?.rows || []).filter((r) => Array.isArray(r.items) && r.items.length);

  return (
    <div className="tv-page" data-tv-page ref={pageRef}>
      <header className="tv-top" data-tv-top>
        <BrandLogo name={SITE.name} className="tv-logo" />
        <div className="tv-top-actions">
          {!live.live && live.next ? (
            <span className="tv-next-live">Next live: {whenLabel(live.next.start)}</span>
          ) : null}
          <button data-tv className="tv-btn tv-btn--ghost tv-search-btn" onClick={() => navigate("/tv/search")}>
            ⌕&nbsp; Search
          </button>
          {signed ? (
            <button
              data-tv
              className="tv-btn tv-btn--ghost"
              onClick={() => {
                signOut();
                setSigned(false);
              }}
            >
              Sign out
            </button>
          ) : (
            <button data-tv className="tv-btn tv-btn--ghost" onClick={() => navigate("/tv/signin")}>
              Sign in
            </button>
          )}
        </div>
      </header>

      {err ? (
        <div className="tv-empty">
          <p>{err}</p>
          <button data-tv data-tv-autofocus className="tv-btn" onClick={load}>
            Try again
          </button>
        </div>
      ) : !data ? (
        <div className="tv-empty" aria-busy="true">
          <div className="tv-spinner" />
        </div>
      ) : (
        <>
          {hero || live.live ? (
            <section className="tv-hero" aria-label="Featured" data-tv-top>
              {hero ? <img className="tv-hero-bg" src={thumb(hero)} alt="" /> : null}
              <div className="tv-hero-shade" />
              <div className="tv-hero-text">
                {live.live ? (
                  <div className="tv-live-cta">
                    <span className="tv-live-badge">● LIVE NOW</span>
                    <button
                      ref={liveBtn}
                      data-tv
                      data-tv-autofocus
                      className="tv-btn tv-btn--live"
                      onClick={() => navigate("/tv/live")}
                    >
                      Watch live{live.title ? `: ${live.title}` : ""}
                    </button>
                  </div>
                ) : null}
                {hero ? (
                  <>
                    <p className="tv-kicker">{hero.category_name || "Featured"}</p>
                    <h1 className="tv-hero-title">{hero.title}</h1>
                    <p className="tv-meta">{duration(hero.duration_seconds)}</p>
                    <button
                      data-tv
                      data-tv-hero-play
                      data-tv-autofocus={live.live ? undefined : ""}
                      className="tv-btn"
                      onClick={() => play(hero)}
                    >
                      ▶&nbsp; Play
                    </button>
                  </>
                ) : null}
              </div>
            </section>
          ) : null}
          {!hero && !live.live && !rows.length ? (
            <div className="tv-empty tv-empty--library">
              <p className="tv-hero-title">No videos yet</p>
              <p className="tv-meta">New messages will appear here as soon as they're added.</p>
            </div>
          ) : null}
          {rows.map((row) => (
            <section key={row.key || row.title} className="tv-row" aria-label={row.title}>
              <h2 className="tv-row-title">{row.title}</h2>
              <div className="tv-row-items" data-tv-row>
                {row.items.map((v) => (
                  <button
                    key={v.id}
                    data-tv
                    className="tv-tile"
                    onClick={() => play(v)}
                    onFocus={() => setHero(v)}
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
                    {v.progress?.position && v.progress?.duration ? (
                      <span className="tv-tile-progress">
                        <span
                          style={{
                            width: `${Math.min(100, (100 * v.progress.position) / v.progress.duration)}%`,
                          }}
                        />
                      </span>
                    ) : null}
                    <span className="tv-tile-title">{v.title}</span>
                  </button>
                ))}
              </div>
            </section>
          ))}
        </>
      )}
      {signed ? (
        <p className="tv-account-note">
          Manage or delete your account at{" "}
          {String(SITE.url || "").replace(/^https?:\/\//, "").replace(/\/$/, "")}/#/delete-account
        </p>
      ) : null}
    </div>
  );
}
