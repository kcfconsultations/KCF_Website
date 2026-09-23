import React from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { collections, contentUrl } from "./dashboard-model.js";

export default function CollectionsPanel({ data }) {
  return (
    <section
      className="dashboard-panel"
      aria-labelledby="dashboard-collections"
    >
      <div className="dashboard-panel-heading">
        <h2 id="dashboard-collections">Content library</h2>
        <Link to="/admin/content">Manage content →</Link>
      </div>
      <p className="dashboard-caption">
        Published counts include enabled records. A record can be live and also
        have a newer draft.
      </p>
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
                    <Link to={contentUrl(type)}>
                      {label} <ArrowUpRight size={13} aria-hidden="true" />
                    </Link>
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
    </section>
  );
}
