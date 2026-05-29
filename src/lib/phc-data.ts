export type PHC = {
  id: string;
  name: string;
  district: string;
  lat: number;
  lng: number;
  phone: string;
  whatsapp: string;
};

const raw: Omit<PHC, "id" | "whatsapp">[] = [
  { name: "PHC Anekal", district: "Bengaluru Urban", lat: 12.7117, lng: 77.6960, phone: "08110271234" },
  { name: "PHC Hoskote", district: "Bengaluru Rural", lat: 13.0707, lng: 77.7980, phone: "08027931029" },
  { name: "PHC Devanahalli", district: "Bengaluru Rural", lat: 13.2519, lng: 77.7115, phone: "08027682245" },
  { name: "PHC Magadi", district: "Ramanagara", lat: 12.9572, lng: 77.2271, phone: "08027745112" },
  { name: "PHC Channapatna", district: "Ramanagara", lat: 12.6515, lng: 77.2068, phone: "08027214567" },
  { name: "PHC Mandya Rural", district: "Mandya", lat: 12.5218, lng: 76.8951, phone: "08232220456" },
  { name: "PHC Srirangapatna", district: "Mandya", lat: 12.4244, lng: 76.6953, phone: "08236252134" },
  { name: "PHC Hunsur", district: "Mysuru", lat: 12.3045, lng: 76.2932, phone: "08222252300" },
  { name: "PHC Periyapatna", district: "Mysuru", lat: 12.3367, lng: 76.0978, phone: "08223274112" },
  { name: "PHC Madikeri", district: "Kodagu", lat: 12.4244, lng: 75.7382, phone: "08272228005" },
  { name: "PHC Virajpet", district: "Kodagu", lat: 12.1953, lng: 75.8081, phone: "08274257345" },
  { name: "PHC Sakleshpur", district: "Hassan", lat: 12.9447, lng: 75.7838, phone: "08173244567" },
  { name: "PHC Belur", district: "Hassan", lat: 13.1622, lng: 75.8651, phone: "08177222145" },
  { name: "PHC Chikmagalur", district: "Chikkamagaluru", lat: 13.3161, lng: 75.7720, phone: "08262234567" },
  { name: "PHC Sringeri", district: "Chikkamagaluru", lat: 13.4198, lng: 75.2570, phone: "08265250112" },
  { name: "PHC Udupi", district: "Udupi", lat: 13.3409, lng: 74.7421, phone: "08202520301" },
  { name: "PHC Kundapura", district: "Udupi", lat: 13.6276, lng: 74.6906, phone: "08254230145" },
  { name: "PHC Mangaluru Rural", district: "Dakshina Kannada", lat: 12.9141, lng: 74.8560, phone: "08242423300" },
  { name: "PHC Puttur", district: "Dakshina Kannada", lat: 12.7592, lng: 75.2002, phone: "08251230345" },
  { name: "PHC Sirsi", district: "Uttara Kannada", lat: 14.6195, lng: 74.8354, phone: "08384226056" },
  { name: "PHC Karwar", district: "Uttara Kannada", lat: 14.8136, lng: 74.1297, phone: "08382226045" },
  { name: "PHC Hubballi Rural", district: "Dharwad", lat: 15.3647, lng: 75.1240, phone: "08362271234" },
  { name: "PHC Gadag", district: "Gadag", lat: 15.4310, lng: 75.6355, phone: "08372234567" },
  { name: "PHC Haveri", district: "Haveri", lat: 14.7935, lng: 75.4045, phone: "08375232145" },
  { name: "PHC Davangere Rural", district: "Davangere", lat: 14.4644, lng: 75.9218, phone: "08192256789" },
  { name: "PHC Shivamogga Rural", district: "Shivamogga", lat: 13.9299, lng: 75.5681, phone: "08182228456" },
  { name: "PHC Tumakuru Rural", district: "Tumakuru", lat: 13.3409, lng: 77.1010, phone: "08162278345" },
  { name: "PHC Sira", district: "Tumakuru", lat: 13.7411, lng: 76.9036, phone: "08135274112" },
  { name: "PHC Kolar", district: "Kolar", lat: 13.1372, lng: 78.1294, phone: "08152222145" },
  { name: "PHC Chikkaballapur", district: "Chikkaballapur", lat: 13.4355, lng: 77.7315, phone: "08156272345" },
  { name: "PHC Ballari Rural", district: "Ballari", lat: 15.1394, lng: 76.9214, phone: "08392242567" },
  { name: "PHC Raichur", district: "Raichur", lat: 16.2076, lng: 77.3463, phone: "08532235145" },
  { name: "PHC Koppal", district: "Koppal", lat: 15.3547, lng: 76.1551, phone: "08539220345" },
  { name: "PHC Kalaburagi Rural", district: "Kalaburagi", lat: 17.3297, lng: 76.8343, phone: "08472256145" },
  { name: "PHC Bidar", district: "Bidar", lat: 17.9133, lng: 77.5301, phone: "08482228145" },
  { name: "PHC Yadgir", district: "Yadgir", lat: 16.7700, lng: 77.1369, phone: "08473253145" },
  { name: "PHC Vijayapura", district: "Vijayapura", lat: 16.8302, lng: 75.7100, phone: "08352250145" },
  { name: "PHC Bagalkot", district: "Bagalkot", lat: 16.1817, lng: 75.6963, phone: "08354235345" },
  { name: "PHC Belagavi Rural", district: "Belagavi", lat: 15.8497, lng: 74.4977, phone: "08312466145" },
  { name: "PHC Chamarajanagar", district: "Chamarajanagar", lat: 11.9261, lng: 76.9437, phone: "08226223345" },
];

export const PHCS: PHC[] = raw.map((p, i) => ({
  ...p,
  id: `phc-${i}`,
  whatsapp: `91${p.phone.replace(/\D/g, "").slice(-10)}`,
}));

export function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const la1 = (a.lat * Math.PI) / 180;
  const la2 = (b.lat * Math.PI) / 180;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}

export function nearestPHCs(here: { lat: number; lng: number }, n = 5) {
  return PHCS.map((p) => ({ ...p, distance: haversineKm(here, p) }))
    .sort((a, b) => a.distance - b.distance)
    .slice(0, n);
}

// Seeded simulated wait time (10-45 min), stable per session per PHC.
const SEED = Math.floor(Date.now() / (1000 * 60 * 30)); // changes every 30 min
export function waitMinutes(phcId: string): number {
  let h = SEED;
  for (let i = 0; i < phcId.length; i++) h = (h * 31 + phcId.charCodeAt(i)) | 0;
  return 10 + Math.abs(h) % 36;
}
