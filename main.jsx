import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ScanLine,
  LayoutDashboard,
  Users,
  ChartNoAxesCombined,
  LogOut,
  ArrowRight,
  Search,
  RefreshCw,
  Eye,
  EyeOff,
  ShieldCheck,
  Barcode,
  Leaf,
} from "lucide-react";
import benchmark from "./benchmark.json";
import "./style.css";

const apiOrigin = (import.meta.env.VITE_API_ORIGIN || "").replace(/\/+$/, "");

const tabs = [
  ["Overview", LayoutDashboard],
  ["Users", Users],
  ["Model quality", ChartNoAxesCombined],
];
const date = (value) =>
  new Date(value).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
const percent = (n) => (n * 100).toFixed(2) + "%";

async function api(path, tokens, body, signal) {
  const response = await fetch(apiOrigin + "/api/v1/" + path, {
    method: body ? "POST" : "GET",
    signal,
    cache: "no-store",
    headers: {
      ...(tokens && { Authorization: "Bearer " + tokens.access_token }),
      ...(body && { "Content-Type": "application/json" }),
    },
    body: JSON.stringify(body),
  });
  if (!response.ok)
    throw Object.assign(new Error(), { status: response.status });
  if (response.status !== 204) return response.json();
}

function logout(tokens) {
  return api("auth/logout", tokens, { refresh_token: tokens.refresh_token });
}

function Brand() {
  return (
    <strong className="brand">
      <ScanLine size={32} />
      FoodLence
    </strong>
  );
}

function Login({ onLogin, message }) {
  const [visible, show] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(message);
  async function submit(event) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError("");
    let session;
    try {
      session = await api("auth/admin/login", null, {
        ...fields,
        device_name: "FoodLence Admin",
      });
      const overview = await api("admin/overview", session.tokens);
      onLogin({ ...session, overview });
    } catch (e) {
      if (session) logout(session.tokens).catch(() => {});
      setError(
        e.status === 403
          ? "Administrator access required."
          : e.status === 401
            ? "Check your email and password."
            : e.status === 429
              ? "Too many attempts. Try again shortly."
              : "Unable to sign in. Check your connection or API.",
      );
      setBusy(false);
    }
  }
  return (
    <main className="login">
      <section className="poster">
        <Brand />
        <div className="art" aria-hidden="true">
          <div className="label">
            <Leaf size={70} />
            <b>FoodLence</b>
            <hr />
            <i />
            <i />
            <i />
            <Barcode size={90} />
          </div>
          <div className="beam" />
          <div className="seal">
            <ShieldCheck size={40} />
          </div>
        </div>
        <div>
          <small>OPERATIONS CONSOLE</small>
          <h1>Every scan tells a story.</h1>
        </div>
      </section>
      <form className="signin" onSubmit={submit}>
        <small>FOODLENCE / ADMIN</small>
        <h1>Welcome back</h1>
        <p>Use your dedicated FoodLence administrator account.</p>
        <label htmlFor="email">Email address</label>
        <input
          id="email"
          type="email"
          name="email"
          autoComplete="username"
          required
        />
        <label htmlFor="password">Password</label>
        <div className="password">
          <input
            id="password"
            name="password"
            type={visible ? "text" : "password"}
            autoComplete="current-password"
            required
          />
          <button
            type="button"
            aria-label={visible ? "Hide password" : "Show password"}
            onClick={() => show(!visible)}
          >
            {visible ? <EyeOff /> : <Eye />}
          </button>
        </div>
        {error && <p role="alert">{error}</p>}
        <button className="primary" disabled={busy}>
          {busy ? "Signing in…" : "Sign in"}
          <ArrowRight />
        </button>
      </form>
    </main>
  );
}

function Metrics({ values }) {
  return (
    <div className="metrics">
      {Object.entries(values).map(([key, value]) => (
        <article key={key}>
          {key}
          <strong>{value.toLocaleString()}</strong>
        </article>
      ))}
    </div>
  );
}

function Overview({ data }) {
  const sum = (key) => data.daily.reduce((n, row) => n + row[key], 0);
  const peak = Math.max(1, ...data.daily.map((d) => d.scans));
  const outcomes = [
    ["Safe", sum("safe")],
    ["Caution", sum("caution")],
    ["Unsafe", sum("unsafe")],
  ];
  const other = sum("scans") - outcomes.reduce((n, [, count]) => n + count, 0);
  if (other) outcomes.push(["Other", other]);
  return (
    <>
      <Metrics
        values={{
          "Total users": data.users.total,
          "Active accounts": data.users.active,
          "Completed scans": sum("scans"),
          "Low confidence": sum("low_confidence"),
        }}
      />
      <div className="panels">
        <article>
          <h2>Daily scans</h2>
          <p>Completed scans by UTC date</p>
          <div className="chart">
            {data.daily.map((d, i) => (
              <div key={d.day} title={d.day + " · " + d.scans + " scans"}>
                <b>{d.scans}</b>
                <div style={{ height: (d.scans / peak) * 78 + "%" }} />
                <span>
                  {data.daily.length === 7 || i % 6 === 0 ? date(d.day) : ""}
                </span>
              </div>
            ))}
          </div>
        </article>
        <article>
          <h2>Scan outcomes</h2>
          <p>Recorded safety results</p>
          {outcomes.map(([title, n]) => (
            <div className="outcome" key={title}>
              {title}
              <b>{n}</b>
              <div>
                <div style={{ width: (n / (sum("scans") || 1)) * 100 + "%" }} />
              </div>
            </div>
          ))}
        </article>
      </div>
      <p>
        Account totals are current. Low confidence indicates uncertainty and
        does not confirm an error.
      </p>
    </>
  );
}

