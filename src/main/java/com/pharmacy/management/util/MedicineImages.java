package com.pharmacy.management.util;

public final class MedicineImages {

    public static final String GENERIC = "/images/medicines/generic-medicine.png";

    private MedicineImages() {
    }

    public static String resolve(String name, String category, String requested) {
        if (requested != null && !requested.isBlank()) {
            return requested.trim();
        }
        String haystack = ((name == null ? "" : name) + " " + (category == null ? "" : category)).toLowerCase();
        if (containsAny(haystack, "panadol")) {
            return "/images/products/panadol.jpg";
        }
        if (containsAny(haystack, "thermometer")) {
            return "/images/products/thermometer.jpg";
        }
        if (containsAny(haystack, "inhaler", "salbutamol")) {
            return "/images/products/inhaler.jpg";
        }
        if (containsAny(haystack, "metformin")) {
            return "/images/products/metformin.jpg";
        }
        if (containsAny(haystack, "atorvastatin")) {
            return "/images/products/atorvastatin.jpg";
        }
        if (containsAny(haystack, "povidone", "betadine", "iodine")) {
            return "/images/products/betadine.jpg";
        }
        if (containsAny(haystack, "cerave", "moisturiz")) {
            return "/images/products/cerave.jpg";
        }
        if (containsAny(haystack, "omega", "fish oil")) {
            return "/images/products/omega3.jpg";
        }
        if (containsAny(haystack, "zyrtec")) {
            return "/images/products/zyrtec.jpg";
        }
        if (containsAny(haystack, "amox", "antibiotic")) {
            return "/images/products/amoxicillin.jpg";
        }
        if (containsAny(haystack, "paracetamol", "acetaminophen")) {
            return "/images/medicines/paracetamol-tablets.png";
        }
        if (containsAny(haystack, "ibuprofen", "aspirin", "diclofenac", "pain relief")) {
            return "/images/medicines/ibuprofen-tablets.png";
        }
        if (containsAny(haystack, "syrup", "cough", "expectorant", "cold relief", "cold & flu", "flu")) {
            return "/images/medicines/cough-syrup.png";
        }
        if (containsAny(haystack, "multivitamin")) {
            return "/images/products/multivitamin.jpg";
        }
        if (containsAny(haystack, "vitamin c", "effervescent")) {
            return "/images/products/vitaminc.jpg";
        }
        if (containsAny(haystack, "vitamin", "softgel", "supplement")) {
            return "/images/medicines/vitamin-capsules.png";
        }
        if (containsAny(haystack, "cream", "ointment", "antiseptic", "topical", "skin")) {
            return "/images/medicines/antiseptic-cream.png";
        }
        if (containsAny(haystack, "allerg", "cetirizine", "loratadine", "antihist", "fexofenadine")) {
            return "/images/medicines/allergy-tablets.png";
        }
        // Default — generic medicine image
        return GENERIC;
    }

    private static boolean containsAny(String haystack, String... tokens) {
        for (String token : tokens) {
            if (haystack.contains(token)) {
                return true;
            }
        }
        return false;
    }
}

