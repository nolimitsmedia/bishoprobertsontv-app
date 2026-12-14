// src/tv/TvApp.js
// The TV app: #/tv on any TV browser (Fire TV Silk, Samsung, LG, Android TV),
// and the start page of the installable Fire TV / Android TV app.
// Built for a remote control: big tiles, arrows, OK and Back.
import React, { useEffect } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { renewSignIn } from "./tvAuth";
import TvHome from "./TvHome";
import TvSignIn from "./TvSignIn";
import TvPlayer from "./TvPlayer";
import TvLive from "./TvLive";
import TvSearch from "./TvSearch";
import "./Tv.css";

export default function TvApp() {
  useEffect(() => {
    document.documentElement.classList.add("tv-mode");
    // The TV's sign-in pass lasts a day: renew now and twice a day.
    renewSignIn();
    const t = window.setInterval(renewSignIn, 6 * 60 * 60 * 1000);
    return () => {
      window.clearInterval(t);
      document.documentElement.classList.remove("tv-mode");
    };
  }, []);

  return (
    <div className="tv-root">
      <Routes>
        <Route index element={<TvHome />} />
        <Route path="signin" element={<TvSignIn />} />
        <Route path="watch/:id" element={<TvPlayer />} />
        <Route path="live" element={<TvLive />} />
        <Route path="search" element={<TvSearch />} />
        <Route path="*" element={<Navigate to="/tv" replace />} />
      </Routes>
    </div>
  );
}
