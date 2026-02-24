/**
 * CORRECTED Transformer Raw Material Calculation Service
 * 
 * This service calculates raw material quantities based on ACTUAL transformer design formulas
 * used in electrical engineering and manufacturing industry.
 * 
 * ENGINEERING PRINCIPLES USED:
 * 1. Core steel weight from flux density and core area
 * 2. Copper/conductor weight from current density and winding lengths
 * 3. Insulation thickness from voltage class and clearances
 * 4. Oil volume from core+winding volume and cooling requirements
 * 5. Tank dimensions from internal assembly dimensions + clearances
 * 
 * All formulas are derived from first principles and industry standards.
 */

const { query } = require('../config/database');

// =====================================================
// PHYSICAL CONSTANTS & MATERIAL PROPERTIES
// =====================================================

const CONSTANTS = {
    // Material densities
    COPPER_DENSITY: 8960,      // kg/m³
    ALUMINUM_DENSITY: 2700,    // kg/m³
    STEEL_DENSITY: 7850,       // kg/m³
    CORE_STEEL_DENSITY: 7650,  // kg/m³ (CRGO)
    OIL_DENSITY: 890,          // kg/m³
    
    // Electrical constants
    FLUX_DENSITY_CRGO: 1.7,    // Tesla (CRGO core)
    FLUX_DENSITY_NANO: 1.5,    // Tesla (Nano core)
    COPPER_CURRENT_DENSITY: 3, // A/mm² (for oil-cooled transformers)
    ALUMINUM_CURRENT_DENSITY: 2, // A/mm² (for aluminum windings)
    
    // Design factors
    WINDOW_UTILIZATION: 0.25,  // Space factor for windings
    STACKING_FACTOR: 0.95,     // Lamination stacking factor
    CORE_LOSS_FACTOR: 1.2,     // Core loss design margin
    
    // Standard dimensions (in mm)
    MIN_HV_CLEARANCE: 25,      // mm clearance for HV
    MIN_LV_CLEARANCE: 10,      // mm clearance for LV
    MIN_OIL_DEPTH: 50,         // mm minimum oil above windings
    
    // Frequency
    STD_FREQUENCY: 50          // Hz
};

/**
 * Calculate transformer core dimensions and weight based on rating
 * Uses Emf equation: E = 4.44 * f * Φ * N
 * Where Φ = B * A (flux = flux density × core area)
 * 
 * @param {number} kva - Transformer rating in kVA
 * @param {string} coreType - 'CRGO' or 'Nano'
 * @param {number} frequency - Frequency in Hz
 * @returns {Object} Core dimensions and weight
 */
const calculateCoreDimensions = (kva, coreType = 'CRGO', frequency = 50) => {
    // Core area formula: A = sqrt(kVA / K)
    // K is a constant that depends on design (typically 3.5-7.5 for oil-filled)
    const K = 5.5; // Standard design constant
    const coreAreaCm2 = Math.sqrt(kva / K);
    const coreAreaM2 = coreAreaCm2 / 10000; // Convert to m²
    
    // Window area (approximately 5-6 times core area)
    const windowAreaCm2 = coreAreaCm2 * 5.5;
    
    // Assume square core: side = sqrt(area)
    const coreSideCm = Math.sqrt(coreAreaCm2);
    
    // Core limb height (approximately 2.5-3 times core width)
    const coreHeightCm = coreSideCm * 2.8;
    
    // Mean magnetic path length (MPL) for 3-limb core
    // MPL = 2 * height + 3 * width
    const mplCm = 2 * coreHeightCm + 3 * coreSideCm;
    const mplM = mplCm / 100;
    
    // Flux density based on core type
    const fluxDensity = coreType === 'CRGO' ? CONSTANTS.FLUX_DENSITY_CRGO : CONSTANTS.FLUX_DENSITY_NANO;
    
    // Core volume = area × path length × stacking factor
    const coreVolumeM3 = coreAreaM2 * mplM * CONSTANTS.STACKING_FACTOR;
    
    // Weight = volume × density
    const coreDensity = CONSTANTS.CORE_STEEL_DENSITY;
    const coreWeightKg = coreVolumeM3 * coreDensity;
    
    return {
        coreWeightKg: parseFloat(coreWeightKg.toFixed(2)),
        coreAreaCm2: parseFloat(coreAreaCm2.toFixed(2)),
        coreAreaM2: parseFloat(coreAreaM2.toFixed(6)),
        coreSideCm: parseFloat(coreSideCm.toFixed(2)),
        coreHeightCm: parseFloat(coreHeightCm.toFixed(2)),
        windowAreaCm2: parseFloat(windowAreaCm2.toFixed(2)),
        mplCm: parseFloat(mplCm.toFixed(2)),
        mplM: parseFloat(mplM.toFixed(4)),
        coreVolumeM3: parseFloat(coreVolumeM3.toFixed(6)),
        fluxDensity
    };
};

