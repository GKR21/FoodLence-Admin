import React, { useState } from "react";
import {
  ChartNoAxesCombined,
  ShieldCheck,
  TriangleAlert,
  Target,
  ExternalLink,
} from "lucide-react";
import MetricCards from "../components/MetricCards";
import reports from "../data/benchmark.json";
import { percent, utc } from "../utils/format";

function Matrix({ model }) {
  const [query, search] = useState("");
  const [coverage, setCoverage] = useState("all");
  const [compare, setCompare] = useState("");
  const options = reports.filter((r) =>
    r.version !== model.version && r.testHash && r.testHash === model.testHash,
  );
  const baseline = options.find((r) => r.version === compare);
  const scores = new Map(baseline?.index.map((c) => [c.slug, c]));
  function delta(row) {
    const previous = scores.get(row.slug);
    if (!row.support || previous?.support !== row.support ||
        !Number.isFinite(row.f1) || !Number.isFinite(previous.f1)) return null;
    return (row.f1 - previous.f1) * 100;
  }
  const term = query.trim().toLowerCase().replaceAll(" ", "_");
  const rows = model.index.filter((c) => {
    if (!c.slug.includes(term) && String(c.index) !== term) return false;
    if (coverage === "changed") {
      const difference = delta(c);
      return difference !== null && difference !== 0;
    }
    if (coverage === "missing") return c.support === 0;
    if (coverage === "errors")
      return c.support > 0 && Number.isFinite(c.f1) && c.f1 < 1;
    return true;
  });
  if (coverage === "errors") rows.sort((a, b) => a.f1 - b.f1 || a.index - b.index);
  const path = "/matrices/" + model.release + ".png";
  return (
    <article className="matrix">
      <div className="row">
        <h2>Confusion matrix</h2>
        <a href={path} target="_blank" rel="noreferrer">
          Full size <ExternalLink size={15} />
        </a>
      </div>
      <p>
        Find the class number for each axis. A dash indicates no test examples.
      </p>
      <div className="matrixGrid">
        <a href={path} target="_blank" rel="noreferrer">
          <img src={path} alt={"Confusion matrix for v" + model.release} />
        </a>
        <div>
          <div className="row classFilters">
            <input
              type="search"
              aria-label="Search class index"
              placeholder="Class number or ingredient"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
            <select
              aria-label="Filter classes"
              value={coverage}
              onChange={(e) => setCoverage(e.target.value)}
            >
              <option value="all">All classes</option>
              <option value="errors">F1 below 100%, lowest first</option>
              <option value="missing">No test examples</option>
              {baseline && <option value="changed">Changed F1</option>}
            </select>
            <select
              aria-label="Compare F1 with"
              value={compare}
              onChange={(e) => {
                setCompare(e.target.value);
                if (coverage === "changed") setCoverage("all");
              }}
            >
              <option value="">Compare F1 with…</option>
              {options.map((r) => (
                <option value={r.version} key={r.version}>v{r.release}</option>
              ))}
            </select>
          </div>
          {baseline && (
            <p>
              F1 change from v{baseline.release} to v{model.release} in percentage
              points. Only classes with equal, nonzero support are compared.
            </p>
          )}
          <p role="status">
            {rows.length} of {model.index.length} classes
          </p>
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Class</th>
                  <th>Rows</th>
                  <th>Precision</th>
                  <th>Recall</th>
                  <th aria-sort={coverage === "errors" ? "ascending" : "none"}>
                    F1
                  </th>
                  {baseline && <th scope="col">F1 change</th>}
                </tr>
              </thead>
              <tbody>
                {rows.map((c) => (
                  <tr key={c.index}>
                    <td>{c.index}</td>
                    <td>{c.slug}</td>
                    <td>{c.support}</td>
                    {["precision", "recall", "f1"].map((k) => (
                      <td key={k}>{c.support ? percent(c[k]) : "—"}</td>
                    ))}
                    {baseline && (
                      <td>{delta(c) == null ? "—" : delta(c).toFixed(2) + " pp"}</td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
            {!rows.length && <p>No matching classes.</p>}
          </div>
        </div>
      </div>
    </article>
  );
}

export default function ModelQualityPage() {
  const [m, choose] = useState(reports[0]);
  const shown = m.pairs.reduce((sum, p) => sum + p.count, 0);
  return (
    <>
      <div className="versions row" aria-label="Saved model version">
        {reports.map((r) => (
          <button
            key={r.version}
            aria-pressed={m === r}
            onClick={() => choose(r)}
          >
            v{r.release}
          </button>
        ))}
      </div>
      <MetricCards
        items={[
          [
            "Accuracy",
            percent(m.accuracy),
            Target,
            m.rows + " internal test rows",
          ],
          [
            "Macro F1",
            percent(m.f1),
            ChartNoAxesCombined,
            m.classes + " represented classes",
          ],
          [
            "Allergen recall",
            percent(m.recall),
            ShieldCheck,
            m.allergenClasses + " allergen classes",
          ],
          ["Test errors", m.errors, TriangleAlert, "Incorrect predictions"],
        ]}
      />
      <article>
        <h2>Model comparison</h2>
        <p>
          Each model picks its highest scoring label on the same internal test
          split without confidence filtering or knowledge base fallback.
        </p>
        <details className="methodology">
          <summary>Evaluation source and metric definitions</summary>
          <p>Model {m.version}</p>
          <p>
            Snapshot imported {utc(m.importedAt)} from the saved backend
            evaluation. Evaluation time unavailable.
          </p>
          <p>
            Internal OCR test split · SHA-256 <code>{m.testHash}</code>
          </p>
          <dl>
            <dt>Accuracy</dt>
            <dd>
              Share of test rows where the top prediction matched the expected
              class.
            </dd>
            <dt>Macro F1</dt>
            <dd>
              Mean of individual F1 scores across classes with test examples.
              Each class counts equally.
            </dd>
            <dt>Allergen recall</dt>
            <dd>
              Recall reported for the {m.allergenClasses} allergen classes in
              the test set.
            </dd>
            <dt>CPU p95</dt>
            <dd>Processing time at the 95th percentile for one phrase.</dd>
          </dl>
        </details>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                {[
                  "Version",
                  "Accuracy",
                  "Macro F1",
                  "Precision¹",
                  "Recall¹",
                  "Weighted F1",
                  "Allergen recall",
                  "Errors",
                  "CPU p95",
                ].map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {reports.map((r) => (
                <tr
                  key={r.version}
                  className={m === r ? "selectedVersion" : ""}
                >
                  <td>
                    <button onClick={() => choose(r)}>v{r.release}</button>
                  </td>
                  {[
                    r.accuracy,
                    r.f1,
                    r.precision,
                    r.macroRecall,
                    r.weighted,
                    r.recall,
                  ].map((v, i) => (
                    <td key={i}>{percent(v)}</td>
                  ))}
                  <td>{r.errors}</td>
                  <td>
                    {Number.isFinite(r.latency)
                      ? r.latency.toFixed(2) + " ms"
                      : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="note">
          ¹ Macro averages. CPU time is per phrase. Reused test data and
          repeated phrases can inflate these scores. Live accuracy requires
          independently checked labels.
        </p>
      </article>
      <article className="testErrors">
        <h2>Prediction mistakes · v{m.release}</h2>
        <p>{m.version}</p>
        <p>
          Saved confusion pairs cover {shown} of {m.errors} test errors.
        </p>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Expected ingredient</th>
                <th>Predicted ingredient</th>
                <th>Count</th>
              </tr>
            </thead>
            <tbody>
              {m.pairs.map((p) => (
                <tr key={p.true + p.predicted}>
                  <td>{p.true}</td>
                  <td>{p.predicted}</td>
                  <td>{p.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </article>
      <Matrix key={m.version} model={m} />
    </>
  );
}
