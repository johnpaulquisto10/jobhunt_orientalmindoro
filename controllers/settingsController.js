// Settings Controller
export const viewSettings = (req, res) => {
    if (!req.session.user) {
        return res.redirect('/login');
    }

    res.render('settings', {
        user: req.session.user
    });
};

export const updateSettings = async (req, res) => {
    if (!req.session.user) {
        return res.redirect('/login');
    }

    try {
        // TODO: Implement settings update logic
        // Update user preferences in database
        
        req.session.message = {
            type: 'success',
            text: 'Matagumpay na na-update ang settings!'
        };
        res.redirect('/settings');
    } catch (error) {
        console.error('Error updating settings:', error);
        req.session.message = {
            type: 'error',
            text: 'May error sa pag-update ng settings. Subukan ulit.'
        };
        res.redirect('/settings');
    }
};