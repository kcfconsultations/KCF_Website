import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight } from "lucide-react";

export default function RedirectLink({
  to,
  href,
  variant = "accent",
  arrow,
  external = false,
  iconSize = 13,
  leadingIcon = null,
  className = "",
  children,
  ...rest
}) {
  const resolvedArrow = arrow ?? (external ? "external" : "right");
  const classes = [
    "member-redirect-link",
    `member-redirect-${variant}`,
    className,
  ]
    .filter(Boolean)
    .join(" ");

  const ArrowIcon =
    resolvedArrow === "external"
      ? ArrowUpRight
      : resolvedArrow === "right"
        ? ArrowRight
        : null;

  const content = (
    <>
      {leadingIcon}
      <span>{children}</span>
      {ArrowIcon && (
        <ArrowIcon
          size={iconSize}
          aria-hidden="true"
          className="member-redirect-arrow"
        />
      )}
    </>
  );

  if (to) {
    return (
      <Link
        to={to}
        className={classes}
        data-arrow={resolvedArrow}
        {...rest}
      >
        {content}
      </Link>
    );
  }

  const isHttpExternal =
    external && typeof href === "string" && /^https?:\/\//i.test(href);

  return (
    <a
      href={href}
      className={classes}
      data-arrow={resolvedArrow}
      {...(isHttpExternal
        ? { target: "_blank", rel: "noopener noreferrer" }
        : {})}
      {...rest}
    >
      {content}
    </a>
  );
}
