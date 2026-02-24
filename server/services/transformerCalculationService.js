/**
 * Transformer Raw Material Calculation Service
 * 
 * This service calculates raw material quantities based on transformer specifications.
 * It mimics Excel-style formulas used in the manufacturing process.
 * 
 * Excel Logic Reference:
 * - Each material has a base formula dependent on transformer kVA rating
 * - Some formulas depend on voltage, phase, and core type
 * - Quantities are calculated with appropriate multipliers and minimums
 */

const { query } = require('../config/database');

// Add option to use corrected calculations at the top of the file
const USE_CORRECTED_CALCULATIONS = process.env.USE_CORRECTED_CALCULATIONS === 'true';

/**
 * Calculate all raw material quantities based on transformer specifications
 * 
 * @param {Object} specs - Transformer specifications
 * @param {number} specs.rating - Transformer rating in kVA
 * @param {number} specs.primaryVoltage - Primary voltage in Volts
 * @param {number} specs.secondaryVoltage - Secondary voltage in Volts
 * @param {number} specs.frequency - Frequency in Hz (default 50)
 * @param {string} specs.phase - Phase type ('1' or '3')
 * @param {string} specs.coreType - Core type ('Nano' or 'CRGO')
 * @param {string} specs.windingType - Winding type description
 * @returns {Object} Calculated materials with quantities and prices
 */
const calculateMaterials = async (specs) => {
    const {
        rating = 100,
        primaryVoltage = 11000,
        secondaryVoltage = 415,
        frequency = 50,
        phase = '1',
        coreType = 'CRGO',
        windingType = 'Standard'
    } = specs;

    // Get all active raw materials from database
    const materials = await query(
        'SELECT * FROM raw_material_master WHERE is_active = 1 ORDER BY sort_order'
    );

    const calculatedMaterials = materials.map(material => {
        const quantity = calculateMaterialQuantity(material, specs);
        const totalPrice = parseFloat(quantity) * parseFloat(material.default_unit_price);

        return {
            id: material.id,
            category: material.category,
            material_name: material.material_name,
            unit: material.unit,
            quantity: parseFloat(quantity.toFixed(4)),
            unit_price: parseFloat(material.default_unit_price),
            total_price: parseFloat(totalPrice.toFixed(2)),
            formula_description: material.formula_description
        };
    });

    // Calculate subtotal
    const materialSubtotal = calculatedMaterials.reduce((sum, m) => sum + m.total_price, 0);

    return {
        specifications: {
            rating,
            primaryVoltage,
            secondaryVoltage,
            frequency,
            phase,
            coreType,
            windingType
        },
        materials: calculatedMaterials,
        summary: {
            total_materials: calculatedMaterials.length,
            material_subtotal: parseFloat(materialSubtotal.toFixed(2))
        }
    };
};

/**
 * Calculate quantity for a single material based on its formula
 * 
 * @param {Object} material - Material record from database
 * @param {Object} specs - Transformer specifications
 * @returns {number} Calculated quantity
 */
