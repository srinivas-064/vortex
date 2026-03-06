const escapeRegex = (value = "") =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const normalizeOrigin = (value = "") => value.trim().replace(/\/+$/, "");

const compilePattern = (pattern) => {
  const normalized = normalizeOrigin(pattern);
  if (!normalized.includes("*")) return { raw: normalized, regex: null };

  const regexString = `^${normalized
    .split("*")
    .map((part) => escapeRegex(part))
    .join(".*")}$`;
  return { raw: normalized, regex: new RegExp(regexString) };
};

const parseAllowedOrigins = (rawOrigins) =>
  (rawOrigins || "")
    .split(",")
    .map((entry) => normalizeOrigin(entry))
    .filter(Boolean)
    .map((entry) => compilePattern(entry));

const createOriginChecker = (rawOrigins) => {
  const patterns = parseAllowedOrigins(rawOrigins);

  return (origin) => {
    if (!origin) return true;
    const normalizedOrigin = normalizeOrigin(origin);
    return patterns.some(({ raw, regex }) =>
      regex ? regex.test(normalizedOrigin) : raw === normalizedOrigin
    );
  };
};

module.exports = { createOriginChecker };
