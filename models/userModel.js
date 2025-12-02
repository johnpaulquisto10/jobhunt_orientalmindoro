

/*
MIT License
 
Copyright (c) 2025 Christian I. Cabrera || XianFire Framework
Mindoro State University - Philippines

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
import { DataTypes } from "sequelize";
import { sequelize } from "./db.js";

// Base User model
export const User = sequelize.define("User", {
  name: { type: DataTypes.STRING, allowNull: false },
  email: { type: DataTypes.STRING, allowNull: false, unique: true },
  password: { type: DataTypes.STRING, allowNull: false },
  role: {
    type: DataTypes.ENUM('jobseeker', 'employer', 'admin'),
    allowNull: false,
    defaultValue: 'jobseeker'
  },
  isActive: { type: DataTypes.BOOLEAN, defaultValue: true },
  profileImage: { type: DataTypes.STRING },
  phone: { type: DataTypes.STRING },
  createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
});

// Jobseeker Profile
export const Jobseeker = sequelize.define("Jobseeker", {
  userId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: { model: 'Users', key: 'id' }
  },
  firstName: { type: DataTypes.STRING, allowNull: false },
  lastName: { type: DataTypes.STRING, allowNull: false },
  bio: { type: DataTypes.TEXT },
  dateOfBirth: { type: DataTypes.DATE },
  address: { type: DataTypes.STRING },
  city: { type: DataTypes.STRING },
  province: { type: DataTypes.STRING, defaultValue: 'Mindoro' },
  resumeUrl: { type: DataTypes.STRING },
  skills: { type: DataTypes.TEXT }, // JSON string
  education: { type: DataTypes.TEXT }, // JSON string
  experience: { type: DataTypes.TEXT }, // JSON string
  linkedinUrl: { type: DataTypes.STRING },
  portfolioUrl: { type: DataTypes.STRING },
  availability: {
    type: DataTypes.ENUM('immediately', 'within_1_month', 'within_3_months'),
    defaultValue: 'within_1_month'
  }
});

// Company/Employer Profile
export const Company = sequelize.define("Company", {
  userId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: { model: 'Users', key: 'id' }
  },
  companyName: { type: DataTypes.STRING, allowNull: false },
  companyDescription: { type: DataTypes.TEXT },
  industry: { type: DataTypes.STRING },
  companySize: {
    type: DataTypes.ENUM('1-10', '11-50', '51-200', '201-500', '500+'),
    defaultValue: '1-10'
  },
  address: { type: DataTypes.STRING },
  city: { type: DataTypes.STRING },
  province: { type: DataTypes.STRING, defaultValue: 'Mindoro' },
  website: { type: DataTypes.STRING },
  logoUrl: { type: DataTypes.STRING },
  isVerified: { type: DataTypes.BOOLEAN, defaultValue: false }
});

// Job Posting
export const Job = sequelize.define("Job", {
  companyId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: { model: 'Companies', key: 'id' }
  },
  title: { type: DataTypes.STRING, allowNull: false },
  description: { type: DataTypes.TEXT, allowNull: false },
  requirements: { type: DataTypes.TEXT },
  responsibilities: { type: DataTypes.TEXT },
  salary: { type: DataTypes.STRING },
  salaryMin: { type: DataTypes.DECIMAL(10, 2) },
  salaryMax: { type: DataTypes.DECIMAL(10, 2) },
  jobType: {
    type: DataTypes.ENUM('full-time', 'part-time', 'contract', 'internship', 'freelance'),
    allowNull: false
  },
  workLocation: {
    type: DataTypes.ENUM('on-site', 'remote', 'hybrid'),
    defaultValue: 'on-site'
  },
  location: { type: DataTypes.STRING },
  city: { type: DataTypes.STRING },
  category: { type: DataTypes.STRING }, // IT, Marketing, Sales, etc.
  experienceLevel: {
    type: DataTypes.ENUM('entry', 'intermediate', 'senior', 'executive'),
    defaultValue: 'entry'
  },
  educationLevel: { type: DataTypes.STRING },
  skillsRequired: { type: DataTypes.TEXT }, // JSON string
  benefits: { type: DataTypes.TEXT },
  deadline: { type: DataTypes.DATE },
  status: {
    type: DataTypes.ENUM('draft', 'active', 'closed', 'pending_approval'),
    defaultValue: 'active'
  },
  viewCount: { type: DataTypes.INTEGER, defaultValue: 0 },
  isApproved: { type: DataTypes.BOOLEAN, defaultValue: true }
});

// Job Application
export const Application = sequelize.define("Application", {
  jobId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: { model: 'Jobs', key: 'id' }
  },
  jobseekerId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: { model: 'Jobseekers', key: 'id' }
  },
  coverLetter: { type: DataTypes.TEXT },
  resumeUrl: { type: DataTypes.STRING },
  status: {
    type: DataTypes.ENUM('pending', 'reviewed', 'shortlisted', 'interview', 'rejected', 'accepted'),
    defaultValue: 'pending'
  },
  appliedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  reviewedAt: { type: DataTypes.DATE },
  notes: { type: DataTypes.TEXT } // Employer notes
});

// Saved Jobs
export const SavedJob = sequelize.define("SavedJob", {
  jobseekerId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: { model: 'Jobseekers', key: 'id' }
  },
  jobId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: { model: 'Jobs', key: 'id' }
  },
  savedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
});

// Messages
export const Message = sequelize.define("Message", {
  senderId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: { model: 'Users', key: 'id' }
  },
  receiverId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: { model: 'Users', key: 'id' }
  },
  subject: { type: DataTypes.STRING },
  content: { type: DataTypes.TEXT, allowNull: false },
  isRead: { type: DataTypes.BOOLEAN, defaultValue: false },
  sentAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  relatedJobId: {
    type: DataTypes.INTEGER,
    references: { model: 'Jobs', key: 'id' }
  }
});

// Notifications
export const Notification = sequelize.define("Notification", {
  userId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: { model: 'Users', key: 'id' }
  },
  type: {
    type: DataTypes.ENUM('application', 'message', 'job_match', 'status_change', 'system'),
    allowNull: false
  },
  title: { type: DataTypes.STRING, allowNull: false },
  content: { type: DataTypes.TEXT },
  link: { type: DataTypes.STRING },
  isRead: { type: DataTypes.BOOLEAN, defaultValue: false },
  createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
});

// Admin Actions Log
export const AdminLog = sequelize.define("AdminLog", {
  adminId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: { model: 'Users', key: 'id' }
  },
  action: { type: DataTypes.STRING, allowNull: false },
  targetType: { type: DataTypes.STRING }, // User, Job, Company, etc.
  targetId: { type: DataTypes.INTEGER },
  details: { type: DataTypes.TEXT },
  createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
});

// Relationships
User.hasOne(Jobseeker, { foreignKey: 'userId', as: 'jobseekerProfile' });
Jobseeker.belongsTo(User, { foreignKey: 'userId' });

User.hasOne(Company, { foreignKey: 'userId', as: 'companyProfile' });
Company.belongsTo(User, { foreignKey: 'userId' });

Company.hasMany(Job, { foreignKey: 'companyId', as: 'jobs' });
Job.belongsTo(Company, { foreignKey: 'companyId', as: 'company' });

Jobseeker.hasMany(Application, { foreignKey: 'jobseekerId', as: 'applications' });
Application.belongsTo(Jobseeker, { foreignKey: 'jobseekerId', as: 'jobseeker' });

Job.hasMany(Application, { foreignKey: 'jobId', as: 'applications' });
Application.belongsTo(Job, { foreignKey: 'jobId', as: 'job' });

Jobseeker.hasMany(SavedJob, { foreignKey: 'jobseekerId', as: 'savedJobs' });
SavedJob.belongsTo(Jobseeker, { foreignKey: 'jobseekerId' });

Job.hasMany(SavedJob, { foreignKey: 'jobId' });
SavedJob.belongsTo(Job, { foreignKey: 'jobId', as: 'job' });

User.hasMany(Message, { foreignKey: 'senderId', as: 'sentMessages' });
User.hasMany(Message, { foreignKey: 'receiverId', as: 'receivedMessages' });
Message.belongsTo(User, { foreignKey: 'senderId', as: 'sender' });
Message.belongsTo(User, { foreignKey: 'receiverId', as: 'receiver' });
Job.hasMany(Message, { foreignKey: 'relatedJobId', as: 'messages' });
Message.belongsTo(Job, { foreignKey: 'relatedJobId', as: 'relatedJob' });

User.hasMany(Notification, { foreignKey: 'userId', as: 'notifications' });
Notification.belongsTo(User, { foreignKey: 'userId' });

export { sequelize }; 
