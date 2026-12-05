// Realistic campus data used when no Supabase project is set (and as the SQL seed in supabase/schema.sql).
export const CATEGORIES = ["Phone or wallet", "Student RFID card", "Charger or cable", "Bottle", "Bag", "Keys", "Clothing", "Other"];
// FAST Chiniot-Faisalabad campus places (the same names in Report, Search filters and the database)
export const PLACES = ["CS Building", "FSM Building", "SFC Building", "Labs", "Library", "Cafeteria", "Boys Dhaba", "Girls Hostel", "Boys Hostel"];
export const CAMPUS = { name: "FAST University (Chiniot-Faisalabad Campus)", lat: 31.6012849, lng: 73.035988 };
export const DAYS = [
  { key: "2026-11-09", short: "Mon", n: "09", long: "Monday" },
  { key: "2026-11-10", short: "Tue", n: "10", long: "Tuesday" },
  { key: "2026-11-11", short: "Wed", n: "11", long: "Wednesday" },
  { key: "2026-11-12", short: "Thu", n: "12", long: "Thursday" },
  { key: "2026-11-13", short: "Fri", n: "13", long: "Friday" },
];
export const SEED_POSTS = [
  { id: 1, kind: "found", title: "Black wallet", category: "Phone or wallet", place: "Library", date: "2026-11-11", time: "8:00 AM", description: "Black leather wallet near the study tables.", status: "claimed", owner: "finder", icon: "account_balance_wallet", secret: "A FAST student card and a metro card inside; one corner is torn." },
  { id: 2, kind: "found", title: "Charger (USB-C)", category: "Charger or cable", place: "Labs", date: "2026-11-11", time: "9:00 AM", description: "White USB-C charger left on a lab desk.", status: "claimed", owner: "finder", icon: "power" },
  { id: 3, kind: "found", title: "Blue water bottle", category: "Bottle", place: "Boys Dhaba", date: "2026-11-11", time: "11:00 AM", description: "Blue steel bottle with stickers.", status: "open", owner: "finder", icon: "water_bottle" },
  { id: 4, kind: "found", title: "Student RFID card", category: "Student RFID card", place: "CS Building", date: "2026-11-11", time: "1:00 PM", description: "Card in a blue holder.", status: "returned", owner: "finder", icon: "badge" },
  { id: 5, kind: "found", title: "Umbrella", category: "Other", place: "Cafeteria", date: "2026-11-11", time: "4:00 PM", description: "Black folding umbrella.", status: "open", owner: "finder", icon: "beach_access" },
  { id: 6, kind: "found", title: "Car keys", category: "Keys", place: "Boys Hostel", date: "2026-11-10", time: "10:30 AM", description: "Two keys on a red ring.", status: "open", owner: "finder", icon: "key" },
  { id: 7, kind: "found", title: "Grey hoodie", category: "Clothing", place: "Girls Hostel", date: "2026-11-12", time: "5:15 PM", description: "Grey hoodie, size M.", status: "open", owner: "finder", icon: "checkroom" },
  { id: 8, kind: "found", title: "ID card holder", category: "Student RFID card", place: "Library", date: "2026-11-12", time: "2:40 PM", description: "Empty lanyard holder.", status: "open", owner: "finder", icon: "badge" },
  { id: 10, kind: "lost", title: "Blue RFID card holder", category: "Student RFID card", place: "CS Building", date: "2026-11-12", time: "10:15 AM", description: "Blue holder with a FAST lanyard and a metro card.", status: "open", owner: "other", icon: "badge" },
  { id: 11, kind: "lost", title: "Silver keychain with two keys", category: "Keys", place: "Cafeteria", date: "2026-11-13", time: "1:30 PM", description: "Small Eiffel-tower charm on the ring.", status: "open", owner: "other", icon: "key" },
  { id: 12, kind: "lost", title: "Black earbuds case", category: "Charger or cable", place: "Library", date: "2026-11-10", time: "4:00 PM", description: "", status: "open", owner: "other", icon: "headphones" },
  { id: 9, kind: "found", title: "Black backpack", category: "Bag", place: "FSM Building", date: "2026-11-09", time: "12:10 PM", description: "Black backpack with a laptop sleeve.", status: "open", owner: "me", icon: "backpack" },
];
// demo: one claim waiting at the Lost & Found desk (log in as desk@nu.edu.pk to review it)
export const SEED_CLAIMS = [
  { id: 50, post_id: 1, detail: "It has my FAST student card and a metro bus card inside. One corner is torn.", status: "sent", claimant: "other", claimant_email: "f240777@cfd.nu.edu.pk" },
];
export const SEED_NOTIFS = [
  { id: 4, to: "desk", text: "New claim to check: Black wallet", time: "40 min ago", read: false, link: "/desk/claim/50" },
  { id: 1, text: "New claim on your post: Black backpack", time: "2 min ago", read: false, link: "/activity" },
  { id: 2, text: "Possible match for your lost charger", time: "1 hour ago", read: false, link: "/item/2" },
  { id: 3, text: "Your report was submitted", time: "2 days ago", read: true, link: "/activity" },
];
