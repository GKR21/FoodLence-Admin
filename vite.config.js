import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode, command }) => {
  const origin = loadEnv(mode, process.cwd()).VITE_API_ORIGIN;
  if ((command === "build" || mode === "production") && !origin) {
    throw new Error("Set VITE_API_ORIGIN to the public HTTPS API origin");
  }
  if (origin) {
    const url = new URL(origin);
    if (
      url.protocol !== "https:" ||
      /(^|\.)localhost\.?$|^127\.|^0\.0\.0\.0$|^\[::(1|ffff:7f[\da-f]{2}:[\da-f]+)?\]$/.test(url.hostname) ||
      url.origin !== origin.replace(/\/+$/, "")
    ) {
      throw new Error(
        "VITE_API_ORIGIN must be an HTTPS origin without a path or credentials",
      );
    }
  }
  const local = "http://127.0.0.1:8000";
  return {
    server: { proxy: { "/api": local, "/health": local } },
    plugins: [
      {
        name: "admin-content-policy",
        apply: "build",
        transformIndexHtml() {
          return [{
            tag: "meta",
            injectTo: "head-prepend",
            attrs: {
              "http-equiv": "Content-Security-Policy",
              content: [
                "default-src 'self'",
                "connect-src " + new URL(origin).origin,
                "style-src 'self' 'unsafe-inline'",
                "img-src 'self' data:",
                "object-src 'none'",
                "form-action 'none'",
                "base-uri 'none'",
              ].join("; "),
            },
          }];
        },
      },
    ],
  };
});
