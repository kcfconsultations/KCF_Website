import React from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { info, contentUrl, date } from "./dashboard-model.js";
export default function RecordList({ records, empty, published = false }) {
  if (!records.length) return <p className="dashboard-empty">{empty}</p>;
  return (
    <ul className="dashboard-records">
      {records.map((record) => (
        <li key={record.id}>
          <Link to={contentUrl(record.type, record.id)}>
            <span>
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
            </span>
            <ArrowUpRight size={17} aria-hidden="true" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
