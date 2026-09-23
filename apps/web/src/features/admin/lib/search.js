export const matches = (query, ...values) =>
  values.join(" ").toLowerCase().includes(query.trim().toLowerCase());
