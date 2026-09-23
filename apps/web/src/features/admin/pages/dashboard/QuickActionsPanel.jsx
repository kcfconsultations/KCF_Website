import React from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { contentUrl } from "./dashboard-model.js";

export default function QuickActionsPanel({ isOwner }) {
  return (
    <section className="dashboard-panel" aria-labelledby="dashboard-shortcuts">
      <h2 id="dashboard-shortcuts">Quick actions</h2>
      <div className="dashboard-shortcuts">
        <Link to="/admin/inquiries">
          Review inquiries <ArrowUpRight size={17} aria-hidden="true" />
        </Link>
        <Link to={contentUrl("member")}>
          Manage members <ArrowUpRight size={17} aria-hidden="true" />
        </Link>
        <Link to="/admin/media">
          Upload an image <ArrowUpRight size={17} aria-hidden="true" />
        </Link>
        {isOwner && (
          <Link to="/admin/admins">
            Manage administrator access{" "}
            <ArrowUpRight size={17} aria-hidden="true" />
          </Link>
        )}
      </div>
    </section>
  );
}
