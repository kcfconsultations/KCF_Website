import InvitationCard from "../administrators/InvitationCard.jsx";
import AdministratorCard from "../administrators/AdministratorCard.jsx";
import InvitationForm from "../administrators/InvitationForm.jsx";

import React from "react";

import { EmptyState, PanelHeading } from "../components/AdminUI.jsx";

export default function AdministratorsPage({ data, user, busy, run }) {
  return (
    <div data-component="admin-access" className="admin-access-layout">
      <InvitationForm busy={busy} run={run} />
      <div className="admin-access-records">
        <section aria-label="Workspace members">
          <PanelHeading
            title="Workspace members"
            description={`${data.users.length} accounts with workspace access`}
          />
          {data.users.map((member) => (
            <AdministratorCard
              key={member.id}
              member={member}
              user={user}
              busy={busy}
              run={run}
            />
          ))}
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
