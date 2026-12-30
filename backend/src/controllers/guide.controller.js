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

        if (!title || typeof title !== 'string' || !title.trim()) {
            return res.status(400).json({
                success: false,
                message: 'A valid title is required'
            });
        }

        if (!Array.isArray(steps) || steps.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Steps must be a non-empty array'
            });
        }

        const isValidSteps = steps.every((step) => {
            return (
                step.title &&
                typeof step.title === 'string' &&
                step.title.trim() &&
                step.body &&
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


        const slug = generateSlug(title);

        const existingGuide = await Guide.findOne({ slug });

        if (existingGuide) {
            return res.status(409).json({
                success: false,
                message: 'A guide with this title already exists'
            });
        }

        const guide = await Guide.create({
            ownerId: req.user._id,
            title: title.trim(),
            slug,
            steps
        });

        res.status(201).json({
            success: true,
            message: 'Guide created successfully',
            guide
        });

        if (error.code === 11000) {
            return res.status(409).json({
            success: false,
            message: 'A guide with this slug already exists'
        });
    }



    } catch (error) {
        console.error('Error creating guide:', error);

        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
}

async function getGuideBySlug(req, res) {
    try {
        const { slug } = req.params;

        const guide = await Guide.findOne({ slug });

        if (!guide) {
            return res.status(404).json({
                success: false,
                message: 'Guide not found'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Guide fetched successfully',
            guide
        });


    } catch (error) {
        console.error('Error fetching guide:', error);

        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
}

module.exports = {
    createGuide,
    getGuideBySlug
};

