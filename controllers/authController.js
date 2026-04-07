import bcrypt from 'bcrypt';
import { UserModel } from '../models/userModel.js';

export const getLogin = (req, res) => {
  if (req.user) return res.redirect('/');
  res.render('login', { title: 'Sign In', next: req.query.next || '/', error: null });
};

export const postLogin = async (req, res) => {
  const { email, password, next = '/' } = req.body;
  const safeNext = next.startsWith('/') ? next : '/';
  try {
    const user = await UserModel.findByEmail(email.trim().toLowerCase());
    if (!user) {
      return res.render('login', { title: 'Sign In', next: safeNext, error: 'Invalid email or password.' });
    }
    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.render('login', { title: 'Sign In', next: safeNext, error: 'Invalid email or password.' });
    }
    req.session.userId = user._id;
    res.redirect(safeNext);
  } catch (err) {
    next(err);
  }
};

export const getRegister = (req, res) => {
  if (req.user) return res.redirect('/');
  res.render('register', { title: 'Create Account', error: null });
};

export const postRegister = async (req, res) => {
  const { name, email, password, confirmPassword } = req.body;
  if (!name || !email || !password) {
    return res.render('register', { title: 'Create Account', error: 'All fields are required.' });
  }
  if (password !== confirmPassword) {
    return res.render('register', { title: 'Create Account', error: 'Passwords do not match.' });
  }
  if (password.length < 8) {
    return res.render('register', { title: 'Create Account', error: 'Password must be at least 8 characters.' });
  }
  try {
    const existing = await UserModel.findByEmail(email.trim().toLowerCase());
    if (existing) {
      return res.render('register', { title: 'Create Account', error: 'An account with this email already exists.' });
    }
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await UserModel.create({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      passwordHash,
      role: 'student',
    });
    req.session.userId = user._id;
    res.redirect('/');
  } catch (err) {
    res.render('register', { title: 'Create Account', error: 'Registration failed. Please try again.' });
  }
};

export const postLogout = (req, res) => {
  req.session.destroy(() => res.redirect('/'));
};
