
/*
    MIT License
    
    Copyright (c) 2025 Christian I. Cabrera || XianFire Framework
    Mindoro State University - Philippines
*/

import express from "express";
import { homePage } from "../controllers/homeController.js";
import { loginPage, registerPage, forgotPasswordPage, dashboardPage, loginUser, registerUser, logoutUser } from "../controllers/authController.js";
import { browseJobs, jobDetail, applyJobPage, submitApplication, toggleSaveJob } from "../controllers/jobController.js";
import { jobseekerDashboard, viewApplications, viewSavedJobs, profilePage, updateProfile, viewJobseekerProfile } from "../controllers/jobseekerController.js";
import { employerDashboard, viewJobs, postJobPage, createJob, editJobPage, updateJob, deleteJob, viewApplicants, updateApplicationStatus, profilePage as employerProfilePage, updateProfile as employerUpdateProfile } from "../controllers/employerController.js";
import { adminDashboard, manageUsers, viewUserDetails, deleteUser, toggleUserStatus, manageJobs, deleteJob as adminDeleteJob, toggleJobApproval, viewReports } from "../controllers/adminController.js";
import { contactPage, submitContact, termsPage, privacyPage } from "../controllers/pagesController.js";
import { viewMessages, employerMessagesPage, jobseekerMessagesPage, employerSendMessage, jobseekerSendMessage } from "../controllers/messagesController.js";
import { viewSettings, updateSettings } from "../controllers/settingsController.js";
import { viewNotifications } from "../controllers/notificationsController.js";
import { viewCompany } from "../controllers/companyController.js";
import { requireAuth, requireRole, loadUser, guestOnly } from "../middleware/auth.js";

const router = express.Router();

// Apply loadUser middleware to all routes
router.use(loadUser);

// Public Routes
router.get("/", homePage);
router.get("/login", guestOnly, loginPage);
router.post("/login", loginUser);
router.get("/register", guestOnly, registerPage);
router.post("/register", registerUser);
router.get("/forgot-password", guestOnly, forgotPasswordPage);
router.get("/logout", logoutUser);

// Job Browsing (Public)
router.get("/jobs", browseJobs);
router.get("/jobs/:id", jobDetail);
router.get("/company/:id", viewCompany);

// Protected Routes - General Dashboard
router.get("/dashboard", requireAuth, dashboardPage);

// Jobseeker Routes
router.get("/jobseeker/dashboard", requireRole('jobseeker'), jobseekerDashboard);
router.get("/jobseeker/messages", requireRole('jobseeker'), jobseekerMessagesPage);
router.post("/jobseeker/messages/send", requireRole('jobseeker'), jobseekerSendMessage);
router.get("/jobseeker/profile/:id", requireAuth, viewJobseekerProfile);
router.get("/jobseeker/profile", requireRole('jobseeker'), profilePage);
router.post("/jobseeker/profile", requireRole('jobseeker'), updateProfile);
router.get("/jobseeker/applications", requireRole('jobseeker'), viewApplications);
router.get("/jobseeker/saved-jobs", requireRole('jobseeker'), viewSavedJobs);
router.get("/jobs/:id/apply", requireRole('jobseeker'), applyJobPage);
router.post("/jobs/:id/apply", requireRole('jobseeker'), submitApplication);
router.post("/jobs/:id/save", requireRole('jobseeker'), toggleSaveJob);

// Employer Routes
router.get("/employer/dashboard", requireRole('employer'), employerDashboard);
router.get("/employer/messages", requireRole('employer'), employerMessagesPage);
router.post("/employer/messages/send", requireRole('employer'), employerSendMessage);
router.get("/employer/jobs", requireRole('employer'), viewJobs);
router.get("/employer/post-job", requireRole('employer'), postJobPage);
router.post("/employer/post-job", requireRole('employer'), createJob);
router.get("/employer/jobs/:id/edit", requireRole('employer'), editJobPage);
router.post("/employer/jobs/:id/edit", requireRole('employer'), updateJob);
router.post("/employer/jobs/:id/delete", requireRole('employer'), deleteJob);
router.get("/employer/applicants", requireRole('employer'), viewApplicants);
router.post("/employer/applications/:id/update", requireRole('employer'), updateApplicationStatus);

// Admin Routes
router.get("/admin/dashboard", requireRole('admin'), adminDashboard);
router.get("/admin/users", requireRole('admin'), manageUsers);
router.get("/admin/users/:id", requireRole('admin'), viewUserDetails);
router.post("/admin/users/:id/delete", requireRole('admin'), deleteUser);
router.post("/admin/users/:id/toggle-status", requireRole('admin'), toggleUserStatus);
router.get("/admin/jobs", requireRole('admin'), manageJobs);
router.post("/admin/jobs/:id/delete", requireRole('admin'), adminDeleteJob);
router.post("/admin/jobs/:id/toggle-approval", requireRole('admin'), toggleJobApproval);
router.get("/admin/reports", requireRole('admin'), viewReports);

// Messages, Settings, Notifications Routes
router.get("/messages", requireAuth, viewMessages);
router.get("/settings", requireAuth, viewSettings);
router.post("/settings", requireAuth, updateSettings);
router.get("/notifications", requireAuth, viewNotifications);

// Public Static Pages
router.get("/contact", contactPage);
router.post("/contact", submitContact);
router.get("/terms", termsPage);
router.get("/privacy", privacyPage);

export default router;