const calculateMaterialQuantity = (material, specs) => {
    const { rating, primaryVoltage, secondaryVoltage, frequency, phase, coreType } = specs;
    const kva = parseFloat(rating);
    const kvPrimary = primaryVoltage / 1000; // kV
    
    // Excel formulas mapped to JavaScript
    switch (material.material_name) {
        // =====================================================
        // CORE & WINDING MATERIALS
        // =====================================================
        
        case 'Nano Core (M) 115x145x50 mm':
            // Excel: =IF(kVA<=25, 1, ROUNDUP(kVA/25, 0))
            // Formula: 1 unit per 25 kVA, minimum 1 unit
            return kva <= 25 ? 1 : Math.ceil(kva / 25);

        case 'CRGO Core (P) 110x210x70 mm':
            // Excel: =IF(kVA<=30, 1, ROUNDUP(kVA/30, 0))
            // Formula: 1 unit per 30 kVA, minimum 1 unit
            return kva <= 30 ? 1 : Math.ceil(kva / 30);

        case 'Sec. Copper Wire 17 SWG x 2':
            // Excel: =kVA * 0.15 (base) * phase_factor * voltage_factor
            // Secondary winding wire - quantity increases with kVA and phase
            const copperPhaseFactor = phase === '3' ? 1.5 : 1;
            return kva * 0.15 * copperPhaseFactor;

        case '190 sqmm Copper Rope':
            // Excel: =kVA * 0.5 * (primaryVoltage/11000)^0.5
            // High current winding - depends on current carrying capacity
            const currentFactor = Math.sqrt(kvPrimary / 11);
            return kva * 0.5 * currentFactor;

        case '40x5 Copper Strip':
            // Excel: =kVA * 0.02 * voltage_class_factor
            // For high current applications
            const voltageClassFactor = kvPrimary > 11 ? 1.5 : 1;
            return kva * 0.02 * voltageClassFactor;

        case '16mm Epoxy Molded Copper Rod':
            // Excel: =IF(kVA<=100, 4, IF(kVA<=500, 8, 12))
            // Terminal rods based on transformer size
            if (kva <= 100) return 4;
            if (kva <= 500) return 8;
            return 12;

        // =====================================================
        // WIRES & INSULATION MATERIALS
        // =====================================================

        case '1.5 sqmm Flexible Wire (Red)':
            // Excel: =kVA * 5 (meters per kVA for control wiring)
            // Control circuit wiring
            return kva * 5;

        case '1.5 sqmm Flexible Wire (Yellow)':
            // Excel: =kVA * 5
            return kva * 5;

        case '1.5 sqmm Flexible Wire (Blue)':
            // Excel: =kVA * 5
            return kva * 5;

        case 'Cotton Tape 1\'\'':
            // Excel: =ROUNDUP((kVA/25)*2, 0)
            // Insulation wrapping: 2 rolls per 25 kVA
            return Math.ceil((kva / 25) * 2);

        case 'Crape Paper 3 mil x 2.5 mm':
            // Excel: =kVA * 0.05 (kg per kVA)
            // Layer insulation
            return kva * 0.05;

        case 'Press Paper 20 Mil':
            // Excel: =IF(kVA<=50, 1, ROUNDUP(kVA/50, 0))
            // Barrier insulation sheets
            return kva <= 50 ? 1 : Math.ceil(kva / 50);

        case 'Polyester Paper 10 Mil':
            // Excel: =kVA * 0.03 (kg per kVA)
            // High voltage insulation
            return kva * 0.03;

        case 'Polyester Film 2 mil x 25 mm':
            // Excel: =IF(kVA<=100, 1, ROUNDUP(kVA/100, 0))
            // Tape winding for coils
            return kva <= 100 ? 1 : Math.ceil(kva / 100);

        case 'Teflon Tape':
            // Excel: =IF(kVA<=50, 1, ROUNDUP(kVA/50, 0))
            // High temperature insulation
            return kva <= 50 ? 1 : Math.ceil(kva / 50);

        case 'Cello Tape 3/4\'\'':
            // Excel: =3 (fixed quantity per transformer)
            // General taping
            return 3;

        case 'PVA Gum':
            // Excel: =0.5 (kg per transformer, fixed)
            // Adhesive for paper bonding
            return 0.5;

        case 'Polygrip Solution':
            // Excel: =1 (liter per transformer)
            // Sealing compound
            return 1;

        case 'PC Sheet 3mm':
            // Excel: =2 (sheets per transformer)
            // Barrier sheets
            return 2;

        case 'Silicon Sleeve 3mm':
            // Excel: =10 (meters per transformer)
            // Wire insulation sleeves
            return 10;

        case 'Silicon Sleeve 5mm':
            // Excel: =8 (meters per transformer)
            return 8;

        case '3 mm Nylon Rope':
            // Excel: =15 (meters per transformer)
            // Winding tying
            return 15;

        case 'Silicon Sealant':
            // Excel: =2 (tubes per transformer)
            // Sealing
            return 2;

        // =====================================================
        // BUSHINGS & TERMINALS
        // =====================================================

        case '33 KV Porcelain Bushing':
            // Excel: =IF(kvPrimary>11, 6, IF(kvPrimary>3.3, 4, 3))
            // HV bushings based on voltage class
            if (kvPrimary > 11) return 6;
            if (kvPrimary > 3.3) return 4;
            return 3;

        case 'Secondary Terminal':
            // Excel: =IF(phase="3", 12, 4) + voltage_factor
            // LV terminals based on phase
            return phase === '3' ? 12 : 4;

        case 'Terminal Connector':
            // Excel: =lvTerminals * 1.5 (connection hardware)
            const lvTerminals = phase === '3' ? 12 : 4;
            return Math.ceil(lvTerminals * 1.5);

        case 'Pri. Tag (1P1, 1P2, 2P1, 2P2)':
            // Excel: =4 (fixed - standard primary marking)
            return 4;

        case 'Sec. Tag (1S1, 1S2, 2S1, 3S1, 3S2)':
            // Excel: =IF(phase="3", 5, 4)
            // Secondary marking tags
            return phase === '3' ? 5 : 4;

        // =====================================================
        // LUGS & CONNECTORS
        // =====================================================

        case '2.5 sqmm x M6 Copper Lug':
            // Excel: =ROUNDUP(kVA * 0.5, 0)
            // Control wire termination
            return Math.ceil(kva * 0.5);

        case '4.6 sqmm x M12 Copper Lug':
            // Excel: =IF(kvPrimary>3.3, 8, 6)
            // HV cable termination
            return kvPrimary > 3.3 ? 8 : 6;

        case '4.6 sqmm x M6 Copper Lug':
            // Excel: =IF(phase="3", 16, 8)
            // LV cable termination
            return phase === '3' ? 16 : 8;

        case '190 sqmm x M16 Copper Lug':
            // Excel: =IF(kVA>500, 8, 4)
            // Main cable termination
            return kva > 500 ? 8 : 4;

        // =====================================================
        // GASKETS, O-RINGS & WASHERS
        // =====================================================

        case 'RC70C Cork Washer 220x290x6 mm':
            // Excel: =2 (tank gasket per transformer)
            return 2;

        case 'RC70C Cork Washer 90x158x8 mm':
            // Excel: =IF(kVA>100, 2, 1) (dome gasket)
            return kva > 100 ? 2 : 1;

        case 'RC70C Bottom Tank Washer':
            // Excel: =1 (bottom tank seal)
            return 1;

        case '5mm Viton O-Ring':
            // Excel: =IF(kVA>200, 8, 4)
            // Sealing rings
            return kva > 200 ? 8 : 4;

        case 'M10x22x4mm Viton Washer':
            // Excel: =ROUNDUP(kVA * 0.5, 0)
            // Bolt sealing washers
            return Math.ceil(kva * 0.5);

        // =====================================================
        // FASTENERS & HARDWARE
        // =====================================================

        case 'M30x80 (C1 C2 Terminal)':
            // Excel: =IF(phase="3", 8, 4)
            // Terminal bolts
            return phase === '3' ? 8 : 4;

        case 'M16 Brass Nut':
            // Excel: =ROUNDUP(kVA * 0.4, 0)
            return Math.ceil(kva * 0.4);

        case 'M16 Brass Washer (17x32x0.5 mm)':
            // Excel: =ROUNDUP(kVA * 0.4, 0)
            return Math.ceil(kva * 0.4);

        case 'M10x35 mm Hex Bolt M.S':
            // Excel: =ROUNDUP(kVA * 0.6, 0)
            // Tank assembly bolts
            return Math.ceil(kva * 0.6);

        case 'M10x25 mm Hex Bolt':
            // Excel: =ROUNDUP(kVA * 0.8, 0)
            // General assembly
            return Math.ceil(kva * 0.8);

        case 'M10 Nut M.S':
            // Excel: =ROUNDUP(kVA * 1.0, 0)
            return Math.ceil(kva * 1.0);

        case 'M10 Spring Washer M.S':
            // Excel: =ROUNDUP(kVA * 1.0, 0)
            return Math.ceil(kva * 1.0);

        case 'M6 Spring Washer':
            // Excel: =ROUNDUP(kVA * 0.6, 0)
            return Math.ceil(kva * 0.6);

        case 'M6x20x2 mm Washer M.S':
            // Excel: =ROUNDUP(kVA * 0.8, 0)
            return Math.ceil(kva * 0.8);

        case '1/4 Nut M.S':
            // Excel: =ROUNDUP(kVA * 0.4, 0)
            return Math.ceil(kva * 0.4);

        case '1/4 x 3/4 Bolt M.S':
            // Excel: =ROUNDUP(kVA * 0.4, 0)
            return Math.ceil(kva * 0.4);

        case '1/2\'\' Nut M.S':
            // Excel: =IF(kVA>100, 30, 15)
            return kva > 100 ? 30 : 15;

        case '1/2\'\' Spring Washer M.S':
            // Excel: =IF(kVA>100, 30, 15)
            return kva > 100 ? 30 : 15;

        case '11x20x2 mm Plain Washer M.S':
            // Excel: =ROUNDUP(kVA * 0.8, 0)
            return Math.ceil(kva * 0.8);

        case '11x25x2 mm Plain Washer M.S':
            // Excel: =ROUNDUP(kVA * 0.6, 0)
            return Math.ceil(kva * 0.6);

        case '13x32x2 mm Washer M.S':
            // Excel: =ROUNDUP(kVA * 0.5, 0)
            return Math.ceil(kva * 0.5);

        case '17x32x2 mm Washer M.S':
            // Excel: =ROUNDUP(kVA * 0.4, 0)
            return Math.ceil(kva * 0.4);

        case 'MS Washer M18x73 mm':
            // Excel: =IF(kVA>100, 8, 4)
            // Tank base washers
            return kva > 100 ? 8 : 4;

        // =====================================================
        // TANK & ACCESSORIES
        // =====================================================

        case 'Tank':
            // Excel: =1 (main tank per transformer)
            return 1;

        case 'Dome':
            // Excel: =1 (conservator dome per transformer)
            return 1;

        case 'Brass P.R.D':
            // Excel: =IF(kVA>500, 2, 1)
            // Pressure relief device
            return kva > 500 ? 2 : 1;

        case 'Nitrogen Valve':
            // Excel: =1 (inert gas valve per transformer)
            return 1;

        case 'Oil Level Indicator':
            // Excel: =1 (sight glass per transformer)
            return 1;

        case '3/4\'\' Plug':
            // Excel: =IF(kVA>200, 2, 1)
            // Drain plug
            return kva > 200 ? 2 : 1;

        case '3/4\'\' MS Cap':
            // Excel: =1 (filling cap)
            return 1;

        case 'Rivet':
            // Excel: =ROUNDUP(kVA * 2, 0) * 10
            // Tank assembly rivets (quantity in pieces)
            return Math.ceil(kva * 2) * 10;

        case 'AL Name Plate':
            // Excel: =1 (identification plate)
            return 1;

        // =====================================================
        // OIL & CONSUMABLES
        // =====================================================

        case 'EHV Grade Transformer Oil':
            // Excel: =IF(kVA*0.5<100, 100, ROUNDUP(kVA*0.5, 0))
            // Oil filling: 0.5 liters per kVA, minimum 100 liters
            const oilQty = kva * 0.5;
            return oilQty < 100 ? 100 : Math.ceil(oilQty);

        // Default fallback for any unmapped materials
        default:
            // Excel: =1 (default quantity)
            return 1;
    }
};