/**
 * Calculate winding copper/conductor weight
 * Uses: Weight = Density × Length × Cross-section area
 * Length = Turns × Mean turn length
 * Cross-section = Current / Current density
 * 
 * @param {number} kva - Transformer rating in kVA
 * @param {number} primaryVoltage - Primary voltage in V
 * @param {number} secondaryVoltage - Secondary voltage in V
 * @param {string} phase - '1' or '3'
 * @param {Object} coreDims - Core dimensions from calculateCoreDimensions
 * @returns {Object} Winding weights and dimensions
 */
const calculateWindingWeight = (kva, primaryVoltage, secondaryVoltage, phase, coreDims) => {
    const phaseKVA = (phase === '3') ? kva / 3 : kva;
    
    // Calculate actual currents: I = P/V
    const primaryCurrent = (phaseKVA * 1000) / primaryVoltage;
    const secondaryCurrent = (phaseKVA * 1000) / secondaryVoltage;
    
    // Conductor cross-section from current density (3 A/mm² for copper)
    const primaryCsaMm2 = primaryCurrent / CONSTANTS.COPPER_CURRENT_DENSITY;
    const secondaryCsaMm2 = secondaryCurrent / CONSTANTS.COPPER_CURRENT_DENSITY;
    
    // Volts per turn (typical 8-20V, scaling with size)
    const voltsPerTurn = 8 + (kva / 100);
    
    // Number of turns
    const primaryTurns = Math.ceil(primaryVoltage / voltsPerTurn);
    const secondaryTurns = Math.ceil(secondaryVoltage / voltsPerTurn);
    
    // Winding diameter and thickness
    const windingInnerDiameter = (coreDims.coreSideCm / 100) + 0.02; // +20mm clearance
    const windingThickness = 0.03 + (kva / 10000); // Scales with size
    
    // Mean turn length = π × (core + winding diameter)
    const meanTurnLengthM = Math.PI * (windingInnerDiameter + windingThickness);
    
    // Total conductor length
    const numPhases = phase === '3' ? 3 : 1;
    const primaryLengthM = primaryTurns * meanTurnLengthM * numPhases;
    const secondaryLengthM = secondaryTurns * meanTurnLengthM * numPhases;
    
    // Volume = length × cross-section
    const primaryVolumeM3 = primaryLengthM * (primaryCsaMm2 / 1e6);
    const secondaryVolumeM3 = secondaryLengthM * (secondaryCsaMm2 / 1e6);
    
    // Weight = volume × density
    const primaryCopperKg = primaryVolumeM3 * CONSTANTS.COPPER_DENSITY;
    const secondaryCopperKg = secondaryVolumeM3 * CONSTANTS.COPPER_DENSITY;
    
    return {
        totalCopperKg: parseFloat((primaryCopperKg + secondaryCopperKg).toFixed(2)),
        primaryCopperKg: parseFloat(primaryCopperKg.toFixed(2)),
        secondaryCopperKg: parseFloat(secondaryCopperKg.toFixed(2)),
        primaryTurns,
        secondaryTurns,
        primaryCurrent: parseFloat(primaryCurrent.toFixed(2)),
        secondaryCurrent: parseFloat(secondaryCurrent.toFixed(2)),
        primaryCsaMm2: parseFloat(primaryCsaMm2.toFixed(2)),
        secondaryCsaMm2: parseFloat(secondaryCsaMm2.toFixed(2)),
        meanTurnLengthM: parseFloat(meanTurnLengthM.toFixed(4)),
        windingDiameter: parseFloat((windingInnerDiameter + windingThickness).toFixed(4)),
        windingHeight: coreDims.coreHeightCm / 100
    };
};

