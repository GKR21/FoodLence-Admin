import { Growth } from "../components/Insights";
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
  const period = "Last " + data.daily.length + " days";
  return (
    <>
      <MetricCards
        items={[
          ["Total users", data.users.total, Users, "All accounts"],
          [
            "Active accounts",
            data.users.active,
            UserCheck,
            "Currently enabled",
          ],
          ["Completed scans", total, ScanLine, period],
          [
            "Low confidence",
            sum("low_confidence"),
            TriangleAlert,
            total
              ? ratio(sum("low_confidence"), total) + " of scans"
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
          <p>v{benchmark.version.split("-")[0]} · Internal evaluation</p>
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