/**
 * Calculate total quotation amount with additional charges
 * 
 * @param {number} materialSubtotal - Sum of all material costs
 * @param {Object} additionalCharges - Additional charges object
 * @returns {Object} Final calculation breakdown
 */
const calculateQuotationTotal = (materialSubtotal, additionalCharges) => {
    const {
        electricityCharges = 0,
        paintCharges = 0,
        labourCharges = 0,
        overheads = 0,
        marginPercent = 0
    } = additionalCharges;

    // Calculate subtotal before margin
    const subtotalBeforeMargin = materialSubtotal + 
        electricityCharges + 
        paintCharges + 
        labourCharges + 
        overheads;

    // Calculate margin amount
    const marginAmount = (subtotalBeforeMargin * marginPercent) / 100;

    // Calculate final total
    const totalAmount = subtotalBeforeMargin + marginAmount;

    return {
        material_subtotal: parseFloat(materialSubtotal.toFixed(2)),
        electricity_charges: parseFloat(electricityCharges.toFixed(2)),
        paint_charges: parseFloat(paintCharges.toFixed(2)),
        labour_charges: parseFloat(labourCharges.toFixed(2)),
        overheads: parseFloat(overheads.toFixed(2)),
        margin_percent: parseFloat(marginPercent.toFixed(2)),
        margin_amount: parseFloat(marginAmount.toFixed(2)),
        subtotal_before_margin: parseFloat(subtotalBeforeMargin.toFixed(2)),
        total_amount: parseFloat(totalAmount.toFixed(2))
    };
};

