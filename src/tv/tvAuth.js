// src/tv/tvAuth.js
// TV sign-in: the TV shows a code, the viewer enters it on their phone
// (server: routes/devices.js). The TV keeps a 1-day pass in "token" (so every
// API call is signed in as usual) and a private renewal key in "tv_refresh".
import api, { setToken, clearToken } from "../api";

const REFRESH_KEY = "tv_refresh";
const read = (k) => {
  try {
    return localStorage.getItem(k) || "";
  } catch {
    return "";
  }
};
const write = (k, v) => {
  try {
    if (v) localStorage.setItem(k, v);
    else localStorage.removeItem(k);
  } catch {
    /* storage unavailable */
  }
};

export const isSignedIn = () => !!read("token");

export function deviceType() {
  const ua = (typeof navigator !== "undefined" && navigator.userAgent) || "";
  if (/AFT[A-Z0-9]/.test(ua) || /Silk/.test(ua)) return "firetv";
  if (/Tizen/i.test(ua)) return "samsung";
  if (/Web0S|webOS|NetCast/i.test(ua)) return "lg";
  if (/GoogleTV|Chromecast/i.test(ua)) return "googletv";
  if (/Android/.test(ua) && /TV|AFT|BRAVIA|SMART-TV/i.test(ua)) return "androidtv";
  return "web";
}

export async function startPairing() {
  const { data } = await api.post("/devices/pair", { device_type: deviceType() });
  return data; // { device_code, user_code, expires_in, poll_interval }
}

// → "pending" | "linked" | "expired"
export async function pollPairing(deviceCode) {
  const { data } = await api.get("/devices/poll", { params: { device_code: deviceCode } });
  if (data?.status === "linked" && data.token && data.refresh_token) {
    setToken(data.token, true);
    write(REFRESH_KEY, data.refresh_token);
    return "linked";
  }
  return data?.status === "pending" ? "pending" : "expired";
}

// Renew the 1-day pass. → true (renewed), false (signed out), null (offline).
let renewing = null;
export function renewSignIn() {
  const key = read(REFRESH_KEY);
  if (!key) return Promise.resolve(isSignedIn() ? true : false);
  if (!renewing) {
    renewing = api
      .post("/devices/refresh", { refresh_token: key })
      .then(({ data }) => {
        if (data?.token) setToken(data.token, true);
        return true;
      })
      .catch((e) => {
        const s = e?.response?.status;
        if (s === 401 || s === 400) {
          signOut();
          return false;
        }
        return null; // network trouble: keep what we have
      })
      .finally(() => {
        renewing = null;
      });
  }
  return renewing;
}

export function signOut() {
  write(REFRESH_KEY, "");
  clearToken();
}
