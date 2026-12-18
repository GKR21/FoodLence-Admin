import React, { useEffect, useRef, useState } from "react";
import { X, ShieldCheck } from "lucide-react";
import { saveKnowledge } from "../../api/admin";

function MappingFields({ groups, current }) {
  return (
    <fieldset>
      <legend>Allergen evidence</legend>
      <label>
        Allergen group
        <select
          name="group"
          required
          defaultValue={current?.group || ""}
          disabled={!!current}
        >
          <option value="">Select a group</option>
          {groups.map((g) => (
            <option key={g.group_id} value={g.group_id}>
              {g.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Certainty
        <select
          required
          name="certainty"
          defaultValue={current?.certainty || ""}
        >
          <option value="">Select certainty</option>
          {["definite", "probable", "possible"].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </label>
      <label>
        Source
        <select required name="source" defaultValue={current?.source || ""}>
          <option value="">Select verified source</option>
          {["FDA", "EFSA", "CODEX", "MANUFACTURER", "TEAM_REVIEW"].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </label>
      <label>
        Evidence or reference
        <textarea
          required
          minLength={5}
          maxLength={1000}
          name="note"
          defaultValue={current?.note || ""}
        />
      </label>
    </fieldset>
  );
}

function GroupFields({ item, data }) {
  const linked = data.ingredients.filter((i) =>
    i.links.some((l) => l.group === item.group_id),
  );
  return (
    <>
      <label>
        Group code
        <input
          required
          name="code"
          maxLength={30}
          pattern="[A-Z][A-Z_]*"
          placeholder="UPPER_CASE"
          readOnly={!!item.group_id}
          defaultValue={item.code}
        />
      </label>
      <label>
        Display name
        <input required name="name" maxLength={80} defaultValue={item.name} />
      </label>
      <label>
        Icon code
        <input name="icon" required maxLength={50} defaultValue={item.icon} />
      </label>
      <label>
        Classification
        <select
          required
          name="major"
          defaultValue={item.group_id ? String(item.major) : ""}
        >
          <option value="">Select classification</option>
          <option value="true">Major</option>
          <option value="false">Other</option>
        </select>
      </label>
      <label>
        Description
        <textarea
          required
          name="description"
          maxLength={2000}
          defaultValue={item.description || ""}
        />
      </label>
      {!!linked.length && (
        <details>
          <summary>{linked.length} linked ingredients</summary>
          <p>{linked.map((i) => i.name).join(", ")}</p>
        </details>
      )}
    </>
  );
}
function IngredientFields({ item, data, kind, setKind }) {
  return (
    <>
      <label>
        Canonical name
        <input
          required
          name="name"
          maxLength={150}
          readOnly={!!item.ingredient_id}
          defaultValue={item.name}
        />
      </label>
      <label>
        Permanent database slug
        <input
          required
          name="slug"
          maxLength={80}
          pattern="[a-z0-9]+(_[a-z0-9]+)*"
          readOnly={!!item.ingredient_id}
          defaultValue={item.slug}
        />
      </label>
      {kind === "additive" ? (
        <>
          <label>
            E-number
            <input
              name="e_number"
              required={!item.ingredient_id}
              pattern="E[0-9]{3,4}[a-z]{0,3}"
              readOnly={!!item.ingredient_id}
              defaultValue={item.e_number || ""}
            />
          </label>
          <p>
            Start the slug with the lowercase E-number followed by an
            underscore. The code alias is managed automatically.
          </p>
          <label>
            Category
            <select name="category" required defaultValue={item.category || ""}>
              <option value="">Choose category</option>
              {data.categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Concern level
            <select name="concern" required defaultValue={item.concern || ""}>
              <option value="">Choose level</option>
              {[1, 2, 3].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
        </>
      ) : (
        <label>
          Type
          <select
            disabled={!!item.ingredient_id}
            required
            value={kind}
            onChange={(e) => setKind(e.target.value)}
          >
            <option value="">Choose ingredient type</option>
            <option value="neutral">Neutral</option>
            <option value="allergen_source">Allergen source</option>
          </select>
        </label>
      )}
      <label>
        Explanation
        <textarea
          required
          name="explanation"
          maxLength={2000}
          defaultValue={item.explanation || ""}
        />
      </label>
      {kind === "allergen_source" && !item.ingredient_id && (
        <MappingFields groups={data.groups.filter((g) => g.is_active)} />
      )}
    </>
  );
}

function Review({ change, data }) {
  const fields = { ...change, ...change.mapping, ...change.details };
  if (fields.group)
    fields.group = data.groups.find((g) => g.group_id === fields.group)?.name;
  if (fields.category)
    fields.category = data.categories.find(
      (c) => c.id === fields.category,
    )?.name;
  return (
    <div className="kbReview">
      <h3>Confirm change</h3>
      {Object.entries(fields)
        .filter(
          ([k]) =>
            !["mapping", "details", "ingredient_id", "group_id"].includes(k),
        )
        .map(([k, v]) => (
          <div key={k}>
            <small>{k.replaceAll("_", " ")}</small>
            <div>{String(v)}</div>
          </div>
        ))}
      <p>
        This change affects future lookups. Only save information you have
        verified.
      </p>
    </div>
  );
}

export default function CatalogDialog({
  item,
  label,
  data,
  tokens,
  saved,
  refresh,
  exit,
  close,
}) {
  const [section, select] = useState("Details");
  const [kind, setKind] = useState(
    item.kind || (label === "additive" ? "additive" : ""),
  );
  const [current, choose] = useState(null);
  const [change, review] = useState(null);
  const [error, fail] = useState("");
  const [needsRefresh, setNeedsRefresh] = useState(false);
  const [busy, lock] = useState(false);
  const ref = useRef(null);
  const id = item.ingredient_id;
  const target = { ingredient_id: id };
  const group = label === "allergen";
  const available = data.groups.filter(
    (g) =>
      g.is_active &&
      (current?.group === g.group_id ||
        !item.links?.some((l) => l.group === g.group_id)),
  );
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  function preview(value) {
    review(value);
    fail("");
    ref.current.scrollTop = 0;
  }
  function prepare(e) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    for (const key of Object.keys(f)) {
      f[key] = f[key].trim();
      if (!f[key] || (key === "note" && f[key].length < 5)) {
        fail(key === "note"
          ? "Enter at least five characters of evidence."
          : "Complete each required field with more than spaces.");
        e.currentTarget.elements.namedItem(key)?.focus();
        return;
      }
    }
    const mapping = {
      group: current?.group || Number(f.group),
      certainty: f.certainty,
      source: f.source,
      note: f.note,
    };
    if (section === "Aliases")
      return preview({ ...target, action: "add_alias", alias: f.alias });
    if (section === "Allergens")
      return preview({
        ...target,
        action: current ? "update_link" : "link",
        mapping,
      });
    if (group)
      return preview({
        action: "group",
        ...f,
        ...(item.group_id ? { group_id: item.group_id } : {}),
        major: f.major === "true",
      });
    const body = { explanation: f.explanation };
    if (kind === "additive")
      body.details = {
        category: Number(f.category),
        concern: Number(f.concern),
      };
    if (id) return preview({ action: "edit", ...target, ...body });
    if (kind === "additive") body.e_number = f.e_number;
    if (kind === "allergen_source") body.mapping = mapping;
    preview({ ...body, action: "create", slug: f.slug, name: f.name, kind });
  }
  async function confirm() {
    if (busy || needsRefresh) return;
    lock(true);
    try {
      await saveKnowledge(tokens, {
        version: data.version,
        confirmed: true,
        change,
      });
      saved();
    } catch (e) {
      if ([401, 403].includes(e.status))
        return exit("Access expired or revoked.");
      setNeedsRefresh(![400, 422].includes(e.status));
      fail(
        e.status === 409
          ? "Duplicate or outdated record. Reload the catalog and check the current values."
          : [400, 404, 422].includes(e.status)
            ? "Check required fields, slug, codes and relationships. Protected mappings cannot be removed."
            : "Unable to confirm the change. Refresh before retrying.",
      );
      lock(false);
    }
  }
  return (
    <dialog
      className="accountDialog kbDialog"
      ref={ref}
      aria-labelledby="kb-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <div className="row">
        <small>KNOWLEDGE BASE</small>
        <button
          className="icon"
          aria-label="Close editor"
          disabled={busy}
          onClick={close}
        >
          <X />
        </button>
      </div>
      <h2 id="kb-title">{item.name || "Add " + label}</h2>
      <p>{item.slug || item.code}</p>
      <div hidden={!!change}>
        {id && (
          <div className="versions row">
            {["Details", "Aliases", "Allergens"].map((s) => (
              <button
                key={s}
                aria-pressed={section === s}
                onClick={() => {
                  fail("");
                  select(s);
                  choose(null);
                }}
              >
                {s}
              </button>
            ))}
          </div>
        )}
        <form onSubmit={prepare} key={section}>
          {section === "Details" &&
            (group ? (
              <GroupFields item={item} data={data} />
            ) : (
              <IngredientFields
                item={item}
                data={data}
                kind={kind}
                setKind={setKind}
              />
            ))}
          {section === "Aliases" && (
            <>
              {item.aliases.map((a) => (
                <div className="kbEntry row" key={a}>
                  <span>{a}</span>
                  {a.toLowerCase() === item.e_number?.toLowerCase() ? (
                    <small>Protected</small>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        preview({ ...target, action: "retire_alias", alias: a })
                      }
                    >
                      Retire
                    </button>
                  )}
                </div>
              ))}
              <label>
                New alias
                <input name="alias" required maxLength={150} />
              </label>
            </>
          )}
          {section === "Allergens" && (
            <>
              {item.links.map((l) => (
                <div className="kbEntry" key={l.group}>
                  <b>{data.groups.find((g) => g.group_id === l.group)?.name}</b>
                  <p>
                    {l.certainty} · {l.source}
                  </p>
                  <p>{l.note}</p>
                  <div className="row">
                    <button type="button" onClick={() => choose(l)}>
                      Edit mapping
                    </button>
                    {(kind === "additive" || item.links.length > 1) && (
                      <button
                        type="button"
                        onClick={() =>
                          preview({
                            ...target,
                            action: "unlink",
                            group: l.group,
                          })
                        }
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              ))}
              {kind === "neutral" && (
                <p>
                  Adding a mapping also changes this ingredient to an allergen
                  source.
                </p>
              )}
              {current && (
                <button type="button" onClick={() => choose(null)}>
                  Cancel mapping edit
                </button>
              )}
              {!!available.length && (
                <MappingFields
                  key={current?.group || 0}
                  groups={available}
                  current={current}
                />
              )}
            </>
          )}
          {(section !== "Allergens" || available.length > 0) && (
            <>
              {error && !change && <p role="alert">{error}</p>}
              <button className="primary">Review change</button>
            </>
          )}
        </form>
      </div>
      {change && (
        <>
          <Review change={change} data={data} />
          {error && <p role="alert">{error}</p>}
          <div className="row">
            {needsRefresh ? (
              <button className="primary" onClick={refresh}>Reload catalog</button>
            ) : (
              <>
                <button
                  className="outline"
                  disabled={busy}
                  onClick={() => preview(null)}
                >
                  Back
                </button>
                <button className="primary" disabled={busy} onClick={confirm}>
                  <ShieldCheck />
                  {busy ? "Saving…" : "Confirm and save"}
                </button>
              </>
            )}
          </div>
        </>
      )}
    </dialog>
  );
}