/**
 * Generate a unique quotation number
 * 
 * @param {number} userId - User ID for prefix
 * @returns {string} Unique quotation number
 */
const generateQuotationNumber = async (userId) => {
    const date = new Date();
    const year = date.getFullYear().toString().slice(-2);
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    
    // Get count of quotations today for sequential number
    const todayStart = new Date(date.setHours(0, 0, 0, 0));
    const todayEnd = new Date(date.setHours(23, 59, 59, 999));
    
    const countResult = await query(
        `SELECT COUNT(*) as count FROM quotations 
         WHERE created_by = ? AND created_at >= ? AND created_at <= ?`,
        [userId, todayStart, todayEnd]
    );
    
    const sequence = (countResult[0]?.count || 0) + 1;
    const sequenceNum = sequence.toString().padStart(4, '0');
    
    // Format: Q-YYMMDD-USER-SEQ
    return `Q-${year}${month}${day}-${userId}-${sequenceNum}`;
};

/**
 * Get all raw materials from database
 * 
 * @param {boolean} activeOnly - Only get active materials
 * @returns {Array} List of materials
 */
const getRawMaterials = async (activeOnly = true) => {
    let sql = 'SELECT * FROM raw_material_master';
    if (activeOnly) {
        sql += ' WHERE is_active = 1';
    }
    sql += ' ORDER BY category, sort_order';
    
    return await query(sql);
};

/**
 * Get materials by category
 * 
 * @param {string} category - Material category
 * @returns {Array} List of materials in category
 */
const getMaterialsByCategory = async (category) => {
    return await query(
        'SELECT * FROM raw_material_master WHERE category = ? AND is_active = 1 ORDER BY sort_order',
        [category]
    );
};

/**
 * Get all unique categories
 * 
 * @returns {Array} List of categories
 */
const getCategories = async () => {
    const result = await query(
        'SELECT DISTINCT category FROM raw_material_master WHERE is_active = 1 ORDER BY category'
    );
    return result.map(r => r.category);
};

