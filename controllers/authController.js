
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

import bcrypt from "bcrypt";
import { User, Jobseeker, Company, sequelize } from "../models/userModel.js";
await sequelize.sync();

export const loginPage = (req, res) => res.render("login", { title: "Sign In" });
export const registerPage = (req, res) => res.render("register", { title: "Create Account" });
export const forgotPasswordPage = (req, res) => res.render("forgotpassword", { title: "Forgot Password" });

export const dashboardPage = (req, res) => {
  if (!req.session.userId) return res.redirect("/login");

  // Redirect to role-specific dashboard if user has a role
  if (req.user) {
    if (req.user.role === 'jobseeker') {
      return res.redirect('/jobseeker/dashboard');
    } else if (req.user.role === 'employer') {
      return res.redirect('/employer/dashboard');
    } else if (req.user.role === 'admin') {
      return res.redirect('/admin/dashboard');
    }
  }

  res.render("dashboard", { title: "Dashboard" });
};

export const loginUser = async (req, res) => {
  try {
    const { email, password, remember } = req.body;

    const user = await User.findOne({ where: { email } });
    if (!user) {
      req.flash('error_msg', 'User not found. Please check your email.');
      return res.redirect("/login");
    }

    if (!user.isActive) {
      req.flash('error_msg', 'Your account has been deactivated. Contact support.');
      return res.redirect("/login");
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      req.flash('error_msg', 'Incorrect password. Please try again.');
      return res.redirect("/login");
    }

    req.session.userId = user.id;

    if (remember) {
      req.session.cookie.maxAge = 30 * 24 * 60 * 60 * 1000; // 30 days
    }

    req.flash('success_msg', `Welcome back, ${user.name}!`);

    // Redirect based on role
    if (user.role === 'jobseeker') {
      return res.redirect('/jobseeker/dashboard');
    } else if (user.role === 'employer') {
      return res.redirect('/employer/dashboard');
    } else if (user.role === 'admin') {
      return res.redirect('/admin/dashboard');
    }

    res.redirect("/dashboard");
  } catch (error) {
    console.error('Login error:', error);
    req.flash('error_msg', 'An error occurred during login');
    res.redirect("/login");
  }
};

export const registerUser = async (req, res) => {
  try {
    const { name, email, password, phone, role = 'jobseeker' } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      req.flash('error_msg', 'Email already registered. Please login.');
      return res.redirect("/register");
    }

    // Validate password strength
    if (password.length < 8) {
      req.flash('error_msg', 'Password must be at least 8 characters long');
      return res.redirect("/register");
    }

    // Hash password
    const hashed = await bcrypt.hash(password, 10);

    // Create user
    const user = await User.create({
      name,
      email,
      password: hashed,
      phone,
      role: ['jobseeker', 'employer', 'admin'].includes(role) ? role : 'jobseeker'
    });

    // Create role-specific profile
    if (user.role === 'jobseeker') {
      const [firstName, ...lastNameParts] = name.split(' ');
      await Jobseeker.create({
        userId: user.id,
        firstName,
        lastName: lastNameParts.join(' ') || firstName
      });
    } else if (user.role === 'employer') {
      await Company.create({
        userId: user.id,
        companyName: name // They can update this later
      });
    }

    // Auto-login
    req.session.userId = user.id;

    req.flash('success_msg', 'Account created successfully! Welcome to JobHunt Mindoro.');

    // Redirect based on role
    if (user.role === 'jobseeker') {
      return res.redirect('/jobseeker/profile');
    } else if (user.role === 'employer') {
      return res.redirect('/employer/dashboard');
    }

    res.redirect("/dashboard");
  } catch (error) {
    console.error('Registration error:', error);
    req.flash('error_msg', 'An error occurred during registration');
    res.redirect("/register");
  }
};

export const logoutUser = (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.error('Logout error:', err);
    }
    res.redirect("/");
  });
};
