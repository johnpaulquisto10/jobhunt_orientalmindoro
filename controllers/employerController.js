/*
MIT License

Copyright (c) 2025 Christian I. Cabrera || XianFire Framework
Mindoro State University - Philippines
*/

import { Company, Job, Application, Jobseeker, User, sequelize } from "../models/userModel.js";
import { Op } from "sequelize";

await sequelize.sync();

// Employer Dashboard
export const employerDashboard = async (req, res) => {
    try {
        const company = await Company.findOne({ where: { userId: req.user.id } });

        if (!company) {
            return res.redirect('/employer/profile');
        }

        // Get statistics
        const stats = {
            totalJobs: await Job.count({ where: { companyId: company.id } }),
            activeJobs: await Job.count({ where: { companyId: company.id, status: 'active' } }),
            totalApplications: await Application.count({
                include: [{
                    model: Job,
                    as: 'job',
                    where: { companyId: company.id }
                }]
            }),
            pendingApplications: await Application.count({
                where: { status: 'pending' },
                include: [{
                    model: Job,
                    as: 'job',
                    where: { companyId: company.id }
                }]
            })
        };

        // Get recent jobs
        const recentJobs = await Job.findAll({
            where: { companyId: company.id },
            order: [['createdAt', 'DESC']],
            limit: 5
        });

        // Get recent applications
        const recentApplications = await Application.findAll({
            include: [
                {
                    model: Job,
                    as: 'job',
                    where: { companyId: company.id }
                },
                {
                    model: Jobseeker,
                    as: 'jobseeker',
                    include: [{ model: User, as: 'User' }]
                }
            ],
            order: [['createdAt', 'DESC']],
            limit: 10
        });

        res.render("employer-dashboard", {
            title: "Employer Dashboard",
            activePage: 'dashboard',
            company,
            stats,
            recentJobs,
            recentApplications
        });
    } catch (error) {
        console.error(error);
        req.flash('error_msg', 'Error loading dashboard');
        res.redirect('/');
    }
};

// View All Jobs
export const viewJobs = async (req, res) => {
    try {
        const company = await Company.findOne({ where: { userId: req.user.id } });

        if (!company) {
            return res.redirect('/employer/profile');
        }

        const jobs = await Job.findAll({
            where: { companyId: company.id },
            include: [{
                model: Application,
                as: 'applications'
            }],
            order: [['createdAt', 'DESC']]
        });

        // Add application count to each job
        const jobsWithCounts = jobs.map(job => {
            const jobData = job.toJSON();
            jobData.applicationCount = job.applications ? job.applications.length : 0;
            return jobData;
        });

        res.render("employer-jobs", {
            title: "My Job Posts",
            activePage: 'jobs',
            company,
            jobs: jobsWithCounts
        });
    } catch (error) {
        console.error(error);
        req.flash('error_msg', 'Error loading jobs');
        res.redirect('/employer/dashboard');
    }
};

// Post Job Page
export const postJobPage = async (req, res) => {
    try {
        const company = await Company.findOne({ where: { userId: req.user.id } });

        if (!company) {
            req.flash('error_msg', 'Please complete your company profile first');
            return res.redirect('/employer/profile');
        }

        res.render("employer-post-job", {
            title: "Post a Job",
            activePage: 'post-job',
            company
        });
    } catch (error) {
        console.error(error);
        req.flash('error_msg', 'Error loading page');
        res.redirect('/employer/dashboard');
    }
};

// Create Job
export const createJob = async (req, res) => {
    try {
        const company = await Company.findOne({ where: { userId: req.user.id } });

        if (!company) {
            req.flash('error_msg', 'Company profile not found');
            return res.redirect('/employer/profile');
        }

        const {
            title,
            description,
            requirements,
            responsibilities,
            salary,
            salaryMin,
            salaryMax,
            jobType,
            workLocation,
            location,
            city,
            category,
            experienceLevel,
            educationLevel,
            skillsRequired,
            benefits,
            deadline,
            status = 'active'
        } = req.body;

        const job = await Job.create({
            companyId: company.id,
            title,
            description,
            requirements,
            responsibilities,
            salary,
            salaryMin: salaryMin ? parseFloat(salaryMin) : null,
            salaryMax: salaryMax ? parseFloat(salaryMax) : null,
            jobType,
            workLocation,
            location,
            city,
            category,
            experienceLevel,
            educationLevel,
            skillsRequired: typeof skillsRequired === 'string' ? skillsRequired : JSON.stringify(skillsRequired || []),
            benefits,
            deadline,
            status,
            isApproved: true // Auto-approve for now
        });

        req.flash('success_msg', 'Job posted successfully!');
        res.redirect('/employer/jobs');
    } catch (error) {
        console.error(error);
        req.flash('error_msg', 'Error creating job');
        res.redirect('/employer/post-job');
    }
};

// Edit Job Page
export const editJobPage = async (req, res) => {
    try {
        const company = await Company.findOne({ where: { userId: req.user.id } });
        const job = await Job.findOne({
            where: {
                id: req.params.id,
                companyId: company.id
            }
        });

        if (!job) {
            req.flash('error_msg', 'Job not found');
            return res.redirect('/employer/jobs');
        }

        res.render("employer-edit-job", {
            title: "Edit Job",
            job
        });
    } catch (error) {
        console.error(error);
        req.flash('error_msg', 'Error loading job');
        res.redirect('/employer/jobs');
    }
};

