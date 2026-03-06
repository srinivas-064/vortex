const express = require("express");
const router = express.Router();

const authenticate = require("../middlewears/authentication");
const { uploadImage, uploadFile } = require("../controllers/upload");

router.post("/image", authenticate, uploadImage);
router.post("/file", authenticate, uploadFile);

module.exports = router;