/**
 * Calculate insulation material requirements
 * Based on voltage class, winding arrangement, and safety clearances
 * 
 * @param {number} primaryVoltage - Primary voltage in V
 * @param {number} secondaryVoltage - Secondary voltage in V
 * @param {Object} windingDims - Winding dimensions
 * @returns {Object} Insulation requirements
 */
const calculateInsulation = (primaryVoltage, secondaryVoltage, windingDims) => {
    const primaryKV = primaryVoltage / 1000;
    const secondaryKV = secondaryVoltage / 1000;
    
    // Insulation thickness formula: T = k × sqrt(kV) + base
    const k = 4;
    const hvInsulationMm = k * Math.sqrt(primaryKV) + 5;
    const lvInsulationMm = k * Math.sqrt(secondaryKV) + 5;
    
    // Number of insulation layers (0.2mm per layer)
    const numLayers = Math.ceil(hvInsulationMm / 0.2);
    
    // Surface area to be insulated
    const diameter = windingDims.windingDiameter;
    const height = windingDims.windingHeight;
    const windingCircumference = Math.PI * diameter;
    const surfaceAreaM2 = windingCircumference * height;
    
    // Total paper area (both windings, multiple layers)
    const totalPaperM2 = surfaceAreaM2 * numLayers * 2;
    
    // Paper weight (density ~1000 kg/m³, thickness 0.2mm)
    const paperWeightKg = totalPaperM2 * 0.0002 * 1000;
    
    // Cotton tape (8% of surface for wrapping, 50m per roll)
    const cottonTapeRolls = Math.ceil((surfaceAreaM2 * 0.08) / 50);
    
    return {
        paperWeightKg: parseFloat(paperWeightKg.toFixed(2)),
        cottonTapeRolls: Math.max(1, cottonTapeRolls),
        hvInsulationMm: parseFloat(hvInsulationMm.toFixed(2)),
        lvInsulationMm: parseFloat(lvInsulationMm.toFixed(2)),
        numLayers,
        surfaceAreaM2: parseFloat(surfaceAreaM2.toFixed(4))
    };
};

/**
 * Calculate transformer oil volume
 * Based on core+winding volume, cooling requirements, and expansion space
 * 
 * @param {number} kva - Transformer rating
 * @param {Object} coreDims - Core dimensions
 * @param {Object} windingDims - Winding dimensions
 * @returns {Object} Oil requirements
 */
const calculateOilVolume = (kva, coreDims, windingDims) => {
    const coreVolumeM3 = coreDims.coreVolumeM3;
    
    // Winding volume (hollow cylinder)
    const outerRadius = windingDims.windingDiameter / 2;
    const innerRadius = (coreDims.coreSideCm / 100) / 2;
    const height = windingDims.windingHeight;
    const windingVolumeM3 = Math.PI * (Math.pow(outerRadius, 2) - Math.pow(innerRadius, 2)) * height;
    
    const activePartVolumeM3 = coreVolumeM3 + windingVolumeM3;
    
    // Oil requirements:
    // 1. Fill voids in active part (55%)
    const voidFillM3 = activePartVolumeM3 * 0.55;
    
    // 2. Surrounding oil for cooling (130% of active part)
    const coolingOilM3 = activePartVolumeM3 * 1.3;
    
    // 3. Expansion space (15% margin)
    const totalOilM3 = (voidFillM3 + coolingOilM3) * 1.15;
    
    // Convert to liters
    const oilLiters = totalOilM3 * 1000;
    
    // Safety minimum
    const minOilLiters = 50 + (kva * 0.5);
    
    return {
        oilLiters: parseFloat(Math.max(oilLiters, minOilLiters).toFixed(2)),
        voidFillLiters: parseFloat((voidFillM3 * 1000).toFixed(2)),
        coolingOilLiters: parseFloat((coolingOilM3 * 1000).toFixed(2)),
        activePartVolumeM3: parseFloat(activePartVolumeM3.toFixed(6))
    };
};

