const express = require("express");
const mongoose = require("mongoose");
const dotenv = require("dotenv");
const cors = require("cors");

dotenv.config();

["MONGO_URI", "JWT_SECRET"].forEach((name) => {
  if (!process.env[name]) {
    console.error(`Missing required environment variable: ${name}`);
  }
});

const app = express();
app.use(cors());
app.use(express.json());

// Keep retrying so the server recovers on its own once the database is reachable
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 10000,
    });
    console.log("MongoDB connected");
  } catch (err) {
    console.error("MongoDB connection failed:", err.message);
    setTimeout(connectDB, 15000);
  }
};
connectDB();

mongoose.connection.on("disconnected", () => console.error("MongoDB disconnected"));

const isDbConnected = () => mongoose.connection.readyState === 1;

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", db: isDbConnected() ? "connected" : "disconnected" });
});

// Answer right away when the database is down instead of hanging until the query times out
app.use("/api", (req, res, next) => {
  if (!isDbConnected()) {
    return res.status(503).json({
      msg: "The database is unavailable right now. Please try again in a moment.",
    });
  }
  next();
});

app.use("/api/auth", require("./routes/auth"));
app.use("/api/patientquery", require("./routes/PatientQuerryRoute")); // Fixed to lowercase
app.use("/api/submit", require("./routes/QuizRoute"));
app.use("/api/transcribe", require("./routes/transcribe")); // NEW LINE

app.use("/api", (req, res) => {
  res.status(404).json({ msg: "Route not found" });
});

// Errors thrown by middleware (bad JSON body, rejected uploads, ...)
app.use((err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ msg: "Invalid JSON in request body" });
  }
  if (err.name === "MulterError" || /Invalid file type/.test(err.message || "")) {
    return res.status(400).json({ msg: err.message, error: err.message });
  }
  console.error(err);
  res.status(500).json({ msg: "Server error" });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