function Quality() {
  const m = benchmark;
  return (
    <>
      <p>Internal OCR evaluation · {m.version}</p>
      <Metrics
        values={{
          Accuracy: percent(m.accuracy),
          "Macro F1": percent(m.f1),
          "Allergen recall": percent(m.recall),
          "Incorrect predictions": m.errors,
        }}
      />
      <article>
        <h2>Prediction mistakes</h2>
        <p>
          {m.rows} test phrases across {m.classes} classes
        </p>
        <table>
          <thead>
            <tr>
              <th>Expected</th>
              <th>Predicted</th>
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
      </article>
      <p>
        These scores come from a saved test run. Repeated phrases and prior use
        of this test set may inflate scores. Measuring live accuracy requires
        independently checked labels.
      </p>
    </>
  );
}

function Console({ session, exit }) {
  const [tab, select] = useState(0);
  const [days, range] = useState(7);
  const [filter, search] = useState({ page: 1, query: "" });
  const [data, update] = useState(session.overview);
  const [error, fail] = useState("");
  const [revision, refresh] = useState(0);
  const tokens = session.tokens;
  useEffect(() => {
    const timer = setTimeout(
      () => exit("Session expired. Sign in again."),
      tokens.expires_in * 1000,
    );
    return () => clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (!revision || tab === 2) return;
    const controller = new AbortController();
    api(
      tab === 0 ? "admin/overview?days=" + days : "admin/users/search",
      tokens,
      tab === 1 ? filter : undefined,
      controller.signal,
    )
      .then((value) => {
        if (!controller.signal.aborted) update(value);
      })
      .catch((e) => {
        if (controller.signal.aborted) return;
        if ([401, 403].includes(e.status)) exit("Access expired or revoked.");
        else fail("Unable to load data. Try refreshing.");
      });
    return () => controller.abort();
  }, [revision, tab, days, filter]);
  function reload() {
    update(null);
    fail("");
    refresh((n) => n + 1);
  }
  function find(page, query = filter.query) {
    search({ page, query });
    reload();
  }
  return (
    <main className="console">
      <aside>
        <Brand />
        <nav>
          {tabs.map(([name, Icon], i) => (
            <button
              key={name}
              aria-current={tab === i ? "page" : undefined}
              onClick={() => {
                select(i);
                reload();
              }}
            >
              <Icon />
              {name}
            </button>
          ))}
        </nav>
        <button onClick={() => exit("")}>
          <LogOut />
          Sign out
        </button>
      </aside>
      <section className="content">
        <header>
          <small>ADMIN CONSOLE</small>
          <strong>{session.user.display_name}</strong>
        </header>
        <header>
          <h1>{tabs[tab][0]}</h1>
          {tab === 0 && (
            <select
              aria-label="Date range"
              value={days}
              onChange={(e) => {
                range(+e.target.value);
                reload();
              }}
            >
              <option value="7">Last 7 days</option>
              <option value="30">Last 30 days</option>
            </select>
          )}
          {tab !== 2 && (
            <button aria-label="Refresh" onClick={reload}>
              <RefreshCw />
            </button>
          )}
        </header>
        {tab === 1 && (
          <form
            className="search"
            onSubmit={(e) => {
              e.preventDefault();
              find(1, e.currentTarget.elements.query.value);
            }}
          >
            <input
              aria-label="Name or email"
              placeholder="Search by name or email"
              name="query"
              defaultValue={filter.query}
              maxLength={150}
            />
            <button className="primary">
              <Search />
              Search
            </button>
          </form>
        )}
        {tab === 2 ? (
          <Quality />
        ) : error ? (
          <p role="alert">{error}</p>
        ) : !data ? (
          <p>Loading…</p>
        ) : tab === 0 ? (
          <Overview data={data} />
        ) : (
          <article>
            <table>
              <thead>
                <tr>
                  {["Account", "Role", "Status", "Joined", "Scans"].map((h) => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.items.map((u, i) => (
                  <tr key={i}>
                    <td>
                      <strong>{u.display_name}</strong>
                      <br />
                      {u.email}
                    </td>
                    <td>{u.is_admin ? "Admin" : "User"}</td>
                    <td>{u.is_active ? "Active" : "Inactive"}</td>
                    <td>{new Date(u.created_at).toISOString().slice(0, 10)}</td>
                    <td>{u.scans}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!data.items.length && <p>No matching accounts.</p>}
            <footer>
              <button
                disabled={filter.page === 1}
                onClick={() => find(filter.page - 1)}
              >
                Previous
              </button>
              Page {filter.page}
              <button
                disabled={!data.has_more}
                onClick={() => find(filter.page + 1)}
              >
                Next
              </button>
            </footer>
          </article>
        )}
      </section>
    </main>
  );
}

function App() {
  const [session, login] = useState(null);
  const [message, notify] = useState("");
  function exit(reason) {
    login(null);
    notify(reason);
    logout(session.tokens).catch(() =>
      notify("Signed out locally. Server logout could not be confirmed."),
    );
  }
  return session ? (
    <Console session={session} exit={exit} />
  ) : (
    <Login onLogin={login} message={message} />
  );
}
createRoot(document.getElementById("root")).render(<App />);
