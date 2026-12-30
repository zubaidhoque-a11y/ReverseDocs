
const Guide = require('../models/guide.model');

function generateSlug(title) {
    return title
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
}

async function createGuide(req, res) {
    try {
        const { title, steps } = req.body;

        // Validate title
        if (!title || typeof title !== 'string' || !title.trim()) {
            return res.status(400).json({
                success: false,
                message: 'A valid title is required'
            });
        }

        // Validate steps array
        if (!Array.isArray(steps) || steps.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Steps must be a non-empty array'
            });
        }

        // Validate individual steps
        const isValidSteps = steps.every((step) => {
            return (
                step &&
                typeof step === 'object' &&
                typeof step.title === 'string' &&
                step.title.trim() &&
                typeof step.body === 'string' &&
                step.body.trim() &&
                Number.isInteger(step.order) &&
                step.order > 0
            );
        });

        if (!isValidSteps) {
            return res.status(400).json({
                success: false,
                message: 'Each step must have a valid title, body and order'
            });
        }

        // Check for duplicate step orders
        const orders = steps.map((step) => step.order);

        if (new Set(orders).size !== orders.length) {
            return res.status(400).json({
                success: false,
                message: 'Step orders must be unique'
            });
        }

        const slug = generateSlug(title);

        if (!slug) {
            return res.status(400).json({
                success: false,
                message: 'Title must contain atleast one valid character'
            });
        }

        // Check whether slug already exists
        const existingGuide = await Guide.findOne({ slug });

        if (existingGuide) {
            return res.status(409).json({
                success: false,
                message: 'A guide with this title already exists'
            });
        }

        // Create guide
        const guide = await Guide.create({
            ownerId: req.user._id,
            title: title.trim(),
            slug,
            steps
        });

        return res.status(201).json({
            success: true,
            message: 'Guide created successfully',
            guide
        });

    } catch (error) {
        console.error('Error creating guide:', error);

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: 'A guide with this slug already exists'
            });
        }

        return res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
}

async function getGuideBySlug(req, res) {
    try {
        const { slug } = req.params;

        if (!slug || typeof slug !== 'string') {
            return res.status(400).json({
                success: false,
                message: 'A valid guide slug is required'
            });
        }

        const guide = await Guide.findOne({ slug });

        if (!guide) {
            return res.status(404).json({
                success: false,
                message: 'Guide not found'
            });
        }

        const readerGuide = {
            title: guide.title,
            slug: guide.slug,
            version: guide.version,
            steps: guide.steps.map((step) => ({
                _id: step._id.toString(),
                title: step.title,
                body: step.body,
                order: step.order
            }))
        };

        return res.status(200).json({
            success: true,
            message: 'Guide fetched successfully',
            guide: readerGuide
        });

    } catch (error) {
        console.error('Error fetching guide:', error);

        return res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
}

module.exports = {
    createGuide,
    getGuideBySlug
};