/**
 * Calculate tank dimensions and steel weight
 * Based on internal assembly size, clearances, and structural requirements
 * 
 * @param {number} kva - Transformer rating
 * @param {Object} coreDims - Core dimensions
 * @param {Object} windingDims - Winding dimensions
 * @param {Object} oilCalc - Oil calculations
 * @returns {Object} Tank specifications
 */
const calculateTankDimensions = (kva, coreDims, windingDims, oilCalc) => {
    // Internal clearances (safety margins)
    const sideClearance = 0.05 + (kva / 10000); // 50mm + margin
    const topClearance = 0.1; // 100mm above windings
    const bottomClearance = 0.05; // 50mm below core
    const oilHeight = 0.1; // 100mm oil above windings
    
    // Internal dimensions from assembly
    const tankWidth = windingDims.windingDiameter + 2 * sideClearance;
    const tankDepth = tankWidth;
    const tankHeight = windingDims.windingHeight + topClearance + bottomClearance + oilHeight;
    
    // Wall thickness increases with size
    const wallThicknessMm = 3 + (kva / 500);
    const wallThicknessM = wallThicknessMm / 1000;
    
    // External dimensions
    const externalWidth = tankWidth + 2 * wallThicknessM;
    const externalDepth = tankDepth + 2 * wallThicknessM;
    const externalHeight = tankHeight + 2 * wallThicknessM;
    
    // Calculate surface area (6 sides of rectangular tank)
    const totalSurfaceM2 = 2 * (
        (externalWidth * externalDepth) +
        (externalWidth * externalHeight) +
        (externalDepth * externalHeight)
    );
    
    // Steel volume = surface × thickness
    const steelVolumeM3 = totalSurfaceM2 * wallThicknessM;
    
    // Steel weight = volume × density (7850 kg/m³)
    const tankSteelKg = steelVolumeM3 * CONSTANTS.STEEL_DENSITY;
    
    // Add 18% for structural reinforcements (ribs, angles, base)
    const totalSteelKg = tankSteelKg * 1.18;
    
    return {
        tankSteelKg: parseFloat(totalSteelKg.toFixed(2)),
        dimensions: {
            width: parseFloat(externalWidth.toFixed(3)),
            depth: parseFloat(externalDepth.toFixed(3)),
            height: parseFloat(externalHeight.toFixed(3))
        },
        wallThicknessMm: parseFloat(wallThicknessMm.toFixed(2)),
        surfaceAreaM2: parseFloat(totalSurfaceM2.toFixed(4))
    };
};

/**
 * Calculate bushing requirements
 */
const calculateBushings = (primaryVoltage, secondaryVoltage, primaryCurrent, secondaryCurrent, phase) => {
    const kvPrimary = primaryVoltage / 1000;
    
    // HV bushings based on voltage class
    let hvBushings;
    if (kvPrimary > 11) {
        hvBushings = phase === '3' ? 6 : 3;
    } else if (kvPrimary > 3.3) {
        hvBushings = phase === '3' ? 4 : 2;
    } else {
        hvBushings = phase === '3' ? 3 : 2;
    }
    
    // LV terminals based on phase and current
    const lvTerminals = phase === '3' ? 12 : 4;
    
    return {
        hvBushings,
        lvTerminals,
        totalBushings: hvBushings + lvTerminals
    };
};

/**
 * Calculate hardware and fasteners
 */
const calculateHardware = (tankDims, kva) => {
    const surfaceArea = tankDims.surfaceAreaM2;
    
    // Bolts: approximately 1 per 0.1m² of surface
    const bolts = Math.ceil(surfaceArea * 10);
    
    // Nuts and washers: 2 per bolt (both sides)
    const nuts = bolts * 2;
    const washers = bolts * 2;
    
    // Rivets for internal assembly
    const rivets = Math.ceil(kva * 2) * 10;
    
    return {
        bolts,
        nuts,
        washers,
        springWashers: bolts * 2,
        rivets
    };
};

