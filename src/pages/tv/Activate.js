// src/pages/tv/Activate.js
// #/activate — sign in a TV. The TV app shows a 6-character code (and a QR
// code that opens this page with ?code=…). The viewer signs in here, enters
// the code, and the TV is signed in within seconds.
import React, { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import api from "../../api";
import AuthShell from "../../components/auth/AuthShell";
import { SITE } from "../../config/site";

const CODE_LEN = 6;
const clean = (v) =>
  String(v || "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, CODE_LEN);

function signedIn() {
  try {
    return !!(localStorage.getItem("token") || sessionStorage.getItem("token"));
  } catch {
    return false;
  }
}

export default function Activate() {
  const location = useLocation();
  const fromLink = useMemo(
    () => clean(new URLSearchParams(location.search).get("code")),
    [location.search],
  );
  const [code, setCode] = useState(fromLink);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [done, setDone] = useState(null); // { name }
  const isIn = signedIn();

  useEffect(() => setCode(fromLink), [fromLink]);

  async function submit(e) {
    e.preventDefault();
    setErr("");
    const c = clean(code);
    if (c.length !== CODE_LEN) {
      setErr(`Enter the ${CODE_LEN}-character code shown on your TV.`);
      return;
    }
    setBusy(true);
    try {
      const { data } = await api.post("/devices/activate", { user_code: c });
      setDone({ name: data?.device?.name || "Your TV" });
    } catch (e2) {
      if (e2?.response?.status === 401)
        setErr("Your sign-in has expired. Please sign in again.");
      else
        setErr(
          e2?.response?.data?.message ||
            "That code didn't work. Please try again.",
        );
    } finally {
      setBusy(false);
    }
  }

  const next = `/activate${code ? `?code=${clean(code)}` : ""}`;

  return (
    <AuthShell
      headline={`Watch ${SITE.name} on your TV`}
      points={[
        "Open the app on your TV and choose Sign in",
        "Enter the code your TV shows",
        "Your TV signs in by itself",
      ]}
      title={done ? "Your TV is signed in" : "Sign in a TV"}
      subtitle={
        done
          ? ""
          : isIn
            ? `Enter the ${CODE_LEN}-character code shown on your TV.`
            : "First, sign in to your account."
      }
      footer={
        <Link to="/account/apps" className="as-link">
          Manage your TVs
        </Link>
      }
    >
      {done ? (
        <>
          <div className="as-success" role="status">
            {done.name} will be signed in within a few seconds. You can close
            this page.
          </div>
          <Link to="/" className="as-btn" style={{ textAlign: "center" }}>
            Back to {SITE.name}
          </Link>
        </>
      ) : !isIn ? (
        <Link
          to={`/login?next=${encodeURIComponent(next)}`}
          className="as-btn"
          style={{ textAlign: "center" }}
        >
          Sign in to continue
        </Link>
      ) : (
        <form className="as-form" onSubmit={submit} noValidate>
          {err ? (
            <div className="as-alert" role="alert">
              {err}
            </div>
          ) : null}
          <label className="as-label" htmlFor="tv-code">
            Code on your TV
          </label>
          <input
            id="tv-code"
            className="as-input"
            value={code}
            onChange={(e) => setCode(clean(e.target.value))}
            placeholder="ABC123"
            autoComplete="one-time-code"
            autoCapitalize="characters"
            spellCheck={false}
            inputMode="text"
            maxLength={CODE_LEN + 1}
            autoFocus={!fromLink}
            style={{
              fontSize: 28,
              fontWeight: 800,
              letterSpacing: "0.35em",
              textAlign: "center",
              textTransform: "uppercase",
            }}
          />
          <button
            className="as-btn"
            disabled={busy}
            aria-busy={busy ? "true" : "false"}
          >
            {busy ? "Signing in your TV…" : "Sign in TV"}
          </button>
        </form>
      )}
    </AuthShell>
  );
}
