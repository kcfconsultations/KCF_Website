import React from "react";
import RedirectLink from "../../../components/RedirectLink.jsx";
import DashboardPanel from "../../components/DashboardPanel.jsx";
import { collections, contentUrl } from "./dashboard-model.js";

export default function CollectionsPanel({ data }) {
  return (
    <DashboardPanel
      headingId="dashboard-collections"
      title="Content library"
      headerAction={
        <RedirectLink to="/admin/content" variant="accent">
          Manage content
        </RedirectLink>
      }
      caption="Published counts include enabled records. A record can be live and also have a newer draft."
    >
      <div className="dashboard-table-wrap">
        <table>
          <thead>
            <tr>
              <th>Collection</th>
              <th>Total</th>
              <th>Published</th>
              <th>Drafts</th>
            </tr>
          </thead>
          <tbody>
            {collections.slice(0, 5).map(([type, label]) => {
              const row = data.counts.find((item) => item.type === type);
              return (
                <tr key={type}>
                  <th scope="row">
                    <RedirectLink
                      to={contentUrl(type)}
                      variant="ink"
                      arrow="external"
                      iconSize={13}
                    >
                      {label}
                    </RedirectLink>
                  </th>
                  <td>{row?.count || 0}</td>
                  <td>{row?.published || 0}</td>
                  <td>{row?.drafts || 0}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </DashboardPanel>
  );
}
