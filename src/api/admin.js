const apiOrigin = (import.meta.env.VITE_API_ORIGIN || "").replace(/\/+$/, "");
async function api(path, tokens, body, signal) {
  const timeout = AbortSignal.timeout(30000);
  const response = await fetch(apiOrigin + "/api/v1/" + path, {
    method: body ? "POST" : "GET",
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    redirect: "error",
    credentials: "omit",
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

export async function login(fields) {
  const session = await api("auth/admin/login", null, {
    ...fields,
    device_name: "FoodLence Admin",
  });
  const { user, tokens } = session ?? {};
  if (
    typeof tokens?.access_token !== "string" || !tokens.access_token.trim() ||
    typeof tokens.refresh_token !== "string" || !tokens.refresh_token.trim() ||
    !Number.isSafeInteger(tokens.expires_in) || tokens.expires_in <= 0 ||
    typeof user?.display_name !== "string" || !user.display_name.trim()
  ) throw new Error("Invalid sign-in response");
  if (
    user.is_active !== true || !Array.isArray(user.roles) ||
    user.roles.length !== 1 || user.roles[0] !== "ADMIN"
  ) {
    logout(tokens).catch(() => {});
    throw Object.assign(new Error(), { status: 403 });
  }
  return { user: { display_name: user.display_name }, tokens };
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
export async function changeAccount(tokens, id, body) {
  const result = await api("admin/users/" + id + "/status", tokens, body);
  if (result?.user_id !== id || result.is_active !== body.active)
    throw new Error("Unconfirmed account change");
  return result;
}
export function flaggedCount(data, kind) {
  return kind === "all" ? data.low + data.unmatched : data[kind];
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
export async function saveKnowledge(tokens, body) {
  const result = await api("admin/kb/changes", tokens, body);
  if (!Number.isSafeInteger(result?.version) || result.version <= body.version)
    throw new Error("Unconfirmed catalog change");
  return result;
}
export function getFeedback(tokens, status, page, signal) {
  return api(
    "admin/feedback?" + new URLSearchParams({ status, page }),
    tokens,
    undefined,
    signal,
  );
}
export async function reviewFeedback(tokens, id, body) {
  const result = await api("admin/feedback/" + id + "/review", tokens, body);
  const expected = body.accepted ? "accepted" : "rejected";
  if (result?.feedback_id !== id || result.status !== expected)
    throw new Error("Unconfirmed review");
  return result;
}

export async function getReadiness(signal) {
  const response = await fetch(apiOrigin + "/health/ready", {
    signal,
    redirect: "error",
    cache: "no-store",
    credentials: "omit",
  });
  if (!response.ok && response.status !== 503)
    throw new Error("Health unavailable");
  const data = await response.json();
  // Only expose known public fields. Diagnostics can include internal exceptions.
  const connected = data.database?.connected;
  return {
    status:
      response.status === 503 || data.status === "degraded"
        ? "Degraded"
        : data.status === "ready"
          ? "Ready"
          : "Unavailable",
    database:
      connected === true
        ? "Connected"
        : connected === false
          ? "Disconnected"
          : null,
    model:
      typeof data.ml_model_version === "string" ? data.ml_model_version : null,
    engine:
      data.engine_mode === "ml_hybrid"
        ? "Hybrid"
        : data.engine_mode === "kb_deterministic"
          ? "Knowledge base"
          : null,
    timestamp: data.timestamp,
  };
}
