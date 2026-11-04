import InvitationCard from "./InvitationCard.jsx";
import AdministratorCard from "./AdministratorCard.jsx";
import InvitationForm from "./InvitationForm.jsx";

import React, { useState } from "react";

import EmptyState from "../../components/EmptyState.jsx";
import PanelHeading from "./PanelHeading.jsx";

const ROLE_FILTERS = [
  ["all", "All roles"],
  ["owner", "Owners"],
  ["editor", "Editors"],
  ["member", "Members"],
];

export default function AdministratorsPage({ data, user, busy, run }) {
  const [roleFilter, setRoleFilter] = useState("all");
  const filteredUsers =
    roleFilter === "all"
      ? data.users
      : data.users.filter((member) => member.role === roleFilter);

  return (
    <div data-component="admin-access" className="admin-access-layout">
      <InvitationForm busy={busy} run={run} />
      <div className="admin-access-records">
        <section aria-label="Workspace members">
          <PanelHeading
            title="Workspace members"
            description={`${data.users.length} accounts with workspace access`}
          />
          <div
            className="admin-role-filters"
            role="group"
            aria-label="Filter members by role"
          >
            {ROLE_FILTERS.map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={roleFilter === value}
                className={roleFilter === value ? "is-active" : ""}
                onClick={() => setRoleFilter(value)}
              >
                {label}
              </button>
            ))}
          </div>
          {filteredUsers.length ? (
            filteredUsers.map((member) => (
              <AdministratorCard
                key={member.id}
                member={member}
                user={user}
                busy={busy}
                run={run}
              />
            ))
          ) : (
            <EmptyState title="No accounts in this role">
              Change the role filter or invite a collaborator.
            </EmptyState>
          )}
        </section>
        <section aria-label="Invitations">
          <PanelHeading
            title="Invitations"
            description="Invitations grant access; email delivery is tracked in Background jobs."
          />
          {data.invites.length ? (
            data.invites.map((invitation) => {
              return (
                <InvitationCard
                  key={invitation.id}
                  invitation={invitation}
                  busy={busy}
                  run={run}
                />
              );
            })
          ) : (
            <EmptyState title="No invitations yet">
              Invite a colleague using their Google email address.
            </EmptyState>
          )}
        </section>
      </div>
    </div>
  );
}