/**
 * Calculate raw materials for Current Transformer (CT)
 * CTs have different material requirements than power transformers
 * They focus on accuracy class, burden handling, and multiple ratios
 * 
 * @param {Object} specs - CT specifications
 * @param {number} specs.voltageClass - Voltage class in kV
 * @param {number} specs.frequency - Frequency in Hz (default 50)
 * @param {string} specs.phase - Phase type ('1' or '3')
 * @param {string} specs.coreType - Core type ('Nano' or 'CRGO')
 * @param {string} specs.coolingType - Cooling type ('Oil Cooled' or 'Dry')
 * @param {string} specs.installation - Installation type ('Indoor' or 'Outdoor')
 * @param {Array} specs.ct_ratios - Array of {primaryCurrent, secondaryCurrent}
 * @param {Object} specs.burden - {metering, protection} in VA
 * @param {Object} specs.accuracy_class - {metering, protection} accuracy class
 * @returns {Object} Calculated materials with quantities and prices
 */
const calculateCTMaterials = async (specs) => {
    const {
        voltageClass = 11,
        frequency = 50,
        phase = '1',
        coreType = 'CRGO',
        coolingType = 'Oil Cooled',
        installation = 'Outdoor',
        ct_ratios = [{ primaryCurrent: 100, secondaryCurrent: 5 }],
        burden = { metering: 15, protection: 30 },
        accuracy_class = { metering: '0.5', protection: '5P10' }
    } = specs;

    // Get all active raw materials from database
    const materials = await query(
        'SELECT * FROM raw_material_master WHERE is_active = 1 ORDER BY sort_order'
    );

    // CT-specific factors
    const kvClass = parseFloat(voltageClass);
    const numRatios = ct_ratios.length;
    const maxRatio = Math.max(...ct_ratios.map(r => r.primaryCurrent / r.secondaryCurrent));
    
    // Calculate base equivalent kVA for CT based on burden and ratio
    // CTs are rated by burden (VA) at specified accuracy
    const totalBurden = parseFloat(burden.metering) + parseFloat(burden.protection);
    const equivalentKVA = totalBurden / 10; // Approximate conversion

    const calculatedMaterials = materials.map(material => {
        const quantity = calculateCTMaterialQuantity(material, {
            ...specs,
            kvClass,
            numRatios,
            maxRatio,
            equivalentKVA
        });
        const totalPrice = parseFloat(quantity) * parseFloat(material.default_unit_price);

        return {
            id: material.id,
            category: material.category,
            material_name: material.material_name,
            unit: material.unit,
            quantity: parseFloat(quantity.toFixed(4)),
            unit_price: parseFloat(material.default_unit_price),
            total_price: parseFloat(totalPrice.toFixed(2)),
            formula_description: material.formula_description
        };
    });

    // Calculate subtotal
    const materialSubtotal = calculatedMaterials.reduce((sum, m) => sum + m.total_price, 0);

    return {
        specifications: {
            transformerType: 'CT',
            voltageClass: kvClass,
            frequency,
            phase,
            coreType,
            coolingType,
            installation,
            ct_ratios,
            burden,
            accuracy_class
        },
        materials: calculatedMaterials,
        summary: {
            total_materials: calculatedMaterials.length,
            material_subtotal: parseFloat(materialSubtotal.toFixed(2))
        }
    };
};

/**
 * Calculate quantity for CT materials
 * 
 * @param {Object} material - Material record from database
 * @param {Object} specs - CT specifications with computed factors
 * @returns {number} Calculated quantity
 */
