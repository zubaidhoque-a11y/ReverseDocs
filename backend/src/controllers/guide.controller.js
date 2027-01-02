
const Guide = require('../models/guide.model');
const mongoose = require('mongoose');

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

async function getMyGuides(req, res) {
    try {
        const guides = await Guide.find({
            ownerId: req.user._id
        }).sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            message: 'Your guides fetched successfully',
            guides
        });

    } catch (error) {
        console.error('Error fetching your guides:', error);

        return res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
}

async function updateGuide(req, res) {
    try {
        const { id } = req.params;
        const { title, steps } = req.body || {};

        if (!/^[a-f\d]{24}$/i.test(id) || !mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: 'A valid guide ID is required'
            });
        }

        if (typeof title !== 'string' || !title.trim()) {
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

        const isValidSteps = steps.every((step) => (
            step &&
            typeof step === 'object' &&
            typeof step.title === 'string' &&
            step.title.trim() &&
            typeof step.body === 'string' &&
            step.body.trim() &&
            Number.isInteger(step.order) &&
            step.order > 0 &&
            (step._id === undefined ||
                (typeof step._id === 'string' &&
                    /^[a-f\d]{24}$/i.test(step._id) &&
                    mongoose.Types.ObjectId.isValid(step._id)))
        ));

        if (!isValidSteps) {
            return res.status(400).json({
                success: false,
                message: 'Each step must have a valid title, body and order'
            });
        }

        const orders = steps.map((step) => step.order);
        const stepIds = steps.filter((step) => step._id).map((step) => step._id);
        if (new Set(orders).size !== orders.length || new Set(stepIds).size !== stepIds.length) {
            return res.status(400).json({
                success: false,
                message: 'Step orders and IDs must be unique'
            });
        }

        const guide = await Guide.findById(id);
        if (!guide) {
            return res.status(404).json({
                success: false,
                message: 'Guide not found'
            });
        }

        if (guide.ownerId.toString() !== req.user._id.toString()) {
            return res.status(403).json({
                success: false,
                message: 'You are not authorized to update this guide'
            });
        }

        if (steps.some((step) => step._id && !guide.steps.id(step._id))) {
            return res.status(400).json({
                success: false,
                message: 'A step ID does not belong to this guide'
            });
        }

        guide.versions.push({
            version: guide.version,
            steps: guide.steps.map((step) => step.toObject())
        });

        const updatedSteps = steps.map((step) => {
            const existingStep = step._id ? guide.steps.id(step._id) : null;
            if (existingStep) {
                existingStep.title = step.title.trim();
                existingStep.body = step.body.trim();
                existingStep.order = step.order;
                return existingStep;
            }

            return {
                title: step.title.trim(),
                body: step.body.trim(),
                order: step.order
            };
        });
        guide.title = title.trim();
        guide.steps = updatedSteps;
        guide.version += 1;
        await guide.save();

        return res.status(200).json({
            success: true,
            message: 'Guide updated successfully',
            guide
        });
    } catch (error) {
        console.error('Error updating guide:', error);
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
            _id: guide._id.toString(),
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
    getGuideBySlug,
    getMyGuides,
    updateGuide
};
