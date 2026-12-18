import { comparison, Growth } from "../components/Insights";
import React from "react";
import {
  ScanLine,
  Users,
  ChartNoAxesCombined,
  ArrowRight,
  UserCheck,
  TriangleAlert,
} from "lucide-react";
import MetricCards from "../components/MetricCards";
import reports from "../data/benchmark.json";
import ScanActivityChart from "../components/charts/ScanActivityChart";
import SafetyDonut from "../components/charts/SafetyDonut";
import { percent, ratio } from "../utils/format";
export default function OverviewPage({ data, open }) {
  const benchmark = reports[0];
  const sum = (key) => data.daily.reduce((n, d) => n + d[key], 0);
  const total = sum("scans");
  const period = data.daily.length + "-day total";
  return (
    <>
      <MetricCards
        className="overviewMetrics"
        items={[
          [
            "Completed scans",
            total,
            ScanLine,
            data.previous ? comparison(total, data.previous.scans) : period,
          ],
          ["Total users", data.users.total, Users, "All accounts as of refresh"],
          [
            "Active accounts",
            data.users.active,
            UserCheck,
            data.users.total
              ? ratio(data.users.active, data.users.total) + " of current accounts"
              : "Currently enabled",
          ],
          [
            "Low confidence",
            sum("low_confidence"),
            TriangleAlert,
            total
              ? ratio(sum("low_confidence"), total) +
                " of " +
                data.daily.length +
                "-day scans"
              : "No scans in this period",
          ],
        ]}
      />
      <div className="charts">
        <ScanActivityChart daily={data.daily} />
        <SafetyDonut sum={sum} total={total} />
      </div>
      <Growth data={data} open={open} />
      <article className="snapshot row">
        <div className="tile">
          <ChartNoAxesCombined />
        </div>
        <div>
          <h2>Model quality</h2>
          <p>v{benchmark.release} · Saved internal test split</p>
        </div>
        <div>
          <p>Accuracy</p>
          <b>{percent(benchmark.accuracy)}</b>
        </div>
        <div>
          <p>Macro F1</p>
          <b>{percent(benchmark.f1)}</b>
        </div>
        <button className="outline" onClick={() => open("quality")}>
          View report <ArrowRight />
        </button>
      </article>
    </>
  );
}
