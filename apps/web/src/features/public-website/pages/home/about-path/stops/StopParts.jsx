import React from "react";
import TitleUnderline from "../../../../components/TitleUnderline.jsx";

export function Words({ parts }) {
  return parts.map((part, index) =>
    Array.isArray(part) ? (
      <strong key={index} className={part[1]}>
        {part[0]}
      </strong>
    ) : (
      <React.Fragment key={index}>{part}</React.Fragment>
    ),
  );
}
export function Narrator({ parts }) {
  return (
    <p className="ap-narrator">
      <Words parts={parts} />
    </p>
  );
}
export function StopHeading({ label, title, underline = false }) {
  return (
    <>
      <div className="ap-label public-label">{label}</div>
      <h3>{title}</h3>
      {underline && <TitleUnderline />}
    </>
  );
}
export function Chips({ items, className = "", part }) {
  return (
    <ul className={`ap-chips ${className}`} data-part={part}>
      {items.map((item, i) => (
        <li className="ap-chip" key={item} style={{ "--i": i }}>
          {item}
        </li>
      ))}
    </ul>
  );
}
