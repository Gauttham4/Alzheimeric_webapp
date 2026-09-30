require('dotenv').config(); // Load environment variables from .env file
const mongoose = require("mongoose");
const User = require("./models/User"); // Adjust the path based on your project structure
const bcrypt = require("bcryptjs");

const doctors = [
  { name: "Dr. Gopal", email: "smith@example.com", password: "password123", role: "doctor", doctorNumber: "D1" },
  { name: "Dr. Sonu", email: "Sonu@example.com", password: "password456", role: "doctor", doctorNumber: "D2" },
  { name: "Dr. Abhinav", email: "Abhinav@example.com", password: "password789", role: "doctor", doctorNumber: "D3" },
  { name: "Dr. Rakshit", email: "Rakshit@example.com", password: "password987", role: "doctor", doctorNumber: "D4" },
  { name: "Dr. Shriketh", email: "Shriketh@example.com", password: "password654", role: "doctor", doctorNumber: "D5" },
  { name: "Dr. Vishwavijay", email: "Vishwavijay@example.com", password: "password321", role: "doctor", doctorNumber: "D6" },
  { name: "Dr. Sudhanshu", email: "Sudhanshu@example.com", password: "password169", role: "doctor", doctorNumber: "D7" },
  // Add more doctors as needed
];

async function seedDoctors() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGO_URI);

    for (const doctor of doctors) {
      // Emails are stored lowercased, so doctors log in with e.g. sonu@example.com
      let user = await User.findOne({ email: doctor.email.toLowerCase() });
      if (!user) {
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(doctor.password, salt);
        user = new User({ ...doctor, password: hashedPassword });
        await user.save();
        console.log(`Doctor ${doctor.email} added`);
      } else {
        console.log(`Doctor ${doctor.email} already exists`);
      }
    }

    // Disconnect from MongoDB
    mongoose.disconnect();
  } catch (err) {
    console.error("Error seeding doctors:", err.message);
    mongoose.disconnect();
  }
}

// Run the script
seedDoctors();
