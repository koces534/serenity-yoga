import { UserModel } from '../models/userModel.js';

// Attach logged-in user to req.user and res.locals.user from session
export const attachUser = async (req, res, next) => {
  res.locals.user = null;
  res.locals.isOrganiser = false;
  if (req.session && req.session.userId) {
    try {
      const user = await UserModel.findById(req.session.userId);
      if (user) {
        req.user = user;
        res.locals.user = { _id: user._id, name: user.name, email: user.email, role: user.role };
        res.locals.isOrganiser = user.role === 'organiser';
      }
    } catch (e) { /* session stale */ }
  }
  next();
};

// Must be logged in
export const requireLogin = (req, res, next) => {
  if (!req.user) return res.redirect('/login?next=' + encodeURIComponent(req.originalUrl));
  next();
};

// Must be organiser
export const requireOrganiser = (req, res, next) => {
  if (!req.user) return res.redirect('/login');
  if (req.user.role !== 'organiser') return res.status(403).render('error', { title: 'Access Denied', message: 'You do not have permission to access this page.' });
  next();
};
