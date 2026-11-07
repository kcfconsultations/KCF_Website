import React from "react";
import RedirectLink from "../../../components/RedirectLink.jsx";
import { info, contentUrl, date } from "./dashboard-model.js";

export default function RecordList({ records, empty, published = false }) {
  if (!records.length) return <p className="dashboard-empty">{empty}</p>;
  return (
    <ul className="dashboard-records">
      {records.map((record) => (
        <li key={record.id}>
          <RedirectLink
            to={contentUrl(record.type, record.id)}
            variant="row"
            arrow="external"
            iconSize={16}
          >
            <strong>
              {["site-settings", "ticker-config"].includes(record.type)
                ? info(record.type)[1]
                : record.title}
            </strong>
            <small>
              {info(record.type)?.[1]} ·{" "}
              <time
                dateTime={published ? record.published_at : record.created_at}
              >
                {date(published ? record.published_at : record.created_at)}
              </time>
            </small>
          </RedirectLink>
        </li>
      ))}
    </ul>
  );
}
