import React from "react";
import { Link } from "react-router-dom";

function buildButtonClass(variant = "default", size, className = "") {
  const classes = ["member-btn"];
  if (variant === "primary") classes.push("member-btn-primary");
  else if (variant === "secondary") classes.push("member-btn-secondary");
  else if (variant === "danger") classes.push("member-btn-danger");

  if (size === "sm") classes.push("member-btn-sm");
  else if (size === "lg") classes.push("member-btn-lg");

  if (className) classes.push(className);
  return classes.join(" ");
}

export default function Button({
  variant = "default",
  size,
  type = "button",
  className = "",
  children,
  ...rest
}) {
  return (
    <button
      type={type}
      className={buildButtonClass(variant, size, className)}
      {...rest}
    >
      {children}
    </button>
  );
}

export function ButtonLink({
  to,
  href,
  variant = "default",
  size,
  className = "",
  children,
  ...rest
}) {
  const resolvedClass = buildButtonClass(variant, size, className);
  if (to) {
    return (
      <Link to={to} className={resolvedClass} {...rest}>
        {children}
      </Link>
    );
  }
  return (
    <a href={href} className={resolvedClass} {...rest}>
      {children}
    </a>
  );
}
