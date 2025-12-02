// Company Controller
import { Job, Company, User } from "../models/userModel.js";

export const viewCompany = async (req, res) => {
    try {
        const companyId = req.params.id;

        // Find all jobs by this employer/company
        const jobs = await Job.findAll({
            where: {
                employer_id: companyId,
                status: 'active'
            }
        });

        // Get company info from first job's employer
        // In a real app, you'd have a separate Company model
        let company = {
            id: companyId,
            name: 'Company Name',
            description: 'Company description here',
            location: 'Calapan City, Oriental Mindoro',
            industry: 'Various Industries'
        };

        if (jobs.length > 0) {
            // Extract company info from jobs
            // This is a placeholder - in production, use proper Company model
            company.name = jobs[0].company_name || 'Company Name';
        }

        res.render('company-profile', {
            user: req.session.user,
            company,
            jobs
        });
    } catch (error) {
        console.error('Error viewing company:', error);
        res.redirect('/jobs');
    }
};
