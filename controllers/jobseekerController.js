/*
MIT License

Copyright (c) 2025 Christian I. Cabrera || XianFire Framework
Mindoro State University - Philippines
*/

import { Jobseeker, Application, SavedJob, Job, Company, User, sequelize } from "../models/userModel.js";

await sequelize.sync();

// View Jobseeker Public Profile (for employers)
export const viewJobseekerProfile = async (req, res) => {
    try {
        const jobseekerId = req.params.id;

        const jobseeker = await Jobseeker.findOne({
            where: { userId: jobseekerId },
            include: [{ model: User, as: 'User' }]
        });

        if (!jobseeker) {
            req.flash('error_msg', 'Profile not found');
            return res.redirect('/employer/messages');
        }

        // Get applications for this jobseeker
        const applications = await Application.findAll({
            where: { jobseekerId: jobseeker.id },
            include: [
                {
                    model: Job,
                    as: 'job',
                    include: [{ model: Company, as: 'company' }]
                }
            ],
            order: [['appliedAt', 'DESC']],
            limit: 10
        });

        res.render('jobseeker-profile-view', {
            title: `${jobseeker.firstName} ${jobseeker.lastName}`,
            activePage: 'messages',
            jobseeker,
            user: jobseeker.User,
            applications
        });
    } catch (error) {
        console.error('Error viewing jobseeker profile:', error);
        req.flash('error_msg', 'Error loading profile');
        res.redirect('/employer/messages');
    }
};

// Jobseeker Dashboard
export const jobseekerDashboard = async (req, res) => {
    try {
        const jobseeker = await Jobseeker.findOne({ where: { userId: req.user.id } });

        if (!jobseeker) {
            return res.redirect('/jobseeker/profile/create');
        }

        // Get statistics
        const stats = {
            applications: await Application.count({ where: { jobseekerId: jobseeker.id } }),
            profileViews: 0, // TODO: Implement view tracking
            savedJobs: await SavedJob.count({ where: { jobseekerId: jobseeker.id } })
        };

        // Get recent applications
        const recentApplications = await Application.findAll({
            where: { jobseekerId: jobseeker.id },
            include: [{
                model: Job,
                as: 'job',
                include: [{ model: Company, as: 'company' }]
            }],
            order: [['createdAt', 'DESC']],
            limit: 5
        });

        // Get recommended jobs (simplified logic)
        const recommendedJobs = await Job.findAll({
            where: { status: 'active', isApproved: true },
            include: [{ model: Company, as: 'company' }],
            order: [['createdAt', 'DESC']],
            limit: 5
        });

        // Calculate profile completion
        const profileCompletion = calculateProfileCompletion(jobseeker);
        const incompleteSections = getIncompleteSections(jobseeker);

        res.render("jobseeker-dashboard", {
            title: "Job Seeker Dashboard",
            stats,
            recentApplications,
            recommendedJobs,
            profileCompletion,
            incompleteSections
        });
    } catch (error) {
        console.error(error);
        req.flash('error_msg', 'Error loading dashboard');
        res.redirect('/');
    }
};

// View Applications
export const viewApplications = async (req, res) => {
    try {
        const jobseeker = await Jobseeker.findOne({ where: { userId: req.user.id } });

        if (!jobseeker) {
            req.flash('error_msg', 'Please complete your profile first');
            return res.redirect('/jobseeker/profile');
        }

        const applications = await Application.findAll({
            where: { jobseekerId: jobseeker.id },
            include: [{
                model: Job,
                as: 'job',
                include: [{ model: Company, as: 'company' }]
            }],
            order: [['createdAt', 'DESC']]
        });

        // Count by status
        const counts = {
            total: applications.length,
            pending: applications.filter(a => a.status === 'pending').length,
            reviewed: applications.filter(a => a.status === 'reviewed').length,
            shortlisted: applications.filter(a => a.status === 'shortlisted').length,
            interview: applications.filter(a => a.status === 'interview').length,
            rejected: applications.filter(a => a.status === 'rejected').length,
            accepted: applications.filter(a => a.status === 'accepted').length
        };

        res.render("jobseeker-applications", {
            title: "My Applications",
            applications,
            counts
        });
    } catch (error) {
        console.error(error);
        req.flash('error_msg', 'Error loading applications');
        res.redirect('/jobseeker/dashboard');
    }
};

