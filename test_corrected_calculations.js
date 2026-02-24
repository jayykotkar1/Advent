/**
 * Test script to verify corrected calculations
 * Run with: node test_corrected_calculations.js
 */

require('dotenv').config({ path: './server/.env' });
process.env.USE_CORRECTED_CALCULATIONS = 'true';

const { calculateMaterials } = require('./server/services/transformerCalculationService');

async function runTests() {
    console.log('🧪 Testing Corrected Calculations\n');
    console.log('═'.repeat(60));

    // Test Case 1: 100 kVA Power Transformer
    console.log('\n📊 Test 1: 100 kVA Power Transformer');
    console.log('─'.repeat(60));
    
    const test1 = {
        transformerType: 'POWER',
        rating: 100,
        primaryVoltage: 11000,
        secondaryVoltage: 415,
        frequency: 50,
        phase: '3',
        coreType: 'CRGO',
        windingType: 'Copper'
    };

    try {
        const result1 = await calculateMaterials(test1);
        
        console.log('\n✅ Engineering Calculations:');
        console.log(`   Core Weight: ${result1.engineeringCalculations.core.coreWeightKg} kg`);
        console.log(`   Copper Weight: ${result1.engineeringCalculations.winding.totalCopperKg} kg`);
        console.log(`   Oil Volume: ${result1.engineeringCalculations.oil.oilLiters} liters`);
        console.log(`   Tank Steel: ${result1.engineeringCalculations.tank.tankSteelKg} kg`);
        console.log(`\n   Material Subtotal: ₹${result1.summary.material_subtotal.toFixed(2)}`);
        console.log(`   Total Materials: ${result1.summary.total_materials}`);
        
        // Verify reasonable ranges
        const core = result1.engineeringCalculations.core;
        const winding = result1.engineeringCalculations.winding;
        const oil = result1.engineeringCalculations.oil;
        
        console.log('\n🔍 Validation:');
        if (core.coreWeightKg > 50 && core.coreWeightKg < 200) {
            console.log('   ✓ Core weight in expected range');
        } else {
            console.log('   ⚠️ Core weight outside expected range');
        }
        
        if (winding.totalCopperKg > 20 && winding.totalCopperKg < 100) {
            console.log('   ✓ Copper weight in expected range');
        } else {
            console.log('   ⚠️ Copper weight outside expected range');
        }
        
        if (oil.oilLiters > 100 && oil.oilLiters < 300) {
            console.log('   ✓ Oil volume in expected range');
        } else {
            console.log('   ⚠️ Oil volume outside expected range');
        }
        
    } catch (error) {
        console.error('❌ Test 1 failed:', error.message);
    }

    // Test Case 2: 500 kVA Power Transformer
    console.log('\n\n📊 Test 2: 500 kVA Power Transformer');
    console.log('─'.repeat(60));
    
    const test2 = {
        transformerType: 'POWER',
        rating: 500,
        primaryVoltage: 11000,
        secondaryVoltage: 415,
        frequency: 50,
        phase: '3',
        coreType: 'CRGO',
        windingType: 'Copper'
    };

    try {
        const result2 = await calculateMaterials(test2);
        
        console.log('\n✅ Engineering Calculations:');
        console.log(`   Core Weight: ${result2.engineeringCalculations.core.coreWeightKg} kg`);
        console.log(`   Copper Weight: ${result2.engineeringCalculations.winding.totalCopperKg} kg`);
        console.log(`   Oil Volume: ${result2.engineeringCalculations.oil.oilLiters} liters`);
        console.log(`   Tank Steel: ${result2.engineeringCalculations.tank.tankSteelKg} kg`);
        console.log(`\n   Material Subtotal: ₹${result2.summary.material_subtotal.toFixed(2)}`);
        
        // Verify scaling
        console.log('\n🔍 Scaling Validation (500 kVA vs 100 kVA):');
        const ratio = 500 / 100;
        console.log(`   kVA Ratio: ${ratio}x`);
        console.log(`   Core scaling: ${(result2.engineeringCalculations.core.coreWeightKg / result1.engineeringCalculations.core.coreWeightKg).toFixed(2)}x`);
        console.log(`   Copper scaling: ${(result2.engineeringCalculations.winding.totalCopperKg / result1.engineeringCalculations.winding.totalCopperKg).toFixed(2)}x`);
        
    } catch (error) {
        console.error('❌ Test 2 failed:', error.message);
    }

    console.log('\n' + '═'.repeat(60));
    console.log('✅ All tests completed!\n');
}

// Run tests
runTests().catch(console.error);
