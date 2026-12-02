// src/tv/spatialNav.js
// Remote-control navigation: arrows move focus to the nearest item in that
// direction (by position on screen), OK/Enter presses it, Back goes back.
// Works with Fire TV, Android TV, Samsung (Tizen), LG (webOS) remotes and a
// keyboard. Focusable items are marked with data-tv.
import { useEffect } from "react";

export const KEYS = {
  left: [37, "ArrowLeft"],
  up: [38, "ArrowUp"],
  right: [39, "ArrowRight"],
  down: [40, "ArrowDown"],
  ok: [13, "Enter"],
  // Escape / Backspace (keyboard), 10009 Samsung, 461 LG, browser Back keys
  back: [27, 8, 10009, 461, "Escape", "Backspace", "GoBack", "BrowserBack"],
  playPause: [179, 415, 19, 10252, "MediaPlayPause", "MediaPlay", "MediaPause"],
  rewind: [412, 227, "MediaRewind"],
  forward: [417, 228, "MediaFastForward"],
};
export function keyIs(e, name) {
  const list = KEYS[name] || [];
  return list.includes(e.keyCode) || list.includes(e.key);
}

const visible = (el) => {
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden";
};
export const focusables = (root = document) =>
  Array.from(root.querySelectorAll("[data-tv]")).filter(
    (el) => !el.disabled && visible(el),
  );

export function focusFirst(root = document) {
  const auto = root.querySelector("[data-tv-autofocus]");
  const el = (auto && visible(auto) && auto) || focusables(root)[0];
  if (el) focusEl(el);
  return !!el;
}

export function focusEl(el) {
  el.focus({ preventScroll: true });
  el.scrollIntoView({ block: "nearest", inline: "nearest" });
  // Rows: keep the focused tile clear of the screen edge
  const row = el.closest("[data-tv-row]");
  if (row) {
    const r = el.getBoundingClientRect();
    const box = row.getBoundingClientRect();
    if (r.left < box.left + 60) row.scrollLeft -= box.left + 60 - r.left;
    else if (r.right > box.right - 60) row.scrollLeft += r.right - (box.right - 60);
  }
  const page = el.closest("[data-tv-page]") || document.scrollingElement;
  // The top area (logo bar, featured message): always show it from the top
  if (el.closest("[data-tv-top]")) {
    page.scrollTop = 0;
    return;
  }
  const rr = el.getBoundingClientRect();
  if (rr.top < 120) page.scrollTop -= 120 - rr.top;
  else if (rr.bottom > window.innerHeight - 60) page.scrollTop += rr.bottom - (window.innerHeight - 60);
}

// Nearest item in a direction: mostly along the direction, little sideways.
export function nearest(from, dir, items) {
  const a = from.getBoundingClientRect();
  const ax = a.left + a.width / 2;
  const ay = a.top + a.height / 2;
  let best = null;
  let bestScore = Infinity;
  for (const el of items) {
    if (el === from) continue;
    const b = el.getBoundingClientRect();
    const bx = b.left + b.width / 2;
    const by = b.top + b.height / 2;
    let main;
    let side;
    if (dir === "left") [main, side] = [a.left - b.right, Math.abs(ay - by)];
    else if (dir === "right") [main, side] = [b.left - a.right, Math.abs(ay - by)];
    else if (dir === "up") [main, side] = [a.top - b.bottom, Math.abs(ax - bx)];
    else [main, side] = [b.top - a.bottom, Math.abs(ax - bx)];
    if (main < -4) continue; // not in that direction
    // Up/down: prefer the item in the same column; stay in a row going left/right
    const score = Math.max(0, main) + side * (dir === "up" || dir === "down" ? 1.5 : 4);
    if (score < bestScore) {
      bestScore = score;
      best = el;
    }
  }
  return best;
}

// onBack: () => void | false (false = let the browser handle Back)
export function useSpatialNav({ onBack, onKey } = {}) {
  useEffect(() => {
    const handler = (e) => {
      if (onKey && onKey(e) === true) return;
      if (keyIs(e, "back")) {
        // Typing in a field: Backspace deletes a letter
        if (e.key === "Backspace" && /INPUT|TEXTAREA/.test(document.activeElement?.tagName))
          return;
        if (onBack && onBack() !== false) e.preventDefault();
        return;
      }
      const dir = ["left", "right", "up", "down"].find((d) => keyIs(e, d));
      if (!dir) return;
      e.preventDefault();
      const items = focusables();
      const cur = document.activeElement;
      if (!cur || !cur.hasAttribute("data-tv")) {
        focusFirst();
        return;
      }
      const next = nearest(cur, dir, items);
      if (next) focusEl(next);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onBack, onKey]);
}
