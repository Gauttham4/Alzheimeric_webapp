const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const normalizeEmail = (email) => String(email || "").trim().toLowerCase();

// Case-insensitive match so accounts saved before emails were lowercased still work
const findByEmail = (email) =>
  User.findOne({ email }).collation({ locale: "en", strength: 2 });

const signToken = (user) =>
  jwt.sign({ user: { id: user.id, role: user.role } }, process.env.JWT_SECRET, {
    expiresIn: "5h",
  });

const authResponse = (user) => ({
  token: signToken(user),
  userId: user.id,
  user: { id: user.id, name: user.name, email: user.email, role: user.role },
});

exports.signup = async (req, res) => {
  const name = String(req.body.name || "").trim();
  const email = normalizeEmail(req.body.email);
  const { password } = req.body;

  try {
    let user = await findByEmail(email);
    if (user) {
      return res.status(400).json({ msg: "An account with this email already exists" });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    user = new User({
      name,
      email,
      password: hashedPassword,
      role: "patient",
    });

    await user.save();

    res.status(201).json(authResponse(user));
  } catch (err) {
    // Two signups with the same email at the same time
    if (err.code === 11000) {
      return res.status(400).json({ msg: "An account with this email already exists" });
    }
    console.error("Signup error:", err.message);
    res.status(500).json({ msg: "Server error. Please try again." });
  }
};

exports.login = async (req, res) => {
  const email = normalizeEmail(req.body.email);
  const { password } = req.body;

  try {
    const user = await findByEmail(email);
    if (!user) {
      return res.status(400).json({ msg: "Invalid email or password" });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ msg: "Invalid email or password" });
    }

    res.json(authResponse(user));
  } catch (err) {
    console.error("Login error:", err.message);
    res.status(500).json({ msg: "Server error. Please try again." });
  }
};

exports.getUser = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");
    if (!user) {
      return res.status(401).json({ msg: "Account no longer exists" });
    }
    res.json(user);
  } catch (err) {
    console.error("Get user error:", err.message);
    res.status(500).json({ msg: "Server error. Please try again." });
  }
};