const calculateCTMaterialQuantity = (material, specs) => {
    const { kvClass, numRatios, maxRatio, equivalentKVA, coolingType, installation, coreType } = specs;
    const kva = equivalentKVA || 10;

    // CT-specific material formulas
    switch (material.material_name) {
        // =====================================================
        // CORE & WINDING MATERIALS - CT Optimized
        // =====================================================
        
        case 'Nano Core (M) 115x145x50 mm':
            // CTs use smaller cores but may need multiple cores for different ratios
            return Math.max(1, Math.ceil(numRatios / 2));

        case 'CRGO Core (P) 110x210x70 mm':
            // Standard CRGO core for CT
            return Math.max(1, Math.ceil(numRatios / 2));

        case 'Sec. Copper Wire 17 SWG x 2':
            // Secondary winding - proportional to ratio and burden
            return kva * 0.2 * (1 + numRatios * 0.1);

        case '190 sqmm Copper Rope':
            // Primary conductor for high current CTs
            if (maxRatio > 100) return Math.ceil(maxRatio / 100);
            return 1;

        case '40x Copper Strip':
            // CT secondary connections
            return numRatios * 0.5;

        case '16mm Epoxy Molded Copper Rod':
            // Terminals based on CT size
            return Math.max(4, numRatios * 2);

        // =====================================================
        // WIRES & INSULATION MATERIALS
        // =====================================================

        case '1.5 sqmm Flexible Wire (Red)':
            return kva * 3;

        case '1.5 sqmm Flexible Wire (Yellow)':
            return kva * 3;

        case '1.5 sqmm Flexible Wire (Blue)':
            return kva * 3;

        case 'Cotton Tape 1\'\'':
            return Math.ceil(numRatios * 1.5);

        case 'Crape Paper 3 mil x 2.5 mm':
            return kva * 0.03;

        case 'Press Paper 20 Mil':
            return Math.ceil(numRatios / 3);

        case 'Polyester Paper 10 Mil':
            return kva * 0.02;

        case 'Polyester Film 2 mil x 25 mm':
            return 1;

        case 'Teflon Tape':
            return 1;

        case 'Cello Tape 3/4\'\'':
            return 2;

        case 'PVA Gum':
            return 0.25;

        case 'Polygrip Solution':
            return 0.5;

        case 'PC Sheet 3mm':
            return 1;

        case 'Silicon Sleeve 3mm':
            return 5;

        case 'Silicon Sleeve 5mm':
            return numRatios * 2;

        case '3 mm Nylon Rope':
            return 8;

        case 'Silicon Sealant':
            return 1;

        // =====================================================
        // BUSHINGS & TERMINALS - CT Specific
        // =====================================================

        case '33 KV Porcelain Bushing':
            // HV bushings for class voltage
            if (kvClass > 33) return 3;
            if (kvClass > 11) return 2;
            return 1;

        case 'Secondary Terminal':
            // CT secondary terminals (more for multiple ratios)
            return Math.max(6, numRatios * 3);

        case 'Terminal Connector':
            return Math.ceil(numRatios * 2);

        case 'Pri. Tag (1P1, 1P2, 2P1, 2P2)':
            // Primary markings
            return numRatios + 2;

        case 'Sec. Tag (1S1, 1S2, 2S1, 3S1, 3S2)':
            // Secondary markings per ratio
            return numRatios * 2;

        // =====================================================
        // LUGS & CONNECTORS
        // =====================================================

        case '2.5 sqmm x M6 Copper Lug':
            return Math.ceil(numRatios * 4);

        case '4.6 sqmm x M12 Copper Lug':
            // HV termination for high voltage CTs
            return kvClass > 3.3 ? 3 : 2;

        case '4.6 sqmm x M6 Copper Lug':
            return Math.ceil(numRatios * 2);

        case '190 sqmm x M16 Copper Lug':
            return maxRatio > 500 ? 4 : 2;

        // =====================================================
        // GASKETS, O-RINGS & WASHERS
        // =====================================================

        case 'RC70C Cork Washer 220x290x6 mm':
            return coolingType === 'Oil Cooled' ? 1 : 0;

        case 'RC70C Cork Washer 90x158x8 mm':
            return coolingType === 'Oil Cooled' ? 1 : 0;

        case 'RC70C Bottom Tank Washer':
            return coolingType === 'Oil Cooled' ? 1 : 0;

        case '5mm Viton O-Ring':
            return coolingType === 'Oil Cooled' ? 4 : 0;

        case 'M10x22x4mm Viton Washer':
            return 10;

        // =====================================================
        // FASTENERS & HARDWARE
        // =====================================================

        case 'M30x80 (C1 C2 Terminal)':
            return 2;

        case 'M16 Brass Nut':
            return 8;

        case 'M16 Brass Washer (17x32x0.5 mm)':
            return 8;

        case 'M10x35 mm Hex Bolt M.S':
            return 15;

        case 'M10x25 mm Hex Bolt':
            return 20;

        case 'M10 Nut M.S':
            return 25;

        case 'M10 Spring Washer M.S':
            return 25;

        case 'M6 Spring Washer':
            return 15;

        case 'M6x20x2 mm Washer M.S':
            return 20;

        case '1/4 Nut M.S':
            return 10;

        case '1/4 x 3/4 Bolt M.S':
            return 10;

        case '1/2\'\' Nut M.S':
            return 8;

        case '1/2\'\' Spring Washer M.S':
            return 8;

        case '11x20x2 mm Plain Washer M.S':
            return 20;

        case '11x25x2 mm Plain Washer M.S':
            return 15;

        case '13x32x2 mm Washer M.S':
            return 12;

        case '17x32x2 mm Washer M.S':
            return 10;

        case 'MS Washer M18x73 mm':
            return 4;

        // =====================================================
        // TANK & ACCESSORIES - CT Specific (smaller tank)
        // =====================================================

        case 'Tank':
            // CTs have smaller tanks
            return 1;

        case 'Dome':
            return coolingType === 'Oil Cooled' ? 1 : 0;

        case 'Brass P.R.D':
            return 1;

        case 'Nitrogen Valve':
            return 1;

        case 'Oil Level Indicator':
            return coolingType === 'Oil Cooled' ? 1 : 0;

        case '3/4\'\' Plug':
            return 1;

        case '3/4\'\' MS Cap':
            return 1;

        case 'Rivet':
            return 50;

        case 'AL Name Plate':
            return 1;

        // =====================================================
        // OIL & CONSUMABLES - CT Specific
        // =====================================================

        case 'EHV Grade Transformer Oil':
            // CTs use less oil
            const ctOil = kvClass * 2;
            return ctOil < 20 ? 20 : Math.ceil(ctOil);

        // Default fallback
        default:
            return 1;
    }
};

