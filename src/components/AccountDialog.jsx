import React, { useRef, useEffect, useState } from "react";
import { X, ShieldCheck, Ban, History } from "lucide-react";
import { getAccount, changeAccount } from "../api/admin";

function timestamp(value) {
  return value
    ? new Date(value).toLocaleString("en-GB", { timeZone: "UTC" }) + " UTC"
    : "No scans";
}

export default function AccountDialog({ account, tokens, close, saved, exit }) {
  const dialog = useRef(null);
  const [details, set] = useState(null);
  const [reason, edit] = useState("");
  const [confirm, ask] = useState(false);
  const [busy, lock] = useState(false);
  const [error, fail] = useState("");
  const [retry, refresh] = useState(0);
  const action = details?.is_active ? "Suspend" : "Reactivate";
  useEffect(() => {
    const el = dialog.current;
    el.showModal();
    return () => el.close();
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    getAccount(tokens, account.user_id, controller.signal)
      .then((value) => {
        if (controller.signal.aborted) return;
        if (value?.user_id !== account.user_id || !Array.isArray(value.history))
          throw new Error("Invalid account details");
        set(value);
      })
      .catch((e) => {
        if (controller.signal.aborted) return;
        if (e.status === 401 || e.status === 403)
          return exit("Access expired or revoked.");
        fail(
          e.status === 503
            ? "Account history requires the backend database migration."
            : "Account details unavailable. Try again.",
        );
      });
    return () => controller.abort();
  }, [retry, account.user_id, tokens, exit]);
  async function submit(e) {
    e.preventDefault();
    if (busy || !details?.manageable || reason.trim().length < 5) return;
    if (!confirm) {
      ask(true);
      return;
    }
    lock(true);
    try {
      const updated = await changeAccount(tokens, account.user_id, {
        active: !details.is_active,
        confirmed: true,
        reason: reason.trim(),
        version: details.version,
      });
      saved(updated.is_active);
    } catch (e) {
      if (e.status === 401) return exit("Session expired.");
      if (e.status === 403) return exit("Account access denied.");
      ask(false);
      edit("");
      set(null);
      fail(
        e.status === 409
          ? "This account has changed. Reload and check its status."
          : "Could not confirm the change. Reload the account before trying again.",
      );
    } finally {
      lock(false);
    }
  }
  return (
    <dialog
      className="accountDialog"
      aria-labelledby="member"
      ref={dialog}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <div className="row">
        <small>ACCOUNT DETAILS</small>
        <button
          className="icon"
          aria-label="Close details"
          disabled={busy}
          onClick={close}
        >
          <X />
        </button>
      </div>
      <h2 id="member">{details?.display_name ?? account.display_name}</h2>
      <p>{account.email}</p>
      <p className="identifier">{account.user_id}</p>
      {error ? (
        <>
          <p role="alert">{error}</p>
          <button
            className="outline"
            onClick={() => {
              fail("");
              refresh((n) => n + 1);
            }}
          >
            Reload account
          </button>
        </>
      ) : !details ? (
        <p role="status">Loading…</p>
      ) : (
        <>
          <dl>
            {Object.entries({
              Role: account.is_admin ? "Administrator" : "User",
              Status: details.is_active ? "Active" : "Inactive",
              Joined: timestamp(details.created_at),
              "Completed scans": details.scans,
              "Last scan": timestamp(details.last_scan),
            }).map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          {details.manageable ? (
            <form onSubmit={submit}>
              <h3>{action} account</h3>
              <p>
                {details.is_active
                  ? "This signs the user out on every device and blocks new sign-ins."
                  : "The user can sign in again. Previous sessions stay revoked."}
              </p>
              {confirm ? (
                <div className="confirm">
                  <b>
                    {action} {details.display_name}?
                  </b>
                  <p>{reason}</p>
                </div>
              ) : (
                <label>
                  Reason for change
                  <textarea
                    required
                    minLength={5}
                    maxLength={300}
                    value={reason}
                    onChange={(e) => edit(e.target.value)}
                    placeholder="At least 5 characters. Avoid personal or medical information."
                  />
                </label>
              )}
              <div className="row">
                {confirm && (
                  <button
                    type="button"
                    className="outline"
                    disabled={busy}
                    onClick={() => ask(false)}
                  >
                    Back
                  </button>
                )}
                <button
                  className={"primary " + (details.is_active ? "danger" : "")}
                  disabled={busy || reason.trim().length < 5}
                >
                  {details.is_active ? <Ban /> : <ShieldCheck />}
                  {busy
                    ? "Saving…"
                    : confirm
                      ? "Confirm " + action.toLowerCase()
                      : "Review change"}
                </button>
              </div>
            </form>
          ) : (
            <p>Access changes are limited to mobile users.</p>
          )}
          <h3 className="row">
            <History size={17} /> Recent account changes
          </h3>
          {!details.history.length && <p>No recorded status changes.</p>}
          {details.history.map((h) => (
            <div key={h.event_id} className="event">
              <b>
                {h.is_active ? "Reactivated" : "Suspended"} ·{" "}
                {h.actor || "Former administrator"}
              </b>
              <p>{timestamp(h.changed_at)}</p>
              <div>{h.reason}</div>
            </div>
          ))}
        </>
      )}
    </dialog>
  );
}