// Update Job
export const updateJob = async (req, res) => {
    try {
        const company = await Company.findOne({ where: { userId: req.user.id } });
        const job = await Job.findOne({
            where: {
                id: req.params.id,
                companyId: company.id
            }
        });

        if (!job) {
            req.flash('error_msg', 'Job not found');
            return res.redirect('/employer/jobs');
        }

        const {
            title,
            description,
            requirements,
            responsibilities,
            salary,
            salaryMin,
            salaryMax,
            jobType,
            workLocation,
            location,
            city,
            category,
            experienceLevel,
            educationLevel,
            skillsRequired,
            benefits,
            deadline,
            status
        } = req.body;

        await job.update({
            title,
            description,
            requirements,
            responsibilities,
            salary,
            salaryMin: salaryMin ? parseFloat(salaryMin) : null,
            salaryMax: salaryMax ? parseFloat(salaryMax) : null,
            jobType,
            workLocation,
            location,
            city,
            category,
            experienceLevel,
            educationLevel,
            skillsRequired: typeof skillsRequired === 'string' ? skillsRequired : JSON.stringify(skillsRequired || []),
            benefits,
            deadline,
            status
        });

        req.flash('success_msg', 'Job updated successfully!');
        res.redirect('/employer/jobs');
    } catch (error) {
        console.error(error);
        req.flash('error_msg', 'Error updating job');
        res.redirect('/employer/jobs');
    }
};

// Delete Job
export const deleteJob = async (req, res) => {
    try {
        const company = await Company.findOne({ where: { userId: req.user.id } });
        const job = await Job.findOne({
            where: {
                id: req.params.id,
                companyId: company.id
            }
        });

        if (!job) {
            req.flash('error_msg', 'Job not found');
            return res.redirect('/employer/jobs');
        }

        await job.destroy();

        req.flash('success_msg', 'Job deleted successfully!');
        res.redirect('/employer/jobs');
    } catch (error) {
        console.error(error);
        req.flash('error_msg', 'Error deleting job');
        res.redirect('/employer/jobs');
    }
};

// View Applicants
export const viewApplicants = async (req, res) => {
    try {
        const company = await Company.findOne({ where: { userId: req.user.id } });

        const applications = await Application.findAll({
            include: [
                {
                    model: Job,
                    as: 'job',
                    where: { companyId: company.id }
                },
                {
                    model: Jobseeker,
                    as: 'jobseeker',
                    include: [{ model: User, as: 'User' }]
                }
            ],
            order: [['createdAt', 'DESC']]
        });

        // Count by status
        const stats = {
            total: applications.length,
            pending: applications.filter(a => a.status === 'pending').length,
            reviewed: applications.filter(a => a.status === 'reviewed').length,
            shortlisted: applications.filter(a => a.status === 'shortlisted').length,
            interview: applications.filter(a => a.status === 'interview').length,
            rejected: applications.filter(a => a.status === 'rejected').length,
            accepted: applications.filter(a => a.status === 'accepted').length
        };

        res.render("employer-applicants", {
            title: "Applicants",
            activePage: 'applicants',
            company,
            applications,
            stats
        });
    } catch (error) {
        console.error(error);
        req.flash('error_msg', 'Error loading applicants');
        res.redirect('/employer/dashboard');
    }
};

// Update Application Status
export const updateApplicationStatus = async (req, res) => {
    try {
        const { status, notes } = req.body;
        const company = await Company.findOne({ where: { userId: req.user.id } });

        const application = await Application.findOne({
            where: { id: req.params.id },
            include: [{
                model: Job,
                as: 'job',
                where: { companyId: company.id }
            }]
        });

        if (!application) {
            req.flash('error_msg', 'Application not found');
            return res.redirect('/employer/applicants');
        }

        await application.update({
            status,
            employerNotes: notes
        });

        req.flash('success_msg', 'Application status updated');
        res.redirect('/employer/applicants');
    } catch (error) {
        console.error(error);
        req.flash('error_msg', 'Error updating application');
        res.redirect('/employer/applicants');
    }
};

// Company Profile Page
export const profilePage = async (req, res) => {
    try {
        let company = await Company.findOne({ where: { userId: req.user.id } });

        // Create company if it doesn't exist
        if (!company) {
            company = await Company.create({
                userId: req.user.id,
                companyName: req.user.name
            });
        }

        res.render("employer-profile", {
            title: "Company Profile",
            activePage: 'profile',
            company
        });
    } catch (error) {
        console.error(error);
        req.flash('error_msg', 'Error loading profile');
        res.redirect('/employer/dashboard');
    }
};

// Update Company Profile
export const updateProfile = async (req, res) => {
    try {
        const {
            companyName,
            companyDescription,
            industry,
            companySize,
            address,
            city,
            website,
            logoUrl
        } = req.body;

        let company = await Company.findOne({ where: { userId: req.user.id } });

        const profileData = {
            companyName,
            companyDescription,
            industry,
            companySize,
            address,
            city,
            website,
            logoUrl
        };

        if (company) {
            await company.update(profileData);
        } else {
            await Company.create({
                ...profileData,
                userId: req.user.id
            });
        }

        req.flash('success_msg', 'Company profile updated successfully!');
        res.redirect('/employer/profile');
    } catch (error) {
        console.error(error);
        req.flash('error_msg', 'Error updating profile');
        res.redirect('/employer/profile');
    }
};
