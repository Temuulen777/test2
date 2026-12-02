// Shared shop data: used by home.html (cake list + product page) and cart.html (checkout).

// id -> [name, floor, description]. Ids 1–5 match the branch list page (?branch=N).
const branches = {
  1: ["IC Tower", "2 давхарт", "Буянгийн зам дагуу"],
  2: ["Central Tower", "2 давхарт", "Талбайн хажууд"],
  3: ["Gerlug vista", "58/7", "Хан-Уул Имартын хажууд"],
  4: ["Altan Joloo Tower", "1 давхарт", "Циркийн хойно"],
  5: ["Tara Center", "2 давхарт", "Рапит хотхоны зүүн талд"],
  6: ["Хуримын ордон", "", "Хуримын ордон"],
  7: ["Sila Center", "", "Sila Center"],
  8: ["Silk Bazaar", "", ""],
};
// Exact Google Maps link per branch (share link from Google Maps). Missing = map search by name.
const branchMaps = {
  6: "https://maps.app.goo.gl/U7fZfX9SxWM3pXbH8",   // Хуримын ордон
  // 8: Silk Bazaar — not on Google Maps yet; add its link here when it is
};
const branchMapUrl = (id) => branchMaps[id] ||
  "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent("Coffee Namu " + branches[id][0] + " Ulaanbaatar");

// Display order (same as the shop's product page)
const branchOrder = ["1", "2", "6", "4", "7", "8", "5", "3"];

// [name, 21см price, photo, product code]
const cakes = [
  ["Red Velvet Cake", "139,800₮", "cake-1.png", "2710030"],
  ["Oreo Cheese Cake", "139,800₮", "cake-2.png"],
  ["Strawberry Cake", "129,800₮", "cake-3.png"],
  ["Rich Cheese Cake", "139,800₮", "cake-4.png"],
  ["Matilda Cake", "99,800₮", "cake-5.png"],
  ["Oreo Cake", "139,800₮", "cake-6.png"],
  ["Real Tiramisu Cake", "119,800₮", "cake-7.png"],
  ["Gangnam Passion Cake", "109,800₮", "cake-8.png"],
  ["Choco Blue Velvet", "139,800₮", "cake-9.png"],
];

const S1_PRICE = "89,800₮";   // 15см price, same for every cake

// Sizes each cake comes in (by index in cakes). Not listed = both 15 and 21 см.
const sizeOnly = {
  1: [21],   // Oreo Cheese Cake — 21 см only
  3: [21],   // Rich Cheese Cake — 21 см only
  4: [15],   // Matilda Cake — 15 см only
  7: [21],   // Gangnam Passion Cake — 21 см only
};
const sizesOf = (i) => sizeOnly[i] || [15, 21];
const hasSize = (i, size) => sizesOf(i).includes(size);
const defaultSize = (i) => Math.max(...sizesOf(i));            // 21 см when there is one
const priceOf = (i, size) => (size === 15 ? S1_PRICE : cakes[i][1]);
const slicesOf = (size) => (size === 15 ? 5 : 10);

// Pick-up: only Dec 30 and 31, in one of three time slots
const pickupDates = [["12/30", "12-р сарын 30"], ["12/31", "12-р сарын 31"]];
const timeSlots = ["09:00-12:00", "12:00-15:00", "15:00-17:00"];
