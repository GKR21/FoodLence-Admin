import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  const origin = loadEnv(mode, process.cwd()).VITE_API_ORIGIN;
  if (mode === "production" && !origin) {
    throw new Error("Set VITE_API_ORIGIN to the public HTTPS API origin");
  }
  if (origin) {
    const url = new URL(origin);
    if (
      url.protocol !== "https:" ||
      /(^|\.)localhost\.?$|^127\.|^0\.0\.0\.0$|^\[::1\]$/.test(url.hostname) ||
      url.origin !== origin.replace(/\/+$/, "")
    ) {
      throw new Error(
        "VITE_API_ORIGIN must be an HTTPS origin without a path or credentials",
      );
    }
  }
  const local = "http://127.0.0.1:8000";
  return { server: { proxy: { "/api": local, "/health": local } } };
});
