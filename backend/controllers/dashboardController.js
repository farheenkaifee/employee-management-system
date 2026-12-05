
const Employee = require("../models/Employees");
const Document = require("../models/Document");
const Leave = require("../models/Leave");
const Attendance = require("../models/Attendance");

// ADMIN AND HR DASHBOARD
const getDashboardSummary = async (req, res) => {
  try {
    const [
      totalEmployees,
      activeEmployees,
      inactiveEmployees,
      pendingDocuments,
      verifiedDocuments,
      rejectedDocuments,
      pendingLeaves,
      approvedLeaves,
      rejectedLeaves,
      todayAttendance,
    ] = await Promise.all([
      Employee.countDocuments(),
      Employee.countDocuments({ employmentStatus: "Active" }),
      Employee.countDocuments({ employmentStatus: { $ne: "Active" } }),
      Document.countDocuments({ status: "Pending" }),
      Document.countDocuments({ status: "Verified" }),
      Document.countDocuments({ status: "Rejected" }),
      Leave.countDocuments({ status: "Pending" }),
      Leave.countDocuments({ status: "Approved" }),
      Leave.countDocuments({ status: "Rejected" }),
      Attendance.countDocuments({
        date: {
          $gte: new Date(new Date().setHours(0, 0, 0, 0)),
          $lt: new Date(new Date().setHours(24, 0, 0, 0)),
        },
      }),
    ]);

    return res.status(200).json({
      employees: {
        total: totalEmployees,
        active: activeEmployees,
        inactive: inactiveEmployees,
      },
      documents: {
        pending: pendingDocuments,
        verified: verifiedDocuments,
        rejected: rejectedDocuments,
      },
      leaves: {
        pending: pendingLeaves,
        approved: approvedLeaves,
        rejected: rejectedLeaves,
      },
      attendance: {
        today: todayAttendance,
      },
    });
  } catch (error) {
    console.error("DASHBOARD ERROR:", error);
    return res.status(500).json({
      message: "Unable to load dashboard summary",
    });
  }
};

// EMPLOYEE PERSONAL DASHBOARD
const getEmployeeDashboard = async (req, res) => {
  try {
    const userId = req.user._id;

    // Find only the employee linked to the logged-in user.
    const employee = await Employee.findOne({ user: userId })
      .select("employeeId firstName lastName email department designation joiningDate employmentStatus");

    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const nextMonthStart = new Date(now.getFullYear(), now.getMonth() + 1, 1);

    // Leave requests are linked directly to the logged-in user.
    const leaveFilter = { appliedBy: userId };

    // Documents and attendance require an Employee record.
    const employeeFilter = employee
      ? { employee: employee._id }
      : null;

    const [
      pendingLeaves,
      approvedLeaves,
      rejectedLeaves,
      recentLeaves,
      documentStats,
      recentDocuments,
      attendanceStats,
    ] = await Promise.all([
      Leave.countDocuments({ ...leaveFilter, status: "Pending" }),
      Leave.countDocuments({ ...leaveFilter, status: "Approved" }),
      Leave.countDocuments({ ...leaveFilter, status: "Rejected" }),

      Leave.find(leaveFilter)
        .select("leaveType startDate endDate totalDays status reviewRemarks createdAt")
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),

      employee
        ? Document.aggregate([
            { $match: employeeFilter },
            {
              $group: {
                _id: "$status",
                count: { $sum: 1 },
              },
            },
          ])
        : [],

      employee
        ? Document.find(employeeFilter)
            .select("documentType documentName status remarks createdAt")
            .sort({ createdAt: -1 })
            .limit(5)
            .lean()
        : [],

      employee
        ? Attendance.aggregate([
            {
              $match: {
                ...employeeFilter,
                date: {
                  $gte: monthStart,
                  $lt: nextMonthStart,
                },
              },
            },
            {
              $group: {
                _id: "$status",
                count: { $sum: 1 },
              },
            },
          ])
        : [],
    ]);

    const documents = {
      total: 0,
      pending: 0,
      verified: 0,
      rejected: 0,
    };

    documentStats.forEach((item) => {
      documents.total += item.count;

      const status = item._id?.toLowerCase();
      if (status && Object.prototype.hasOwnProperty.call(documents, status)) {
        documents[status] = item.count;
      }
    });

    const attendance = {
      present: 0,
      absent: 0,
      halfDay: 0,
      leave: 0,
    };

    attendanceStats.forEach((item) => {
      if (item._id === "Present") attendance.present = item.count;
      if (item._id === "Absent") attendance.absent = item.count;
      if (item._id === "Half Day") attendance.halfDay = item.count;
      if (item._id === "Leave") attendance.leave = item.count;
    });

    return res.status(200).json({
      employee,
      profileExists: Boolean(employee),

      leaves: {
        pending: pendingLeaves,
        approved: approvedLeaves,
        rejected: rejectedLeaves,
        recent: recentLeaves,
      },

      documents: {
        ...documents,
        recent: recentDocuments,
      },

      attendance: {
        month: now.toLocaleString("en-US", {
          month: "long",
          year: "numeric",
        }),
        ...attendance,
      },
    });
  } catch (error) {
    console.error("EMPLOYEE DASHBOARD ERROR:", error);
    return res.status(500).json({
      message: "Unable to load employee dashboard",
    });
  }
};

module.exports = {
  getDashboardSummary,
  getEmployeeDashboard,
};