/**
 * Calculate raw materials for Potential Transformer (PT)
 * PTs are voltage transformers with different requirements than CTs
 * 
 * @param {Object} specs - PT specifications
 * @param {number} specs.primaryVoltage - Primary voltage in Volts
 * @param {number} specs.secondaryVoltage - Secondary voltage in Volts
 * @param {number} specs.voltageRatio - Calculated voltage ratio
 * @param {number} specs.burden - Burden in VA
 * @param {string} specs.accuracyClass - Accuracy class
 * @param {number} specs.frequency - Frequency in Hz (default 50)
 * @param {string} specs.phase - Phase type ('1' or '3')
 * @param {string} specs.coreType - Core type ('Nano' or 'CRGO')
 * @param {string} specs.coolingType - Cooling type
 * @returns {Object} Calculated materials with quantities and prices
 */
const calculatePTMaterials = async (specs) => {
    const {
        primaryVoltage = 11000,
        secondaryVoltage = 110,
        voltageRatio = null,
        burden = 30,
        accuracyClass = '0.5',
        frequency = 50,
        phase = '3',
        coreType = 'CRGO',
        coolingType = 'Oil Cooled'
    } = specs;

    // Get all active raw materials from database
    const materials = await query(
        'SELECT * FROM raw_material_master WHERE is_active = 1 ORDER BY sort_order'
    );

    // PT-specific factors
    const kvPrimary = primaryVoltage / 1000;
    const ratio = voltageRatio || (primaryVoltage / secondaryVoltage);
    const ptClass = kvPrimary; // Voltage class in kV

    // Calculate equivalent kVA for PT based on burden
    const equivalentKVA = burden / 10;

    const calculatedMaterials = materials.map(material => {
        const quantity = calculatePTMaterialQuantity(material, {
            ...specs,
            kvPrimary,
            ratio,
            ptClass,
            equivalentKVA
        });
        const totalPrice = parseFloat(quantity) * parseFloat(material.default_unit_price);

        return {
            id: material.id,
            category: material.category,
            material_name: material.material_name,
            unit: material.unit,
            quantity: parseFloat(quantity.toFixed(4)),
            unit_price: parseFloat(material.default_unit_price),
            total_price: parseFloat(totalPrice.toFixed(2)),
            formula_description: material.formula_description
        };
    });

    // Calculate subtotal
    const materialSubtotal = calculatedMaterials.reduce((sum, m) => sum + m.total_price, 0);

    return {
        specifications: {
            transformerType: 'PT',
            primaryVoltage,
            secondaryVoltage,
            voltageRatio: ratio,
            burden,
            accuracyClass,
            frequency,
            phase,
            coreType,
            coolingType
        },
        materials: calculatedMaterials,
        summary: {
            total_materials: calculatedMaterials.length,
            material_subtotal: parseFloat(materialSubtotal.toFixed(2))
        }
    };
};

/**
 * Calculate quantity for PT materials
 * 
 * @param {Object} material - Material record from database
 * @param {Object} specs - PT specifications with computed factors
 * @returns {number} Calculated quantity
 */
