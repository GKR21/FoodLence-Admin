import React from "react";

export default function MetricCards({ items, className = "" }) {
  return (
    <div className={"cards " + className}>
      {items.map(([name, value, Icon, hint]) => (
        <article key={name}>
          <div className="row">
            <span className="tile">
              <Icon />
            </span>
            {name}
          </div>
          <strong>{value?.toLocaleString() ?? "—"}</strong>
          <p>{hint}</p>
        </article>
      ))}
    </div>
  );
}
