import { Message, User, Jobseeker, Company, Job, Application } from "../models/userModel.js";
import { Op } from "sequelize";

// Employer Messages Page
export const employerMessagesPage = async (req, res) => {
    try {
        const userId = req.user.id;
        const conversationId = req.query.conversation;

        // Get company
        const company = await Company.findOne({ where: { userId } });
        if (!company) {
            req.flash('error_msg', 'Company profile not found');
            return res.redirect('/employer/dashboard');
        }

        // Get all applicants for this employer's jobs
        const jobs = await Job.findAll({
            where: { companyId: company.id },
            include: [
                {
                    model: Application,
                    as: 'applications',
                    required: false,
                    include: [
                        {
                            model: Jobseeker,
                            as: 'jobseeker',
                            required: false
                        }
                    ]
                }
            ]
        });

        // Get all conversations (grouped by jobseeker)
        const messages = await Message.findAll({
            where: {
                [Op.or]: [
                    { senderId: userId },
                    { receiverId: userId }
                ]
            },
            include: [
                {
                    model: User,
                    as: 'sender',
                    required: false
                },
                {
                    model: User,
                    as: 'receiver',
                    required: false
                },
                { model: Job, as: 'relatedJob', required: false }
            ],
            order: [['sentAt', 'DESC']]
        });

        // Group conversations by participant
        const conversationsMap = new Map();

        // Add all applicants to the conversations list
        jobs.forEach(job => {
            if (job.applications && job.applications.length > 0) {
                job.applications.forEach(app => {
                    if (app.jobseeker) {
                        const jobseeker = app.jobseeker;
                        const applicantUserId = jobseeker.userId;

                        if (!conversationsMap.has(applicantUserId)) {
                            conversationsMap.set(applicantUserId, {
                                id: applicantUserId,
                                participant: {
                                    id: applicantUserId,
                                    name: `${jobseeker.firstName} ${jobseeker.lastName}`,
                                    profileImage: null,
                                    role: 'Applicant'
                                },
                                lastMessage: 'Click to start conversation',
                                timeAgo: 'New',
                                relatedJob: {
                                    id: job.id,
                                    title: job.title
                                },
                                unreadCount: 0,
                                isActive: conversationId == applicantUserId,
                                isNew: true
                            });
                        }
                    }
                });
            }
        });

        // Update with actual messages
        messages.forEach(msg => {
            const otherUserId = msg.senderId === userId ? msg.receiverId : msg.senderId;
            const otherUser = msg.senderId === userId ? msg.receiver : msg.sender;

            if (!otherUser) return; // Skip if user not found

            if (conversationsMap.has(otherUserId)) {
                const conv = conversationsMap.get(otherUserId);
                conv.lastMessage = msg.content;
                conv.timeAgo = getTimeAgo(msg.sentAt);
                conv.isNew = false;
                if (msg.relatedJob) {
                    conv.relatedJob = msg.relatedJob;
                }
            } else {
                conversationsMap.set(otherUserId, {
                    id: otherUserId,
                    participant: {
                        id: otherUserId,
                        name: otherUser.name || 'Unknown User',
                        profileImage: otherUser.profileImage || null,
                        role: 'Jobseeker'
                    },
                    lastMessage: msg.content,
                    timeAgo: getTimeAgo(msg.sentAt),
                    relatedJob: msg.relatedJob || null,
                    unreadCount: 0,
                    isActive: conversationId == otherUserId,
                    isNew: false
                });
            }

            // Count unread messages
            if (msg.receiverId === userId && !msg.isRead) {
                conversationsMap.get(otherUserId).unreadCount++;
            }
        });

        const conversations = Array.from(conversationsMap.values())
            .sort((a, b) => {
                // Sort by: unread first, then by time
                if (a.unreadCount > 0 && b.unreadCount === 0) return -1;
                if (a.unreadCount === 0 && b.unreadCount > 0) return 1;
                if (a.isNew && !b.isNew) return 1;
                if (!a.isNew && b.isNew) return -1;
                return 0;
            });

        // Get selected conversation messages
        let selectedConversation = null;
        if (conversationId) {
            const conversationMessages = await Message.findAll({
                where: {
                    [Op.or]: [
                        { senderId: userId, receiverId: conversationId },
                        { senderId: conversationId, receiverId: userId }
                    ]
                },
                include: [
                    { model: User, as: 'sender' },
                    { model: User, as: 'receiver' },
                    { model: Job, as: 'relatedJob' }
                ],
                order: [['sentAt', 'ASC']]
            });

            // Mark messages as read
            await Message.update(
                { isRead: true },
                {
                    where: {
                        senderId: conversationId,
                        receiverId: userId,
                        isRead: false
                    }
                }
            );

            const participant = await User.findByPk(conversationId);

            if (participant) {
                selectedConversation = {
                    participant: {
                        id: participant.id,
                        name: participant.name,
                        profileImage: participant.profileImage,
                        role: 'Jobseeker'
                    },
                    messages: conversationMessages.map(msg => ({
                        content: msg.content,
                        timestamp: formatTime(msg.sentAt),
                        isSender: msg.senderId === userId
                    }))
                };
            }
        }

        // Count unread messages
        const unreadMessages = await Message.count({
            where: {
                receiverId: userId,
                isRead: false
            }
        });

        res.render('employer-messages', {
            title: 'Messages',
            activePage: 'messages',
            company,
            conversations,
            selectedConversation,
            unreadMessages
        });
    } catch (error) {
        console.error('Error loading employer messages:', error);
        req.flash('error_msg', 'Error loading messages');
        res.redirect('/employer/dashboard');
    }
};

