import AccountDialog from "../components/AccountDialog";
import React, { useState } from "react";
import { num } from "../utils/format";
export default function UsersPage({ data, filter, find, tokens, exit, saved }) {
  const [account, view] = useState(null);
  return (
    <article>
      <h2>Account directory</h2>
      <p role="status">
        {filter.query ? "Filtered accounts" : "All accounts"} · {data.items.length} on page {filter.page}
      </p>
      <div className="scroll">
        <table aria-label="Account directory">
          <thead>
            <tr>
              {[
                "Account",
                "Role",
                "Status",
                "Joined (UTC)",
                "Scans",
                "Details",
              ].map((h) => (
                <th scope="col" key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.items.map((u) => (
              <tr key={u.user_id}>
                <td>
                  <b id={"account-" + u.user_id}>{u.display_name}</b>
                  <p>{u.email}</p>
                </td>
                <td>{u.is_admin ? "Admin" : "User"}</td>
                <td>
                  <span className={u.is_active ? "badge active" : "badge"}>
                    {u.is_active ? "Active" : "Inactive"}
                  </span>
                </td>
                <td>{new Date(u.created_at).toISOString().slice(0, 10)}</td>
                <td>{num(u.scans)}</td>
                <td>
                  <button
                    className="detailsButton"
                    aria-describedby={"account-" + u.user_id}
                    disabled={!u.user_id}
                    onClick={() => view(u)}
                  >
                    View details
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!data.items.length && (
        <p className="note">No accounts match your search.</p>
      )}
      <footer className="row">
        <button
          className="outline"
          disabled={filter.page === 1}
          onClick={() => find(filter.page - 1)}
        >
          Previous
        </button>
        Page {filter.page}
        <button
          className="outline"
          disabled={!data.has_more}
          onClick={() => find(filter.page + 1)}
        >
          Next
        </button>
      </footer>
      {account && (
        <AccountDialog
          account={account}
          tokens={tokens}
          exit={exit}
          close={() => view(null)}
          saved={(active) => {
            view(null);
            saved(active);
          }}
        />
      )}
    </article>
  );
}
