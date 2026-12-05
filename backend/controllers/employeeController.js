
const bcrypt = require("bcryptjs");
const Employee = require("../models/Employees");
const User = require("../models/User");

// CREATE EMPLOYEE
const createEmployee = async (req, res) => {
  let newUser = null;

  try {
    const {
      employeeId,
      firstName,
      lastName,
      email,
      password,
      phone,
      department,
      designation,
      joiningDate,
      employmentStatus,
      address,
    } = req.body;

    if (!employeeId || !firstName || !lastName || !email) {
      return res.status(400).json({
        message: "Employee ID, first name, last name and email are required",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingEmployee = await Employee.findOne({ employeeId });

    if (existingEmployee) {
      return res.status(400).json({
        message: "Employee ID already exists",
      });
    }

    let user = await User.findOne({ email: normalizedEmail });

    if (user) {
      if (user.role !== "employee") {
        return res.status(400).json({
          message: "This email belongs to an admin or HR account",
        });
      }

      const linkedEmployee = await Employee.findOne({ user: user._id });

      if (linkedEmployee) {
        return res.status(400).json({
          message: "An employee profile is already linked to this account",
        });
      }

      user.name = `${firstName} ${lastName}`;
      await user.save();
    } else {
      if (!password) {
        return res.status(400).json({
          message: "Password is required for a new employee account",
        });
      }

      const hashedPassword = await bcrypt.hash(password, 10);

      user = await User.create({
        name: `${firstName} ${lastName}`,
        email: normalizedEmail,
        password: hashedPassword,
        role: "employee",
        accountStatus: "Active",
      });

      newUser = user;
    }

    try {
      const employee = await Employee.create({
        employeeId,
        user: user._id,
        firstName,
        lastName,
        email: normalizedEmail,
        phone,
        department,
        designation,
        joiningDate,
        employmentStatus: employmentStatus || "Active",
        address,
      });

      return res.status(201).json({
        message: "Employee profile created successfully",
        employee,
      });
    } catch (error) {
      if (newUser) {
        await User.findByIdAndDelete(newUser._id);
      }
      throw error;
    }
  } catch (error) {
    console.error("CREATE EMPLOYEE ERROR:", error);

    return res.status(500).json({
      message: "Unable to create employee profile",
      error: error.message,
    });
  }
};

// GET ALL EMPLOYEES
const getEmployees = async (req, res) => {
  try {
    const employees = await Employee.find()
      .populate("user", "name email role accountStatus")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      count: employees.length,
      employees,
    });
  } catch (error) {
    console.error("GET EMPLOYEES ERROR:", error);

    return res.status(500).json({
      message: "Unable to fetch employees",
      error: error.message,
    });
  }
};

// GET SINGLE EMPLOYEE
const getEmployeeById = async (req, res) => {
  try {
    const employee = await Employee.findById(req.params.id)
      .populate("user", "name email role accountStatus");

    if (!employee) {
      return res.status(404).json({
        message: "Employee not found",
      });
    }

    return res.status(200).json({ employee });
  } catch (error) {
    console.error("GET EMPLOYEE ERROR:", error);

    return res.status(500).json({
      message: "Unable to fetch employee",
      error: error.message,
    });
  }
};

// UPDATE EMPLOYEE
const updateEmployee = async (req, res) => {
  try {
    const employee = await Employee.findById(req.params.id);

    if (!employee) {
      return res.status(404).json({
        message: "Employee not found",
      });
    }

    const allowedFields = [
      "firstName",
      "lastName",
      "email",
      "phone",
      "department",
      "designation",
      "joiningDate",
      "employmentStatus",
      "address",
    ];

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        employee[field] = req.body[field];
      }
    }

    if (req.body.email) {
      employee.email = req.body.email.trim().toLowerCase();
    }

    await employee.save();

    // Keep the linked login account in sync
    const user = await User.findById(employee.user);

    if (user) {
      user.name = `${employee.firstName} ${employee.lastName}`;
      user.email = employee.email;

      if (employee.employmentStatus !== "Active") {
        user.accountStatus = "Inactive";
      } else {
        user.accountStatus = "Active";
      }

      await user.save();
    }

    return res.status(200).json({
      message: "Employee updated successfully",
      employee,
    });
  } catch (error) {
    console.error("UPDATE EMPLOYEE ERROR:", error);

    return res.status(500).json({
      message: "Unable to update employee",
      error: error.message,
    });
  }
};

// DEACTIVATE EMPLOYEE
const deleteEmployee = async (req, res) => {
  try {
    const employee = await Employee.findById(req.params.id);

    if (!employee) {
      return res.status(404).json({
        message: "Employee not found",
      });
    }

    employee.employmentStatus = "Inactive";
    await employee.save();

    await User.findByIdAndUpdate(employee.user, {
      accountStatus: "Inactive",
    });

    return res.status(200).json({
      message: "Employee deactivated successfully",
      employee,
    });
  } catch (error) {
    console.error("DEACTIVATE EMPLOYEE ERROR:", error);

    return res.status(500).json({
      message: "Unable to deactivate employee",
      error: error.message,
    });
  }
};

module.exports = {
  createEmployee,
  getEmployees,
  getEmployeeById,
  updateEmployee,
  deleteEmployee,
};
