
const express = require("express");

const {
  getDashboardSummary,
  getEmployeeDashboard,
} = require("../controllers/dashboardController");

const protect = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const router = express.Router();

// Admin and HR dashboard
router.get(
  "/summary",
  protect,
  authorizeRoles("admin", "hr"),
  getDashboardSummary
);

// Employee personal dashboard
router.get(
  "/employee-summary",
  protect,
  authorizeRoles("employee"),
  getEmployeeDashboard
);

module.exports = router;
