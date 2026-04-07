import express from 'express';
import session from 'express-session';
import mustacheExpress from 'mustache-express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

import viewRoutes from './routes/views.js';
import authRoutes from './routes/auth.js';
import organiserRoutes from './routes/organiser.js';
import courseApiRoutes from './routes/courses.js';
import { attachUser } from './middlewares/auth.js';
import { initDb } from './models/_db.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const app = express();

// View engine
app.engine('mustache', mustacheExpress(path.join(__dirname, 'views', 'partials'), '.mustache'));
app.set('view engine', 'mustache');
app.set('views', path.join(__dirname, 'views'));

// Body parsing
app.use(express.urlencoded({ extended: false }));
app.use(express.json());

// Session
app.use(session({
  secret: process.env.SESSION_SECRET || 'yoga-studio-secret-2526',
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, maxAge: 7 * 24 * 60 * 60 * 1000 },
}));

// Static
app.use('/static', express.static(path.join(__dirname, 'public')));

// Attach user to every request
app.use(attachUser);

// Inject year into every template
app.use((req, res, next) => {
  res.locals.year = new Date().getFullYear();
  next();
});

// Health
app.get('/health', (req, res) => res.json({ ok: true }));

// Routes
app.use('/', authRoutes);
app.use('/organiser', organiserRoutes);
app.use('/api/courses', courseApiRoutes);
app.use('/', viewRoutes);

// 404 & 500
export const not_found = (req, res) => res.status(404).render('error', { title: '404 Not Found', message: 'The page you are looking for does not exist.' });
export const server_error = (err, req, res, next) => {
  console.error(err);
  res.status(500).render('error', { title: 'Server Error', message: 'Something went wrong. Please try again.' });
};
app.use(not_found);
app.use(server_error);

if (process.env.NODE_ENV !== 'test') {
  await initDb();
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => console.log(`Yoga Studio running → http://localhost:${PORT}`));
}
