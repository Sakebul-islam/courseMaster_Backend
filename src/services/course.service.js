// service to handle course-related operations

const Course = require("../models/Course");

// Lesson content that must not reach visitors who are not enrolled
const PRIVATE_LESSON_FIELDS =
  "-syllabus.lessons.quiz.correctIndex -syllabus.lessons.videoUrl -syllabus.lessons.liveClassLink -syllabus.lessons.assignmentPrompt";

// Treat user input as plain text inside a regular expression
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const getCourses = async (query) => {
  const {
    page = 1,
    limit = 8,
    search = "",
    sort = "",
    category,
    tags,
  } = query;

  // Validate and sanitize pagination parameters
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 8)); // Max 100 items per page

  const filter = {};

  if (search && typeof search === "string") {
    const safeSearch = escapeRegex(search.trim());
    filter.$or = [
      { title: { $regex: safeSearch, $options: "i" } },
      { instructorName: { $regex: safeSearch, $options: "i" } },
    ];
  }

  if (category && typeof category === "string" && category.trim()) {
    // "web" should find "Web Development"
    filter.category = { $regex: escapeRegex(category.trim()), $options: "i" };
  }

  if (tags && typeof tags === "string") {
    const tagArray = tags.split(",").map(t => t.trim()).filter(t => t); // "mern,react"
    if (tagArray.length > 0) {
      // case-insensitive exact tag match: "react" finds "React"
      filter.tags = { $in: tagArray.map((t) => new RegExp(`^${escapeRegex(t)}$`, "i")) };
    }
  }

  let sortObj = {};
  if (sort === "price_asc") sortObj.price = 1;
  if (sort === "price_desc") sortObj.price = -1;

  const skip = (pageNum - 1) * limitNum;

  const [courses, total] = await Promise.all([
    Course.find(filter)
      .select(PRIVATE_LESSON_FIELDS)
      .sort(sortObj)
      .skip(skip)
      .limit(limitNum),
    Course.countDocuments(filter),
  ]);

  return {
    courses,
    total,
    page: pageNum,
    totalPages: Math.ceil(total / limitNum),
  };
};

const getCourseById = async (id, { includeLessonContent = false } = {}) => {
  const query = Course.findById(id);
  if (!includeLessonContent) query.select(PRIVATE_LESSON_FIELDS);
  const course = await query;
  if (!course) throw new Error("Course not found");
  return course;
};

module.exports = { getCourses, getCourseById };
