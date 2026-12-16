const apiOrigin = (import.meta.env.VITE_API_ORIGIN || "").replace(/\/+$/, "");
async function api(path, tokens, body, signal) {
  const response = await fetch(apiOrigin + "/api/v1/" + path, {
    method: body ? "POST" : "GET",
    signal,
    cache: "no-store",
    headers: {
      ...(tokens && { Authorization: "Bearer " + tokens.access_token }),
      ...(body && { "Content-Type": "application/json" }),
    },
    body: JSON.stringify(body),
  });
  if (!response.ok)
    throw Object.assign(new Error(), { status: response.status });
  if (response.status !== 204) return response.json();
}

export function logout(tokens) {
  return api("auth/logout", tokens, { refresh_token: tokens.refresh_token });
}

export function login(fields) {
  return api("auth/admin/login", null, {
    ...fields,
    device_name: "FoodLence Admin",
  });
}
export function getOverview(tokens, days = 7, signal) {
  return api("admin/overview?days=" + days, tokens, undefined, signal);
}
export function searchUsers(tokens, filter, signal) {
  return api("admin/users/search", tokens, filter, signal);
}
export function getAccount(tokens, id, signal) {
  return api("admin/users/" + id, tokens, undefined, signal);
}
export function changeAccount(tokens, id, body) {
  return api("admin/users/" + id + "/status", tokens, body);
}
export function getPredictions(tokens, days, filter, signal) {
  const params = new URLSearchParams({
    days,
    kind: filter.kind,
    page: filter.page,
  });
  if (filter.version !== "*") params.set("version", filter.version);
  return api("admin/predictions?" + params, tokens, undefined, signal);
}
export function getCatalog(tokens, signal) {
  return api("admin/kb", tokens, undefined, signal);
}
export function getHistory(tokens, before, signal) {
  return api(
    "admin/kb/history" + (before ? "?before=" + before : ""),
    tokens,
    undefined,
    signal,
  );
}
export function saveKnowledge(tokens, body) {
  return api("admin/kb/changes", tokens, body);
}
export function getFeedback(tokens, status, page, signal) {
  return api(
    "admin/feedback?" + new URLSearchParams({ status, page }),
    tokens,
    undefined,
    signal,
  );
}
export function reviewFeedback(tokens, id, body) {
  return api("admin/feedback/" + id + "/review", tokens, body);
}
