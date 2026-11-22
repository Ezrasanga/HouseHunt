export const KES = n => `KSh ${Number(n || 0).toLocaleString()}`;

export const bookingStatusLabel = value =>
  String(value || "PENDING")
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, char => char.toUpperCase());

export const bookingStatusTone = status =>
  status === "PENDING"
    ? "sb-pd"
    : status === "APPROVED"
      ? "sb-av"
      : status === "REJECTED"
        ? "sb-fl"
        : status === "CANCELLED"
          ? "sb-bn"
          : "sb-tk";

export const bookingLocation = location => {
  if (typeof location === "string") return location;
  if (!location || typeof location !== "object") return "";
  return [location.estate, location.town, location.county]
    .filter(part => typeof part === "string" && part.trim())
    .join(", ");
};

