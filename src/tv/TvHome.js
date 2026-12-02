// src/tv/TvHome.js — featured message + rows of tiles.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { fetchBrowse } from "../lib/browseData";
import { mediaSrc } from "../lib/mediaApi";
import { BrandLogo, DEFAULT_THUMB } from "../lib/brand";
import { SITE } from "../config/site";
import { focusFirst, useSpatialNav } from "./spatialNav";
import { isSignedIn, signOut } from "./tvAuth";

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

  useSpatialNav({ onBack: () => false }); // Back on Home: leave the app as usual

  const play = (v) => navigate(`/tv/watch/${v.id}`);
  const rows = (data?.rows || []).filter((r) => Array.isArray(r.items) && r.items.length);

  return (
    <div className="tv-page" data-tv-page ref={pageRef}>
      <header className="tv-top" data-tv-top>
        <BrandLogo name={SITE.name} className="tv-logo" />
        <div className="tv-top-actions">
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
          {hero ? (
            <section className="tv-hero" aria-label="Featured" data-tv-top>
              <img className="tv-hero-bg" src={thumb(hero)} alt="" />
              <div className="tv-hero-shade" />
              <div className="tv-hero-text">
                <p className="tv-kicker">{hero.category_name || "Featured"}</p>
                <h1 className="tv-hero-title">{hero.title}</h1>
                <p className="tv-meta">{duration(hero.duration_seconds)}</p>
                <button data-tv data-tv-autofocus className="tv-btn" onClick={() => play(hero)}>
                  ▶&nbsp; Play
                </button>
              </div>
            </section>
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
    </div>
  );
}
