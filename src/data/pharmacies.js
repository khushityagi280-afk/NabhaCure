// Demo pharmacy data — NOT real stock or locations. For frontend demo only.
export const pharmacies = [
  {
    id: "ph1",
    name: "Nabha Medical Store",
    address: "Main Market, Nabha",
    city: "Nabha",
    pin: "147201",
    hours: "8:00 AM – 9:00 PM",
    phone: "+91 98765 43210",
    stockStatus: "Open (sample)",
    medicineIds: ["m1", "m2", "m3", "m4", "m5", "m7"],
    distance: null,
  },
  {
    id: "ph2",
    name: "City Care Pharmacy",
    address: "Railway Road, Patiala",
    city: "Patiala",
    pin: "147001",
    hours: "24 hours (sample)",
    phone: "+91 98765 43211",
    stockStatus: "Open (sample)",
    medicineIds: ["m1", "m3", "m5", "m6", "m8"],
    distance: null,
  },
  {
    id: "ph3",
    name: "Punjab Medicines",
    address: "Civil Lines, Ludhiana",
    city: "Ludhiana",
    pin: "141001",
    hours: "9:00 AM – 10:00 PM",
    phone: "+91 98765 43212",
    stockStatus: "Open (sample)",
    medicineIds: ["m2", "m4", "m6", "m7"],
    distance: null,
  },
  {
    id: "ph4",
    name: "Apollo Pharmacy",
    address: "GT Road, Nabha",
    city: "Nabha",
    pin: "147201",
    hours: "8:00 AM – 11:00 PM",
    phone: "+91 98765 43213",
    stockStatus: "Open (sample)",
    medicineIds: ["m1", "m2", "m5", "m8"],
    distance: null,
  },
];

export function getPharmacies({ pin }) {
  let list = [...pharmacies];
  if (pin) {
    list = list.map((p) => ({
      ...p,
      distance: p.pin === pin ? 1 : Math.abs(hash(p.pin) - hash(pin)) % 40 + 1,
    }));
  }
  return list;
}

// Stores that carry a given medicine, with distance relative to the user's PIN.
export function getPharmaciesWithMedicine(medicineId, { pin } = {}) {
  return getPharmacies({ pin }).filter((p) => (p.medicineIds || []).includes(medicineId));
}

function hash(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h << 5) - h + str.charCodeAt(i);
  return Math.abs(h);
}
