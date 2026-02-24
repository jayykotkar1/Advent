/**
 * Quotation Controller
 * Handles transformer quotation calculations and management
 */

const Quotation = require('../models/Quotation');
const { 
    calculateMaterials, 
    calculateQuotationTotal, 
    generateQuotationNumber,
    calculateCTMaterials,
    calculatePTMaterials 
} = require('../services/transformerCalculationService');

/**
 * Calculate raw materials based on transformer specifications
 * Supports Power Transformer, CT (Current Transformer), and PT (Potential Transformer)
 * 
 * @route POST /api/quotations/calculate-materials
 * @access Private
 */
exports.calculateMaterials = async (req, res) => {
    try {
        const { 
            transformer_type,
            // Power Transformer fields
            rating, 
            primaryVoltage, 
            secondaryVoltage, 
            frequency, 
            phase, 
            coreType, 
            windingType,
            // CT-specific fields
            voltageClass,
            coolingType,
            installation,
            ct_ratios,
            burden,
            accuracy_class,
            // PT-specific fields
            voltageRatio,
            burden_va,
            accuracyClass_pt
        } = req.body;

        // Determine transformer type (default to POWER for backward compatibility)
        const transformerType = transformer_type || 'POWER';

        // Validate based on transformer type
        if (transformerType === 'POWER') {
            // Power Transformer validation
            if (!rating || !primaryVoltage || !secondaryVoltage) {
                return res.status(400).json({
                    success: false,
                    message: 'Please provide rating, primary voltage, and secondary voltage for Power Transformer'
                });
            }
        } else if (transformerType === 'CT') {
            // CT validation
            if (!voltageClass || !ct_ratios || !Array.isArray(ct_ratios) || ct_ratios.length === 0) {
                return res.status(400).json({
                    success: false,
                    message: 'CT requires voltage class and at least one CT ratio'
                });
            }
            if (!burden || !burden.metering || !burden.protection) {
                return res.status(400).json({
                    success: false,
                    message: 'CT requires metering and protection burden values'
                });
            }
        } else if (transformerType === 'PT') {
            // PT validation
            if (!primaryVoltage || !secondaryVoltage || !burden_va) {
                return res.status(400).json({
                    success: false,
                    message: 'PT requires primary voltage, secondary voltage, and burden'
                });
            }
        }

        // Prepare specifications based on transformer type
        let specs;
        let result;

        if (transformerType === 'POWER') {
            // Power Transformer calculations
            specs = {
                transformerType: 'POWER',
                rating: parseFloat(rating),
                primaryVoltage: parseFloat(primaryVoltage),
                secondaryVoltage: parseFloat(secondaryVoltage),
                frequency: parseInt(frequency) || 50,
                phase: phase || '3',
                coreType: coreType || 'CRGO',
                windingType: windingType || 'Standard'
            };
            result = await calculateMaterials(specs);
        } else if (transformerType === 'CT') {
            // CT calculations
            specs = {
                transformerType: 'CT',
                voltageClass: parseFloat(voltageClass),
                frequency: parseInt(frequency) || 50,
                phase: phase || '1',
                coreType: coreType || 'CRGO',
                coolingType: coolingType || 'Oil Cooled',
                installation: installation || 'Outdoor',
                ct_ratios: ct_ratios.map(r => ({
                    primaryCurrent: parseFloat(r.primaryCurrent),
                    secondaryCurrent: parseFloat(r.secondaryCurrent)
                })),
                burden: {
                    metering: parseFloat(burden.metering),
                    protection: parseFloat(burden.protection)
                },
                accuracy_class: {
                    metering: accuracy_class.metering,
                    protection: accuracy_class.protection
                }
            };
            result = await calculateCTMaterials(specs);
        } else if (transformerType === 'PT') {
            // PT calculations
            specs = {
                transformerType: 'PT',
                primaryVoltage: parseFloat(primaryVoltage),
                secondaryVoltage: parseFloat(secondaryVoltage),
                voltageRatio: parseFloat(voltageRatio) || (parseFloat(primaryVoltage) / parseFloat(secondaryVoltage)),
                burden: parseFloat(burden_va),
                accuracyClass: accuracyClass_pt || '0.5',
                frequency: parseInt(frequency) || 50,
                phase: phase || '3',
                coreType: coreType || 'CRGO',
                coolingType: coolingType || 'Oil Cooled'
            };
            result = await calculatePTMaterials(specs);
        }

        // Calculate initial totals
        const totals = calculateQuotationTotal(result.summary.material_subtotal, {
            electricityCharges: 0,
            paintCharges: 0,
            labourCharges: 0,
            overheads: 0,
            marginPercent: 0
        });

        res.json({
            success: true,
            message: `${transformerType} materials calculated successfully`,
            data: {
                specifications: result.specifications,
                materials: result.materials,
                summary: result.summary,
                totals
            }
        });
    } catch (error) {
        console.error('Calculate materials error:', error);
        res.status(500).json({
            success: false,
            message: 'Error calculating materials',
            error: error.message
        });
    }
};

/**
 * Save a quotation with all materials and charges
 * 
 * @route POST /api/quotations/save
 * @access Private
 */
