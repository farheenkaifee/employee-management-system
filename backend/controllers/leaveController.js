const Leave = require("../models/Leave");
const Employee = require("../models/Employees");

const reviewerRoles = ["admin", "hr"];

const populateLeave = (query) =>
  query
    .populate("employee", "employeeId firstName lastName department designation")
    .populate("appliedBy", "name email role")
    .populate("reviewedBy", "name email role");

const applyLeave = async (req, res) => {
  try {
    const { leaveType, startDate, endDate, reason } = req.body;
    const allowedTypes = ["Casual", "Sick", "Earned", "Unpaid"];

    if (!allowedTypes.includes(leaveType)) {
      return res.status(400).json({ message: "Please select a valid leave type" });
    }
    if (!startDate || !endDate || typeof reason !== "string" || !reason.trim()) {
      return res.status(400).json({ message: "Start date, end date and reason are required" });
    }

    const start = new Date(`${startDate}T00:00:00.000Z`);
    const end = new Date(`${endDate}T00:00:00.000Z`);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      return res.status(400).json({ message: "Please enter valid leave dates" });
    }
    if (end < start) {
      return res.status(400).json({ message: "End date cannot be before start date" });
    }

    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    if (start < today) {
      return res.status(400).json({ message: "Leave cannot be applied for a past date" });
    }

    const totalDays = Math.round((end - start) / 86400000) + 1;
    if (totalDays > 365) {
      return res.status(400).json({ message: "A single leave request cannot exceed 365 days" });
    }

    const overlap = await Leave.findOne({
      appliedBy: req.user._id,
      status: { $in: ["Pending", "Approved"] },
      startDate: { $lte: end },
      endDate: { $gte: start },
    }).select("_id status startDate endDate");

    if (overlap) {
      return res.status(409).json({
        message: `These dates overlap with an existing ${overlap.status.toLowerCase()} leave request.`,
      });
    }

    // Employee accounts link to an Employee record. HR/Admin can also apply
    // for their own leave even when they do not have an Employee record.
    const employee = await Employee.findOne({ user: req.user._id }).select("_id");
    if (req.user.role === "employee" && !employee) {
      return res.status(404).json({ message: "Your employee profile has not been created yet. Please contact HR." });
    }

    const leave = await Leave.create({
      employee: employee?._id || null,
      leaveType,
      startDate: start,
      endDate: end,
      totalDays,
      reason: reason.trim(),
      appliedBy: req.user._id,
      status: "Pending",
    });

    return res.status(201).json({
      message: "Leave application submitted successfully",
      leave: await populateLeave(Leave.findById(leave._id)),
    });
  } catch (error) {
    console.error("APPLY LEAVE ERROR:", error);
    return res.status(500).json({ message: "Unable to submit leave application" });
  }
};

const getLeaves = async (req, res) => {
  try {
    const filter = reviewerRoles.includes(req.user.role)
      ? {}
      : { appliedBy: req.user._id };

    const leaves = await populateLeave(Leave.find(filter).sort({ createdAt: -1 }));
    return res.status(200).json({ count: leaves.length, leaves });
  } catch (error) {
    console.error("GET LEAVES ERROR:", error);
    return res.status(500).json({ message: "Unable to load leave requests" });
  }
};

const reviewLeave = async (req, res) => {
  try {
    const { status, reviewRemarks = "" } = req.body;
    if (!['Approved', 'Rejected'].includes(status)) {
      return res.status(400).json({ message: "Status must be Approved or Rejected" });
    }
    if (typeof reviewRemarks !== "string" || reviewRemarks.length > 1000) {
      return res.status(400).json({ message: "Review remarks must be 1000 characters or fewer" });
    }

    const leave = await Leave.findById(req.params.id);
    if (!leave) return res.status(404).json({ message: "Leave application not found" });
    if (String(leave.appliedBy) === String(req.user._id)) {
      return res.status(403).json({ message: "You cannot review your own leave application" });
    }
    if (leave.status !== "Pending") {
      return res.status(409).json({ message: "Only pending leave applications can be reviewed" });
    }

    leave.status = status;
    leave.reviewedBy = req.user._id;
    leave.reviewedAt = new Date();
    leave.reviewRemarks = reviewRemarks.trim();
    await leave.save();

    return res.status(200).json({
      message: `Leave ${status.toLowerCase()} successfully`,
      leave: await populateLeave(Leave.findById(leave._id)),
    });
  } catch (error) {
    console.error("REVIEW LEAVE ERROR:", error);
    return res.status(500).json({ message: "Unable to update leave request" });
  }
};

module.exports = { applyLeave, getLeaves, reviewLeave };
