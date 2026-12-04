// src/tv/TvSignIn.js — shows a code + QR; signs in when the viewer enters it.
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import qrcode from "./vendor/qrcode";
import { SITE } from "../config/site";
import { focusFirst, useSpatialNav } from "./spatialNav";
import { pollPairing, startPairing } from "./tvAuth";

// The website's own address (works on GitHub Pages and tv.nolimitsmedia.com).
function siteBase() {
  const base = String(process.env.PUBLIC_URL || "").replace(/\/+$/, "");
  return `${window.location.origin}${base}/`;
}

function QrSvg({ text }) {
  const svg = useMemo(() => {
    try {
      const q = qrcode(0, "M");
      q.addData(text);
      q.make();
      return q.createSvgTag({ cellSize: 6, margin: 2, scalable: true });
    } catch {
      return "";
    }
  }, [text]);
  return (
    <div
      className="tv-qr"
      role="img"
      aria-label="QR code: scan with your phone to sign in"
      // Generated locally from our own address; contains no outside markup.
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}

export default function TvSignIn() {
  const navigate = useNavigate();
  const location = useLocation();
  const next = new URLSearchParams(location.search).get("next");
  const goNext = /^\/tv(\/|$)/.test(next || "") ? next : "/tv";
  const [pair, setPair] = useState(null);
  const [err, setErr] = useState("");
  const [left, setLeft] = useState(0);
  const timer = useRef(null);
  const rootRef = useRef(null);

  const newCode = useCallback(async () => {
    setErr("");
    setPair(null);
    try {
      const p = await startPairing();
      setPair({ ...p, until: Date.now() + (p.expires_in || 600) * 1000 });
    } catch {
      setErr("We couldn't get a code. Check the internet connection.");
    }
  }, []);
  useEffect(() => {
    newCode();
  }, [newCode]);

  // Wait for the viewer to enter the code on their phone.
  useEffect(() => {
    if (!pair) return undefined;
    let stop = false;
    const tick = async () => {
      if (stop) return;
      setLeft(Math.max(0, Math.round((pair.until - Date.now()) / 1000)));
      if (Date.now() > pair.until) return newCode();
      try {
        const s = await pollPairing(pair.device_code);
        if (stop) return;
        if (s === "linked") return navigate(goNext, { replace: true });
        if (s === "expired") return newCode();
      } catch {
        /* network blip: try again next tick */
      }
      timer.current = window.setTimeout(tick, (pair.poll_interval || 5) * 1000);
    };
    timer.current = window.setTimeout(tick, 1500);
    const clock = window.setInterval(
      () => setLeft(Math.max(0, Math.round((pair.until - Date.now()) / 1000))),
      1000,
    );
    return () => {
      stop = true;
      window.clearTimeout(timer.current);
      window.clearInterval(clock);
    };
  }, [pair, newCode, navigate, goNext]);

  useEffect(() => {
    window.setTimeout(() => focusFirst(rootRef.current || document), 0);
  }, [pair, err]);

  useSpatialNav({ onBack: () => navigate("/tv", { replace: true }) });

  const base = siteBase();
  const link = pair ? `${base}#/activate?code=${pair.user_code}` : "";
  const shortLink = `${base.replace(/^https?:\/\//, "")}#/activate`;
  const mm = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;

  return (
    <div className="tv-page tv-signin" ref={rootRef}>
      <div className="tv-signin-text">
        <p className="tv-kicker">{SITE.name}</p>
        <h1 className="tv-signin-title">Sign in on your phone</h1>
        <ol className="tv-steps">
          <li>
            Scan the QR code, or go to <b className="tv-url">
              {shortLink.split("/").map((part, i, all) => (
                <React.Fragment key={i}>
                  {part}
                  {i < all.length - 1 && (
                    <>
                      /<wbr />
                    </>
                  )}
                </React.Fragment>
              ))}
            </b>
          </li>
          <li>Sign in to your account</li>
          <li>Enter this code:</li>
        </ol>
        {err ? (
          <p className="tv-error" role="alert">
            {err}
          </p>
        ) : (
          <div className="tv-code" aria-live="polite" aria-label={pair ? `Code ${pair.user_code.split("").join(" ")}` : "Getting a code"}>
            {pair ? pair.user_code : "······"}
          </div>
        )}
        <p className="tv-meta">
          {pair ? `This code works for ${mm}. This screen updates by itself.` : " "}
        </p>
        <div className="tv-actions">
          <button data-tv data-tv-autofocus={err ? "" : undefined} className="tv-btn tv-btn--ghost" onClick={newCode}>
            Get a new code
          </button>
          <button data-tv data-tv-autofocus={err ? undefined : ""} className="tv-btn tv-btn--ghost" onClick={() => navigate("/tv", { replace: true })}>
            Back
          </button>
        </div>
      </div>
      <div className="tv-signin-qr">{pair ? <QrSvg text={link} /> : <div className="tv-spinner" />}</div>
    </div>
  );
}
