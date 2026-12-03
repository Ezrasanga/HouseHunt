import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import morgan from 'morgan';
import routes from './routes/index.js';
import { errorHandler } from './middleware/errorHandler.js';
import { createRateLimiter } from './middleware/rateLimiter.js';

const app = express();
const env = globalThis.process?.env || {};
const isProduction = env.NODE_ENV === 'production';

function parseOrigin(value, name) {
	let parsed;
	try {
		parsed = new URL(value);
	} catch {
		throw new Error(`${name} must contain valid absolute HTTP or HTTPS origins`);
	}
	if (!['http:', 'https:'].includes(parsed.protocol)) {
		throw new Error(`${name} entries must use HTTP or HTTPS`);
	}
	if (isProduction && parsed.protocol !== 'https:') {
		throw new Error(`${name} entries must use HTTPS in production`);
	}
	if (parsed.origin !== value) {
		throw new Error(`${name} entries must be origins without paths or credentials`);
	}
	return parsed.origin;
}

const allowedOrigins = isProduction ? [] : ['http://localhost:5174', 'http://127.0.0.1:5174','https://calendars-intention-benefits-generator.trycloudflare.com'];
if (env.CORS_ORIGINS) {
	for (const value of env.CORS_ORIGINS.split(',').map(origin => origin.trim()).filter(Boolean)) {
		const origin = parseOrigin(value, 'CORS_ORIGINS');
		if (!allowedOrigins.includes(origin)) allowedOrigins.push(origin);
	}
}
if (env.FRONTEND_URL) {
	let frontendOrigin;
	let frontendUrl;
	try {
		frontendUrl = new URL(env.FRONTEND_URL);
	} catch {
		throw new Error('FRONTEND_URL must be an absolute HTTP or HTTPS URL');
	}
	if (!['http:', 'https:'].includes(frontendUrl.protocol)) {
		throw new Error('FRONTEND_URL must be an absolute HTTP or HTTPS URL');
	}
	if (isProduction && frontendUrl.protocol !== 'https:') {
		throw new Error('FRONTEND_URL must use HTTPS in production');
	}
	frontendOrigin = frontendUrl.origin;
	if (!allowedOrigins.includes(frontendOrigin)) allowedOrigins.push(frontendOrigin);
}
if (isProduction && allowedOrigins.length === 0) {
	throw new Error('Configure CORS_ORIGINS or FRONTEND_URL before starting in production');
}

const trustedProxies = String(env.TRUST_PROXY || '').split(',').map(value => value.trim()).filter(Boolean);
if (trustedProxies.some(value => (
	['*', 'true', 'false'].includes(value.toLowerCase())
	|| /^\d+$/.test(value)
	|| /\/0$/.test(value)
))) {
	throw new Error('TRUST_PROXY must list explicit proxy IP addresses, subnets, or Express proxy names');
}
if (trustedProxies.length > 0) app.set('trust proxy', trustedProxies);

const apiRateLimiter = createRateLimiter({
	limitEnv: 'API_RATE_LIMIT',
	defaultLimit: 600,
	message: 'Too many requests. Please try again later.',
	skip: shouldSkipApiRateLimit,
});

export function shouldSkipApiRateLimit(req) {
	return req.path === '/payments/mpesa/callback';
}

app.use(helmet({
	contentSecurityPolicy: {
		directives: {
			defaultSrc: ["'none'"],
			baseUri: ["'none'"],
			frameAncestors: ["'none'"],
			formAction: ["'none'"],
			objectSrc: ["'none'"],
			upgradeInsecureRequests: isProduction ? [] : null,
		},
	},
	frameguard: { action: 'deny' },
	strictTransportSecurity: isProduction
		? { maxAge: 31536000, includeSubDomains: false, preload: false }
		: false,
	referrerPolicy: { policy: 'no-referrer' },
}));
app.use(cors({
	credentials: true,
	allowedHeaders: ['Content-Type', 'X-HouseHunt-Request'],
	origin(origin, callback) {
		if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
		const error = new Error('Origin not allowed by CORS');
		error.status = 403;
		return callback(error);
	},
}));
app.use(cookieParser());
app.use(morgan('dev'));
app.use('/api', apiRateLimiter);
app.use(express.json({ limit: '1mb', strict: true }));
app.use(express.urlencoded({ extended: false, limit: '32kb', parameterLimit: 100 }));

// API routes
app.use('/api', routes);

// 404
app.use((req, res) => res.status(404).json({ success: false, message: 'Not Found' }));

// Global error handler
app.use(errorHandler);

export default app;
