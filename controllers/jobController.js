/*
MIT License

Copyright (c) 2025 Christian I. Cabrera || XianFire Framework
Mindoro State University - Philippines
*/

import { Job, Company, Application, SavedJob, Jobseeker, User, sequelize } from "../models/userModel.js";
import { Op } from "sequelize";

await sequelize.sync();

// Browse Jobs
export const browseJobs = async (req, res) => {
    try {
        const { search, location, category, jobType, experienceLevel, workLocation, salaryMin, page = 1 } = req.query;
        const limit = 20;
        const offset = (page - 1) * limit;

        const where = { status: 'active', isApproved: true };

        if (search) {
            where[Op.or] = [
                { title: { [Op.like]: `%${search}%` } },
                { description: { [Op.like]: `%${search}%` } }
            ];
        }

        if (location) where.location = { [Op.like]: `%${location}%` };
        if (category) where.category = category;
        if (jobType) where.jobType = jobType;
        if (experienceLevel) where.experienceLevel = experienceLevel;
        if (workLocation) where.workLocation = workLocation;
        if (salaryMin) where.salaryMin = { [Op.gte]: salaryMin };

        const { count, rows: jobs } = await Job.findAndCountAll({
            where,
            include: [{ model: Company, as: 'company' }],
            limit,
            offset,
            order: [['createdAt', 'DESC']]
        });

        res.render("jobs-browse", {
            title: "Browse Jobs",
            jobs,
            totalJobs: count,
            currentPage: page,
            totalPages: Math.ceil(count / limit)
        });
    } catch (error) {
        console.error(error);
        req.flash('error_msg', 'Error loading jobs');
        res.redirect('/');
    }
};

// Job Detail
export const jobDetail = async (req, res) => {
    try {
        const job = await Job.findByPk(req.params.id, {
            include: [{ model: Company, as: 'company' }]
        });

        if (!job) {
            req.flash('error_msg', 'Job not found');
            return res.redirect('/jobs');
        }

        // Increment view count
        await job.increment('viewCount');

        // Check if user has saved or applied
        let isSaved = false;
        let hasApplied = false;

        if (req.user && req.user.role === 'jobseeker') {
            const jobseeker = await Jobseeker.findOne({ where: { userId: req.user.id } });
            if (jobseeker) {
                isSaved = await SavedJob.findOne({
                    where: { jobseekerId: jobseeker.id, jobId: job.id }
                }) !== null;

                hasApplied = await Application.findOne({
                    where: { jobseekerId: jobseeker.id, jobId: job.id }
                }) !== null;
            }
        }

        res.render("job-detail", {
            title: job.title,
            job,
            isSaved,
            hasApplied
        });
    } catch (error) {
        console.error(error);
        req.flash('error_msg', 'Error loading job details');
        res.redirect('/jobs');
    }
};

// Apply to Job Page
export const applyJobPage = async (req, res) => {
    try {
        const job = await Job.findByPk(req.params.id, {
            include: [{ model: Company, as: 'company' }]
        });

        if (!job) {
            req.flash('error_msg', 'Job not found');
            return res.redirect('/jobs');
        }

        const jobseeker = await Jobseeker.findOne({ where: { userId: req.user.id } });
        if (!jobseeker) {
            req.flash('error_msg', 'Please complete your profile first');
            return res.redirect('/jobseeker/profile');
        }

        // Check if already applied
        const existingApplication = await Application.findOne({
            where: { jobseekerId: jobseeker.id, jobId: job.id }
        });

        if (existingApplication) {
            req.flash('error_msg', 'You have already applied to this job');
            return res.redirect(`/jobs/${job.id}`);
        }

        res.render("job-apply", {
            title: `Apply - ${job.title}`,
            job,
            jobseeker
        });
    } catch (error) {
        console.error(error);
        req.flash('error_msg', 'Error loading application page');
        res.redirect('/jobs');
    }
};

// Submit Application
export const submitApplication = async (req, res) => {
    try {
        const { coverLetter } = req.body;
        const jobId = req.params.id;

        const jobseeker = await Jobseeker.findOne({ where: { userId: req.user.id } });
        if (!jobseeker) {
            req.flash('error_msg', 'Profile not found');
            return res.redirect('/jobseeker/profile');
        }

        const job = await Job.findByPk(jobId);
        if (!job) {
            req.flash('error_msg', 'Job not found');
            return res.redirect('/jobs');
        }

        // Create application
        await Application.create({
            jobId,
            jobseekerId: jobseeker.id,
            coverLetter,
            resumeUrl: jobseeker.resumeUrl,
            status: 'pending'
        });

        req.flash('success_msg', 'Application submitted successfully!');
        res.redirect('/jobseeker/applications');
    } catch (error) {
        console.error(error);
        req.flash('error_msg', 'Error submitting application');
        res.redirect(`/jobs/${req.params.id}`);
    }
};

// Save/Unsave Job
export const toggleSaveJob = async (req, res) => {
    try {
        const jobId = req.params.id;
        const jobseeker = await Jobseeker.findOne({ where: { userId: req.user.id } });

        if (!jobseeker) {
            return res.status(400).json({ error: 'Profile not found' });
        }

        const existing = await SavedJob.findOne({
            where: { jobseekerId: jobseeker.id, jobId }
        });

        if (existing) {
            await existing.destroy();
            res.json({ saved: false, message: 'Job unsaved' });
        } else {
            await SavedJob.create({ jobseekerId: jobseeker.id, jobId });
            res.json({ saved: true, message: 'Job saved' });
        }
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Server error' });
    }
};
