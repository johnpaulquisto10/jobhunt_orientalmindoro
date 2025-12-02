import { User, Jobseeker, Company, Job, Application, sequelize } from "../models/userModel.js";
import { Op } from "sequelize";

// Admin Dashboard
export const adminDashboard = async (req, res) => {
    try {
        const totalUsers = await User.count();
        const totalJobseekers = await User.count({ where: { role: 'jobseeker' } });
        const totalEmployers = await User.count({ where: { role: 'employer' } });
        const totalAdmins = await User.count({ where: { role: 'admin' } });
        const totalJobs = await Job.count();
        const activeJobs = await Job.count({ where: { status: 'active' } });
        const totalApplications = await Application.count();
        const pendingApplications = await Application.count({ where: { status: 'pending' } });

        // Recent activities
        const recentUsers = await User.findAll({
            limit: 10,
            order: [['createdAt', 'DESC']],
            attributes: ['id', 'name', 'email', 'role', 'createdAt']
        });

        const recentJobs = await Job.findAll({
            limit: 5,
            order: [['createdAt', 'DESC']],
            include: [{ model: Company }]
        });

        res.render("admin-dashboard", {
            title: "Admin Dashboard",
            stats: {
                totalUsers,
                totalJobseekers,
                totalEmployers,
                totalAdmins,
                totalJobs,
                activeJobs,
                totalApplications,
                pendingApplications
            },
            recentUsers,
            recentJobs
        });
    } catch (error) {
        console.error(error);
        res.status(500).send("Error loading admin dashboard");
    }
};

// Manage Users
export const manageUsers = async (req, res) => {
    try {
        const { role, search } = req.query;
        let whereClause = {};

        if (role && role !== 'all') {
            whereClause.role = role;
        }

        if (search) {
            whereClause[Op.or] = [
                { name: { [Op.like]: `%${search}%` } },
                { email: { [Op.like]: `%${search}%` } }
            ];
        }

        const users = await User.findAll({
            where: whereClause,
            order: [['createdAt', 'DESC']],
            limit: 100
        });

        res.render("admin-users", {
            title: "Manage Users",
            users,
            selectedRole: role || 'all',
            searchQuery: search || ''
        });
    } catch (error) {
        console.error(error);
        res.status(500).send("Error loading users");
    }
};

// View User Details
export const viewUserDetails = async (req, res) => {
    try {
        const { id } = req.params;
        const user = await User.findByPk(id);

        if (!user) {
            return res.status(404).send("User not found");
        }

        let additionalData = null;
        let userApplications = [];
        let userJobs = [];

        if (user.role === 'jobseeker') {
            additionalData = await Jobseeker.findOne({ where: { userId: id } });
            userApplications = await Application.findAll({
                where: { jobseekerId: additionalData?.id },
                include: [{ model: Job, include: [{ model: Company }] }],
                order: [['createdAt', 'DESC']]
            });
        } else if (user.role === 'employer') {
            additionalData = await Company.findOne({ where: { userId: id } });
            if (additionalData) {
                userJobs = await Job.findAll({
                    where: { companyId: additionalData.id },
                    include: [{
                        model: Application,
                        attributes: ['id']
                    }],
                    order: [['createdAt', 'DESC']]
                });
            }
        }

        res.render("admin-user-details", {
            title: `User Details - ${user.name}`,
            user,
            additionalData,
            userApplications,
            userJobs
        });
    } catch (error) {
        console.error(error);
        res.status(500).send("Error loading user details");
    }
};

// Delete User
export const deleteUser = async (req, res) => {
    try {
        const { id } = req.params;
        const user = await User.findByPk(id);

        if (!user) {
            return res.status(404).send("User not found");
        }

        // Prevent deleting self
        if (user.id === req.user.id) {
            return res.status(400).send("Cannot delete your own account");
        }

        await user.destroy();
        res.redirect("/admin/users?msg=User deleted successfully");
    } catch (error) {
        console.error(error);
        res.status(500).send("Error deleting user");
    }
};

// Toggle User Active Status
export const toggleUserStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const user = await User.findByPk(id);

        if (!user) {
            return res.status(404).json({ error: "User not found" });
        }

        // Prevent modifying self
        if (user.id === req.user.id) {
            return res.status(400).json({ error: "Cannot modify your own account" });
        }

        user.isActive = !user.isActive;
        await user.save();

        res.json({ success: true, isActive: user.isActive });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Error updating user status" });
    }
};

// Manage Jobs
export const manageJobs = async (req, res) => {
    try {
        const { status, search } = req.query;
        let whereClause = {};

        if (status && status !== 'all') {
            whereClause.status = status;
        }

        if (search) {
            whereClause.title = { [Op.like]: `%${search}%` };
        }

        const jobs = await Job.findAll({
            where: whereClause,
            include: [{ model: Company }],
            order: [['createdAt', 'DESC']],
            limit: 100
        });

        res.render("admin-jobs", {
            title: "Manage Jobs",
            jobs,
            selectedStatus: status || 'all',
            searchQuery: search || ''
        });
    } catch (error) {
        console.error(error);
        res.status(500).send("Error loading jobs");
    }
};

// Delete Job
export const deleteJob = async (req, res) => {
    try {
        const { id } = req.params;
        const job = await Job.findByPk(id);

        if (!job) {
            return res.status(404).send("Job not found");
        }

        await job.destroy();
        res.redirect("/admin/jobs?msg=Job deleted successfully");
    } catch (error) {
        console.error(error);
        res.status(500).send("Error deleting job");
    }
};

// Toggle Job Approval Status
export const toggleJobApproval = async (req, res) => {
    try {
        const { id } = req.params;
        const job = await Job.findByPk(id);

        if (!job) {
            return res.status(404).json({ error: "Job not found" });
        }

        job.isApproved = !job.isApproved;
        await job.save();

        res.json({ success: true, isApproved: job.isApproved });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Error updating job approval" });
    }
};

// View Reports/Analytics
export const viewReports = async (req, res) => {
    try {
        // Get data for charts and analytics
        const usersOverTime = await User.findAll({
            attributes: [
                [User.sequelize.fn('DATE', User.sequelize.col('createdAt')), 'date'],
                [User.sequelize.fn('COUNT', User.sequelize.col('id')), 'count']
            ],
            group: [User.sequelize.fn('DATE', User.sequelize.col('createdAt'))],
            order: [[User.sequelize.fn('DATE', User.sequelize.col('createdAt')), 'DESC']],
            limit: 30,
            raw: true
        });

        const jobsByCategory = await Job.findAll({
            attributes: [
                'category',
                [Job.sequelize.fn('COUNT', Job.sequelize.col('id')), 'count']
            ],
            group: ['category'],
            order: [[Job.sequelize.fn('COUNT', Job.sequelize.col('id')), 'DESC']],
            limit: 10,
            raw: true
        });

        const applicationsByStatus = await Application.findAll({
            attributes: [
                'status',
                [Application.sequelize.fn('COUNT', Application.sequelize.col('id')), 'count']
            ],
            group: ['status'],
            raw: true
        });

        res.render("admin-reports", {
            title: "Reports & Analytics",
            usersOverTime,
            jobsByCategory,
            applicationsByStatus
        });
    } catch (error) {
        console.error(error);
        res.status(500).send("Error loading reports");
    }
};
