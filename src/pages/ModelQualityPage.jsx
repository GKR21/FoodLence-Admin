import React from "react";
import {
  ChartNoAxesCombined,
  ShieldCheck,
  TriangleAlert,
  Target,
} from "lucide-react";
import MetricCards from "../components/MetricCards";
import benchmark from "../data/benchmark.json";
import { percent } from "../utils/format";
export default function ModelQualityPage() {
  const m = benchmark;
  return (
    <>
      <MetricCards
        items={[
          ["Accuracy", percent(m.accuracy), Target, m.rows + " test phrases"],
          [
            "Macro F1",
            percent(m.f1),
            ChartNoAxesCombined,
            m.classes + " classes tested",
          ],
          [
            "Allergen recall",
            percent(m.recall),
            ShieldCheck,
            "Allergen classes",
          ],
          ["Errors", m.errors, TriangleAlert, "Incorrect predictions"],
        ]}
      />
      <article>
        <h2>Prediction mistakes</h2>
        <p>{m.version}</p>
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
      <p className="note">
        This saved internal test used some repeated phrases and a previously
        evaluated split. Scores may overestimate performance on new products.
        Measuring live accuracy requires independently checked labels.
      </p>
    </>
  );
}
