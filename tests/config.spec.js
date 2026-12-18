import { expect, test } from "@playwright/test";
import config from "../vite.config.js";

test("builds require a dedicated HTTPS API origin in every mode", () => {
  const previous = process.env.VITE_API_ORIGIN;
  const build = () => config({ command: "build", mode: "staging" });
  try {
    for (const invalid of [
      "", "http://api.example.test", "https://localhost", "https://127.0.0.2",
      "https://[::1]", "https://[::ffff:127.0.0.1]", "https://user@api.example.test",
      "https://api.example.test/path", "https://api.example.test?query=1",
    ]) {
      process.env.VITE_API_ORIGIN = invalid;
      expect(build).toThrow();
    }
    process.env.VITE_API_ORIGIN = "https://api.example.test/";
    const policy = build().plugins[0].transformIndexHtml()[0].attrs.content;
    expect(policy).toContain("connect-src https://api.example.test;");
  } finally {
    if (previous == null) delete process.env.VITE_API_ORIGIN;
    else process.env.VITE_API_ORIGIN = previous;
  }
});
