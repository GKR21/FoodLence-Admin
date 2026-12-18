import React, { useState, useEffect, useRef } from "react";
import {
  LogOut,
  Search,
  RefreshCw,
  CalendarDays,
  PanelLeft,
  Menu,
  ChevronDown,
  ChevronRight,
} from "lucide-react";
import { reportingWindow } from "../utils/format";
import SystemHealth from "../components/SystemHealth";
import ThemeToggle from "../components/ThemeToggle";
import Sidebar from "./Sidebar";
import { pages } from "./navigation";
import useDashboard from "../hooks/useDashboard";
import OverviewPage from "../pages/OverviewPage";
import UsersPage from "../pages/UsersPage";
import ScanActivityPage from "../pages/ScanActivityPage";
import PredictionsPage from "../pages/PredictionsPage";
import KnowledgePage from "../pages/KnowledgePage";
import ModelQualityPage from "../pages/ModelQualityPage";
import FeedbackPage from "../pages/FeedbackPage";
export default function DashboardLayout({ session, exit }) {
  const {
    revision,
    monitor,
    changeMonitor,
    mentionQuery,
    setMentionQuery,
    feedback,
    changeFeedback,
    tab,
    select,
    days,
    range,
    filter,
    data,
    error,
    reload,
    find,
  } = useDashboard(session, exit);
  const [compact, toggle] = useState(
    localStorage.getItem("compact") === "true",
  );
  const launcher = useRef(null);
  const title = useRef(null);
  const accountMenu = useRef(null);
  const profileAction = useRef(null);
  const [drawer, show] = useState(false);
  const [profile, menu] = useState(false);
  useEffect(() => {
    if (profile) profileAction.current?.focus();
  }, [profile]);
  const [notice, notify] = useState(null);
  function reviewed(message, conflict = false) {
    notify({ message, conflict });
    if (
      feedback.page > 1 &&
      data.items.length === 1 &&
      feedback.status === "pending"
    ) {
      changeFeedback({ page: feedback.page - 1 });
    } else reload();
  }
  const name = session.user.display_name;
  const scans = tab === "overview" || tab === "scans" || tab === "predictions";
  function open(i) {
    show(false);
    menu(false);
    if (i === tab && drawer)
      requestAnimationFrame(() => launcher.current?.focus());
    if (i !== tab) {
      notify(null);
      select(i);
      reload();
    }
  }
  useEffect(() => {
    document.title = pages[tab].title + " · FoodLence Admin";
    window.scrollTo(0, 0);
    title.current?.focus({ preventScroll: true });
  }, [tab]);
  useEffect(() => {
    if (!drawer) return;
    const desktop = window.matchMedia("(min-width: 901px)");
    const closeOnResize = () => {
      if (desktop.matches) show(false);
    };
    desktop.addEventListener("change", closeOnResize);
    document.querySelector("aside [aria-current]")?.focus();
    return () => desktop.removeEventListener("change", closeOnResize);
  }, [drawer]);
  useEffect(() => {
    const close = (e) => {
      if (e.key === "Escape") {
        if (drawer) requestAnimationFrame(() => launcher.current?.focus());
        if (profile) accountMenu.current?.focus();
        show(false);
        menu(false);
      }
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [drawer, profile]);
  return (
    <main
      className={
        "console " + (compact ? "compact " : "") + (drawer ? "drawer" : "")
      }
    >
      {!drawer && (
        <button className="skipLink primary" onClick={() => title.current?.focus()}>
          Skip to content
        </button>
      )}
      {drawer && (
        <button
          aria-label="Close navigation"
          className="veil"
          onClick={() => {
            show(false);
            requestAnimationFrame(() => launcher.current?.focus());
          }}
        />
      )}
      <Sidebar tab={tab} open={open} exit={exit} />
      <section className="workspace" inert={drawer}>
        <header className="row">
          <button
            className="icon desktop"
            aria-label={compact ? "Expand sidebar" : "Collapse sidebar"}
            onClick={() => {
              localStorage.setItem("compact", String(!compact));
              toggle(!compact);
            }}
          >
            <PanelLeft />
          </button>
          <button
            className="icon mobile"
            ref={launcher}
            aria-controls="dashboardNavigation"
            aria-expanded={drawer}
            aria-label="Open navigation"
            onClick={() => show(true)}
          >
            <Menu />
          </button>
          <span className="crumb">
            Workspace <ChevronRight size={15} />
          </span>
          <b className="pageName">{pages[tab].title}</b>
          <SystemHealth />
          <ThemeToggle />
          <button
            ref={accountMenu}
            className="account"
            aria-controls={profile ? "profilePanel" : undefined}
            aria-label={"Account menu for " + name}
            aria-expanded={profile}
            onClick={() => menu(!profile)}
          >
            <strong>{name.slice(0, 1).toUpperCase()}</strong>
            <span>
              {name}
              <p>Administrator</p>
            </span>
            <ChevronDown size={16} />
          </button>
          {profile && (
            <>
              <button
                className="veil transparent"
                aria-label="Close profile"
                tabIndex={-1}
                onClick={() => {
                  menu(false);
                  accountMenu.current?.focus();
                }}
              />
              <article
                id="profilePanel"
                className="popover"
                onBlur={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget)) menu(false);
                }}
              >
                <b>{name}</b>
                <p>Administrator</p>
                <button ref={profileAction} onClick={() => exit("")}>
                  <LogOut />
                  Sign out
                </button>
              </article>
            </>
          )}
        </header>
        <section className="content">
          <div className="row heading">
            <div>
              <h1 tabIndex={-1} ref={title}>
                {pages[tab].title}
              </h1>
              <p>{pages[tab].description}</p>
              {scans && data && (
                <p className="periodSource">
                  {tab === "predictions" ? "Stored predictions" : "Completed scans"}
                  {" · "}{reportingWindow(data.as_of, days)}
                </p>
              )}
            </div>
            {scans && (
              <label className="period">
                <CalendarDays />
                <select
                  aria-label="Date range"
                  value={days}
                  onChange={(e) => {
                    range(+e.target.value);
                    reload();
                  }}
                >
                  <option value="7">Last 7 days</option>
                  <option value="14">Last 14 days</option>
                  <option value="30">Last 30 days</option>
                </select>
              </label>
            )}
            {tab !== "quality" && (
              <button
                title="Refresh"
                className="outline"
                aria-label="Refresh"
                onClick={() => {
                  notify(null);
                  reload();
                }}
              >
                <RefreshCw />
              </button>
            )}
          </div>
          {tab === "users" && (
            <form
              className="search row"
              role="search"
              aria-label="Account directory"
              onSubmit={(e) => {
                e.preventDefault();
                notify(null);
                find(1, e.currentTarget.elements.query.value.trim());
              }}
            >
              <input
                type="search"
                aria-label="Name or email"
                placeholder="Search by name or email"
                name="query"
                autoComplete="off"
                spellCheck={false}
                defaultValue={filter.query}
                maxLength={150}
              />
              <button className="primary">
                <Search />
                Search
              </button>
              {filter.query && (
                <button
                  type="button"
                  className="outline"
                  onClick={(event) => {
                    const field = event.currentTarget.form.elements.query;
                    field.value = "";
                    field.focus();
                    notify(null);
                    find(1, "");
                  }}
                >
                  Clear
                </button>
              )}
            </form>
          )}
          {notice && (
            <p
              role={notice.conflict ? "alert" : "status"}
              className={notice.conflict ? "" : "kbSuccess"}
            >
              {notice.message}
            </p>
          )}
          {pages[tab].kb ? (
            <KnowledgePage
              key={tab}
              tab={tab}
              tokens={session.tokens}
              exit={exit}
              revision={revision}
            />
          ) : tab === "quality" ? (
            <ModelQualityPage />
          ) : error ? (
            <article className="row" role="alert">
              {error}
              <button className="outline" onClick={reload}>
                Retry
              </button>
            </article>
          ) : !data ? (
            <div className="skeleton" role="status">
              Loading…
            </div>
          ) : tab === "feedback" ? (
            <FeedbackPage
              data={data}
              filter={feedback}
              change={(fields) => {
                notify(null);
                changeFeedback(fields);
              }}
              tokens={session.tokens}
              exit={exit}
              saved={reviewed}
            />
          ) : tab === "predictions" ? (
            <PredictionsPage
              data={data}
              filter={monitor}
              change={changeMonitor}
              query={mentionQuery}
              search={setMentionQuery}
            />
          ) : tab === "overview" ? (
            <OverviewPage data={data} open={open} />
          ) : tab === "users" ? (
            <UsersPage
              tokens={session.tokens}
              exit={exit}
              saved={(active) => {
                notify({
                  message: active
                    ? "Account reactivated."
                    : "Account suspended.",
                });
                reload();
              }}
              data={data}
              filter={filter}
              find={(page) => {
                notify(null);
                find(page);
              }}
            />
          ) : (
            <ScanActivityPage data={data} />
          )}
        </section>
      </section>
    </main>
  );
}
