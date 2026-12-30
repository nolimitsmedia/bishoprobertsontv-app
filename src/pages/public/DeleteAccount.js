// src/pages/public/DeleteAccount.js
//
// Public page: how to delete your account (/delete-account), and the
// confirmation after deleting (/account-deleted). This page's address is the
// "delete account" link the Google Play Data safety form asks for.

import React from "react";
import { Link, useLocation } from "react-router-dom";
import { SITE } from "../../config/site";

const wrap = { maxWidth: 760, margin: "0 auto", padding: "48px 20px 64px", lineHeight: 1.6 };
const h1 = { fontSize: "clamp(26px, 4vw, 36px)", margin: "0 0 12px" };
const h2 = { fontSize: 20, margin: "28px 0 8px" };
// readable links on the dark site (the default blue is too dark on black)
const linkCss = `.da-page a { color: #c4b5fd; text-decoration: underline; text-underline-offset: 2px; }
.da-page a:hover { color: #ddd6fe; }`;

export default function DeleteAccount() {
  const { pathname } = useLocation();
  const name = SITE.name || "this site";

  if (pathname.includes("account-deleted")) {
    return (
      <main style={wrap} className="da-page">
        <style>{linkCss}</style>
        <h1 style={h1}>Your account has been deleted</h1>
        <p>
          Your {name} account and the information saved with it have been deleted.
          Thank you for watching with us.
        </p>
        <p>
          <Link to="/">Back to the home page</Link>
        </p>
      </main>
    );
  }

  return (
    <main style={wrap} className="da-page">
      <style>{linkCss}</style>
      <h1 style={h1}>Delete your {name} account</h1>
      <p>
        You can delete your {name} account yourself at any time on this website. It
        takes about a minute. (Accounts are the same on the website and the TV app.)
      </p>

      <h2 style={h2}>How to delete it</h2>
      <ol>
        <li>
          <Link to="/login?next=/account/delete">Sign in</Link> on this website.
        </li>
        <li>
          Open <strong>My Account</strong> from the Account menu, then{" "}
          <strong>Delete account</strong> under Settings (or go straight to{" "}
          <Link to="/account/delete">this page</Link> once signed in).
        </li>
        <li>
          Choose <strong>Delete my account…</strong>, enter your password and type DELETE
          to confirm.
        </li>
      </ol>

      <h2 style={h2}>What is deleted</h2>
      <p>
        Your account (name, email, phone, password), your watch progress, My List,
        playlists, live-service reminders, likes, comments and posts, live chat
        messages, and the TVs signed in to your account. Deletion is immediate and
        can't be undone.
      </p>

      <h2 style={h2}>What is kept</h2>
      <p>
        View counts for videos stay, without your name or account, so the ministry's
        totals stay correct.
      </p>

      <h2 style={h2}>Can't sign in?</h2>
      <p>
        Use <Link to="/forgot">Forgot password</Link> first, or send a request
        through our <Link to="/contact">Contact page</Link> from the email address on the
        account and we'll delete it for you. Staff and team accounts are deleted by the
        ministry: please use the Contact page.
      </p>
    </main>
  );
}
