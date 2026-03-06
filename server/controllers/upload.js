const cloudinary = require("../services/cloudinary");
const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;

const estimateBase64Bytes = (data = "") => {
  const base64 = String(data).split(",")[1] || "";
  const padding = base64.endsWith("==") ? 2 : base64.endsWith("=") ? 1 : 0;
  return Math.max(0, Math.floor((base64.length * 3) / 4) - padding);
};

// POST /api/uploads/image
const uploadImage = async (req, res) => {
  try {
    const { data, folder = "chat-web" } = req.body;
    if (!data) {
      return res.status(400).json({ message: "Image data is required" });
    }

    if (!/^data:image\/[a-zA-Z]+;base64,/.test(data)) {
      return res.status(400).json({ message: "Invalid image data" });
    }

    const bytes = estimateBase64Bytes(data);
    if (bytes > MAX_UPLOAD_BYTES) {
      return res.status(413).json({ message: "Image too large. Max 8 MB." });
    }

    const result = await cloudinary.uploader.upload(data, {
      folder,
      resource_type: "image",
    });

    return res.json({
      url: result.secure_url,
      publicId: result.public_id,
    });
  } catch (err) {
    console.error("uploadImage error", err);
    return res.status(500).json({ message: "Unable to upload image" });
  }
};

// POST /api/uploads/file
const uploadFile = async (req, res) => {
  try {
    const { data, folder = "chat-web", filename = "" } = req.body;
    if (!data) {
      return res.status(400).json({ message: "File data is required" });
    }

    const dataUriMatch = /^data:([a-zA-Z0-9.+/-]+);base64,/.exec(data);
    if (!dataUriMatch) {
      return res.status(400).json({ message: "Invalid file data" });
    }

    const bytes = estimateBase64Bytes(data);
    if (bytes > MAX_UPLOAD_BYTES) {
      return res.status(413).json({ message: "File too large. Max 8 MB." });
    }

    const mimeType = dataUriMatch[1];
    const isImage = /^image\//i.test(mimeType);

    const result = await cloudinary.uploader.upload(data, {
      folder,
      resource_type: "auto",
      use_filename: Boolean(filename),
      filename_override: filename || undefined,
    });

    const resultName =
      filename ||
      [
        result.original_filename || "file",
        result.format ? `.${result.format}` : "",
      ].join("");

    return res.json({
      url: result.secure_url,
      publicId: result.public_id,
      resourceType: result.resource_type,
      mimeType,
      name: resultName,
      bytes: result.bytes,
      kind: isImage ? "image" : "file",
    });
  } catch (err) {
    console.error("uploadFile error", err);
    return res.status(500).json({ message: "Unable to upload file" });
  }
};

module.exports = { uploadImage, uploadFile };
