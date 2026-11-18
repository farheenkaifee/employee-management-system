const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

const generateToken = (userId) => {
  return jwt.sign(
    { userId },
    process.env.JWT_SECRET,
    { expiresIn: "1d" }
  );
};


const registerUser = async (req, res) => {
  try {
    const { name, email, password, secretCode } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        message: "Name, email and password are required",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(400).json({
        message: "User already exists",
      });
    }

    let role = "employee";

    // Admin registration using secret code
    if (secretCode) {
      if (!process.env.ADMIN_SIGNUP_CODE ||
          secretCode !== process.env.ADMIN_SIGNUP_CODE) {
        return res.status(403).json({
          message: "Invalid admin secret code",
        });
      }

      const existingAdmin = await User.findOne({
        role: "admin",
      });

      if (existingAdmin) {
        return res.status(403).json({
          message: "Admin account already exists. Contact the existing administrator.",
        });
      }

      role = "admin";
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email: normalizedEmail,
      password: hashedPassword,
      role,
    });

    res.status(201).json({
      message: "Account registered successfully",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });

  } catch (error) {
    console.error("REGISTRATION ERROR:", error);

    res.status(500).json({
      message: "Server error",
    });
  }
};



const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required",
      });
    }

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    if (user.accountStatus !== "Active") {
      return res.status(403).json({
        message: "Account is inactive",
      });
    }

    const passwordMatch = await bcrypt.compare(
      password,
      user.password
    );

    if (!passwordMatch) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    const token = generateToken(user._id);

    res.status(200).json({
      message: "Login successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });

  } catch (error) {
    console.error("================================");
    console.error("LOGIN ERROR");
    console.error("Message:", error.message);
    console.error("Stack:", error.stack);
    console.error("================================");

    res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
};


module.exports = {
  registerUser,
  loginUser,
};