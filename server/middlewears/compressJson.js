const zlib = require("zlib");

const supportsGzip = (acceptEncoding = "") =>
  /\bgzip\b/i.test(acceptEncoding);

const appendVary = (current, value) => {
  if (!current) return value;
  const existing = String(current)
    .split(",")
    .map((item) => item.trim().toLowerCase());
  if (existing.includes(value.toLowerCase())) return current;
  return `${current}, ${value}`;
};

const compressJson = ({ threshold = 1024 } = {}) => (req, res, next) => {
  if (!supportsGzip(req.headers["accept-encoding"] || "")) {
    return next();
  }

  const originalJson = res.json.bind(res);

  res.json = (payload) => {
    let jsonString;
    try {
      jsonString = JSON.stringify(payload);
    } catch {
      return originalJson(payload);
    }

    if (
      Buffer.byteLength(jsonString, "utf8") < threshold ||
      res.getHeader("Content-Encoding")
    ) {
      return originalJson(payload);
    }

    zlib.gzip(jsonString, (err, compressed) => {
      if (err) return originalJson(payload);
      if (res.headersSent) return undefined;

      res.setHeader("Vary", appendVary(res.getHeader("Vary"), "Accept-Encoding"));
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.setHeader("Content-Encoding", "gzip");
      res.setHeader("Content-Length", compressed.length);
      return res.end(compressed);
    });

    return res;
  };

  return next();
};

module.exports = compressJson;
