import React from "react";
import { LogOut } from "lucide-react";
import Brand from "../components/Brand";
import { pages } from "./navigation";
export default function Sidebar({ tab, open, exit }) {
  function nav(i) {
    const { title: label, icon: Icon } = pages[i];
    return (
      <button
        aria-label={label}
        title={label}
        aria-current={tab === i ? "page" : undefined}
        onClick={() => open(i)}
      >
        <Icon />
        <span>{label}</span>
      </button>
    );
  }
  return (
    <aside>
      <Brand />
      <nav id="dashboardNavigation" aria-label="Admin pages">
        <small>WORKSPACE</small>
        {nav("overview")}
        {nav("users")}
        {nav("scans")}
        <small>INTELLIGENCE</small>
        {nav("quality")}
        {nav("predictions")}
        {nav("feedback")}
        <small>KNOWLEDGE BASE</small>
        {nav("ingredients")}
        {nav("allergens")}
        {nav("additives")}
        {nav("history")}
      </nav>
      <button
        className="signout"
        aria-label="Sign out"
        onClick={() => exit("")}
      >
        <LogOut />
        <span>Sign out</span>
      </button>
    </aside>
  );
}
