/*
MIT License

Copyright (c) 2025 Christian I. Cabrera || XianFire Framework  
Mindoro State University - Philippines
*/

// Authentication Middleware
export const requireAuth = (req, res, next) => {
    if (!req.session.userId) {
        req.flash('error_msg', 'Please log in to access this page');
        return res.redirect('/login');
    }
    next();
};

// Role-based Access Control
export const requireRole = (...roles) => {
    return async (req, res, next) => {
        if (!req.session.userId) {
            req.flash('error_msg', 'Please log in to access this page');
            return res.redirect('/login');
        }

        try {
            const { User } = await import('../models/userModel.js');
            const user = await User.findByPk(req.session.userId);

            if (!user) {
                req.session.destroy();
                return res.redirect('/login');
            }

            if (!roles.includes(user.role)) {
                req.flash('error_msg', 'You do not have permission to access this page');
                return res.redirect('/dashboard');
            }

            req.user = user;
            res.locals.user = user;
            next();
        } catch (error) {
            console.error('Auth error:', error);
            res.redirect('/login');
        }
    };
};

// Load User Data Middleware
export const loadUser = async (req, res, next) => {
    if (req.session.userId) {
        try {
            const { User, Jobseeker, Company, Notification, Message } = await import('../models/userModel.js');
            const user = await User.findByPk(req.session.userId);

            if (user) {
                // Load role-specific profile
                if (user.role === 'jobseeker') {
                    user.profile = await Jobseeker.findOne({ where: { userId: user.id } });
                } else if (user.role === 'employer') {
                    user.profile = await Company.findOne({ where: { userId: user.id } });
                }

                // Load unread counts
                user.unreadMessages = await Message.count({
                    where: { receiverId: user.id, isRead: false }
                });

                user.unreadNotifications = await Notification.count({
                    where: { userId: user.id, isRead: false }
                });

                req.user = user;
                res.locals.user = user;
            }
        } catch (error) {
            console.error('Load user error:', error);
        }
    }
    next();
};

// Guest Only (redirect if authenticated)
export const guestOnly = (req, res, next) => {
    if (req.session.userId) {
        return res.redirect('/dashboard');
    }
    next();
};
