
const Attendance = require("../models/Attendance");
const Employee = require("../models/Employees");

// Mark attendance - Admin/HR
const markAttendance = async (req, res) => {
  try {
    const {
      employeeId,
      date,
      checkIn,
      checkOut,
      status,
      remarks,
    } = req.body;

    if (!employeeId || !date) {
      return res.status(400).json({
        message: "Employee ID and date are required",
      });
    }

    const employee = await Employee.findById(employeeId);

    if (!employee) {
      return res.status(404).json({
        message: "Employee not found",
      });
    }

    const existingAttendance = await Attendance.findOne({
      employee: employeeId,
      date: new Date(date),
    });

    if (existingAttendance) {
      return res.status(400).json({
        message: "Attendance already exists for this date",
      });
    }

    const attendance = await Attendance.create({
      employee: employeeId,
      date: new Date(date),
      checkIn: checkIn ? new Date(checkIn) : null,
      checkOut: checkOut ? new Date(checkOut) : null,
      status: status || "Present",
      remarks,
      markedBy: req.user._id,
    });

    return res.status(201).json({
      message: "Attendance marked successfully",
      attendance,
    });
  } catch (error) {
    console.error("MARK ATTENDANCE ERROR:", error.message);

    return res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
};

// Get all attendance - Admin/HR
const getAttendance = async (req, res) => {
  try {
    const { employeeId } = req.query;

    const filter = {};

    if (employeeId) {
      filter.employee = employeeId;
    }

    const attendance = await Attendance.find(filter)
      .populate(
        "employee",
        "employeeId firstName lastName department designation"
      )
      .populate("markedBy", "name email role")
      .sort({ date: -1 });

    return res.status(200).json({
      count: attendance.length,
      attendance,
    });
  } catch (error) {
    console.error("GET ATTENDANCE ERROR:", error.message);

    return res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
};

// Update attendance - Admin/HR
const updateAttendance = async (req, res) => {
  try {
    const attendance = await Attendance.findById(req.params.id);

    if (!attendance) {
      return res.status(404).json({
        message: "Attendance record not found",
      });
    }

    const {
      checkIn,
      checkOut,
      status,
      remarks,
    } = req.body;

    attendance.checkIn =
      checkIn !== undefined
        ? checkIn
          ? new Date(checkIn)
          : null
        : attendance.checkIn;

    attendance.checkOut =
      checkOut !== undefined
        ? checkOut
          ? new Date(checkOut)
          : null
        : attendance.checkOut;

    attendance.status = status || attendance.status;

    attendance.remarks =
      remarks !== undefined ? remarks : attendance.remarks;

    await attendance.save();

    return res.status(200).json({
      message: "Attendance updated successfully",
      attendance,
    });
  } catch (error) {
    console.error("UPDATE ATTENDANCE ERROR:", error.message);

    return res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
};

// Get logged-in employee's own attendance - Employee only
const getMyAttendance = async (req, res) => {
  try {
    const employee = await Employee.findOne({
      user: req.user._id,
    }).select("_id employeeId firstName lastName department designation");

    if (!employee) {
      return res.status(200).json({
        profileExists: false,
        count: 0,
        attendance: [],
        summary: {
          present: 0,
          absent: 0,
          halfDay: 0,
          leave: 0,
        },
      });
    }

    // Current month
    const now = new Date();
    const monthStart = new Date(
      now.getFullYear(),
      now.getMonth(),
      1
    );

    const nextMonthStart = new Date(
      now.getFullYear(),
      now.getMonth() + 1,
      1
    );

    const attendance = await Attendance.find({
      employee: employee._id,
      date: {
        $gte: monthStart,
        $lt: nextMonthStart,
      },
    })
      .select("date checkIn checkOut status remarks")
      .sort({ date: -1 })
      .lean();

    const summary = {
      present: 0,
      absent: 0,
      halfDay: 0,
      leave: 0,
    };

    attendance.forEach((record) => {
      if (record.status === "Present") summary.present++;
      if (record.status === "Absent") summary.absent++;
      if (record.status === "Half Day") summary.halfDay++;
      if (record.status === "Leave") summary.leave++;
    });

    return res.status(200).json({
      profileExists: true,
      employee,
      month: now.toLocaleString("en-US", {
        month: "long",
        year: "numeric",
      }),
      count: attendance.length,
      summary,
      attendance,
    });
  } catch (error) {
    console.error("MY ATTENDANCE ERROR:", error.message);

    return res.status(500).json({
      message: "Unable to fetch your attendance",
    });
  }
};

module.exports = {
  markAttendance,
  getAttendance,
  updateAttendance,
  getMyAttendance,
};