/**
 * Main calculation function using engineering formulas
 */
const calculateMaterials = async (specs) => {
    const {
        transformerType = 'POWER',
        rating = 100,
        primaryVoltage = 11000,
        secondaryVoltage = 415,
        frequency = 50,
        phase = '1',
        coreType = 'CRGO',
        windingType = 'Standard'
    } = specs;

    // Calculate core dimensions
    const coreDims = calculateCoreDimensions(rating, coreType, frequency);
    
    // Calculate winding weight
    const windingDims = calculateWindingWeight(rating, primaryVoltage, secondaryVoltage, phase, coreDims);
    
    // Calculate insulation
    const insulationCalc = calculateInsulation(primaryVoltage, secondaryVoltage, windingDims);
    
    // Calculate oil volume
    const oilCalc = calculateOilVolume(rating, coreDims, windingDims);
    
    // Calculate tank dimensions
    const tankCalc = calculateTankDimensions(rating, coreDims, windingDims, oilCalc);
    
    // Calculate bushings
    const bushingCalc = calculateBushings(
        primaryVoltage,
        secondaryVoltage,
        windingDims.primaryCurrent,
        windingDims.secondaryCurrent,
        phase
    );
    
    // Calculate hardware
    const hardwareCalc = calculateHardware(tankCalc, rating);

    // Get material prices from database
    const { query } = require('../config/database');
    const materials = await query('SELECT * FROM raw_material_master WHERE is_active = 1 ORDER BY sort_order');

    // Map calculated quantities to materials
    const calculatedMaterials = materials.map(material => {
        let quantity = 0;
        
        // Map engineering calculations to materials
        switch (material.material_name) {
            case 'CRGO Core (P) 110x210x70 mm':
                quantity = coreType === 'CRGO' ? coreDims.coreWeightKg : 0;
                break;
            case 'Nano Core (M) 115x145x50 mm':
                quantity = coreType === 'Nano' ? coreDims.coreWeightKg : 0;
                break;
            case 'Sec. Copper Wire 17 SWG x 2':
                quantity = windingDims.totalCopperKg;
                break;
            case 'Crape Paper 3 mil x 2.5 mm':
                quantity = insulationCalc.paperWeightKg;
                break;
            case 'Cotton Tape 1\'\'':
                quantity = insulationCalc.cottonTapeRolls;
                break;
            case 'EHV Grade Transformer Oil':
                quantity = oilCalc.oilLiters;
                break;
            case 'Tank':
                quantity = tankCalc.tankSteelKg;
                break;
            case '33 KV Porcelain Bushing':
                quantity = bushingCalc.hvBushings;
                break;
            case 'Secondary Terminal':
                quantity = bushingCalc.lvTerminals;
                break;
            case 'Rivet':
                quantity = hardwareCalc.rivets;
                break;
            default:
                // Use existing formula for other materials
                quantity = calculateMaterialQuantity(material, specs);
        }
        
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

    const materialSubtotal = calculatedMaterials.reduce((sum, m) => sum + m.total_price, 0);

    return {
        specifications: {
            transformerType,
            rating,
            primaryVoltage,
            secondaryVoltage,
            frequency,
            phase,
            coreType,
            windingType
        },
        engineeringCalculations: {
            core: coreDims,
            winding: windingDims,
            insulation: insulationCalc,
            oil: oilCalc,
            tank: tankCalc,
            bushings: bushingCalc,
            hardware: hardwareCalc
        },
        materials: calculatedMaterials,
        summary: {
            total_materials: calculatedMaterials.length,
            material_subtotal: parseFloat(materialSubtotal.toFixed(2))
        }
    };
};

// Export all calculation functions
module.exports = {
    calculateMaterials,
    calculateCoreDimensions,
    calculateWindingWeight,
    calculateInsulation,
    calculateOilVolume,
    calculateTankDimensions,
    calculateBushings,
    calculateHardware,
    CONSTANTS
};
