// Pages Controller - Static pages like contact, terms, privacy
export const contactPage = (req, res) => {
    res.render('contact', {
        user: req.session.user
    });
};

export const submitContact = (req, res) => {
    // TODO: Implement email sending functionality
    // For now, just redirect back with success message
    req.session.message = {
        type: 'success',
        text: 'Salamat sa inyong mensahe! Tutugon kami sa loob ng 24-48 oras.'
    };
    res.redirect('/contact');
};

export const termsPage = (req, res) => {
    res.render('terms', {
        user: req.session.user
    });
};

export const privacyPage = (req, res) => {
    res.render('privacy', {
        user: req.session.user
    });
};
