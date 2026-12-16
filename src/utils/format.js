export const date = (value) =>
  new Date(value).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
export const percent = (n) =>
  Number.isFinite(n) ? (n * 100).toFixed(2) + "%" : "—";
export const num = (n) => n?.toLocaleString() ?? "—";
export const ratio = (n, total) =>
  total ? ((100 * n) / total).toFixed(1) + "%" : "—";

export const utc = (value) =>
  value && Number.isFinite(Date.parse(value))
    ? new Date(value).toISOString().slice(0, 16).replace("T", " ") + " UTC"
    : "Unavailable";
