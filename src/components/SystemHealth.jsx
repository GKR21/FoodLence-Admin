import React, { useEffect, useRef, useState } from "react";
import { Activity, Database, Cpu, RefreshCw, X, Server } from "lucide-react";
import { getReadiness } from "../api/admin";
import { utc } from "../utils/format";

export default function SystemHealth() {
  const dialog = useRef(null);
  const [health, setHealth] = useState(null);
  const [revision, refresh] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const timeout = setTimeout(() => {
      controller.abort();
      setHealth({ status: "Unavailable" });
    }, 10000);
    getReadiness(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setHealth(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setHealth({ status: "Unavailable" });
      })
      .finally(() => clearTimeout(timeout));
    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [revision]);

  const status = health?.status ?? "Checking";
  const label = status === "Ready" ? "System ready" : "System · " + status;
  return (
    <>
      <button
        className={"healthButton " + status}
        aria-label={"System health. " + label}
        aria-haspopup="dialog"
        onClick={() => dialog.current.showModal()}
      >
        <i />
        <span>{label}</span>
        <Activity />
      </button>
      <dialog
        className="accountDialog healthDialog"
        ref={dialog}
        aria-labelledby="healthTitle"
      >
        <div className="row">
          <h2 id="healthTitle">System health</h2>
          <button
            className="icon"
            aria-label="Close health"
            onClick={() => dialog.current.close()}
          >
            <X />
          </button>
        </div>
        <p role="status">
          {status} ·{" "}
          {health?.timestamp ? utc(health.timestamp) : "Readiness probe"}
        </p>
        <dl>
          <div>
            <dt className="row">
              <Server /> API readiness
            </dt>
            <dd>{status}</dd>
          </div>
          <div>
            <dt className="row">
              <Database /> Database
            </dt>
            <dd>{health?.database || "Unavailable"}</dd>
          </div>
          <div>
            <dt className="row">
              <Cpu /> Engine
            </dt>
            <dd>{health?.engine || "Unavailable"}</dd>
          </div>
          <div>
            <dt>Model version</dt>
            <dd>{health?.model || "Unavailable"}</dd>
          </div>
        </dl>
        <p>
          The readiness check tests database connectivity and catalog coverage.
          Model version reflects the loaded engine.
        </p>
        <button
          className="outline"
          disabled={!health}
          onClick={() => {
            setHealth(null);
            refresh((n) => n + 1);
          }}
        >
          <RefreshCw /> Check again
        </button>
      </dialog>
    </>
  );
}