// Jobseeker Messages Page
export const jobseekerMessagesPage = async (req, res) => {
    try {
        const userId = req.user.id;
        const conversationId = req.query.conversation;

        // Get jobseeker
        const jobseeker = await Jobseeker.findOne({ where: { userId } });
        if (!jobseeker) {
            req.flash('error_msg', 'Profile not found');
            return res.redirect('/jobseeker/dashboard');
        }

        // Get all conversations (grouped by employer/company)
        const messages = await Message.findAll({
            where: {
                [Op.or]: [
                    { senderId: userId },
                    { receiverId: userId }
                ]
            },
            include: [
                {
                    model: User,
                    as: 'sender',
                    include: [{ model: Company, as: 'companyProfile' }]
                },
                {
                    model: User,
                    as: 'receiver',
                    include: [{ model: Company, as: 'companyProfile' }]
                },
                { model: Job, as: 'relatedJob' }
            ],
            order: [['sentAt', 'DESC']]
        });

        // Group conversations by company
        const conversationsMap = new Map();
        messages.forEach(msg => {
            const otherUserId = msg.senderId === userId ? msg.receiverId : msg.senderId;
            if (!conversationsMap.has(otherUserId)) {
                const otherUser = msg.senderId === userId ? msg.receiver : msg.sender;
                const company = otherUser.companyProfile;
                conversationsMap.set(otherUserId, {
                    id: otherUserId,
                    companyName: company ? company.companyName : otherUser.name,
                    lastMessage: msg.content,
                    timeAgo: getTimeAgo(msg.sentAt),
                    relatedJob: msg.relatedJob,
                    unreadCount: 0,
                    isActive: conversationId == otherUserId
                });
            }
            // Count unread messages
            if (msg.receiverId === userId && !msg.isRead) {
                conversationsMap.get(otherUserId).unreadCount++;
            }
        });

        const conversations = Array.from(conversationsMap.values());

        // Get selected conversation messages
        let selectedConversation = null;
        if (conversationId) {
            const conversationMessages = await Message.findAll({
                where: {
                    [Op.or]: [
                        { senderId: userId, receiverId: conversationId },
                        { senderId: conversationId, receiverId: userId }
                    ]
                },
                include: [
                    { model: User, as: 'sender', include: [{ model: Company, as: 'companyProfile' }] },
                    { model: User, as: 'receiver' },
                    { model: Job, as: 'relatedJob' }
                ],
                order: [['sentAt', 'ASC']]
            });

            // Mark messages as read
            await Message.update(
                { isRead: true },
                {
                    where: {
                        senderId: conversationId,
                        receiverId: userId,
                        isRead: false
                    }
                }
            );

            const employer = await User.findByPk(conversationId, {
                include: [{ model: Company, as: 'companyProfile' }]
            });

            const company = employer.companyProfile;
            const relatedJob = conversationMessages[0]?.relatedJob;

            selectedConversation = {
                companyName: company ? company.companyName : employer.name,
                relatedJob,
                messages: conversationMessages.map(msg => ({
                    content: msg.content,
                    timestamp: formatTime(msg.sentAt),
                    isSender: msg.senderId === userId
                }))
            };
        }

        res.render('jobseeker-messages', {
            title: 'Messages',
            user: req.user,
            conversations,
            selectedConversation
        });
    } catch (error) {
        console.error('Error loading jobseeker messages:', error);
        req.flash('error_msg', 'Error loading messages');
        res.redirect('/jobseeker/dashboard');
    }
};

// Send Message (Employer)
export const employerSendMessage = async (req, res) => {
    try {
        const { conversationId, message } = req.body;
        const senderId = req.user.id;

        await Message.create({
            senderId,
            receiverId: conversationId,
            content: message,
            isRead: false
        });

        res.json({ success: true });
    } catch (error) {
        console.error('Error sending message:', error);
        res.status(500).json({ success: false, message: 'Failed to send message' });
    }
};

// Send Message (Jobseeker)
export const jobseekerSendMessage = async (req, res) => {
    try {
        const { conversationId, message } = req.body;
        const senderId = req.user.id;

        await Message.create({
            senderId,
            receiverId: conversationId,
            content: message,
            isRead: false
        });

        res.json({ success: true });
    } catch (error) {
        console.error('Error sending message:', error);
        res.status(500).json({ success: false, message: 'Failed to send message' });
    }
};

// Helper functions
function getTimeAgo(date) {
    const seconds = Math.floor((new Date() - new Date(date)) / 1000);

    if (seconds < 60) return 'Just now';
    if (seconds < 3600) return Math.floor(seconds / 60) + 'm ago';
    if (seconds < 86400) return Math.floor(seconds / 3600) + 'h ago';
    if (seconds < 604800) return Math.floor(seconds / 86400) + 'd ago';
    return new Date(date).toLocaleDateString();
}

function formatTime(date) {
    const now = new Date();
    const messageDate = new Date(date);
    const diffDays = Math.floor((now - messageDate) / (1000 * 60 * 60 * 24));

    if (diffDays === 0) {
        return messageDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    } else if (diffDays === 1) {
        return 'Yesterday ' + messageDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    } else if (diffDays < 7) {
        return messageDate.toLocaleDateString('en-US', { weekday: 'short' }) + ' ' +
            messageDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    } else {
        return messageDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + ' ' +
            messageDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    }
}

// Legacy view messages (fallback)
export const viewMessages = (req, res) => {
    if (!req.session.user) {
        return res.redirect('/login');
    }

    // Redirect based on role
    if (req.user.role === 'employer') {
        return res.redirect('/employer/messages');
    } else if (req.user.role === 'jobseeker') {
        return res.redirect('/jobseeker/messages');
    }

    res.render('messages', {
        user: req.session.user
    });
};
