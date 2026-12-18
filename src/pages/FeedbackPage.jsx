import React, { useState } from "react";
import { CheckCircle2, Clock3, Inbox, XCircle } from "lucide-react";
import { utc } from "../utils/format";
import ReviewDialog from "../components/ReviewDialog";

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
          "Match slug": item.slug || "Unavailable",
          "Mention ID": item.scan_ingredient_id || "Unavailable",
          Precautionary: item.is_precautionary == null
            ? "Unavailable" : item.is_precautionary ? "Yes" : "No",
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
      <p>Submitted by the user. Verify the claim against the catalog.</p>
      <p className="reportText">{item.report}</p>
      {item.status !== "pending" && (
        <>
          <h3>Review decision</h3>
          <b>
            {item.status} · {utc(item.reviewed_at)}
          </b>
          {item.status === "accepted" && (
            <p>The queue does not return the corrected ingredient.</p>
          )}
          <p className="reportText">
            {item.review_reason || "No reason available"}
          </p>
        </>
      )}
    </>
  );
}

const queues = [
  ["pending", "Pending", Clock3],
  ["accepted", "Accepted", CheckCircle2],
  ["rejected", "Rejected", XCircle],
  ["all", "All reports", Inbox],
];

export default function FeedbackPage({
  data,
  filter,
  change,
  tokens,
  exit,
  saved,
}) {
  const [item, select] = useState(null);
  const counts = {
    ...data.counts,
    all: Object.values(data.counts).reduce((a, b) => a + b, 0),
  };
  return (
    <>
      <article className="queue">
        <h2>Ingredient reports</h2>
        <p>
          Reviewing a report leaves the original scan, model and catalog
          unchanged.
        </p>
        <div
          className="row queueFilters"
          role="group"
          aria-label="Feedback status"
        >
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
          <p className="note" role="status">
            No reports on this page.
          </p>
        ) : (
          <div className="scroll">
            <table aria-label="Ingredient reports">
              <thead>
                <tr>
                  {[
                    "Report",
                    "Detected text",
                    "Automated match",
                    "Scan",
                    "Status",
                    "Action",
                  ].map((x) => (
                    <th key={x} scope="col">
                      {x}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.items.map((x) => (
                  <tr key={x.feedback_id}>
                    <td>
                      <b id={"report-" + x.feedback_id}>#{x.feedback_id.slice(0, 8)}</b>
                      <p>{utc(x.created_at)}</p>
                    </td>
                    <td className="fragment" data-label="Detected text">
                      {x.detected_text}
                      {x.is_precautionary && <p>Precautionary</p>}
                    </td>
                    <td className="fragment" data-label="Automated match">
                      {x.prediction || "Unmatched"}
                      <p>{x.ml_model_version || "Unrecorded model"}</p>
                    </td>
                    <td className="fragment" data-label="Scan">
                      #{x.scan_id.slice(0, 8)}
                      <p>{utc(x.scanned_at)}</p>
                    </td>
                    <td>
                      <span className={"badge " + x.status}>{x.status}</span>
                    </td>
                    <td>
                      <button
                        className="detailsButton"
                        aria-describedby={"report-" + x.feedback_id}
                        onClick={() => select(x)}
                      >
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
            disabled={!data.has_more || filter.page >= 100000}
            onClick={() => change({ page: filter.page + 1 })}
          >
            Next
          </button>
        </footer>
      </article>
      {item && (
        <ReviewDialog
          item={item}
          tokens={tokens}
          exit={exit}
          close={() => select(null)}
          saved={saved}
        >
          <ReportSummary item={item} />
        </ReviewDialog>
      )}
    </>
  );
}
