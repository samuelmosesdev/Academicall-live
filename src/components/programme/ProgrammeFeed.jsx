export function safeName(value) {
  const name = String(value || "").trim();
  return name && !name.includes("@") ? name : "Course Rep";
}

export function toMillis(value) {
  if (!value) return 0;
  if (typeof value === "number") return value;
  if (value?.seconds) return value.seconds * 1000;
  if (value?.toMillis) return value.toMillis();
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? 0 : parsed;
}
