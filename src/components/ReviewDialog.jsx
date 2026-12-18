import React, { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { getCatalog, reviewFeedback } from "../api/admin";

export default function ReviewDialog({
  item,
  tokens,
  close,
  saved,
  exit,
  children,
}) {
  const dialog = useRef(null);
  const [confirm, setConfirm] = useState(false);
  const summary = useRef(null);
  const action = useRef(null);
  const [decision, decide] = useState("");
  const [reason, setReason] = useState("");
  const [query, search] = useState("");
  const [ingredient, choose] = useState("");
  const [catalog, setCatalog] = useState(null);
  const [catalogError, setCatalogError] = useState(false);
  const [retry, retryCatalog] = useState(0);
  const [error, fail] = useState("");
  const [busy, lock] = useState(false);
  const accept = decision === "accepted";

  useEffect(() => {
    const el = dialog.current;
    el.showModal();
    return () => el.close();
  }, []);

  useEffect(() => {
    if (!accept) return;
    setCatalogError(false);
    const ctl = new AbortController();
    getCatalog(tokens, ctl.signal)
      .then(({ ingredients }) => {
        if (!ctl.signal.aborted)
          setCatalog(ingredients.filter((i) => i.is_active));
      })
      .catch((e) => {
        if (ctl.signal.aborted) return;
        if ([401, 403].includes(e.status))
          return exit("Access expired or revoked.");
        setCatalogError(true);
      });
    return () => ctl.abort();
  }, [accept, tokens, retry, exit]);

  useEffect(() => {
    if (confirm) summary.current?.focus();
    else if (decision) action.current?.focus();
  }, [confirm]);

  const term = query.trim().toLowerCase();
  const matches = (catalog ?? []).filter((item) =>
    [item.name, item.slug, item.e_number, ...(item.aliases ?? [])].some((text) =>
      text?.toLowerCase().includes(term),
    ),
  );
  const selected = matches.find((i) => i.ingredient_id === ingredient);
  const valid = decision && reason.trim().length >= 5 && (!accept || selected);
  async function submit(e) {
    e.preventDefault();
    if (!valid || busy || item.status !== "pending") return;
    fail("");
    if (!confirm) {
      setConfirm(true);
      return;
    }
    lock(true);
    try {
      const result = await reviewFeedback(tokens, item.feedback_id, {
        accepted: accept,
        reason: reason.trim(),
        corrected_ingredient_id: accept ? selected.ingredient_id : null,
      });
      saved(
        "Report #" +
          result.feedback_id.slice(0, 8) +
          " was " +
          result.status +
          ".",
      );
    } catch (e) {
      if ([401, 403].includes(e.status))
        return exit("Access expired or revoked.");
      if ([404, 409].includes(e.status)) {
        saved(
          "The report or ingredient changed. Refreshing the queue. Check the latest decision before continuing.",
          true,
        );
        return;
      }
      if (e.status === 422) {
        setConfirm(false);
        fail("Check the selected ingredient and enter a reason of 5–1,000 characters.");
        lock(false);
        return;
      }
      // The server may have committed the decision before the connection failed.
      saved(
        "Could not confirm the decision for #" + item.feedback_id.slice(0, 8) +
          ". Check All reports for the latest status before trying again.",
        true,
      );
    }
  }

  return (
    <dialog
      ref={dialog}
      className="accountDialog review"
      aria-labelledby="reviewTitle"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <div className="row">
        <h2 id="reviewTitle">
          {item.status === "pending" ? "Review report" : "Report details"}
        </h2>
        <button
          className="icon"
          aria-label="Close report"
          onClick={close}
          disabled={busy}
        >
          <X />
        </button>
      </div>
      {children}
      {item.status === "pending" && (
        <form onSubmit={submit}>
          <fieldset hidden={confirm} disabled={confirm || busy}>
            <legend>Decision</legend>
            <div className="row">
              {["accepted", "rejected"].map((value) => (
                <button
                  key={value}
                  type="button"
                  className="outline"
                  aria-pressed={decision === value}
                  onClick={() => {
                    if (decision === value) return;
                    decide(value);
                    search("");
                    choose("");
                    setCatalog(null);
                    fail("");
                  }}
                >
                  {value === "accepted" ? "Accept correction" : "Reject report"}
                </button>
              ))}
            </div>
            {accept &&
              (catalogError || catalog?.length === 0 ? (
                <div role="alert">
                  {catalogError
                    ? "Could not load the catalog. Check your connection and retry."
                    : "No active ingredients available."}
                  <button
                    type="button"
                    className="outline"
                    onClick={() => {
                      setCatalog(null);
                      retryCatalog((n) => n + 1);
                    }}
                  >
                    Retry catalog
                  </button>
                </div>
              ) : catalog === null ? (
                <p role="status">Loading catalog…</p>
              ) : (
                <>
                  <label>
                    Find an ingredient
                    <input
                      type="search"
                      placeholder="Name, alias, slug or E-number"
                      value={query}
                      onChange={(e) => {
                        search(e.target.value);
                        choose("");
                      }}
                    />
                  </label>
                  <label>
                    Canonical ingredient
                    <select
                      required
                      disabled={!matches.length}
                      value={ingredient}
                      onChange={(e) => choose(e.target.value)}
                    >
                      <option value="">Choose an active ingredient</option>
                      {matches.map((i) => (
                        <option key={i.ingredient_id} value={i.ingredient_id}>
                          {i.name} · {i.slug}
                        </option>
                      ))}
                    </select>
                  </label>
                  {!matches.length && (
                    <p role="status">No matching active ingredients.</p>
                  )}
                </>
              ))}
            <label>
              Review reason
              <textarea
                required
                minLength={5}
                maxLength={1000}
                placeholder="Explain your decision in 5–1,000 characters."
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </label>
          </fieldset>
          {confirm && (
            <section className="confirm" aria-labelledby="confirmReview">
              <h3 id="confirmReview" tabIndex={-1} ref={summary}>
                {accept ? "Accept correction" : "Reject report"} for #{item.feedback_id.slice(0, 8)}?
              </h3>
              {accept && (
                <p>Catalog correction <b>{selected.name} · {selected.slug}</b></p>
              )}
              <p className="reportText">{reason.trim()}</p>
              <p>The decision is final. The original scan will stay unchanged.</p>
            </section>
          )}
          {error && <p role="alert">{error}</p>}
          <div className="row">
            <button
              type="button"
              className="outline"
              onClick={() => confirm ? setConfirm(false) : close()}
              disabled={busy}
            >
              {confirm ? "Back" : "Cancel"}
            </button>
            <button ref={action} className="primary" disabled={busy || !valid}>
              {busy ? "Saving…" : confirm ? "Save review" : "Check decision"}
            </button>
          </div>
        </form>
      )}
    </dialog>
  );
}
