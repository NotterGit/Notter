export const APP_VERSION = "0.8.2";
export const BETA_HOSTS = ["dev.notter.su", "localhost:3001"];

export const DESKTOP_QUERY_PARAM = "desktop";
export const DESKTOP_COOKIE = "desktop";
export const DESKTOP_STORAGE_KEY = "desktop";
export const REDIRECT_COOKIE = "redirect";

export const isDevEnvironment = (
  host = typeof window !== "undefined" ? window.location.host : ""
): boolean => {
  const hostname = host.toLowerCase().replace(/:\d+$/, "");
  return hostname === "dev.notter.su" || hostname === "localhost" ||
    hostname === "127.0.0.1" || hostname === "[::1]";
};
