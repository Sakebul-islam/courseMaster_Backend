// controller for course-related routes

const jwt = require("jsonwebtoken");
const courseService = require("../services/course.service");
const Enrollment = require("../models/Enrollment");
const User = require("../models/User");
const connectDB = require("../config/db");

const getCourses = async (req, res) => {
  try {
    // Ensure DB connection before processing request (for serverless)
    await connectDB();
    const data = await courseService.getCourses(req.query);
    res.json(data);
  } catch (err) {
    console.error("Get courses error:", err.message);
    res.status(400).json({ message: err.message || "Failed to fetch courses" });
  }
};

// Lesson content (videos, quiz answers, live links) is only for admins and enrolled students.
// This route stays public, so the token is optional here.
const canSeeLessonContent = async (req, courseId) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) return false;

  try {
    const decoded = jwt.verify(header.split(" ")[1], process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select("role isBanned");
    if (!user || user.isBanned) return false;
    if (user.role === "admin") return true;
    return !!(await Enrollment.exists({ student: user._id, course: courseId }));
  } catch {
    return false;
  }
};

const getCourseById = async (req, res) => {
  try {
    const includeLessonContent = await canSeeLessonContent(req, req.params.id);
    const course = await courseService.getCourseById(req.params.id, { includeLessonContent });
    res.json(course);
  } catch (err) {
    res.status(404).json({ message: err.message });
  }
};

module.exports = { getCourses, getCourseById };
