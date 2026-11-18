const express = require("express");
const {
  uploadDocument,
  getDocuments,
  getEmployeeDocuments,
  verifyDocument,
  downloadDocument,
} = require("../controllers/documentController");
const protect = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");
const upload = require("../middleware/uploadMiddleware");

const router = express.Router();

// Employees can upload their own documents; admin/HR can upload for an employee.
router.post("/", protect, upload.single("file"), uploadDocument);

// Admin/HR receive all records; employees receive only their own records.
router.get("/", protect, getDocuments);

// Specific employee lookup remains restricted to admin/HR.
router.get("/employee/:employeeId", protect, authorizeRoles("admin", "hr"), getEmployeeDocuments);

// A protected download endpoint prevents public access to employee files.
router.get("/:id/file", protect, downloadDocument);

// Only admin/HR may verify or reject a pending document.
router.put("/:id/verify", protect, authorizeRoles("admin", "hr"), verifyDocument);

module.exports = router;
