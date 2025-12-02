// Notifications Controller
export const viewNotifications = (req, res) => {
    if (!req.session.user) {
        return res.redirect('/login');
    }

    res.render('notifications', {
        user: req.session.user
    });
};
