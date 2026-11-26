// Demo medicine data — stock and prices are NOT real. For frontend demo only.
export const medicineCategories = [
  "Fever & Pain",
  "Cold & Cough",
  "Antibiotics",
  "Vitamins",
  "Diabetes",
  "Blood Pressure",
  "Skin Care",
  "Digestive",
];

export const medicines = [
  {
    id: "m1",
    name: "Paracetamol 500mg",
    category: "Fever & Pain",
    usage: "For fever and mild pain relief",
    dosage: "1-2 tablets as needed, max 4g/day",
    sideEffects: "Nausea, rash (rare)",
    price: "₹25 (sample)",
    inStock: true,
  },
  {
    id: "m2",
    name: "Amoxicillin 250mg",
    category: "Antibiotics",
    usage: "Bacterial infections",
    dosage: "As prescribed by doctor",
    sideEffects: "Diarrhea, nausea",
    price: "₹120 (sample)",
    inStock: true,
  },
  {
    id: "m3",
    name: "Cough Syrup",
    category: "Cold & Cough",
    usage: "Dry cough relief",
    dosage: "1 teaspoon 3 times a day",
    sideEffects: "Drowsiness",
    price: "₹80 (sample)",
    inStock: true,
  },
  {
    id: "m4",
    name: "Metformin 500mg",
    category: "Diabetes",
    usage: "Type 2 diabetes",
    dosage: "As prescribed",
    sideEffects: "Stomach upset",
    price: "₹45 (sample)",
    inStock: false,
  },
  {
    id: "m5",
    name: "Amlodipine 5mg",
    category: "Blood Pressure",
    usage: "High blood pressure",
    dosage: "Once daily",
    sideEffects: "Swelling, dizziness",
    price: "₹60 (sample)",
    inStock: true,
  },
  {
    id: "m6",
    name: "Multivitamin Tablets",
    category: "Vitamins",
    usage: "General nutrition supplement",
    dosage: "1 tablet daily",
    sideEffects: "None common",
    price: "₹150 (sample)",
    inStock: true,
  },
  {
    id: "m7",
    name: "Antacid Gel",
    category: "Digestive",
    usage: "Acidity and gas",
    dosage: "10ml after meals",
    sideEffects: "Constipation",
    price: "₹55 (sample)",
    inStock: true,
  },
  {
    id: "m8",
    name: "Antiseptic Cream",
    category: "Skin Care",
    usage: "Minor cuts and burns",
    dosage: "Apply on affected area",
    sideEffects: "Mild irritation",
    price: "₹40 (sample)",
    inStock: true,
  },
];

export function searchMedicines({ query, category }) {
  let list = [...medicines];
  if (category && category !== "All") {
    list = list.filter((m) => m.category === category);
  }
  if (query) {
    const q = query.toLowerCase();
    list = list.filter((m) => m.name.toLowerCase().includes(q) || m.category.toLowerCase().includes(q));
  }
  return list;
}

export function getMedicineById(id) {
  return medicines.find((m) => m.id === id);
}

// Parses "₹25 (sample)" -> 25
export function parsePrice(value) {
  const n = Number(String(value).replace(/[^\d.]/g, ""));
  return Number.isNaN(n) ? 0 : n;
}

// Default pharmacist inventory, seeded from the medicine catalogue.
// Only stock/price live here; usage/dosage come from the catalogue.
export function seedInventory() {
  return medicines.map((m) => ({
    id: m.id,
    name: m.name,
    qty: m.inStock ? 30 : 0,
    price: parsePrice(m.price),
  }));
}
