const KNOWN_EXISTING_IMAGES = new Set([
  '/images/products/amoxicillin.jpg',
  '/images/products/atorvastatin.jpg',
  '/images/products/betadine.jpg',
  '/images/products/cerave.jpg',
  '/images/products/inhaler.jpg',
  '/images/products/metformin.jpg',
  '/images/products/multivitamin.jpg',
  '/images/products/omega3.jpg',
  '/images/products/panadol.jpg',
  '/images/products/thermometer.jpg',
  '/images/products/vitaminc.jpg',
  '/images/products/zyrtec.jpg',
  '/images/medicines/allergy-tablets.png',
  '/images/medicines/amoxicillin-capsules.png',
  '/images/medicines/antiseptic-cream.png',
  '/images/medicines/cough-syrup.png',
  '/images/medicines/generic-medicine.png',
  '/images/medicines/ibuprofen-tablets.png',
  '/images/medicines/paracetamol-tablets.png',
  '/images/medicines/vitamin-capsules.png',
]);

export function resolveMedicineImage(med) {
  const rawUrl = med?.imageUrl || med?.image || '';
  if (rawUrl && (KNOWN_EXISTING_IMAGES.has(rawUrl) || rawUrl.startsWith('http'))) {
    return rawUrl;
  }
  const key = `${med?.name || ''} ${med?.genericName || ''} ${med?.category?.name || med?.categoryName || ''}`.toLowerCase();

  if (key.includes('amoxicillin') || key.includes('antibiotic') || key.includes('azithromycin') || key.includes('ciprofloxacin')) {
    return '/images/products/amoxicillin.jpg';
  }
  if (key.includes('panadol') || key.includes('paracetamol') || key.includes('acetaminophen')) {
    return '/images/products/panadol.jpg';
  }
  if (key.includes('ibuprofen') || key.includes('aspirin') || key.includes('naproxen') || key.includes('pain')) {
    return '/images/medicines/ibuprofen-tablets.png';
  }
  if (key.includes('vitamin c') || key.includes('ascorbic')) {
    return '/images/products/vitaminc.jpg';
  }
  if (key.includes('vitamin') || key.includes('multivitamin') || key.includes('zinc') || key.includes('calcium')) {
    return '/images/products/multivitamin.jpg';
  }
  if (key.includes('omega') || key.includes('fish oil') || key.includes('supplement')) {
    return '/images/products/omega3.jpg';
  }
  if (key.includes('inhaler') || key.includes('salbutamol') || key.includes('respiratory') || key.includes('ventolin')) {
    return '/images/products/inhaler.jpg';
  }
  if (key.includes('cough') || key.includes('cold') || key.includes('syrup') || key.includes('flu')) {
    return '/images/medicines/cough-syrup.png';
  }
  if (key.includes('cetirizine') || key.includes('loratadine') || key.includes('zyrtec') || key.includes('allergy')) {
    return '/images/products/zyrtec.jpg';
  }
  if (key.includes('metformin') || key.includes('diabetes') || key.includes('glucose') || key.includes('insulin')) {
    return '/images/products/metformin.jpg';
  }
  if (key.includes('atorvastatin') || key.includes('cardio') || key.includes('amlodipine') || key.includes('losartan')) {
    return '/images/products/atorvastatin.jpg';
  }
  if (key.includes('betadine') || key.includes('iodine') || key.includes('antiseptic') || key.includes('bandage') || key.includes('first aid')) {
    return '/images/products/betadine.jpg';
  }
  if (key.includes('cream') || key.includes('lotion') || key.includes('cerave') || key.includes('skin')) {
    return '/images/products/cerave.jpg';
  }
  if (key.includes('thermometer') || key.includes('monitor') || key.includes('oximeter') || key.includes('device')) {
    return '/images/products/thermometer.jpg';
  }
  return '/images/medicines/generic-medicine.png';
}

export function normalizeMedicine(med) {
  const categoryName = med?.category?.name || med?.categoryName || 'General Pharmacy';
  const categoryId = med?.category?.id != null ? String(med.category.id) : (med?.categoryId ? String(med.categoryId) : 'general');
  const stock = Number(med?.stockQuantity ?? med?.stock ?? 0);
  const price = Number(med?.unitPrice ?? med?.price ?? 0);
  const requiresPrescription = Boolean(med?.prescriptionRequired ?? med?.requiresPrescription);

  return {
    id: med.id,
    name: med.name || 'Unnamed Medicine',
    genericName: med.genericName || categoryName,
    categoryId,
    categoryName,
    category: categoryId,
    description:
      med.description ||
      `${med.name} (${med.genericName || categoryName}) dispensed under strict Northstar Pharmacy quality standards.`,
    sku: med.sku || `NS-${med.id}`,
    stock,
    stockQuantity: stock,
    minimumStock: Number(med?.minimumStock ?? 10),
    price,
    unitPrice: price,
    image: resolveMedicineImage(med),
    expiryDate: med.expiryDate || null,
    requiresPrescription,
    prescriptionRequired: requiresPrescription,
    dosageForm: med.dosageForm || (requiresPrescription ? 'Prescription Formulation' : 'Standard Pack'),
    packSize: med.packSize || 'Dispensed Unit',
    dosageInstructions:
      med.dosageInstructions ||
      (requiresPrescription
        ? 'Use strictly as directed on your physician prescription and pharmacist label.'
        : 'Follow package leaflet directions or consult our licensed pharmacist.'),
    activeIngredients: med.activeIngredients || med.genericName || med.name,
    warnings:
      med.warnings ||
      (requiresPrescription
        ? 'Valid medical prescription required prior to dispensing. Keep out of reach of children.'
        : 'Store in a cool, dry place below 25°C. Consult a pharmacist if symptoms persist.'),
    manufacturer: med.manufacturer || 'NMRA Registered Supplier',
  };
}

export function formatLkr(amount) {
  const num = Number(amount || 0);
  return `Rs. ${num.toLocaleString('en-LK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}
