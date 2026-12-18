import React, { useState, useEffect } from "react";
import {
  Leaf,
  ShieldCheck,
  FlaskConical,
  Link2,
  Plus,
  Search,
} from "lucide-react";
import MetricCards from "../components/MetricCards";
import CatalogDialog from "../components/kb/CatalogDialog";
import ChangeHistory from "../components/kb/ChangeHistory";
import { getCatalog, getHistory } from "../api/admin";

export default function KnowledgePage({ tab, tokens, exit, revision }) {
  const [data, setData] = useState(null);
  const [query, search] = useState("");
  const [filter, select] = useState("");
  const [status, setStatus] = useState("");
  const [concern, setConcern] = useState("");
  const [page, go] = useState(0);
  const [trail, history] = useState([]);
  const [edit, open] = useState(null);
  const [error, fail] = useState("");
  const [message, notify] = useState("");
  const [refresh, bump] = useState(0);
  const groups = tab === "allergens",
    additives = tab === "additives";
  useEffect(() => {
    const controller = new AbortController();
    fail("");
    setData(null);
    const request =
      tab === "history"
        ? getHistory(tokens, trail.at(-1), controller.signal)
        : getCatalog(tokens, controller.signal);
    request
      .then((value) => {
        if (!controller.signal.aborted) setData(value);
      })
      .catch((e) => {
        if (controller.signal.aborted) return;
        if ([401, 403].includes(e.status)) exit("Access expired or revoked.");
        else
          fail("Unable to load the knowledge base. Check the API and refresh.");
      });
    return () => controller.abort();
  }, [tab, revision, refresh, trail, tokens, exit]);
  if (error) return <article role="alert">{error}</article>;
  if (tab === "history")
    return <ChangeHistory data={data} trail={trail} history={history} />;
  if (!data)
    return (
      <div className="skeleton" role="status">
        Loading…
      </div>
    );
  const category = (id) => data.categories.find((c) => c.id === id)?.name;
  const group = (id) => data.groups.find((g) => g.group_id === id)?.name;
  const term = query.trim().toLowerCase();
  const list = groups
    ? data.groups
    : data.ingredients.filter((r) =>
        additives ? r.kind === "additive" : r.kind !== "additive",
      );
  const rows = list.filter((r) => {
    if (concern && String(r.concern) !== concern) return false;
    if (status && r.is_active !== (status === "active")) return false;
    if (filter && (additives ? String(r.category) : r.kind) !== filter)
      return false;
    return [
      r.name,
      r.code,
      r.slug,
      r.e_number,
      additives ? category(r.category) : "",
      ...(r.aliases || []),
      ...(r.links || []).map((l) => group(l.group)),
    ].some((x) => x?.toLowerCase().includes(term));
  });
  const pageSize = 15;
  const lastPage = Math.max(0, Math.ceil(rows.length / pageSize) - 1);
  const current = Math.min(page, lastPage);
  const start = current * pageSize;
  const total = data.ingredients.length;
  const count = data.ingredients.filter((i) => i.kind === "additive").length;
  const label = groups ? "allergen" : additives ? "additive" : "ingredient";
  function saved() {
    open(null);
    notify("Change saved. See Change history for the audit entry.");
    bump((n) => n + 1);
  }
  return (
    <>
      <MetricCards
        items={[
          ["Ingredients", total - count, Leaf, "Excluding additives"],
          [
            "Allergen groups",
            data.groups.length,
            ShieldCheck,
            "Registered groups",
          ],
          ["Additives", count, FlaskConical, "In the catalog"],
          [
            "Allergen links",
            data.ingredients.reduce((n, i) => n + i.links.length, 0),
            Link2,
            "Ingredient relationships",
          ],
        ]}
      />
      {message && (
        <p className="kbSuccess" role="status">
          {message}
        </p>
      )}
      <article className="kb">
        <div className="row kbTools">
          <label>
            <Search />
            <input
              type="search"
              aria-label="Search catalog"
              placeholder={
                groups
                  ? "Search name or code"
                  : "Search name, slug, alias or allergen"
              }
              value={query}
              onChange={(e) => {
                search(e.target.value);
                go(0);
              }}
            />
          </label>
          {!groups && (
            <select
              aria-label="Filter catalog"
              value={filter}
              onChange={(e) => {
                select(e.target.value);
                go(0);
              }}
            >
              <option value="">
                {additives ? "All categories" : "All types"}
              </option>
              {additives ? (
                data.categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))
              ) : (
                <>
                  <option value="neutral">Neutral</option>
                  <option value="allergen_source">Allergen source</option>
                </>
              )}
            </select>
          )}
          <select
            aria-label="Catalog status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              go(0);
            }}
          >
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
          {additives && (
            <select
              aria-label="Concern level"
              value={concern}
              onChange={(e) => {
                setConcern(e.target.value);
                go(0);
              }}
            >
              <option value="">All concern levels</option>
              {[1, 2, 3].map((n) => (
                <option key={n} value={n}>Level {n}</option>
              ))}
            </select>
          )}
          {(query || filter || status || concern) && (
            <button
              className="outline"
              onClick={() => {
                search("");
                select("");
                setStatus("");
                setConcern("");
                go(0);
              }}
            >
              Clear filters
            </button>
          )}
          <button
            className="primary"
            onClick={() => {
              notify("");
              open({});
            }}
          >
            <Plus />
            Add {label}
          </button>
        </div>
        <div className="scroll">
          <table aria-label={label + " catalog"}>
            <thead>
              <tr>
                {(groups
                  ? [
                      "Allergen",
                      "Code",
                      "Classification",
                      "Linked ingredients",
                      "Actions",
                    ]
                  : additives
                    ? ["Additive", "E-number", "Category", "Concern", "Actions"]
                    : ["Ingredient", "Type", "Aliases", "Allergens", "Actions"]
                ).map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.slice(start, start + pageSize).map((r) => (
                <tr key={r.ingredient_id || r.group_id}>
                  <td>
                    <b>{r.name}</b>
                    <p>{r.slug || r.icon}</p>
                    <details className="catalogInfo">
                      <summary>View information</summary>
                      <p>{r.explanation || r.description || "No description available."}</p>
                      {groups ? (
                        <p>
                          Linked ingredients · {data.ingredients
                            .filter((i) => i.links.some((l) => l.group === r.group_id))
                            .map((i) => i.name).join(", ") || "None"}
                        </p>
                      ) : (
                        <>
                          <p>Aliases · {r.aliases.join(", ") || "None"}</p>
                          {r.links.map((link) => (
                            <p key={link.group}>
                              <b>{group(link.group)}</b> · {link.certainty} · {link.source}
                              {link.note && " · " + link.note}
                            </p>
                          ))}
                        </>
                      )}
                    </details>
                  </td>
                  {groups ? (
                    <>
                      <td>{r.code}</td>
                      <td>{r.major ? "Major" : "Other"}</td>
                      <td>
                        {
                          data.ingredients.filter((i) =>
                            i.links.some((l) => l.group === r.group_id),
                          ).length
                        }
                      </td>
                    </>
                  ) : additives ? (
                    <>
                      <td>
                        <span className="badge active">
                          {r.e_number || "—"}
                        </span>
                      </td>
                      <td>{category(r.category) || "Unavailable"}</td>
                      <td>{r.concern == null ? "Unavailable" : r.concern + " / 3"}</td>
                    </>
                  ) : (
                    <>
                      <td>
                        {r.kind === "neutral" ? "Neutral" : "Allergen source"}
                      </td>
                      <td>{r.aliases.length}</td>
                      <td className="kbLinks">
                        {r.links.map((l) => (
                          <span key={l.group} className="badge active">
                            {group(l.group)}
                          </span>
                        ))}
                        {!r.links.length && "—"}
                      </td>
                    </>
                  )}
                  <td>
                    <button
                      className="detailsButton"
                      disabled={!r.is_active}
                      onClick={() => {
                        notify("");
                        open(r);
                      }}
                    >
                      {r.is_active ? "Manage" : "Inactive"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!rows.length && <p className="note">No matching records.</p>}
        <footer className="row">
          <span>
            {rows.length ? start + 1 : 0}–{Math.min(start + pageSize, rows.length)} of{" "}
            {rows.length}
          </span>
          <button
            className="outline"
            disabled={!current}
            onClick={() => go(current - 1)}
          >
            Previous
          </button>
          <button
            className="outline"
            disabled={current >= lastPage}
            onClick={() => go(current + 1)}
          >
            Next
          </button>
        </footer>
      </article>
      {edit && (
        <CatalogDialog
          item={edit}
          label={label}
          data={data}
          tokens={tokens}
          saved={saved}
          refresh={() => {
            open(null);
            bump((n) => n + 1);
          }}
          exit={exit}
          close={() => open(null)}
        />
      )}
    </>
  );
}