const calculatePTMaterialQuantity = (material, specs) => {
    const { kvPrimary, ratio, ptClass, equivalentKVA, frequency, phase, coolingType } = specs;
    const kva = equivalentKVA || 10;

    // PT-specific material formulas
    switch (material.material_name) {
        // =====================================================
        // CORE & WINDING MATERIALS - PT Optimized
        // =====================================================
        
        case 'Nano Core (M) 115x145x50 mm':
            // PTs may use nano cores for better accuracy
            return ptClass <= 0.415 ? 2 : 1;

        case 'CRGO Core (P) 110x210x70 mm':
            // Standard CRGO core for PT
            return ptClass > 0.415 ? 2 : 1;

        case 'Sec. Copper Wire 17 SWG x 2':
            // Secondary winding for PT - finer wire for low voltage
            return kva * 0.25;

        case '190 sqmm Copper Rope':
            // Not typically used in PTs (low current)
            return ratio > 100 ? 0.5 : 0;

        case '40x5 Copper Strip':
            // Primary connections for HV PTs
            return ptClass > 11 ? 1 : 0.5;

        case '16mm Epoxy Molded Copper Rod':
            // Terminals
            return phase === '3' ? 6 : 4;

        // =====================================================
        // WIRES & INSULATION MATERIALS
        // =====================================================

        case '1.5 sqmm Flexible Wire (Red)':
            return kva * 4;

        case '1.5 sqmm Flexible Wire (Yellow)':
            return kva * 4;

        case '1.5 sqmm Flexible Wire (Blue)':
            return kva * 4;

        case 'Cotton Tape 1\'\'':
            return 3;

        case 'Crape Paper 3 mil x 2.5 mm':
            return kva * 0.04;

        case 'Press Paper 20 Mil':
            return 2;

        case 'Polyester Paper 10 Mil':
            return kva * 0.025;

        case 'Polyester Film 2 mil x 25 mm':
            return 1;

        case 'Teflon Tape':
            return 1;

      case "Cello Tape 3/4''":

            return 2;

        case 'PVA Gum':
            return 0.3;

        case 'Polygrip Solution':
            return 0.5;

        case 'PC Sheet 3mm':
            return 1;

        case 'Silicon Sleeve 3mm':
            return 8;

        case 'Silicon Sleeve 5mm':
            return 5;

        case '3 mm Nylon Rope':
            return 10;

        case 'Silicon Sealant':
            return 1;

        // =====================================================
        // BUSHINGS & TERMINALS - PT Specific
        // =====================================================

        case '33 KV Porcelain Bushing':
            // HV bushings for PT
            if (ptClass > 33) return 3;
            if (ptClass > 11) return 2;
            return 1;

        case 'Secondary Terminal':
            // PT secondary terminals
            return phase === '3' ? 6 : 4;

        case 'Terminal Connector':
            return phase === '3' ? 8 : 5;

        case 'Pri. Tag (1P1, 1P2, 2P1, 2P2)':
            return phase === '3' ? 6 : 4;

        case 'Sec. Tag (1S1, 1S2, 2S1, 3S1, 3S2)':
            return phase === '3' ? 4 : 3;

        // =====================================================
        // LUGS & CONNECTORS
        // =====================================================

        case '2.5 sqmm x M6 Copper Lug':
            return 15;

        case '4.6 sqmm x M12 Copper Lug':
            // HV cable termination
            return ptClass > 3.3 ? 4 : 2;

        case '4.6 sqmm x M6 Copper Lug':
            return phase === '3' ? 12 : 6;

        case '190 sqmm x M16 Copper Lug':
            return 2;

        // =====================================================
        // GASKETS, O-RINGS & WASHERS
        // =====================================================

        case 'RC70C Cork Washer 220x290x6 mm':
            return coolingType === 'Oil Cooled' ? 1 : 0;

        case 'RC70C Cork Washer 90x158x8 mm':
            return coolingType === 'Oil Cooled' ? 1 : 0;

        case 'RC70C Bottom Tank Washer':
            return coolingType === 'Oil Cooled' ? 1 : 0;

        case '5mm Viton O-Ring':
            return coolingType === 'Oil Cooled' ? 4 : 0;

        case 'M10x22x4mm Viton Washer':
            return 8;

        // =====================================================
        // FASTENERS & HARDWARE
        // =====================================================

        case 'M30x80 (C1 C2 Terminal)':
            return phase === '3' ? 6 : 3;

        case 'M16 Brass Nut':
            return 6;

        case 'M16 Brass Washer (17x32x0.5 mm)':
            return 6;

        case 'M10x35 mm Hex Bolt M.S':
            return 12;

        case 'M10x25 mm Hex Bolt':
            return 15;

        case 'M10 Nut M.S':
            return 20;

        case 'M10 Spring Washer M.S':
            return 20;

        case 'M6 Spring Washer':
            return 12;

        case 'M6x20x2 mm Washer M.S':
            return 15;

        case '1/4 Nut M.S':
            return 8;

        case '1/4 x 3/4 Bolt M.S':
            return 8;

        case '1/2\'\' Nut M.S':
            return 6;

        case '1/2\'\' Spring Washer M.S':
            return 6;

        case '11x20x2 mm Plain Washer M.S':
            return 15;

        case '11x25x2 mm Plain Washer M.S':
            return 12;

        case '13x32x2 mm Washer M.S':
            return 10;

        case '17x32x2 mm Washer M.S':
            return 8;

        case 'MS Washer M18x73 mm':
            return 4;

        // =====================================================
        // TANK & ACCESSORIES - PT Specific
        // =====================================================

        case 'Tank':
            return 1;

        case 'Dome':
            return coolingType === 'Oil Cooled' ? 1 : 0;

        case 'Brass P.R.D':
            return 1;

        case 'Nitrogen Valve':
            return 1;

        case 'Oil Level Indicator':
            return coolingType === 'Oil Cooled' ? 1 : 0;

        case '3/4\'\' Plug':
            return 1;

        case '3/4\'\' MS Cap':
            return 1;

        case 'Rivet':
            return 40;

        case 'AL Name Plate':
            return 1;

        // =====================================================
        // OIL & CONSUMABLES - PT Specific
        // =====================================================

        case 'EHV Grade Transformer Oil':
            // PTs use less oil than power transformers
            const ptOil = ptClass * 3;
            return ptOil < 30 ? 30 : Math.ceil(ptOil);

        // Default fallback
        default:
            return 1;
    }
};

module.exports = {
    calculateMaterials,
    calculateMaterialQuantity,
    calculateQuotationTotal,
    generateQuotationNumber,
    getRawMaterials,
    getMaterialsByCategory,
    getCategories,
    calculateCTMaterials,
    calculatePTMaterials
};

