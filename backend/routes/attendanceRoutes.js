
const express = require("express");

const {
  markAttendance,
  getAttendance,
  updateAttendance,
  getMyAttendance,
} = require("../controllers/attendanceController");

const protect = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const router = express.Router();

// Admin and HR: Mark attendance
router.post(
  "/",
  protect,
  authorizeRoles("admin", "hr"),
  markAttendance
);

// Admin and HR: View all attendance
router.get(
  "/",
  protect,
  authorizeRoles("admin", "hr"),
  getAttendance
);

// Employee: View only their own attendance
router.get(
  "/my-attendance",
  protect,
  authorizeRoles("employee"),
  getMyAttendance
);

// Admin and HR: Update attendance
router.put(
  "/:id",
  protect,
  authorizeRoles("admin", "hr"),
  updateAttendance
);

module.exports = router;