exports.saveQuotation = async (req, res) => {
    try {
        const {
            specifications,
            materials,
            additionalCharges,
            customerName,
            customerEmail,
            notes
        } = req.body;

        // Validate required fields
        if (!specifications || !materials || materials.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Please provide specifications and materials'
            });
        }

        // Create specification first
        const specificationId = await Quotation.createSpecification(specifications);

        // Generate quotation number
        const quotationNumber = await generateQuotationNumber(req.user.id);

        // Calculate totals
        const materialSubtotal = materials.reduce((sum, m) => sum + m.total_price, 0);
        const totals = calculateQuotationTotal(materialSubtotal, additionalCharges);

        // Prepare material data with current prices
        const materialsWithPrices = materials.map(m => ({
            id: m.id,
            material_name: m.material_name,
            category: m.category,
            quantity: m.quantity,
            unit: m.unit,
            unit_price: m.unit_price,
            total_price: m.total_price
        }));

        // Save quotation
        const quotation = await Quotation.createQuotation({
            quotationNumber,
            specificationId,
            customerName,
            customerEmail,
            materials: materialsWithPrices,
            additionalCharges: {
                electricityCharges: additionalCharges?.electricityCharges || 0,
                paintCharges: additionalCharges?.paintCharges || 0,
                labourCharges: additionalCharges?.labourCharges || 0,
                overheads: additionalCharges?.overheads || 0,
                marginPercent: additionalCharges?.marginPercent || 0,
                marginAmount: totals.margin_amount
            },
            totalAmount: totals.total_amount,
            createdBy: req.user.id,
            notes
        });

        res.json({
            success: true,
            message: 'Quotation saved successfully',
            data: {
                quotation: {
                    id: quotation.id,
                    quotation_number: quotation.quotation_number,
                    total_amount: quotation.total_amount,
                    status: quotation.status,
                    created_at: quotation.created_at
                },
                totals
            }
        });
    } catch (error) {
        console.error('Save quotation error:', error);
        res.status(500).json({
            success: false,
            message: 'Error saving quotation',
            error: error.message
        });
    }
};

/**
 * Get quotation by ID
 * 
 * @route GET /api/quotations/:id
 * @access Private
 */
exports.getQuotation = async (req, res) => {
    try {
        const { id } = req.params;

        const quotation = await Quotation.findById(id);

        if (!quotation) {
            return res.status(404).json({
                success: false,
                message: 'Quotation not found'
            });
        }

        // Check access
        if (req.user.role !== 'admin' && quotation.created_by !== req.user.id) {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }

        // Get history
        const history = await Quotation.getHistory(id);

        // Log quotation data for debugging
        console.log('Fetched quotation:', {
            id: quotation.id,
            quotation_number: quotation.quotation_number,
            transformer_type: quotation.transformer_type,
            has_materials: quotation.materials ? quotation.materials.length : 0,
            ct_ratios_type: typeof quotation.ct_ratios,
            burden_type: typeof quotation.burden,
            accuracy_class_type: typeof quotation.accuracy_class
        });

        res.json({
            success: true,
            data: {
                ...quotation,
                history
            }
        });
    } catch (error) {
        console.error('Get quotation error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching quotation',
            error: error.message
        });
    }
};

/**
 * Get quotations by user with pagination
 * 
 * @route GET /api/quotations
 * @access Private
 */
exports.getQuotations = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const status = req.query.status;

        let result;
        
        if (req.user.role === 'admin') {
            result = await Quotation.findAll(page, limit, status);
        } else {
            result = await Quotation.findByUser(req.user.id, page, limit);
        }

        res.json({
            success: true,
            data: result
        });
    } catch (error) {
        console.error('Get quotations error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching quotations',
            error: error.message
        });
    }
};

/**
 * Update quotation status
 * 
 * @route PUT /api/quotations/:id/status
 * @access Private
 */
exports.updateStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        // Check ownership or admin
        const quotation = await Quotation.findById(id);
        
        if (!quotation) {
            return res.status(404).json({
                success: false,
                message: 'Quotation not found'
            });
        }

        if (req.user.role !== 'admin' && quotation.created_by !== req.user.id) {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }

        const updatedQuotation = await Quotation.updateStatus(id, status, req.user.id);

        res.json({
            success: true,
            message: 'Status updated successfully',
            data: updatedQuotation
        });
    } catch (error) {
        console.error('Update status error:', error);
        res.status(500).json({
            success: false,
            message: 'Error updating status',
            error: error.message
        });
    }
};

/**
 * Delete quotation
 * 
 * @route DELETE /api/quotations/:id
 * @access Private
 */
exports.deleteQuotation = async (req, res) => {
    try {
        const { id } = req.params;

        // Check ownership or admin
        const quotation = await Quotation.findById(id);
        
        if (!quotation) {
            return res.status(404).json({
                success: false,
                message: 'Quotation not found'
            });
        }

        if (req.user.role !== 'admin' && quotation.created_by !== req.user.id) {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }

        await Quotation.deleteQuotation(id);

        res.json({
            success: true,
            message: 'Quotation deleted successfully'
        });
    } catch (error) {
        console.error('Delete quotation error:', error);
        res.status(500).json({
            success: false,
            message: 'Error deleting quotation',
            error: error.message
        });
    }
};

/**
 * Get quotation statistics
 * 
 * @route GET /api/quotations/stats
 * @access Private
 */
exports.getStats = async (req, res) => {
    try {
        const userId = req.user.role !== 'admin' ? req.user.id : null;
        const stats = await Quotation.getStats(userId);

        res.json({
            success: true,
            data: stats
        });
    } catch (error) {
        console.error('Get stats error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching statistics',
            error: error.message
        });
    }
};

/**
 * Get all raw materials categories
 * 
 * @route GET /api/quotations/materials/categories
 * @access Private
 */
exports.getCategories = async (req, res) => {
    try {
        const { getCategories } = require('../services/transformerCalculationService');
        const categories = await getCategories();

        res.json({
            success: true,
            data: categories
        });
    } catch (error) {
        console.error('Get categories error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching categories',
            error: error.message
        });
    }
};

