// Demo doctor data — NOT real availability. For frontend demo only.
export const specializations = [
  "General Medicine",
  "Cardiology",
  "Pediatrics",
  "Gynecology",
  "Dermatology",
  "Orthopedics",
  "ENT",
  "Ophthalmology",
];

export const doctors = [
  {
    id: "d1",
    name: "Dr. Ramesh Kumar",
    specialization: "General Medicine",
    clinic: "Nabha Care Clinic",
    city: "Nabha",
    pin: "147201",
    experience: 12,
    languages: ["Hindi", "English", "Punjabi"],
    consultTypes: ["in-clinic", "video", "audio"],
    fee: 400,
    rating: 4.6,
    distance: null, // computed only when location provided
    about: "Experienced general physician treating common illnesses, fever, infections and preventive care.",
    education: "MBBS, MD (General Medicine)",
  },
  {
    id: "d2",
    name: "Dr. Simran Kaur",
    specialization: "Gynecology",
    clinic: "Kaur Women's Hospital",
    city: "Patiala",
    pin: "147001",
    experience: 9,
    languages: ["Punjabi", "Hindi", "English"],
    consultTypes: ["in-clinic", "video"],
    fee: 600,
    rating: 4.8,
    distance: null,
    about: "Specialist in women's health, pregnancy care and routine gynecological check-ups.",
    education: "MBBS, MS (Obstetrics & Gynaecology)",
  },
  {
    id: "d3",
    name: "Dr. Anil Sharma",
    specialization: "Cardiology",
    clinic: "Heart Care Centre",
    city: "Ludhiana",
    pin: "141001",
    experience: 18,
    languages: ["Hindi", "English"],
    consultTypes: ["in-clinic", "video"],
    fee: 800,
    rating: 4.9,
    distance: null,
    about: "Senior cardiologist with expertise in hypertension, heart disease and preventive cardiology.",
    education: "MBBS, MD, DM (Cardiology)",
  },
  {
    id: "d4",
    name: "Dr. Priya Verma",
    specialization: "Pediatrics",
    clinic: "Little Stars Clinic",
    city: "Nabha",
    pin: "147201",
    experience: 7,
    languages: ["Hindi", "English", "Punjabi"],
    consultTypes: ["in-clinic", "video", "audio"],
    fee: 500,
    rating: 4.7,
    distance: null,
    about: "Child health specialist for newborns, vaccinations and common childhood illnesses.",
    education: "MBBS, MD (Pediatrics)",
  },
  {
    id: "d5",
    name: "Dr. Harpreet Singh",
    specialization: "Orthopedics",
    clinic: "Bone & Joint Care",
    city: "Nabha",
    pin: "147201",
    experience: 15,
    languages: ["Punjabi", "Hindi", "English"],
    consultTypes: ["in-clinic", "video"],
    fee: 550,
    rating: 4.5,
    distance: null,
    about: "Orthopedic surgeon for joint pain, fractures and sports injuries.",
    education: "MBBS, MS (Orthopedics)",
  },
  {
    id: "d6",
    name: "Dr. Meena Iyer",
    specialization: "Dermatology",
    clinic: "Skin Care Centre",
    city: "Patiala",
    pin: "147001",
    experience: 10,
    languages: ["Hindi", "English"],
    consultTypes: ["in-clinic", "video"],
    fee: 450,
    rating: 4.6,
    distance: null,
    about: "Skin, hair and allergy specialist.",
    education: "MBBS, MD (Dermatology)",
  },
];

export function getDoctorById(id) {
  return doctors.find((d) => d.id === id);
}

// Generate approx distance only when a location/PIN is supplied (demo, not real)
export function getDoctorsWithFilter({ query, specialization, pin }) {
  let list = [...doctors];
  if (specialization && specialization !== "All") {
    list = list.filter((d) => d.specialization === specialization);
  }
  if (query) {
    const q = query.toLowerCase();
    list = list.filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        d.specialization.toLowerCase().includes(q) ||
        d.clinic.toLowerCase().includes(q)
    );
  }
  // If a PIN is provided, assign a deterministic "approx" demo distance
  if (pin) {
    list = list.map((d) => ({ ...d, distance: Math.abs(hash(d.pin) - hash(pin)) % 40 + 1 }));
  }
  return list;
}

function hash(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h << 5) - h + str.charCodeAt(i);
  return Math.abs(h);
}
