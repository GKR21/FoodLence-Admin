import React, { useState } from "react";
import { CheckCircle2, Clock3, Inbox, XCircle } from "lucide-react";
import { utc } from "../utils/format";
import { reviewFeedback } from "../api/admin";

function ReportSummary({ item }) {
  return (
    <>
      <p className="identifier">Report {item.feedback_id}</p>
      <dl>
        {Object.entries({
          Status: item.status,
          Submitted: utc(item.created_at),
          Scan: item.scan_id,
          Scanned: utc(item.scanned_at),
          "Detected text": item.detected_text,
          "Automated match": item.prediction || "Unmatched",
          "Model version": item.ml_model_version || "Unrecorded",
          Confidence: "Unavailable",
        }).map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <h3>User report</h3>
      <p className="reportText">{item.report}</p>
      {item.status !== "pending" && (
        <>
          <h3>Review decision</h3>
          <b>{item.status} · {utc(item.reviewed_at)}</b>
          <p className="reportText">{item.review_reason || "No reason available"}</p>
        </>
      )}
    </>
  );
}

function ReviewDialog({ item, ingredients, tokens, close, saved, exit }) {
  const [accept, setAccept] = useState(true),
    [reason, why] = useState(""),
    [slug, choose] = useState(""),
    [error, fail] = useState(""),
    [busy, lock] = useState(false);
  async function submit(e) {
    e.preventDefault();
    lock(true);
    try {
      const entry = ingredients.find((i) => i.slug === slug);
      await reviewFeedback(tokens, item.feedback_id, {
        accepted: accept,
        reason: reason.trim(),
        corrected_ingredient_id: accept ? entry?.ingredient_id : null,
      });
      saved();
    } catch (e) {
      if ([401, 403].includes(e.status))
        return exit("Access expired or revoked.");
      fail(
        e.status === 409
          ? "This report was already handled. Refresh the queue."
          : "Unable to save this review.",
      );
      lock(false);
    }
  }
  return (
    <dialog open className="accountDialog">
      <h2>Report details</h2>
      <ReportSummary item={item} />
      {item.status === "pending" ? (
      <form onSubmit={submit}>
        <label>
          Decision
          <select
            value={accept ? "accepted" : "rejected"}
            onChange={(e) => setAccept(e.target.value === "accepted")}
          >
            <option value="accepted">Accept as correction</option>
            <option value="rejected">Reject report</option>
          </select>
        </label>
        {accept && (
          <label>
            Verified ingredient
            <select
              required
              value={slug}
              onChange={(e) => choose(e.target.value)}
            >
              <option value="">Choose canonical ingredient</option>
              {ingredients
                .filter((i) => i.is_active)
                .map((i) => (
                  <option key={i.ingredient_id} value={i.slug}>
                    {i.name} · {i.slug}
                  </option>
                ))}
            </select>
          </label>
        )}
        <label>
          Review reason
          <textarea
            required
            minLength={5}
            maxLength={1000}
            value={reason}
            onChange={(e) => why(e.target.value)}
          />
        </label>
        {error && <p role="alert">{error}</p>}
        <div className="row">
          <button
            type="button"
            className="outline"
            onClick={close}
            disabled={busy}
          >
            Cancel
          </button>
          <button
            className="primary"
            disabled={busy || reason.trim().length < 5 || (accept && !slug)}
          >
            {busy ? "Saving…" : "Save review"}
          </button>
        </div>
      </form>
      ) : <button className="outline" onClick={close}>Close</button>}
    </dialog>
  );
}

const queues = [
  ["pending", "Pending", Clock3],
  ["accepted", "Accepted", CheckCircle2],
  ["rejected", "Rejected", XCircle],
  ["all", "All reports", Inbox],
];

export default function FeedbackPage({ data, filter, change, tokens, ingredients, exit, saved }) {
  const [item, select] = useState(null);
  const counts = { ...data.counts, all: Object.values(data.counts).reduce((a, b) => a + b, 0) };
  return (
    <>
      <article className="queue">
        <h2>Ingredient reports</h2>
        <p>Reviewing a report leaves the original scan, model and catalog unchanged.</p>
        <div className="row queueFilters" role="group" aria-label="Feedback status">
          {queues.map(([status, label, Icon]) => (
            <button
              key={status}
              aria-pressed={status === filter.status}
              onClick={() => change({ status })}
            >
              <Icon /> {label} <b>{counts[status].toLocaleString()}</b>
            </button>
          ))}
        </div>
        {!data.items.length ? (
          <p className="note" role="status">No reports on this page.</p>
        ) : (
          <div className="scroll">
            <table aria-label="Ingredient reports">
              <thead>
                <tr>
                  {["Report", "Detected text", "Automated match", "User report", "Status", "Action"].map((x) => (
                    <th key={x} scope="col">{x}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.items.map((x) => (
                  <tr key={x.feedback_id}>
                    <td>
                      <b>#{x.feedback_id.slice(0, 8)}</b>
                      <p>{utc(x.created_at)}</p>
                    </td>
                    <td className="fragment">
                      {x.detected_text}
                      {x.is_precautionary && <p>Precautionary</p>}
                    </td>
                    <td className="fragment">
                      {x.prediction || "Unmatched"}
                      <p>{x.ml_model_version || "Unrecorded model"}</p>
                    </td>
                    <td className="fragment">
                      {x.report.length > 110 ? x.report.slice(0, 110) + "…" : x.report}
                    </td>
                    <td>
                      <span className={"badge " + x.status}>{x.status}</span>
                    </td>
                    <td>
                      <button className="detailsButton" onClick={() => select(x)}>
                        {x.status === "pending" ? "Review" : "Details"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <footer className="row">
          <button
            className="outline"
            disabled={filter.page === 1}
            onClick={() => change({ page: filter.page - 1 })}
          >
            Previous
          </button>
          Page {filter.page}
          <button
            className="outline"
            disabled={!data.has_more}
            onClick={() => change({ page: filter.page + 1 })}
          >
            Next
          </button>
        </footer>
      </article>
      {item && (
        <ReviewDialog
          item={item}
          ingredients={ingredients}
          tokens={tokens}
          exit={exit}
          close={() => select(null)}
          saved={saved}
        />
      )}
    </>
  );
}
