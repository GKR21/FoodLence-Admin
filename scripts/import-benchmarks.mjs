// Run from FoodLence-Admin. Only publish aggregate model evaluation data.
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from "node:fs";
import { resolve } from "node:path";
import assert from "node:assert/strict";

const ml = resolve(process.argv[2] || "../FoodLence-Backend", "ml");
const reports = [
  "models/v0_4_0",
  "reports/final_0_3_1",
  "reports/final_0_2_1_comparison",
];
const importedAt = new Date().toISOString();
let testHash, mode;
const snapshots = reports.map((folder) => {
  const dir = resolve(ml, folder);
  const read = (file) =>
    readFileSync(resolve(dir, file), "utf8").replace(/^\uFEFF/, "");
  const report = JSON.parse(read("final_evaluation_report.json"));
  const e = report.evaluation;
  const test = Object.entries(report.data_hashes).find(([name]) =>
    name.replaceAll("\\", "/").endsWith("/splits/test.csv"),
  )?.[1];
  assert.ok(test);
  testHash ??= test;
  mode ??= e.mode;
  assert.equal(testHash, test);
  assert.equal(mode, e.mode);
  const version = report.model_version.split("-")[0];
  assert.match(version, /^\d+\.\d+\.\d+$/);
  const classes = read("confusion_matrix_class_index.csv")
    .trim()
    .split(/\r?\n/)
    .slice(1)
    .map((line) => {
      const [index, slug, support] = line.split(",");
      const scores = e.per_class[slug];
      assert.equal(scores?.support ?? 0, Number(support));
      return {
        index: Number(index),
        slug,
        support: Number(support),
        precision: scores?.precision ?? null,
        recall: scores?.recall ?? null,
        f1: scores?.f1 ?? null,
      };
    });
  assert.equal(
    classes.reduce((sum, c) => sum + c.support, 0),
    e.rows,
  );
  assert.equal(classes.filter((c) => c.support).length, e.represented_classes);
  assert.equal(Math.round((1 - e.accuracy) * e.rows), e.misclassified_rows);
  return {
    version: report.model_version,
    release: version,
    testHash,
    importedAt,
    rows: e.rows,
    classes: e.represented_classes,
    accuracy: e.accuracy,
    f1: e.macro_f1_over_test_classes,
    precision: e.macro_precision,
    macroRecall: e.macro_recall,
    weighted: e.weighted_f1,
    recall: e.allergen_class_recall,
    allergenClasses: e.allergen_classes_evaluated,
    errors: e.misclassified_rows,
    latency: report.cpu_latency.p95_ms,
    pairs: e.top_confusion_pairs,
    index: classes,
  };
});
mkdirSync("public/matrices", { recursive: true });
snapshots.forEach((snapshot, i) =>
  copyFileSync(
    resolve(ml, reports[i], "confusion_matrix.png"),
    "public/matrices/" + snapshot.release + ".png",
  ),
);
writeFileSync(
  "src/data/benchmark.json",
  JSON.stringify(snapshots, null, 2) + "\n",
);
console.log(
  "Verified " +
    snapshots.length +
    " snapshots on test split " +
    testHash.slice(0, 12),
);
