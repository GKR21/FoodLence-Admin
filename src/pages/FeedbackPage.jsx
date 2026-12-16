import React, { useState } from "react";
import { Check, X } from "lucide-react";
import MetricCards from "../components/MetricCards";
import { num } from "../utils/format";
import { reviewFeedback } from "../api/admin";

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
      <form onSubmit={submit}>
        <h2>Review report</h2>
        <p>
          “{item.detected_text}” · Current match:{" "}
          {item.prediction || "Unmatched"}
        </p>
        <p>{item.report}</p>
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
                    {i.canonical_name} · {i.slug}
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
    </dialog>
  );
}

export default function FeedbackPage({
  data,
  filter,
  change,
  tokens,
  ingredients,
  exit,
  saved,
}) {
  const [item, select] = useState(null);
  return (
    <>
      <MetricCards
        items={[
          [
            "Pending reports",
            data.counts.pending,
            Check,
            "Awaiting administrator review",
          ],
          ["Accepted", data.counts.accepted, Check, "Corrections recorded"],
          ["Rejected", data.counts.rejected, X, "Reports not accepted"],
          ["This page", num(data.items.length), Check, "Reports shown"],
        ]}
      />
      <article>
        <div className="row">
          <h2>Ingredient reports</h2>
          <select
            aria-label="Feedback status"
            value={filter.status}
            onChange={(e) => change({ status: e.target.value })}
          >
            <option value="pending">Pending</option>
            <option value="accepted">Accepted</option>
            <option value="rejected">Rejected</option>
            <option value="all">All reports</option>
          </select>
        </div>
        <p>
          Accepted corrections are review records only. They do not change the
          scan result or train the model automatically.
        </p>
        {!data.items.length ? (
          <p>No reports in this queue.</p>
        ) : (
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  {[
                    "Reported",
                    "Ingredient",
                    "Current match",
                    "Report",
                    "Status",
                    "Action",
                  ].map((x) => (
                    <th key={x}>{x}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.items.map((x) => (
                  <tr key={x.feedback_id}>
                    <td>{new Date(x.created_at).toLocaleDateString()}</td>
                    <td>
                      {x.detected_text}
                      {x.is_precautionary && <p>Precautionary</p>}
                    </td>
                    <td>{x.prediction || "Unmatched"}</td>
                    <td className="fragment">
                      {x.report}
                      <p>By {x.reporter}</p>
                    </td>
                    <td>{x.status}</td>
                    <td>
                      {x.status === "pending" && (
                        <button
                          className="detailsButton"
                          onClick={() => select(x)}
                        >
                          Review
                        </button>
                      )}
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
          saved={() => {
            select(null);
            saved();
          }}
        />
      )}
    </>
  );
}
