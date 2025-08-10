import express from "express";
import Job from "../models/Job.js";
import User from "../models/User.js";
import Application from "../models/Application.js";
import protect from "../middleware/protect.js";
import mongoose from "mongoose";

const router = express.Router();

router.get("/dashboard", protect, async (req, res) => {
  try {
    if (req.user.role !== "employer") {
      return res.status(403).json({ msg: "Forbidden" });
    }

    const employerId = req.user._id;

    // ✅ Get employer jobs
    const jobs = await Job.find({ employerId }).sort({ createdAt: -1 });
    const jobIds = jobs.map((job) => job._id);

    // ✅ Date filter
    const now = new Date();
    const oneWeekAgo = new Date(now);
    oneWeekAgo.setDate(now.getDate() - 7);

    // ✅ Total stats
    const totalApps = await Application.countDocuments({
      jobId: { $in: jobIds },
    });
    const totalInterviews = await Application.countDocuments({
      jobId: { $in: jobIds },
      status: "interview",
    });
    const totalHires = await Application.countDocuments({
      jobId: { $in: jobIds },
      status: "hired",
    });

    // ✅ Weekly deltas
    const deltaJobs = await Job.countDocuments({
      employerId,
      createdAt: { $gte: oneWeekAgo },
    });
    const deltaApps = await Application.countDocuments({
      jobId: { $in: jobIds },
      createdAt: { $gte: oneWeekAgo },
    });
    const deltaInter = await Application.countDocuments({
      jobId: { $in: jobIds },
      status: "interview",
      updatedAt: { $gte: oneWeekAgo },
    });
    const deltaHires = await Application.countDocuments({
      jobId: { $in: jobIds },
      status: "hired",
      updatedAt: { $gte: oneWeekAgo },
    });

    const stats = {
      activeJobs: jobs.length,
      applications: totalApps,
      interviews: totalInterviews,
      hires: totalHires,
      deltaJobs,
      deltaApps,
      deltaInter,
      deltaHires,
    };

    const jobsWithCounts = await Promise.all(
      jobs.map(async (job) => {
        const count = await Application.countDocuments({ jobId: job._id });
        return { ...job.toObject(), applicationCount: count };
      })
    );

    res.json({ stats, jobs: jobsWithCounts });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Server error" });
  }
});

// routes/employer.js
// Updated applicant profile route
router.get("/applicant/:jobId/:userId", protect, async (req, res) => {
  const { jobId, userId } = req.params;

  // Validate IDs
  if (
    !mongoose.Types.ObjectId.isValid(jobId) ||
    !mongoose.Types.ObjectId.isValid(userId)
  ) {
    return res.status(400).json({ msg: "Invalid jobId or userId" });
  }

  try {
    // Ensure logged-in employer owns the job
    const job = await Job.findOne({ _id: jobId, employerId: req.user._id });
    if (!job) {
      return res
        .status(403)
        .json({ msg: "Not authorized to view this applicant" });
    }

    // Find the application for this job & user
    const application = await Application.findOne({ jobId, userId });
    if (!application) {
      return res.status(404).json({ msg: "Application not found" });
    }

    // Get user profile
    const user = await User.findById(userId).select(
      "name email phone bio avatarUrl resumeUrl skills parsed_data"
    );
    if (!user) {
      return res.status(404).json({ msg: "User not found" });
    }

    // Prepare base response
    let responseData = {
      bio: user.bio || null,
      avatarUrl: user.avatarUrl || null,
      skills: user.skills || [],
      parsed_data: user.parsed_data || {},
    };

    // Hide personal details until hired
    if (application.status === "hired") {
      responseData = {
        ...responseData,
        name: user.name,
        email: user.email,
        phone: user.phone,
        resumeUrl: user.resumeUrl || null,
      };
    } else {
      responseData = {
        ...responseData,
        name: "Anonymous Applicant",
        email: null,
        phone: null,
        resumeUrl: null,
      };
    }

    res.json(responseData);
  } catch (err) {
    console.error("❌ Fetch applicant profile error:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// ✅ UPDATE profile info
router.put("/profile", protect, async (req, res) => {
  if (req.user.role !== "employer")
    return res.status(403).json({ msg: "Forbidden" });

  const { name, company, avatar } = req.body;

  const user = await User.findById(req.user._id);
  if (!user) return res.status(404).json({ msg: "User not found" });

  user.name = name || user.name;
  user.company = company || user.company;
  user.avatarUrl = avatar || user.avatarUrl;

  await user.save();

  res.json({ msg: "Profile updated", user });
});

export default router;
