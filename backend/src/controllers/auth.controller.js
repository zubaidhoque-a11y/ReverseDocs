const User = require('../models/user.model');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

async function registerUser(req, res) {
try {
const { username, email, password } = req.body;

    if (!username || !email || !password) {
        return res.status(400).json({
            message: 'Please provide username, email and password'
        });
    }

    // Check if user already exists with email
    const existingUser = await User.findOne({ email });

    if (existingUser) {
        return res.status(409).json({
            message: 'User already exists with this email'
        });
    }

    // Hash the password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create the user
    const newUser = await User.create({
        username,
        email,
        password: hashedPassword
    });

    // Generate JWT token
    const token = jwt.sign(
        {
            userId: newUser._id
        },
        process.env.JWT_SECRET,
        {
            expiresIn: '7d'
        }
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
    console.error(error);

    return res.status(500).json({
        message: 'Internal Server Error'
    });
}

}

async function loginUser(req, res) {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: 'Please provide email and password'
            });
        }

        // Check if user exists with email
        const user = await User.findOne({ email }).select('+password');

        if (!user) {
            return res.status(401).json({
                message: 'Invalid email or password'
            });
        }

        // Compare the password
        const isMatch = await bcrypt.compare(password, user.password);

        if (!isMatch) {
            return res.status(401).json({
                message: 'Invalid email or password'
            });
        }

        // Generate JWT token
        const token = jwt.sign(
        {
            userId: user._id
        },
        process.env.JWT_SECRET,
        {
            expiresIn: '7d'
        }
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

    }
    catch (error) {
        console.error(error);

        return res.status(500).json({
            message: 'Internal Server Error'
        });
    }
}

module.exports = { registerUser , loginUser };
