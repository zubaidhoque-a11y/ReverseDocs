const User = require('../models/user.model');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_BYTES = 72;

function isRequestBody(body) {
    return body !== null && typeof body === 'object' && !Array.isArray(body);
}

function isValidEmail(email) {
    return typeof email === 'string' &&
        email.length <= 254 &&
        EMAIL_PATTERN.test(email.trim());
}

function isValidPassword(password, requireMinimum = true) {
    return typeof password === 'string' &&
        (!requireMinimum || Array.from(password).length >= MIN_PASSWORD_LENGTH) &&
        Buffer.byteLength(password, 'utf8') <= MAX_PASSWORD_BYTES;
}

function logUnexpectedError(action, error) {
    const errorName = error instanceof Error ? error.name : 'UnknownError';
    console.error(`${action} failed (${errorName}).`);
}

function duplicateUserMessage(error) {
    if (error.keyPattern?.email || error.keyValue?.email) {
        return 'User already exists with this email';
    }

    if (error.keyPattern?.username || error.keyValue?.username) {
        return 'Username is already taken';
    }

    return 'A user with this email or username already exists';
}

async function registerUser(req, res) {
    try {
        if (!isRequestBody(req.body)) {
            return res.status(400).json({
                message: 'Request body must be a JSON object'
            });
        }

        const { username, email, password } = req.body;

        if (typeof username !== 'string' || !username.trim() ||
            typeof email !== 'string' || !email.trim() ||
            typeof password !== 'string' || !password) {
            return res.status(400).json({
                message: 'Please provide username, email and password'
            });
        }

        if (!isValidEmail(email)) {
            return res.status(400).json({
                message: 'Please provide a valid email address'
            });
        }

        if (!isValidPassword(password)) {
            return res.status(400).json({
                message: `Password must be at least ${MIN_PASSWORD_LENGTH} characters and no more than ${MAX_PASSWORD_BYTES} UTF-8 bytes`
            });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const normalizedUsername = username.trim();

        const existingUser = await User.findOne({ email: normalizedEmail });
        if (existingUser) {
            return res.status(409).json({
                message: 'User already exists with this email'
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = await User.create({
            username: normalizedUsername,
            email: normalizedEmail,
            password: hashedPassword
        });

        const token = jwt.sign(
            { userId: newUser._id },
            process.env.JWT_SECRET,
            { expiresIn: '7d' }
        );

        return res.status(201).json({
            message: 'User registered successfully',
            token,
            user: {
                id: newUser._id,
                username: newUser.username,
                email: newUser.email
            }
        });
    } catch (error) {
        if (error?.code === 11000) {
            return res.status(409).json({
                message: duplicateUserMessage(error)
            });
        }

        if (error?.name === 'ValidationError') {
            return res.status(400).json({
                message: 'Invalid registration data'
            });
        }

        logUnexpectedError('User registration', error);
        return res.status(500).json({
            message: 'Internal Server Error'
        });
    }
}

async function loginUser(req, res) {
    try {
        if (!isRequestBody(req.body)) {
            return res.status(400).json({
                message: 'Request body must be a JSON object'
            });
        }

        const { email, password } = req.body;

        if (typeof email !== 'string' || !email.trim() ||
            typeof password !== 'string' || !password) {
            return res.status(400).json({
                message: 'Please provide email and password'
            });
        }

        if (!isValidEmail(email)) {
            return res.status(400).json({
                message: 'Please provide a valid email address'
            });
        }

        if (!isValidPassword(password, false)) {
            return res.status(400).json({
                message: `Password must be no more than ${MAX_PASSWORD_BYTES} UTF-8 bytes`
            });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const user = await User.findOne({ email: normalizedEmail }).select('+password');

        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({
                message: 'Invalid email or password'
            });
        }

        const token = jwt.sign(
            { userId: user._id },
            process.env.JWT_SECRET,
            { expiresIn: '7d' }
        );

        return res.status(200).json({
            message: 'User logged in successfully',
            token,
            user: {
                id: user._id,
                username: user.username,
                email: user.email
            }
        });
    } catch (error) {
        logUnexpectedError('User login', error);
        return res.status(500).json({
            message: 'Internal Server Error'
        });
    }
}

module.exports = { registerUser, loginUser };
