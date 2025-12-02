// Messages Controller
export const viewMessages = (req, res) => {
    if (!req.session.user) {
        return res.redirect('/login');
    }

    res.render('messages', {
        user: req.session.user
    });
};
