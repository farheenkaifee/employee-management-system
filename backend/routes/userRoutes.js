
const express = require("express");

const protect = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

const {
  getAllUsers,
  updateUserRole,
} = require("../controllers/userController");

const router = express.Router();

// Only Admin can view all user accounts
router.get("/", protect, authorizeRoles("admin"), getAllUsers);

// Only Admin can change user roles
router.put("/:id/role", protect, authorizeRoles("admin"), updateUserRole);

module.exports = router;
