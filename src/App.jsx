import React, { useCallback, useRef, useState } from "react";
import DashboardLayout from "./layout/DashboardLayout";
import LoginPage from "./pages/LoginPage";
import { logout } from "./api/admin";

export default function App() {
  const [{ session, message }, setAuth] = useState({ session: null, message: "" });
  const ended = useRef(new WeakSet());
  const exit = useCallback(
    (reason) => {
      if (!session || ended.current.has(session)) return;
      ended.current.add(session);
      const signedOut = { session: null, message: reason };
      setAuth((current) => (current.session === session ? signedOut : current));
      logout(session.tokens).catch(() => {
        // A late response must never replace a newer session or sign-out notice.
        setAuth((current) =>
          current === signedOut
            ? {
                session: null,
                message: [
                  reason,
                  "Signed out locally. Server logout could not be confirmed.",
                ].filter(Boolean).join(" "),
              }
            : current,
        );
      });
    },
    [session],
  );
  return session ? (
    <DashboardLayout session={session} exit={exit} />
  ) : (
    <LoginPage
      onLogin={(session) => setAuth({ session, message: "" })}
      message={message}
    />
  );
}
