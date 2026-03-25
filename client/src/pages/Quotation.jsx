import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { quotationAPI } from '../services/api';
import { toast } from 'react-toastify';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import Loading from '../components/Loading';

const Quotation = () => {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [calculating, setCalculating] = useState(false);
    const [activeTab, setActiveTab] = useState('specifications');

    // Transformer specifications
    const [transformerType, setTransformerType] = useState('POWER');
    const [specs, setSpecs] = useState({
        // Common fields
        frequency: 50,
        phase: '1',
        coreType: 'CRGO',

        // Power Transformer fields
        rating: 100,
        primaryVoltage: 11000,
        secondaryVoltage: 415,
        windingType: '',

        // CT fields
        voltageClass: 33,
        coolingType: 'Oil Cooled',
        installation: 'Outdoor',

        // PT fields
        burden_va: 10,
        accuracyClass_pt: '0.5'
    });

    // CT-specific state
    const [ctRatios, setCtRatios] = useState([
        { primaryCurrent: 600, secondaryCurrent: 5 }
    ]);

    const [ctBurden, setCtBurden] = useState({
        metering: 30,
        protection: 30
    });

    const [ctAccuracyClass, setCtAccuracyClass] = useState({
        metering: '0.5',
        protection: '5P10'
    });

    // Calculated materials
    const [materials, setMaterials] = useState([]);
    const [categories, setCategories] = useState([]);

    // Additional charges
    const [additionalCharges, setAdditionalCharges] = useState({
        electricityCharges: 0,
        paintCharges: 0,
        labourCharges: 0,
        overheads: 0,
        marginPercent: 10
    });

    // Customer info
    const [customerInfo, setCustomerInfo] = useState({
        customerName: '',
        customerEmail: '',
        notes: ''
    });

    // Calculated totals
    const totals = useMemo(() => {
        const materialSubtotal = materials.reduce((sum, m) => sum + (m.quantity * m.unit_price), 0);
        const subtotalBeforeMargin = materialSubtotal +
            additionalCharges.electricityCharges +
            additionalCharges.paintCharges +
            additionalCharges.labourCharges +
            additionalCharges.overheads;
        const marginAmount = (subtotalBeforeMargin * additionalCharges.marginPercent) / 100;
        const totalAmount = subtotalBeforeMargin + marginAmount;

        return {
            materialSubtotal: parseFloat(materialSubtotal.toFixed(2)),
            subtotalBeforeMargin: parseFloat(subtotalBeforeMargin.toFixed(2)),
            marginAmount: parseFloat(marginAmount.toFixed(2)),
            totalAmount: parseFloat(totalAmount.toFixed(2))
        };
    }, [materials, additionalCharges]);

    // Load categories on mount
    useEffect(() => {
        loadCategories();
    }, []);

    const loadCategories = async () => {
        try {
            const response = await quotationAPI.getCategories();
            if (response.data.success) {
                setCategories(response.data.data);
            }
        } catch (error) {
            console.error('Error loading categories:', error);
        }
    };

    const handleSpecChange = (e) => {
        const { name, value } = e.target;
        setSpecs(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleChargeChange = (e) => {
        const { name, value } = e.target;
        setAdditionalCharges(prev => ({
            ...prev,
            [name]: parseFloat(value) || 0
        }));
    };

    const handleCustomerChange = (e) => {
        const { name, value } = e.target;
        setCustomerInfo(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handlePriceChange = (materialId, newPrice) => {
        setMaterials(prev => prev.map(m =>
            m.id === materialId
                ? { ...m, unit_price: parseFloat(newPrice) || 0 }
                : m
        ));
    };

    const calculateMaterials = async () => {
        setCalculating(true);
        try {
            // Build payload based on transformer type
            let payload = {
                transformer_type: transformerType,
                frequency: parseInt(specs.frequency),
                phase: specs.phase,
                coreType: specs.coreType
            };

            if (transformerType === 'POWER') {
                payload = {
                    ...payload,
                    rating: parseFloat(specs.rating),
                    primaryVoltage: parseFloat(specs.primaryVoltage),
                    secondaryVoltage: parseFloat(specs.secondaryVoltage),
                    windingType: specs.windingType,
                    coolingType: specs.coolingType
                };
            } else if (transformerType === 'CT') {
                payload = {
                    ...payload,
                    voltageClass: parseFloat(specs.voltageClass),
                    coolingType: specs.coolingType,
                    installation: specs.installation,
                    ct_ratios: ctRatios.map(r => ({
                        primaryCurrent: parseFloat(r.primaryCurrent),
                        secondaryCurrent: parseFloat(r.secondaryCurrent)
                    })),
                    burden: {
                        metering: parseFloat(ctBurden.metering),
                        protection: parseFloat(ctBurden.protection)
                    },
                    accuracy_class: ctAccuracyClass
                };
            } else if (transformerType === 'PT') {
                payload = {
                    ...payload,
                    primaryVoltage: parseFloat(specs.primaryVoltage),
                    secondaryVoltage: parseFloat(specs.secondaryVoltage),
                    voltageRatio: parseFloat(specs.primaryVoltage) / parseFloat(specs.secondaryVoltage),
                    burden_va: parseFloat(specs.burden_va),
                    accuracyClass_pt: specs.accuracyClass_pt,
                    coolingType: specs.coolingType
                };
            }

            const response = await quotationAPI.calculateMaterials(payload);
            if (response.data.success) {
                setMaterials(response.data.data.materials);
                setActiveTab('materials');
                toast.success('Materials calculated successfully!');
            }
        } catch (error) {
            const message = error.response?.data?.message || 'Calculation failed';
            toast.error(message);
            console.error('Calculation error:', error);
        } finally {
            setCalculating(false);
        }
    };

    const saveQuotation = async () => {
        if (materials.length === 0) {
            toast.error('Please calculate materials first');
            return;
        }

        setLoading(true);
        try {
            // Build specifications based on transformer type
            let specifications = {
                transformer_type: transformerType,
                frequency: parseInt(specs.frequency),
                phase: specs.phase,
                coreType: specs.coreType
            };

            if (transformerType === 'POWER') {
                specifications = {
                    ...specifications,
                    rating: parseFloat(specs.rating),
                    primaryVoltage: parseFloat(specs.primaryVoltage),
                    secondaryVoltage: parseFloat(specs.secondaryVoltage),
                    windingType: specs.windingType,
                    coolingType: specs.coolingType
                };
            } else if (transformerType === 'CT') {
                specifications = {
                    ...specifications,
                    voltageClass: parseFloat(specs.voltageClass),
                    coolingType: specs.coolingType,
                    installation: specs.installation,
                    ct_ratios: ctRatios,
                    burden: ctBurden,
                    accuracy_class: ctAccuracyClass
                };
            } else if (transformerType === 'PT') {
                specifications = {
                    ...specifications,
                    primaryVoltage: parseFloat(specs.primaryVoltage),
                    secondaryVoltage: parseFloat(specs.secondaryVoltage),
                    voltageRatio: parseFloat(specs.primaryVoltage) / parseFloat(specs.secondaryVoltage),
                    burden_va: parseFloat(specs.burden_va),
                    accuracyClass_pt: specs.accuracyClass_pt,
                    coolingType: specs.coolingType
                };
            }

            const quotationData = {
                specifications,
                materials: materials.map(m => ({
                    id: m.id,
                    material_name: m.material_name,
                    category: m.category,
                    quantity: m.quantity,
                    unit: m.unit,
                    unit_price: m.unit_price,
                    total_price: m.quantity * m.unit_price
                })),
                additionalCharges,
                ...customerInfo
            };

            const response = await quotationAPI.saveQuotation(quotationData);
            if (response.data.success) {
                toast.success(` Quotation saved! Number: ${response.data.data.quotation.quotation_number}`);
                setTimeout(() => {
                    navigate('/history');
                }, 1500);
            }
        } catch (error) {
            const message = error.response?.data?.message || 'Failed to save quotation';
            toast.error(message);
            console.error('Save error:', error);
        } finally {
            setLoading(false);
        }
    };

    // Group materials by category
    const groupedMaterials = useMemo(() => {
        const groups = {};
        materials.forEach(material => {
            if (!groups[material.category]) {
                groups[material.category] = [];
            }
            groups[material.category].push(material);
        });
        return groups;
    }, [materials]);

    // Download detailed quotation as PDF
    const downloadDetailedPDF = () => {
        if (materials.length === 0) {
            toast.error('Please calculate materials first');
            return;
        }

        try {
            const doc = new jsPDF();
            let yPos = 20;

            // Header
            doc.setFontSize(20);
            doc.setTextColor(37, 99, 235);
            doc.text('DETAILED TRANSFORMER QUOTATION', 105, yPos, { align: 'center' });
            yPos += 10;

            doc.setFontSize(10);
            doc.setTextColor(100);
            doc.text(`Date: ${new Date().toLocaleDateString()}`, 105, yPos, { align: 'center' });
            yPos += 15;

            // Customer Information
            if (customerInfo.customerName || customerInfo.customerEmail) {
                doc.setFontSize(12);
                doc.setTextColor(0);
                doc.text('Customer Information', 14, yPos);
                yPos += 7;

                doc.setFontSize(10);
                if (customerInfo.customerName) {
                    doc.text(`Name: ${customerInfo.customerName}`, 14, yPos);
                    yPos += 5;
                }
                if (customerInfo.customerEmail) {
                    doc.text(`Email: ${customerInfo.customerEmail}`, 14, yPos);
                    yPos += 5;
                }
                yPos += 5;
            }

            // Transformer Specifications
            doc.setFontSize(12);
            doc.setTextColor(0);
            doc.text('Transformer Specifications', 14, yPos);
            yPos += 7;

            const specData = [];
            specData.push(['Type', transformerType]);

            if (transformerType === 'POWER') {
                specData.push(['Rating', `${specs.rating} kVA`]);
                specData.push(['Primary Voltage', `${specs.primaryVoltage} V`]);
                specData.push(['Secondary Voltage', `${specs.secondaryVoltage} V`]);
                specData.push(['Phase', specs.phase === '1' ? 'Single Phase' : 'Three Phase']);
                specData.push(['Frequency', `${specs.frequency} Hz`]);
                specData.push(['Core Type', specs.coreType]);
                if (specs.windingType) specData.push(['Winding Type', specs.windingType]);
            } else if (transformerType === 'CT') {
                specData.push(['Voltage Class', `${specs.voltageClass} kV`]);
                specData.push(['Cooling Type', specs.coolingType]);
                specData.push(['Installation', specs.installation]);
                specData.push(['Phase', specs.phase === '1' ? 'Single Phase' : 'Three Phase']);
                specData.push(['Frequency', `${specs.frequency} Hz`]);
                specData.push(['Core Type', specs.coreType]);

                // CT Ratios
                const ratioStr = ctRatios.map(r => `${r.primaryCurrent}A/${r.secondaryCurrent}A`).join(', ');
                specData.push(['CT Ratios', ratioStr]);
                specData.push(['Metering Burden', `${ctBurden.metering} VA`]);
                specData.push(['Protection Burden', `${ctBurden.protection} VA`]);
                specData.push(['Metering Accuracy', ctAccuracyClass.metering]);
                specData.push(['Protection Accuracy', ctAccuracyClass.protection]);
            } else if (transformerType === 'PT') {
                specData.push(['Primary Voltage', `${specs.primaryVoltage} V`]);
                specData.push(['Secondary Voltage', `${specs.secondaryVoltage} V`]);
                specData.push(['Voltage Ratio', `${(specs.primaryVoltage / specs.secondaryVoltage).toFixed(2)}`]);
                specData.push(['Burden', `${specs.burden_va} VA`]);
                specData.push(['Accuracy Class', specs.accuracyClass_pt]);
                specData.push(['Cooling Type', specs.coolingType || 'Oil Cooled']);
                specData.push(['Phase', specs.phase === '1' ? 'Single Phase' : 'Three Phase']);
                specData.push(['Frequency', `${specs.frequency} Hz`]);
                specData.push(['Core Type', specs.coreType]);
            }

            doc.autoTable({
                startY: yPos,
                head: [['Parameter', 'Value']],
                body: specData,
                theme: 'striped',
                headStyles: { fillColor: [37, 99, 235] },
                styles: { fontSize: 9 }
            });

            yPos = doc.lastAutoTable.finalY + 10;

            // Detailed Materials by Category
            doc.setFontSize(12);
            doc.text('Detailed Bill of Materials', 14, yPos);
            yPos += 7;

            Object.keys(groupedMaterials).forEach((category) => {
                const categoryMaterials = groupedMaterials[category];

                // Category header
                doc.setFontSize(11);
                doc.setTextColor(37, 99, 235);
                doc.text(category, 14, yPos);
                yPos += 5;
                doc.setTextColor(0);

                const materialData = categoryMaterials.map(m => [
                    m.material_name,
                    parseFloat(m.quantity).toFixed(4),
                    m.unit,
                    `₹${parseFloat(m.unit_price).toFixed(2)}`,
                    `₹${(parseFloat(m.quantity) * parseFloat(m.unit_price)).toFixed(2)}`
                ]);

                doc.autoTable({
                    startY: yPos,
                    head: [['Material Name', 'Quantity', 'Unit', 'Unit Price', 'Total Price']],
                    body: materialData,
                    theme: 'striped',
                    headStyles: { fillColor: [37, 99, 235], fontSize: 9 },
                    styles: { fontSize: 8 },
                    columnStyles: {
                        1: { halign: 'right' },
                        3: { halign: 'right' },
                        4: { halign: 'right', fontStyle: 'bold' }
                    }
                });

                yPos = doc.lastAutoTable.finalY + 8;

                // Category subtotal
                const categoryTotal = categoryMaterials.reduce((sum, m) =>
                    sum + (parseFloat(m.quantity) * parseFloat(m.unit_price)), 0
                );
                doc.setFontSize(9);
                doc.setTextColor(0);
                doc.text(`${category} Subtotal: ₹${categoryTotal.toFixed(2)}`, 14, yPos);
                yPos += 10;

                // Check if new page needed
                if (yPos > 250) {
                    doc.addPage();
                    yPos = 20;
                }
            });

            // Cost Summary
            if (yPos > 200) {
                doc.addPage();
                yPos = 20;
            }

            doc.setFontSize(12);
            doc.setTextColor(0);
            doc.text('Cost Summary', 14, yPos);
            yPos += 7;

            const costData = [
                ['Material Subtotal', `₹${totals.materialSubtotal.toFixed(2)}`],
                ['Electricity Charges', `₹${additionalCharges.electricityCharges.toFixed(2)}`],
                ['Paint Charges', `₹${additionalCharges.paintCharges.toFixed(2)}`],
                ['Labour Charges', `₹${additionalCharges.labourCharges.toFixed(2)}`],
                ['Overheads', `₹${additionalCharges.overheads.toFixed(2)}`],
                ['Subtotal (before margin)', `₹${totals.subtotalBeforeMargin.toFixed(2)}`],
                ['Margin (' + additionalCharges.marginPercent + '%)', `₹${totals.marginAmount.toFixed(2)}`],
                ['TOTAL AMOUNT', `₹${totals.totalAmount.toFixed(2)}`]
            ];

            doc.autoTable({
                startY: yPos,
                head: [['Item', 'Amount']],
                body: costData,
                theme: 'striped',
                headStyles: { fillColor: [37, 99, 235] },
                styles: { fontSize: 9 },
                columnStyles: {
                    1: { halign: 'right', fontStyle: 'bold' }
                },
                didParseCell: function (data) {
                    if (data.row.index === costData.length - 1) {
                        data.cell.styles.fillColor = [37, 99, 235];
                        data.cell.styles.textColor = [255, 255, 255];
                        data.cell.styles.fontSize = 11;
                        data.cell.styles.fontStyle = 'bold';
                    }
                }
            });

            yPos = doc.lastAutoTable.finalY + 10;

            // Notes
            if (customerInfo.notes) {
                if (yPos > 250) {
                    doc.addPage();
                    yPos = 20;
                }
                doc.setFontSize(12);
                doc.text('Notes', 14, yPos);
                yPos += 7;
                doc.setFontSize(9);
                const splitNotes = doc.splitTextToSize(customerInfo.notes, 180);
                doc.text(splitNotes, 14, yPos);
            }

            // Footer
            const pageCount = doc.internal.getNumberOfPages();
            for (let i = 1; i <= pageCount; i++) {
                doc.setPage(i);
                doc.setFontSize(8);
                doc.setTextColor(150);
                doc.text(
                    `Page ${i} of ${pageCount}`,
                    105,
                    doc.internal.pageSize.height - 10,
                    { align: 'center' }
                );
            }

            // Save
            const filename = `Quotation_${transformerType}_${new Date().toISOString().split('T')[0]}.pdf`;
            doc.save(filename);
            toast.success(' Detailed PDF downloaded successfully!');
        } catch (error) {
            console.error('PDF generation error:', error);
            toast.error('Failed to generate PDF. Please check console for details.');
        }
    };

    // Download detailed quotation as CSV
    const downloadDetailedCSV = () => {
        if (materials.length === 0) {
            toast.error('Please calculate materials first');
            return;
        }

        try {
            let csv = 'DETAILED TRANSFORMER QUOTATION\n\n';

            // Date
            csv += `Date:,${new Date().toLocaleDateString()}\n\n`;

            // Customer Info
            if (customerInfo.customerName || customerInfo.customerEmail) {
                csv += 'CUSTOMER INFORMATION\n';
                if (customerInfo.customerName) csv += `Name:,${customerInfo.customerName}\n`;
                if (customerInfo.customerEmail) csv += `Email:,${customerInfo.customerEmail}\n`;
                csv += '\n';
            }

            // Transformer Specs
            csv += 'TRANSFORMER SPECIFICATIONS\n';
            csv += `Type:,${transformerType}\n`;

            if (transformerType === 'POWER') {
                csv += `Rating:,${specs.rating} kVA\n`;
                csv += `Primary Voltage:,${specs.primaryVoltage} V\n`;
                csv += `Secondary Voltage:,${specs.secondaryVoltage} V\n`;
                csv += `Phase:,${specs.phase === '1' ? 'Single Phase' : 'Three Phase'}\n`;
                csv += `Frequency:,${specs.frequency} Hz\n`;
                csv += `Core Type:,${specs.coreType}\n`;
                if (specs.windingType) csv += `Winding Type:,${specs.windingType}\n`;
            } else if (transformerType === 'CT') {
                csv += `Voltage Class:,${specs.voltageClass} kV\n`;
                csv += `Cooling Type:,${specs.coolingType}\n`;
                csv += `Installation:,${specs.installation}\n`;
                csv += `Phase:,${specs.phase === '1' ? 'Single Phase' : 'Three Phase'}\n`;
                csv += `Frequency:,${specs.frequency} Hz\n`;
                csv += `Core Type:,${specs.coreType}\n`;
                const ratioStr = ctRatios.map(r => `${r.primaryCurrent}A/${r.secondaryCurrent}A`).join(', ');
                csv += `CT Ratios:,${ratioStr}\n`;
                csv += `Metering Burden:,${ctBurden.metering} VA\n`;
                csv += `Protection Burden:,${ctBurden.protection} VA\n`;
                csv += `Metering Accuracy:,${ctAccuracyClass.metering}\n`;
                csv += `Protection Accuracy:,${ctAccuracyClass.protection}\n`;
            } else if (transformerType === 'PT') {
                csv += `Primary Voltage:,${specs.primaryVoltage} V\n`;
                csv += `Secondary Voltage:,${specs.secondaryVoltage} V\n`;
                csv += `Voltage Ratio:,${(specs.primaryVoltage / specs.secondaryVoltage).toFixed(2)}\n`;
                csv += `Burden:,${specs.burden_va} VA\n`;
                csv += `Accuracy Class:,${specs.accuracyClass_pt}\n`;
                csv += `Cooling Type:,${specs.coolingType || 'Oil Cooled'}\n`;
                csv += `Phase:,${specs.phase === '1' ? 'Single Phase' : 'Three Phase'}\n`;
                csv += `Frequency:,${specs.frequency} Hz\n`;
                csv += `Core Type:,${specs.coreType}\n`;
            }

            csv += '\n';

            // Materials by Category
            csv += 'DETAILED BILL OF MATERIALS\n\n';

            Object.keys(groupedMaterials).forEach((category) => {
                csv += `\n${category}\n`;
                csv += 'Material Name,Quantity,Unit,Unit Price (₹),Total Price (₹)\n';

                const categoryMaterials = groupedMaterials[category];
                categoryMaterials.forEach(m => {
                    csv += `"${m.material_name}",${parseFloat(m.quantity).toFixed(4)},${m.unit},${parseFloat(m.unit_price).toFixed(2)},${(parseFloat(m.quantity) * parseFloat(m.unit_price)).toFixed(2)}\n`;
                });

                const categoryTotal = categoryMaterials.reduce((sum, m) =>
                    sum + (parseFloat(m.quantity) * parseFloat(m.unit_price)), 0
                );
                csv += `${category} Subtotal:,,,,${categoryTotal.toFixed(2)}\n`;
            });

            csv += '\n';

            // Cost Summary
            csv += 'COST SUMMARY\n';
            csv += `Material Subtotal,${totals.materialSubtotal.toFixed(2)}\n`;
            csv += `Electricity Charges,${additionalCharges.electricityCharges.toFixed(2)}\n`;
            csv += `Paint Charges,${additionalCharges.paintCharges.toFixed(2)}\n`;
            csv += `Labour Charges,${additionalCharges.labourCharges.toFixed(2)}\n`;
            csv += `Overheads,${additionalCharges.overheads.toFixed(2)}\n`;
            csv += `Subtotal (before margin),${totals.subtotalBeforeMargin.toFixed(2)}\n`;
            csv += `Margin (${additionalCharges.marginPercent}%),${totals.marginAmount.toFixed(2)}\n`;
            csv += `TOTAL AMOUNT,${totals.totalAmount.toFixed(2)}\n`;

            if (customerInfo.notes) {
                csv += `\nNOTES\n"${customerInfo.notes}"\n`;
            }

            const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `Quotation_${transformerType}_${new Date().toISOString().split('T')[0]}.csv`;
            link.click();
            window.URL.revokeObjectURL(url);

            toast.success(' Detailed CSV downloaded successfully!');
        } catch (error) {
            console.error('CSV generation error:', error);
            toast.error('Failed to generate CSV');
        }
    };

    if (loading) {
        return <Loading />;
    }

    return (
        <div className="max-w-7xl mx-auto">
            {/* Header */}
            <div className="mb-8 flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-gray-800">
                        Transformer Quotation System
                    </h1>
                    <p className="text-gray-600 mt-2">
                        Calculate raw material quantities and generate quotations for transformer manufacturing.
                    </p>
                </div>
                <button
                    onClick={() => navigate('/3d-models')}
                    className="btn bg-purple-600 hover:bg-purple-700 text-white whitespace-nowrap self-start sm:self-auto"
                >
                    <svg
                        className="w-5 h-5 inline-block mr-2"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M14 10l-2 1m0 0l-2-1m2 1v2.5M20 7l-2 1m2-1l-2-1m2 1v2.5M14 4l-2-1-2 1M4 7l2-1M4 7l2 1M4 7v2.5M12 21l-2-1m2 1l2-1m-2 1v-2.5M6 18l-2-1v-2.5M18 18l2-1v-2.5"
                        />
                    </svg>
                    View 3D Models
                </button>
            </div>

            {/* Tabs */}
            <div className="mb-6">
                <div className="flex border-b border-gray-200">
                    <button
                        onClick={() => setActiveTab('specifications')}
                        className={`px-6 py-3 font-medium transition-colors ${activeTab === 'specifications'
                                ? 'border-b-2 border-primary-600 text-primary-600'
                                : 'text-gray-600 hover:text-gray-800'
                            }`}
                    >
                        1. Specifications
                    </button>
                    <button
                        onClick={() => materials.length > 0 && setActiveTab('materials')}
                        className={`px-6 py-3 font-medium transition-colors ${activeTab === 'materials'
                                ? 'border-b-2 border-primary-600 text-primary-600'
                                : materials.length === 0
                                    ? 'text-gray-300 cursor-not-allowed'
                                    : 'text-gray-600 hover:text-gray-800'
                            }`}
                        disabled={materials.length === 0}
                    >
                        2. Materials & Pricing
                    </button>
                    <button
                        onClick={() => materials.length > 0 && setActiveTab('summary')}
                        className={`px-6 py-3 font-medium transition-colors ${activeTab === 'summary'
                                ? 'border-b-2 border-primary-600 text-primary-600'
                                : materials.length === 0
                                    ? 'text-gray-300 cursor-not-allowed'
                                    : 'text-gray-600 hover:text-gray-800'
                            }`}
                        disabled={materials.length === 0}
                    >
                        3. Quotation Summary
                    </button>
                </div>
            </div>

            {/* Specifications Tab */}
            {activeTab === 'specifications' && (
                <div className="card">
                    <h2 className="text-xl font-semibold text-gray-800 mb-6">
                        Transformer Specifications
                    </h2>

                    {/* Transformer Type Selector */}
                    <div className="mb-6 p-4 bg-blue-50 rounded-lg">
                        <label className="form-label text-lg font-semibold text-blue-900">
                            Transformer Type
                        </label>
                        <select
                            value={transformerType}
                            onChange={(e) => setTransformerType(e.target.value)}
                            className="form-input mt-2 text-lg font-medium"
                        >
                            <option value="POWER">Power Transformer</option>
                            <option value="CT">Current Transformer (CT)</option>
                            <option value="PT">Potential Transformer (PT)</option>
                        </select>
                        <p className="text-sm text-gray-600 mt-2">
                            {transformerType === 'POWER' && ' For voltage transformation and power distribution'}
                            {transformerType === 'CT' && ' For current measurement and protection circuits'}
                            {transformerType === 'PT' && ' For voltage measurement and metering'}
                        </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {/* POWER TRANSFORMER FIELDS */}
                        {transformerType === 'POWER' && (
                            <>
                                {/* Rating */}
                                <div>
                                    <label className="form-label">Transformer Rating (kVA) *</label>
                                    <input
                                        type="number"
                                        name="rating"
                                        value={specs.rating}
                                        onChange={handleSpecChange}
                                        className="form-input"
                                        placeholder="e.g., 100"
                                        min="1"
                                        required
                                    />
                                </div>

                                {/* Primary Voltage */}
                                <div>
                                    <label className="form-label">Primary Voltage (V) *</label>
                                    <input
                                        type="number"
                                        name="primaryVoltage"
                                        value={specs.primaryVoltage}
                                        onChange={handleSpecChange}
                                        className="form-input"
                                        placeholder="e.g., 11000"
                                        min="1"
                                        required
                                    />
                                </div>

                                {/* Secondary Voltage */}
                                <div>
                                    <label className="form-label">Secondary Voltage (V) *</label>
                                    <input
                                        type="number"
                                        name="secondaryVoltage"
                                        value={specs.secondaryVoltage}
                                        onChange={handleSpecChange}
                                        className="form-input"
                                        placeholder="e.g., 415"
                                        min="1"
                                        required
                                    />
                                </div>

                                {/* Cooling Type */}
                                <div>
                                    <label className="form-label">Cooling Type</label>
                                    <select
                                        name="coolingType"
                                        value={specs.coolingType}
                                        onChange={handleSpecChange}
                                        className="form-input"
                                    >
                                        <option value="Oil Cooled">Oil Cooled</option>
                                        <option value="Dry">Dry Type</option>
                                        <option value="SF6">SF6 Gas</option>
                                        <option value="Air">Air Cooled</option>
                                    </select>
                                </div>

                                {/* Winding Type */}
                                <div className="md:col-span-2 lg:col-span-3">
                                    <label className="form-label">Winding Type (Optional)</label>
                                    <input
                                        type="text"
                                        name="windingType"
                                        value={specs.windingType}
                                        onChange={handleSpecChange}
                                        className="form-input"
                                        placeholder="e.g., Copper Wound, Aluminum Wound"
                                    />
                                </div>
                            </>
                        )}

                        {/* CT FIELDS */}
                        {transformerType === 'CT' && (
                            <>
                                <div>
                                    <label className="form-label">Voltage Class (kV) *</label>
                                    <input
                                        type="number"
                                        name="voltageClass"
                                        value={specs.voltageClass}
                                        onChange={handleSpecChange}
                                        className="form-input"
                                        placeholder="e.g., 33"
                                        step="0.1"
                                        required
                                    />
                                </div>

                                <div>
                                    <label className="form-label">Cooling Type</label>
                                    <select
                                        name="coolingType"
                                        value={specs.coolingType}
                                        onChange={handleSpecChange}
                                        className="form-input"
                                    >
                                        <option value="Oil Cooled">Oil Cooled</option>
                                        <option value="Dry">Dry Type</option>
                                        <option value="SF6">SF6 Gas</option>
                                        <option value="Air">Air Cooled</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="form-label">Installation</label>
                                    <select
                                        name="installation"
                                        value={specs.installation}
                                        onChange={handleSpecChange}
                                        className="form-input"
                                    >
                                        <option value="Indoor">Indoor</option>
                                        <option value="Outdoor">Outdoor</option>
                                    </select>
                                </div>

                                {/* CT Ratios */}
                                <div className="md:col-span-2 lg:col-span-3">
                                    <label className="form-label">CT Ratios *</label>
                                    {ctRatios.map((ratio, index) => (
                                        <div key={index} className="flex gap-2 mb-2">
                                            <input
                                                type="number"
                                                value={ratio.primaryCurrent}
                                                onChange={(e) => {
                                                    const newRatios = [...ctRatios];
                                                    newRatios[index].primaryCurrent = e.target.value;
                                                    setCtRatios(newRatios);
                                                }}
                                                className="form-input flex-1"
                                                placeholder="Primary (A)"
                                                required
                                            />
                                            <span className="self-center">→</span>
                                            <input
                                                type="number"
                                                value={ratio.secondaryCurrent}
                                                onChange={(e) => {
                                                    const newRatios = [...ctRatios];
                                                    newRatios[index].secondaryCurrent = e.target.value;
                                                    setCtRatios(newRatios);
                                                }}
                                                className="form-input flex-1"
                                                placeholder="Secondary (A)"
                                                required
                                            />
                                            {ctRatios.length > 1 && (
                                                <button
                                                    type="button"
                                                    onClick={() => setCtRatios(ctRatios.filter((_, i) => i !== index))}
                                                    className="btn btn-danger px-3"
                                                >
                                                    ×
                                                </button>
                                            )}
                                        </div>
                                    ))}
                                    <button
                                        type="button"
                                        onClick={() => setCtRatios([...ctRatios, { primaryCurrent: 0, secondaryCurrent: 5 }])}
                                        className="btn btn-secondary mt-2"
                                    >
                                        + Add Ratio
                                    </button>
                                </div>

                                {/* Burden */}
                                <div>
                                    <label className="form-label">Metering Burden (VA) *</label>
                                    <input
                                        type="number"
                                        value={ctBurden.metering}
                                        onChange={(e) => setCtBurden({ ...ctBurden, metering: e.target.value })}
                                        className="form-input"
                                        required
                                    />
                                </div>

                                <div>
                                    <label className="form-label">Protection Burden (VA) *</label>
                                    <input
                                        type="number"
                                        value={ctBurden.protection}
                                        onChange={(e) => setCtBurden({ ...ctBurden, protection: e.target.value })}
                                        className="form-input"
                                        required
                                    />
                                </div>

                                {/* Accuracy Class */}
                                <div>
                                    <label className="form-label">Metering Accuracy *</label>
                                    <select
                                        value={ctAccuracyClass.metering}
                                        onChange={(e) => setCtAccuracyClass({ ...ctAccuracyClass, metering: e.target.value })}
                                        className="form-input"
                                        required
                                    >
                                        <option value="0.1">0.1</option>
                                        <option value="0.2">0.2</option>
                                        <option value="0.5">0.5</option>
                                        <option value="1.0">1.0</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="form-label">Protection Accuracy *</label>
                                    <select
                                        value={ctAccuracyClass.protection}
                                        onChange={(e) => setCtAccuracyClass({ ...ctAccuracyClass, protection: e.target.value })}
                                        className="form-input"
                                        required
                                    >
                                        <option value="5P10">5P10</option>
                                        <option value="5P20">5P20</option>
                                        <option value="10P10">10P10</option>
                                        <option value="10P20">10P20</option>
                                    </select>
                                </div>
                            </>
                        )}

                        {/* PT FIELDS */}
                        {transformerType === 'PT' && (
                            <>
                                <div>
                                    <label className="form-label">Primary Voltage (V) *</label>
                                    <input
                                        type="number"
                                        name="primaryVoltage"
                                        value={specs.primaryVoltage}
                                        onChange={handleSpecChange}
                                        className="form-input"
                                        placeholder="e.g., 11000"
                                        required
                                    />
                                </div>

                                <div>
                                    <label className="form-label">Secondary Voltage (V) *</label>
                                    <input
                                        type="number"
                                        name="secondaryVoltage"
                                        value={specs.secondaryVoltage}
                                        onChange={handleSpecChange}
                                        className="form-input"
                                        placeholder="e.g., 110"
                                        required
                                    />
                                </div>

                                <div>
                                    <label className="form-label">Burden (VA) *</label>
                                    <input
                                        type="number"
                                        name="burden_va"
                                        value={specs.burden_va}
                                        onChange={handleSpecChange}
                                        className="form-input"
                                        placeholder="e.g., 10"
                                        required
                                    />
                                </div>

                                <div>
                                    <label className="form-label">Accuracy Class *</label>
                                    <select
                                        name="accuracyClass_pt"
                                        value={specs.accuracyClass_pt}
                                        onChange={handleSpecChange}
                                        className="form-input"
                                        required
                                    >
                                        <option value="0.1">0.1</option>
                                        <option value="0.2">0.2</option>
                                        <option value="0.5">0.5</option>
                                        <option value="1.0">1.0</option>
                                        <option value="3.0">3.0</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="form-label">Cooling Type</label>
                                    <select
                                        name="coolingType"
                                        value={specs.coolingType}
                                        onChange={handleSpecChange}
                                        className="form-input"
                                    >
                                        <option value="Oil Cooled">Oil Cooled</option>
                                        <option value="Dry">Dry Type</option>
                                        <option value="SF6">SF6 Gas</option>
                                        <option value="Air">Air Cooled</option>
                                    </select>
                                </div>
                            </>
                        )}

                        {/* COMMON FIELDS FOR ALL TYPES */}
                    </div>

                    {/* Calculate Button */}
                    <div className="mt-8">
                        <button
                            onClick={calculateMaterials}
                            disabled={calculating}
                            className="btn btn-primary py-3 px-8"
                        >
                            {calculating ? (
                                <span className="flex items-center">
                                    <span className="spinner mr-2"></span>
                                    Calculating...
                                </span>
                            ) : (
                                'Calculate Materials'
                            )}
                        </button>
                    </div>
                </div>
            )}

            {/* Materials Tab */}
            {activeTab === 'materials' && (
                <div>
                    {/* Summary Card */}
                    <div className="card mb-6">
                        <div className="flex flex-wrap gap-4 text-sm">
                            <div className="bg-gray-50 px-4 py-2 rounded">
                                <span className="text-gray-600">Rating:</span>
                                <span className="font-semibold ml-2">{specs.rating} kVA</span>
                            </div>
                            <div className="bg-gray-50 px-4 py-2 rounded">
                                <span className="text-gray-600">Voltage:</span>
                                <span className="font-semibold ml-2">{specs.primaryVoltage}/{specs.secondaryVoltage} V</span>
                            </div>
                            <div className="bg-gray-50 px-4 py-2 rounded">
                                <span className="text-gray-600">Phase:</span>
                                <span className="font-semibold ml-2">{specs.phase === '1' ? 'Single' : 'Three'} Phase</span>
                            </div>
                            <div className="bg-gray-50 px-4 py-2 rounded">
                                <span className="text-gray-600">Core:</span>
                                <span className="font-semibold ml-2">{specs.coreType}</span>
                            </div>
                            <div className="bg-gray-50 px-4 py-2 rounded">
                                <span className="text-gray-600">Materials:</span>
                                <span className="font-semibold ml-2">{materials.length}</span>
                            </div>
                        </div>
                    </div>

                    {/* Material Categories */}
                    {Object.entries(groupedMaterials).map(([category, categoryMaterials]) => (
                        <div key={category} className="card mb-6">
                            <h3 className="text-lg font-semibold text-gray-800 mb-4 pb-2 border-b">
                                {category}
                                <span className="text-sm font-normal text-gray-500 ml-2">
                                    ({categoryMaterials.length} items)
                                </span>
                            </h3>

                            <div className="table-container">
                                <table className="table">
                                    <thead>
                                        <tr>
                                            <th>Material Name</th>
                                            <th className="text-right">Quantity</th>
                                            <th>Unit</th>
                                            <th className="text-right">Unit Price (₹)</th>
                                            <th className="text-right">Total (₹)</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {categoryMaterials.map((material) => (
                                            <tr key={material.id}>
                                                <td className="font-medium">{material.material_name}</td>
                                                <td className="text-right font-mono">
                                                    {material.quantity.toFixed(4)}
                                                </td>
                                                <td>{material.unit}</td>
                                                <td className="text-right">
                                                    <input
                                                        type="number"
                                                        value={material.unit_price}
                                                        onChange={(e) => handlePriceChange(material.id, e.target.value)}
                                                        className="form-input w-28 text-right"
                                                        min="0"
                                                        step="0.01"
                                                    />
                                                </td>
                                                <td className="text-right font-mono font-medium">
                                                    ₹{(material.quantity * material.unit_price).toFixed(2)}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    ))}

                    {/* Navigation Buttons */}
                    <div className="flex justify-between">
                        <button
                            onClick={() => setActiveTab('specifications')}
                            className="btn btn-secondary"
                        >
                            ← Back to Specifications
                        </button>
                        <button
                            onClick={() => setActiveTab('summary')}
                            className="btn btn-primary"
                        >
                            Continue to Summary →
                        </button>
                    </div>
                </div>
            )}

            {/* Summary Tab */}
            {activeTab === 'summary' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    {/* Additional Charges */}
                    <div className="card">
                        <h2 className="text-xl font-semibold text-gray-800 mb-6">
                            Additional Charges
                        </h2>

                        <div className="space-y-4">
                            <div>
                                <label className="form-label">Electricity Charges (₹)</label>
                                <input
                                    type="number"
                                    name="electricityCharges"
                                    value={additionalCharges.electricityCharges}
                                    onChange={handleChargeChange}
                                    className="form-input"
                                    min="0"
                                    step="0.01"
                                />
                            </div>

                            <div>
                                <label className="form-label">Paint Charges (₹)</label>
                                <input
                                    type="number"
                                    name="paintCharges"
                                    value={additionalCharges.paintCharges}
                                    onChange={handleChargeChange}
                                    className="form-input"
                                    min="0"
                                    step="0.01"
                                />
                            </div>

                            <div>
                                <label className="form-label">Labour Charges (₹)</label>
                                <input
                                    type="number"
                                    name="labourCharges"
                                    value={additionalCharges.labourCharges}
                                    onChange={handleChargeChange}
                                    className="form-input"
                                    min="0"
                                    step="0.01"
                                />
                            </div>

                            <div>
                                <label className="form-label">Overheads (₹)</label>
                                <input
                                    type="number"
                                    name="overheads"
                                    value={additionalCharges.overheads}
                                    onChange={handleChargeChange}
                                    className="form-input"
                                    min="0"
                                    step="0.01"
                                />
                            </div>

                            <div>
                                <label className="form-label">Margin (%)</label>
                                <input
                                    type="number"
                                    name="marginPercent"
                                    value={additionalCharges.marginPercent}
                                    onChange={handleChargeChange}
                                    className="form-input"
                                    min="0"
                                    max="100"
                                    step="0.1"
                                />
                            </div>
                        </div>

                        {/* Customer Info */}
                        <h3 className="text-lg font-semibold text-gray-800 mt-8 mb-4 pb-2 border-b">
                            Customer Information
                        </h3>

                        <div className="space-y-4">
                            <div>
                                <label className="form-label">Customer Name</label>
                                <input
                                    type="text"
                                    name="customerName"
                                    value={customerInfo.customerName}
                                    onChange={handleCustomerChange}
                                    className="form-input"
                                    placeholder="Optional"
                                />
                            </div>

                            <div>
                                <label className="form-label">Customer Email</label>
                                <input
                                    type="email"
                                    name="customerEmail"
                                    value={customerInfo.customerEmail}
                                    onChange={handleCustomerChange}
                                    className="form-input"
                                    placeholder="Optional"
                                />
                            </div>

                            <div>
                                <label className="form-label">Notes</label>
                                <textarea
                                    name="notes"
                                    value={customerInfo.notes}
                                    onChange={handleCustomerChange}
                                    className="form-input"
                                    rows="3"
                                    placeholder="Additional notes..."
                                />
                            </div>
                        </div>
                    </div>

                    {/* Quotation Summary */}
                    <div className="card">
                        <h2 className="text-xl font-semibold text-gray-800 mb-6">
                            Quotation Summary
                        </h2>

                        {/* Transformer Details */}
                        <div className="bg-gray-50 rounded-lg p-4 mb-6">
                            <h3 className="font-semibold text-gray-700 mb-2">Transformer Details</h3>
                            <div className="grid grid-cols-2 gap-2 text-sm">
                                <div><span className="text-gray-600">Rating:</span> <span className="font-medium">{specs.rating} kVA</span></div>
                                <div><span className="text-gray-600">Primary:</span> <span className="font-medium">{specs.primaryVoltage} V</span></div>
                                <div><span className="text-gray-600">Secondary:</span> <span className="font-medium">{specs.secondaryVoltage} V</span></div>
                                <div><span className="text-gray-600">Phase:</span> <span className="font-medium">{specs.phase === '1' ? 'Single' : 'Three'} Phase</span></div>
                                <div><span className="text-gray-600">Core:</span> <span className="font-medium">{specs.coreType}</span></div>
                                <div><span className="text-gray-600">Materials:</span> <span className="font-medium">{materials.length} items</span></div>
                            </div>
                        </div>

                        {/* Cost Breakdown */}
                        <div className="space-y-3 mb-6">
                            <div className="flex justify-between py-2 border-b">
                                <span className="text-gray-600">Raw Materials Subtotal</span>
                                <span className="font-medium">₹{totals.materialSubtotal.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between py-2 border-b">
                                <span className="text-gray-600">Electricity Charges</span>
                                <span className="font-medium">₹{additionalCharges.electricityCharges.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between py-2 border-b">
                                <span className="text-gray-600">Paint Charges</span>
                                <span className="font-medium">₹{additionalCharges.paintCharges.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between py-2 border-b">
                                <span className="text-gray-600">Labour Charges</span>
                                <span className="font-medium">₹{additionalCharges.labourCharges.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between py-2 border-b">
                                <span className="text-gray-600">Overheads</span>
                                <span className="font-medium">₹{additionalCharges.overheads.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between py-2 border-b">
                                <span className="text-gray-600">Subtotal (before margin)</span>
                                <span className="font-medium">₹{totals.subtotalBeforeMargin.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between py-2 border-b">
                                <span className="text-gray-600">Margin ({additionalCharges.marginPercent}%)</span>
                                <span className="font-medium">₹{totals.marginAmount.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between py-4 text-lg font-bold bg-primary-50 px-4 rounded-lg">
                                <span className="text-primary-800">Final Quotation Total</span>
                                <span className="text-primary-800">₹{totals.totalAmount.toFixed(2)}</span>
                            </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="space-y-3">
                            {/* Download Info */}
                            {materials.length > 0 && (
                                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm">
                                    <div className="flex items-start gap-2">
                                        <span className="text-blue-600 text-lg">ℹ️</span>
                                        <div>
                                            <p className="font-semibold text-blue-800 mb-1">Download Detailed Quotation</p>
                                            <p className="text-blue-700">
                                                Download a complete quotation with all raw materials, quantities, unit prices,
                                                and cost breakdown organized by category.
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Download Options */}
                            <div className="flex gap-3">
                                <button
                                    onClick={downloadDetailedPDF}
                                    disabled={materials.length === 0}
                                    className="btn btn-secondary flex-1"
                                    title="Download detailed quotation with all materials and prices"
                                >
                                    Download PDF
                                </button>
                                <button
                                    onClick={downloadDetailedCSV}
                                    disabled={materials.length === 0}
                                    className="btn btn-secondary flex-1"
                                    title="Download detailed quotation as CSV"
                                >
                                    Download CSV
                                </button>
                            </div>

                            <button
                                onClick={() => setActiveTab('materials')}
                                className="btn btn-secondary w-full"
                            >
                                ← Back to Materials
                            </button>
                            <button
                                onClick={saveQuotation}
                                disabled={loading}
                                className="btn btn-success w-full py-3"
                            >
                                {loading ? (
                                    <span className="flex items-center justify-center">
                                        <span className="spinner mr-2"></span>
                                        Saving...
                                    </span>
                                ) : (
                                    ' Save Quotation'
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Quotation;