import React, { useState } from "react";
import DashboardLayout from "./layout/DashboardLayout";
import LoginPage from "./pages/LoginPage";
import { logout } from "./api/admin";
export default function App() {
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
    <DashboardLayout session={session} exit={exit} />
  ) : (
    <LoginPage onLogin={login} message={message} />
  );
}
