import React from "react";
import RedirectLink from "../../../components/RedirectLink.jsx";
import { info, contentUrl, date } from "./dashboard-model.js";

export default function RecordList({
  records,
  empty,
  published = false,
  entryState = "published",
  stateLabel = "",
}) {
  if (!records.length) return <p className="dashboard-empty">{empty}</p>;
  const colored = entryState && entryState !== "published";
  return (
    <ul className="dashboard-records">
      {records.map((record) => (
        <li key={record.id} data-entry-state={colored ? entryState : undefined}>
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
            {colored && stateLabel && (
              <span
                className="content-entry-status dashboard-record-state"
                data-entry-state={entryState}
              >
                {stateLabel}
              </span>
            )}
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
