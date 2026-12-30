// src/components/account/DeleteAccountCard.js
//
// "Delete my account" at the bottom of My Account (Google Play's account-
// deletion rule). Ordinary members delete their account themselves after
// typing their password and DELETE. Staff, admins and people who created
// content see why they can't, and to contact the ministry.

import React, { useEffect, useState } from "react";
import api from "../../api";
import { SITE } from "../../config/site";

const card = {
  marginTop: 28,
  padding: 20,
  borderRadius: 16,
  border: "1px solid rgba(239,68,68,0.35)",
  background: "rgba(239,68,68,0.06)",
};
const btnDanger = {
  background: "#dc2626",
  color: "#fff",
  border: 0,
  borderRadius: 10,
  padding: "10px 16px",
  fontWeight: 700,
  cursor: "pointer",
};
const btnPlain = {
  background: "transparent",
  color: "inherit",
  border: "1px solid rgba(148,163,184,0.5)",
  borderRadius: 10,
  padding: "10px 16px",
  fontWeight: 600,
  cursor: "pointer",
};
const input = {
  width: "100%",
  maxWidth: 360,
  padding: "10px 12px",
  borderRadius: 10,
  border: "1px solid rgba(148,163,184,0.5)",
  background: "rgba(15,23,42,0.6)",
  color: "inherit",
  fontSize: 15,
  boxSizing: "border-box",
};

export default function DeleteAccountCard() {
  const [check, setCheck] = useState(null); // { ok, reason }
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    let alive = true;
    api
      .get("/account-deletion")
      .then((r) => alive && setCheck(r.data))
      .catch((e) => alive && setCheck(e?.response?.data || { ok: false, reason: "" }));
    return () => {
      alive = false;
    };
  }, []);

  async function onDelete(e) {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      await api.post("/account-deletion", { password, confirm });
      localStorage.removeItem("token");
      sessionStorage.removeItem("token");
      window.location.hash = "#/account-deleted";
      window.location.reload();
    } catch (e2) {
      setErr(e2?.response?.data?.reason || "Couldn't delete the account. Please try again.");
      setBusy(false);
    }
  }

  if (!check) return null;

  return (
    <section style={card} aria-labelledby="del-acc-h">
      <h2 id="del-acc-h" style={{ margin: "0 0 6px", fontSize: 18 }}>
        Delete my account
      </h2>
      {!check.ok ? (
        <p style={{ margin: 0, opacity: 0.85 }}>
          {check.reason || `To delete this account, contact ${SITE.name || "the ministry"}.`}
        </p>
      ) : !open ? (
        <>
          <p style={{ margin: "0 0 12px", opacity: 0.85 }}>
            Permanently deletes your account, your watch progress, My List, playlists,
            reminders, comments and TV sign-ins. This can't be undone.
          </p>
          <button type="button" style={btnDanger} onClick={() => setOpen(true)}>
            Delete my account…
          </button>
        </>
      ) : (
        <form onSubmit={onDelete}>
          <p style={{ margin: "0 0 12px", opacity: 0.85 }}>
            This permanently deletes your {SITE.name || ""} account and everything
            saved with it. View counts stay, without your name.
          </p>
          <label style={{ display: "block", margin: "0 0 10px" }}>
            <span style={{ display: "block", fontSize: 13, marginBottom: 4 }}>Your password</span>
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={input}
              required
            />
          </label>
          <label style={{ display: "block", margin: "0 0 14px" }}>
            <span style={{ display: "block", fontSize: 13, marginBottom: 4 }}>
              Type DELETE to confirm
            </span>
            <input
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              style={input}
              autoComplete="off"
              required
            />
          </label>
          {err ? (
            <p role="alert" style={{ color: "#f87171", margin: "0 0 12px" }}>
              {err}
            </p>
          ) : null}
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button
              type="submit"
              style={{ ...btnDanger, opacity: busy || confirm !== "DELETE" ? 0.6 : 1 }}
              disabled={busy || confirm !== "DELETE" || !password}
            >
              {busy ? "Deleting…" : "Delete my account"}
            </button>
            <button type="button" style={btnPlain} onClick={() => setOpen(false)} disabled={busy}>
              Cancel
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