// View Saved Jobs
export const viewSavedJobs = async (req, res) => {
    try {
        const jobseeker = await Jobseeker.findOne({ where: { userId: req.user.id } });

        if (!jobseeker) {
            req.flash('error_msg', 'Please complete your profile first');
            return res.redirect('/jobseeker/profile');
        }

        const savedJobs = await SavedJob.findAll({
            where: { jobseekerId: jobseeker.id },
            include: [{
                model: Job,
                as: 'job',
                include: [{ model: Company, as: 'company' }]
            }],
            order: [['createdAt', 'DESC']]
        });

        res.render("jobseeker-saved-jobs", {
            title: "Saved Jobs",
            savedJobs
        });
    } catch (error) {
        console.error(error);
        req.flash('error_msg', 'Error loading saved jobs');
        res.redirect('/jobseeker/dashboard');
    }
};

// Profile Page
export const profilePage = async (req, res) => {
    try {
        let jobseeker = await Jobseeker.findOne({ where: { userId: req.user.id } });

        res.render("jobseeker-profile", {
            title: "My Profile",
            jobseeker
        });
    } catch (error) {
        console.error(error);
        req.flash('error_msg', 'Error loading profile');
        res.redirect('/jobseeker/dashboard');
    }
};

// Update Profile
export const updateProfile = async (req, res) => {
    try {
        const {
            firstName,
            lastName,
            bio,
            phone,
            address,
            city,
            skills,
            education,
            experience,
            linkedinUrl,
            portfolioUrl,
            availability
        } = req.body;

        let jobseeker = await Jobseeker.findOne({ where: { userId: req.user.id } });

        const profileData = {
            firstName,
            lastName,
            bio,
            address,
            city,
            skills: JSON.stringify(skills || []),
            education: JSON.stringify(education || []),
            experience: JSON.stringify(experience || []),
            linkedinUrl,
            portfolioUrl,
            availability
        };

        if (jobseeker) {
            await jobseeker.update(profileData);
        } else {
            await Jobseeker.create({
                ...profileData,
                userId: req.user.id
            });
        }

        // Update user phone
        await User.update({ phone }, { where: { id: req.user.id } });

        req.flash('success_msg', 'Profile updated successfully!');
        res.redirect('/jobseeker/profile');
    } catch (error) {
        console.error(error);
        req.flash('error_msg', 'Error updating profile');
        res.redirect('/jobseeker/profile');
    }
};

// Helper Functions
function calculateProfileCompletion(jobseeker) {
    if (!jobseeker) return 0;

    const fields = [
        jobseeker.firstName,
        jobseeker.lastName,
        jobseeker.bio,
        jobseeker.phone,
        jobseeker.address,
        jobseeker.resumeUrl,
        jobseeker.skills,
        jobseeker.education,
        jobseeker.experience
    ];

    const completed = fields.filter(f => f && f.length > 0).length;
    return Math.round((completed / fields.length) * 100);
}

function getIncompleteSections(jobseeker) {
    if (!jobseeker) return [];

    const sections = [];
    if (!jobseeker.bio) sections.push({ section: 'bio', title: 'Bio' });
    if (!jobseeker.resumeUrl) sections.push({ section: 'resume', title: 'Resume' });
    if (!jobseeker.skills || jobseeker.skills === '[]') sections.push({ section: 'skills', title: 'Skills' });
    if (!jobseeker.education || jobseeker.education === '[]') sections.push({ section: 'education', title: 'Education' });
    if (!jobseeker.experience || jobseeker.experience === '[]') sections.push({ section: 'experience', title: 'Experience' });

    return sections;
}
