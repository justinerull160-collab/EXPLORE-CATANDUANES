/* ===== EXPLORE CATANDUANES ===== */
(() => {
'use strict';

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const icons = () => { try { window.lucide && lucide.createIcons(); } catch (e) {} };
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};
const peso = n => '₱' + n.toLocaleString('en-PH');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let toastTimer;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
}

/* ---------- data: tourist spots (source: Book1_1.xlsx · 30 spots) ---------- */
// Photos below are used by the Booking cards only.
const PHOTO = {
  view: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=900&q=70',
  surf: 'https://images.unsplash.com/photo-1502680390469-be75c86b636f?auto=format&fit=crop&w=900&q=70',
  lodge: 'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=900&q=70'
};

// Card backgrounds follow the active theme (they use the theme's CSS variables)
const GRAD = {
  Beaches: 'linear-gradient(135deg, var(--teal), var(--forest))',
  Waterfalls: 'linear-gradient(135deg, var(--emerald), var(--forest-deep))',
  Viewpoints: 'linear-gradient(135deg, var(--sand-deep), var(--emerald) 70%)',
  Lagoons: 'linear-gradient(135deg, var(--aqua), var(--teal) 55%, var(--forest-deep))',
  'Eco-Parks': 'linear-gradient(135deg, var(--emerald), var(--aqua))',
  Heritage: 'linear-gradient(135deg, var(--sand-deep), var(--forest) 80%)'
};

// Filter chips (each spot belongs to one of these groups)
const CATS = [
  { id: 'All', icon: '🌴' }, { id: 'Beaches', icon: '🏖️' }, { id: 'Waterfalls', icon: '💦' },
  { id: 'Viewpoints', icon: '⛰️' }, { id: 'Lagoons', icon: '💎' }, { id: 'Eco-Parks', icon: '🌿' },
  { id: 'Heritage', icon: '⛪' }, { id: 'Saved', icon: '❤️' }
];

// To add photos to a spot, set `photos: ['images/puraran-1.jpg', 'images/puraran-2.jpg']` (one photo = a hero image, 2+ = swipeable gallery)
const SPOTS = [
  { id: "binurong-point", name: "Binurong Point", town: "Baras", cat: "Cliffs & Viewpoint", group: "Viewpoints", emoji: "⛰️", lat: 13.6688, lng: 124.4145,
    budget: "₱750 – ₱900", photo: "photos/binurong-point/1.png",
    desc: "Dramatic grassy sea cliffs and volcanic rock formations overlooking the Pacific Ocean, famous for sunrise views." },
  { id: "balacay-point", name: "Balacay Point", town: "Baras", cat: "Cliffs & Viewpoint", group: "Viewpoints", emoji: "⛰️", lat: 13.7053, lng: 124.3952,
    budget: "₱600 – ₱800", photo: "photos/balacay-point/1.png",
    desc: "Breezy coastal headland in Brgy. Benticayan offering sweeping views of Puraran Bay and the Pacific." },
  { id: "cagnipa-rolling-hills", name: "Cagnipa Rolling Hills", town: "Pandan", cat: "Cliffs & Viewpoint", group: "Viewpoints", emoji: "⛰️", lat: 14.059, lng: 124.1292,
    budget: "₱1,100 – ₱1,400", photo: "photos/cagnipa-rolling-hills/1.png",
    desc: "Sweeping green coastal hills in northern Catanduanes overlooking hidden white-sand coves and blue waters." },
  { id: "hiyop-highlands", name: "Hiyop Highlands", town: "Pandan", cat: "Cliffs & Viewpoint", group: "Viewpoints", emoji: "⛰️", lat: 14.0688, lng: 124.1948,
    budget: "₱1,100 – ₱1,400", photo: "photos/hiyop-highlands/1.png",
    desc: "Elevated mountain-to-sea viewpoint offering panoramic vistas of Pandan town, rugged mountains, and the Pacific Ocean." },
  { id: "palestina-rolling-hills", name: "Palestina Rolling Hills", town: "Bagamanoc", cat: "Cliffs & Viewpoint", group: "Viewpoints", emoji: "⛰️", lat: 13.9795, lng: 124.3276,
    budget: "₱1,200 – ₱1,500", photo: "photos/palestina-rolling-hills/1.png",
    desc: "360-degree grassy rolling hills located on Panay Island (Brgy. Suchan) flanked by Tabing and Palestina beaches." },
  { id: "puraran-beach", name: "Puraran Beach", town: "Baras", cat: "Beach", group: "Beaches", emoji: "🏖️", lat: 13.6917, lng: 124.3988,
    budget: "₱650 – ₱850", photo: "photos/puraran-beach/1.png",
    desc: "World-famous surfing cove known for the barreling \"Majestic\" wave, cream sand, and laid-back surf resorts." },
  { id: "mamangal-beach", name: "Mamangal Beach", town: "Virac", cat: "Beach", group: "Beaches", emoji: "🏖️", lat: 13.5548, lng: 124.1492,
    budget: "₱400 – ₱550", photos: ["photos/mamangal-beach/1.png", "photos/mamangal-beach/2.png"],
    desc: "Quiet, shallow cream-sand beach near Virac town proper with calm waters ideal for swimming and sunset views." },
  { id: "batag-beach", name: "Batag Beach", town: "Virac", cat: "Beach", group: "Beaches", emoji: "🏖️", lat: 13.5402, lng: 124.1644,
    budget: "₱450 – ₱600", photo: "photos/batag-beach/1.png",
    desc: "Picturesque white-sand beach backed by lush green hills, featuring clear azure water and coastal rock formations." },
  { id: "twin-rock", name: "Twin Rock", town: "Virac", cat: "Beach", group: "Beaches", emoji: "🏖️", lat: 13.5228, lng: 124.2122,
    budget: "₱500 – ₱700", photo: "photos/twin-rock/1.png",
    desc: "Cream-sand cove named after two prominent offshore limestone rock formations, with resort amenities and pools." },
  { id: "talisoy-beach", name: "Talisoy Beach", town: "Virac", cat: "Beach", group: "Beaches", emoji: "🏖️", lat: 13.5228, lng: 124.2,
    budget: "₱450 – ₱600", photo: "photos/talisoy-beach/1.png",
    desc: "Small, well-kept cove famous for a cliffside rock formation resembling the face of Jesus." },
  { id: "marilima-beach", name: "Marilima Beach", town: "Virac", cat: "Beach", group: "Beaches", emoji: "🏖️", lat: 13.5385, lng: 124.1365,
    budget: "₱450 – ₱600", photo: "photos/marilima-beach/1.png",
    desc: "Long stretch of white sand in western Virac offering clear views of Mayon and Bulusan volcanoes across the sea on clear days." },
  { id: "balite-beach", name: "Balite Beach", town: "Virac", cat: "Beach", group: "Beaches", emoji: "🏖️", lat: 13.531, lng: 124.185,
    budget: "₱400 – ₱550", photo: "photos/balite-beach/1.png",
    desc: "Shady, family-friendly beach lined with trees, fine white sand, and calm waters close to downtown Virac." },
  { id: "tuwad-tuwadan-blue-lagoon", name: "Tuwad-Tuwadan Blue Lagoon", town: "Pandan", cat: "Lagoon", group: "Lagoons", emoji: "💎", lat: 14.0584, lng: 124.1266,
    budget: "₱1,100 – ₱1,400", photo: "photos/tuwad-tuwadan-blue-lagoon/1.png",
    desc: "Crystal-clear turquoise saltwater lagoon enclosed by dramatic jagged rock formations right beside Cagnipa Rolling Hills." },
  { id: "nupa-green-lagoon", name: "Nupa Green Lagoon", town: "Gigmoto", cat: "Lagoon", group: "Lagoons", emoji: "💎", lat: 13.7571, lng: 124.4041,
    budget: "₱800 – ₱1,000", photo: "photos/nupa-green-lagoon/1.png",
    desc: "Hidden emerald-green tidal pool surrounded by lush forest and rocks in Brgy. Biong, reached via a 20-minute trek." },
  { id: "amenia-beach", name: "Amenia Beach", town: "San Miguel", cat: "Beach", group: "Beaches", emoji: "🏖️", lat: 13.5855, lng: 124.1325,
    budget: "₱450 – ₱650", photo: "photos/amenia-beach/1.png",
    desc: "Wide, shallow cream-sand beach in Brgy. Palawig with calm waters, tide pools, and beachfront resort cottages." },
  { id: "maribina-falls", name: "Maribina Falls", town: "Bato", cat: "Waterfall", group: "Waterfalls", emoji: "💦", lat: 13.6014, lng: 124.2706,
    budget: "₱450 – ₱600", photo: "photos/maribina-falls/1.png",
    desc: "Catanduanes’ most accessible and popular waterfall, featuring a multi-tiered cascade into a wide, clear swimming basin." },
  { id: "nahulugan-falls", name: "Nahulugan Falls", town: "Gigmoto", cat: "Waterfall", group: "Waterfalls", emoji: "💦", lat: 13.7884, lng: 124.3678,
    budget: "₱850 – ₱1,100", photo: "photos/nahulugan-falls/1.png",
    desc: "Majestic three-tiered waterfall tucked inside dense rainforest in Brgy. San Pedro with cold, deep plunge pools." },
  { id: "hicming-falls", name: "Hicming Falls", town: "Virac", cat: "Waterfall", group: "Waterfalls", emoji: "💦", lat: 13.6139, lng: 124.1946,
    budget: "₱450 – ₱650", photo: "photos/hicming-falls/1.png",
    desc: "Serene two-tiered waterfall surrounded by forest, reachable via a short 10–20 minute trek from the jump-off in Brgy. Hicming." },
  { id: "hinik-hinik-falls", name: "Hinik-Hinik Falls", town: "Pandan", cat: "Waterfall", group: "Waterfalls", emoji: "💦", lat: 14.0415, lng: 124.178,
    budget: "₱1,200 – ₱1,500", photo: "photos/hinik-hinik-falls/1.png",
    desc: "Towering ~85-meter-high waterfall in Brgy. Tokio whose mist feels like light rain (hinik-hinik), reached via river trekking." },
  { id: "ba-haw-falls", name: "Ba-haw Falls", town: "Gigmoto", cat: "Waterfall", group: "Waterfalls", emoji: "💦", lat: 13.7537, lng: 124.3833,
    budget: "₱750 – ₱950", photo: "photos/ba-haw-falls/1.png",
    desc: "Series of refreshing shallow cascades and boulder-lined pools along a scenic river gorge in Brgy. Dororian." },
  { id: "hinagasan-falls", name: "Hinagasan Falls", town: "Virac", cat: "Waterfall", group: "Waterfalls", emoji: "💦", lat: 13.5994, lng: 124.2252,
    budget: "₱400 – ₱550", photo: "photos/hinagasan-falls/1.png",
    desc: "Quiet, off-the-beaten-path multi-tiered waterfall in Brgy. Sto. Niño with a cool turquoise catch basin." },
  { id: "balongbong-waterfalls", name: "Balongbong Waterfalls", town: "Bato", cat: "Waterfall", group: "Waterfalls", emoji: "💦", lat: 13.6212, lng: 124.2947,
    budget: "₱450 – ₱600", photo: "photos/balongbong-waterfalls/1.png",
    desc: "Twin-cascade waterfall just off the main circumferential road in Brgy. Sibacungan." },
  { id: "san-miguel-river-park-and-resort", name: "San Miguel River Park and Resort", town: "San Miguel", cat: "River Eco-Park", group: "Eco-Parks", emoji: "🛶", lat: 13.6625, lng: 124.265,
    budget: "₱700 – ₱1,100", photo: "photos/san-miguel-river-park-and-resort/1.png",
    desc: "Freshwater adventure park in Brgy. Kilikilihan offering river tubing, kayaking, paddleboarding, and an infinity pool." },
  { id: "tagbac-river-eco-tourism", name: "Tagbac River Eco Tourism", town: "San Miguel", cat: "River Eco-Park", group: "Eco-Parks", emoji: "🛶", lat: 13.7618, lng: 124.2728,
    budget: "₱550 – ₱750", photo: "photos/tagbac-river-eco-tourism/1.png",
    desc: "NCCA-recognized natural heritage river site in Brgy. Progreso featuring crystal-clear freshwater, picnic cottages, and lush scenery." },
  { id: "bato-church", name: "Bato Church", town: "Bato", cat: "Church", group: "Heritage", emoji: "⛪", lat: 13.6103, lng: 124.297,
    budget: "₱350 – ₱500", photo: "photos/bato-church/1.png",
    desc: "Built between 1830 and 1883 out of coral stones on a hill overlooking the Bato River, making it the oldest surviving stone church in Catanduanes." },
  { id: "immaculate-conception-cathedral", name: "Immaculate Conception Cathedral", town: "Virac", cat: "Church", group: "Heritage", emoji: "⛪", lat: 13.5799, lng: 124.2304,
    budget: "₱300 – ₱450", photo: "photos/immaculate-conception-cathedral/1.png",
    desc: "Seat of the Diocese of Virac in the capital town proper, known for its stained-glass windows and painted ceiling." },
  { id: "museo-de-catanduanes", name: "Museo de Catanduanes", town: "Virac", cat: "Museum", group: "Heritage", emoji: "🏛️", lat: 13.5845, lng: 124.2351,
    budget: "₱330 – ₱480", photo: "photos/museo-de-catanduanes/1.png",
    desc: "Provincial museum inside the Old Capitol Building in Brgy. Sta. Elena showcasing local artifacts, abaca heritage, and island history." },
  { id: "bote-lighthouse", name: "Bote Lighthouse", town: "Bato", cat: "Lighthouse", group: "Viewpoints", emoji: "🗼", lat: 13.5595, lng: 124.3254,
    budget: "₱600 – ₱800", photo: "photos/bote-lighthouse/1.png",
    desc: "Cliffside coastal lighthouse perched high above the sea in Bato, offering dramatic ocean panoramas after a steep uphill trek." },
  { id: "luyang-cave-park", name: "Luyang Cave Park", town: "San Andres", cat: "Cave & Historical Park", group: "Heritage", emoji: "🦇", lat: 13.6015, lng: 124.1165,
    budget: "₱450 – ₱600", photo: "photos/luyang-cave-park/1.png",
    desc: "Limestone bat cave and memorial park in Brgy. Lictin with a solemn 17th-century history involving local villagers hiding from Moro pirates." },
  { id: "batalay-mangrove", name: "Batalay Mangrove", town: "Bato", cat: "Eco-Park & Boardwalk", group: "Eco-Parks", emoji: "🌿", lat: 13.5935, lng: 124.316,
    budget: "₱400 – ₱550", photo: "photos/batalay-mangrove/1.png",
    desc: "Coastal mangrove conservation area featuring a bamboo boardwalk over lush mangrove forests, near the historic Batalay Shrine." }
];

const VIRAC = { id: 'virac', name: 'Virac Town Center', lat: 13.5833, lng: 124.2333 };   // route start when GPS is off
const spotById = id => SPOTS.find(s => s.id === id);
const GROUP_COLOR = { Beaches: '#2bb3c0', Waterfalls: '#3d8bfd', Viewpoints: '#ff9f43', Lagoons: '#1dd1a1', 'Eco-Parks': '#6bcf3f', Heritage: '#b983ff' };   // map pins + legend
const photosOf = s => (s.photos && s.photos.length) ? s.photos : (s.photo ? [s.photo] : []);
const bgFor = s => photosOf(s).length ? `url('${photosOf(s)[0]}'), ${GRAD[s.group]}` : GRAD[s.group];   // single quotes: it is placed inside style="..."

// "₱750 – ₱900" → s.low = 750, s.high = 900 (used for sorting and the Trip Planner)
function parseBudget(s) {
  const n = (s.budget.match(/[\d,]+/g) || ['0']).map(x => +x.replace(/,/g, ''));
  s.low = n[0]; s.high = n.length > 1 ? n[1] : n[0];
}
SPOTS.forEach(parseBudget);

/* ---------- state ---------- */
const state = {
  page: 0, cat: 'All', town: 'All', sort: 'default', q: '', selected: null, theme: 'happy',
  favs: new Set(store.get('ec_favs', [])),
  stamps: new Set(store.get('ec_stamps', [])),
  userPos: null, lastRoutePos: null, watchId: null
};

/* ============================================================
   WELCOME SCREEN  ("Start Exploring" slides up and opens the app)
   ============================================================ */
const welcome = $('#welcome-screen');

function enterApp() { welcome.classList.add('up'); setTimeout(checkAchievements, 2400); locateWeather(false); }

$('#start-btn').addEventListener('click', enterApp);
$('#brand').addEventListener('click', () => { closeMenu(); welcome.classList.remove('up'); });   // logo → back to the welcome screen

// Accounts were removed: wipe anything an older version saved on this device
try { ['ec_user', 'ec_accounts'].forEach(k => localStorage.removeItem(k)); } catch (e) {}

/* ============================================================
   NAVIGATION (locked horizontal swipe)
   ============================================================ */
const track = $('#pages-track'), viewport = $('#viewport'), pill = $('#nav-pill');
viewport.style.touchAction = 'pan-y';

function goTo(i, opts = {}) {
  state.page = i;
  track.style.transform = `translateX(-${i * 20}%)`;
  pill.style.transform = `translateX(${i * 100}%)`;
  $$('.nav-btn').forEach((b, k) => b.classList.toggle('active', k === i));
  $$('.page').forEach((p, k) => p.classList.toggle('active', k === i));
  const sc = $$('.page-scroll')[i]; if (sc && !opts.keepScroll) sc.scrollTo({ top: 0 });
  if (i === 1) setTimeout(() => { initMap(); map && map.invalidateSize(); }, 350);
  closeMenu();
}
$$('.nav-btn').forEach(b => b.addEventListener('click', () => goTo(+b.dataset.page)));
$$('#menu-dropdown [data-page]').forEach(b => b.addEventListener('click', () => goTo(+b.dataset.page)));

// block any manual horizontal movement
viewport.addEventListener('scroll', () => { viewport.scrollLeft = 0; });
$$('.page').forEach(p => p.addEventListener('scroll', () => { p.scrollLeft = 0; }));
window.addEventListener('keydown', e => {
  if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) e.preventDefault();
}, true);
viewport.addEventListener('wheel', e => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) e.preventDefault(); }, { passive: false });

/* menu */
const menuBtn = $('#menu-btn'), menu = $('#menu-dropdown');
function closeMenu() { menuBtn.classList.remove('open'); menu.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); menu.setAttribute('aria-hidden', 'true'); }
menuBtn.addEventListener('click', e => {
  e.stopPropagation();
  const open = !menu.classList.contains('open');
  menuBtn.classList.toggle('open', open); menu.classList.toggle('open', open);
  menuBtn.setAttribute('aria-expanded', open); menu.setAttribute('aria-hidden', !open);
});
document.addEventListener('click', e => { if (!menu.contains(e.target)) closeMenu(); });
$('#menu-settings').addEventListener('click', () => { closeMenu(); openModal($('#settings-modal')); });

/* ============================================================
   PAGE 0 — DISCOVER
   ============================================================ */
function chipCount(id) {
  if (id === 'All') return SPOTS.length;
  if (id === 'Saved') return state.favs.size;
  return SPOTS.filter(s => s.group === id).length;
}
function renderChips() {
  $('#category-pills').innerHTML = CATS.map(c =>
    `<button class="chip ${state.cat === c.id ? 'active' : ''}" data-cat="${c.id}">${c.icon} ${c.id} <span class="chip-n">${chipCount(c.id)}</span></button>`).join('');
  $$('#category-pills .chip').forEach(ch => ch.addEventListener('click', () => { state.cat = ch.dataset.cat; renderChips(); renderSpots(); }));
}
function filtered() {
  const q = state.q.toLowerCase();
  return SPOTS.filter(s => {
    if (state.cat === 'Saved' && !state.favs.has(s.id)) return false;
    if (state.cat !== 'All' && state.cat !== 'Saved' && s.group !== state.cat) return false;
    if (state.town !== 'All' && s.town !== state.town) return false;
    return !q || (s.name + ' ' + s.town + ' ' + s.cat + ' ' + s.group + ' ' + s.desc).toLowerCase().includes(q);
  });
}
function renderSpots() {
  const list = sortList(filtered());
  $('#spot-count').textContent = `${list.length} of ${SPOTS.length} spots`;
  $('#empty').classList.toggle('hidden', list.length > 0);
  $('#spot-grid').innerHTML = list.map(s => `
    <article class="card" data-id="${s.id}" tabindex="0">
      <div class="card-bg" style="background-image:${bgFor(s)}"></div>
      ${photosOf(s).length ? '' : `<span class="card-emoji" aria-hidden="true">${s.emoji}</span>`}
      <div class="card-top">
        <span class="badge">${s.emoji} ${s.cat}</span>
        <button class="fav ${state.favs.has(s.id) ? 'on' : ''}" data-fav="${s.id}" aria-label="Save ${esc(s.name)}"><i data-lucide="heart"></i></button>
      </div>
      <div class="card-body">
        <h3>${esc(s.name)}</h3>
        <span class="town"><i data-lucide="map-pin"></i> ${esc(s.town)}${state.stamps.has(s.id) ? ' · ✅ Stamped' : ''}</span>
        <p>${esc(s.desc)}</p>
        <div class="card-meta"><span class="meta-pill">💰 ${esc(s.budget)} / day</span>${state.sort === 'near' ? `<span class="meta-pill">📏 ≈${Math.round(distKm(s))} km ${origin().live ? 'from you' : 'from Virac'}</span>` : ''}</div>
        <div class="card-actions">
          <button class="btn-gold" data-go="${s.id}"><i data-lucide="navigation"></i> Go</button>
          <button class="btn-ghost" data-info="${s.id}"><i data-lucide="info"></i> Details</button>
        </div>
      </div>
    </article>`).join('');
  icons(); updateStats(); requestAnimationFrame(applyParallax);
}
$('#spot-grid').addEventListener('click', e => {
  const go = e.target.closest('[data-go]'), fav = e.target.closest('[data-fav]'), info = e.target.closest('[data-info]'), card = e.target.closest('.card');
  if (go) return goSpot(go.dataset.go);
  if (fav) return toggleFav(fav.dataset.fav);
  if (info) return openSpot(info.dataset.info);
  if (card) openSpot(card.dataset.id);
});
$('#spot-grid').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.classList.contains('card')) openSpot(e.target.dataset.id); });
$('#search').addEventListener('input', e => { state.q = e.target.value.trim(); renderSpots(); });

function updateStats() {
  $('#stat-total').textContent = SPOTS.length;
  $('#stat-stamps').textContent = state.stamps.size;
  $('#stat-favs').textContent = state.favs.size;
  $('#qa-pp').textContent = `${state.stamps.size}/${SPOTS.length}`;
  $('#qa-pl').textContent = `${state.favs.size} saved`;
}
function toggleFav(id) {
  if (state.favs.has(id)) { state.favs.delete(id); toast('Removed from saved'); }
  else { state.favs.add(id); toast('❤️ Saved to your trip'); }
  store.set('ec_favs', [...state.favs]);
  renderChips(); renderSpots(); syncSpotModalFav(); checkAchievements();
}
function goSpot(id) {
  closeModal($('#spot-modal'));
  state.selected = id;
  const s = spotById(id);
  if (!state.stamps.has(id)) {
    state.stamps.add(id); store.set('ec_stamps', [...state.stamps]);
    toast(`📍 Stamp collected: ${s.name} (${state.stamps.size}/${SPOTS.length})`);
    if (state.stamps.size % 5 === 0) setTimeout(() => confetti(), 500);
    renderSpots(); checkAchievements();
  }
  $('#dest-select').value = id;
  goTo(1);
  setTimeout(() => calcRoute(), 500);
}
$('#surprise-btn').addEventListener('click', () => {
  const pool = SPOTS;
  const s = pool[Math.floor(Math.random() * pool.length)];
  toast(`🎲 How about ${s.name}?`); openSpot(s.id);
});

/* spot modal */
let modalSpot = null;
function openSpot(id) {
  const s = spotById(id); modalSpot = s;
  $('#spot-hero').style.backgroundImage = bgFor(s);
  renderHero(s);
  $('#spot-budget').textContent = s.budget;
  $('#spot-muni').textContent = s.town;
  $('#spot-coords').textContent = `${s.lat.toFixed(4)}° N, ${s.lng.toFixed(4)}° E`;
  const org = origin();
  $('#spot-dist-label').textContent = org.live ? 'From your location' : 'From Virac Town Center';
  $('#spot-dist').textContent = `≈ ${Math.round(distKm(s))} km · estimate`;
  $('#spot-cat').textContent = `${s.emoji} ${s.cat}`;
  $('#spot-name').textContent = s.name;
  $('#spot-town').textContent = `📍 ${s.town}, Catanduanes`;
  $('#spot-desc').textContent = s.desc;
  $('#spot-tips').innerHTML = (s.tips || []).map(t => `<li>${esc(t)}</li>`).join('');
  syncSpotModalFav(); openModal($('#spot-modal')); icons();
}
function syncSpotModalFav() {
  if (!modalSpot) return;
  const on = state.favs.has(modalSpot.id);
  $('#spot-fav').innerHTML = `<i data-lucide="heart"></i> ${on ? 'Saved' : 'Save'}`; icons();
}
$('#spot-fav').addEventListener('click', () => modalSpot && toggleFav(modalSpot.id));
$('#spot-go').addEventListener('click', () => modalSpot && goSpot(modalSpot.id));

/* generic modal */
function openModal(m) { m.classList.add('open'); m.setAttribute('aria-hidden', 'false'); }
function closeModal(m) { m.classList.remove('open'); m.setAttribute('aria-hidden', 'true'); }
$$('.modal').forEach(m => {
  m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-close]')) closeModal(m); });
});
window.addEventListener('keydown', e => { if (e.key === 'Escape') $$('.modal.open').forEach(closeModal); });

/* ============================================================
   PAGE 1 — GPS (Leaflet)
   ============================================================ */
let map, routeLine, meMarker, markers = {};
function buildDestSelect() {
  const towns = [...new Set(SPOTS.map(s => s.town))].sort(), cur = $('#dest-select').value;
  $('#dest-select').innerHTML = `<option value="">Select a spot…</option>` + towns.map(t =>
    `<optgroup label="${esc(t)}">` + SPOTS.filter(s => s.town === t).map(s => `<option value="${s.id}">${esc(s.name)}</option>`).join('') + '</optgroup>').join('');
  $('#dest-select').value = cur;
}
buildDestSelect();

function pinIcon(s, sel) {
  return L.divIcon({ className: '', html: `<div class="pin ${sel ? 'sel' : ''}" style="--pc:${GROUP_COLOR[s.group]}"><span>${s.emoji}</span></div>`, iconSize: [34, 34], iconAnchor: [17, 34], popupAnchor: [0, -32] });
}
function initMap() {
  if (map) return;
  if (typeof L === 'undefined') { $('#real-map').innerHTML = '<p class="muted" style="padding:2rem">Map library could not load. Check your connection.</p>'; return; }
  map = L.map('real-map', { zoomControl: true, scrollWheelZoom: true }).setView([13.78, 124.28], 9);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '&copy; OpenStreetMap contributors' }).addTo(map);
  SPOTS.forEach(s => {
    const m = L.marker([s.lat, s.lng], { icon: pinIcon(s, false), title: s.name }).addTo(map);
    m.bindPopup(`<b>${esc(s.name)}</b><br><small>${esc(s.town)} · ${esc(s.cat)}</small><br><small>💰 ${esc(s.budget)} / day</small><br><button class="btn-gold" style="padding:.35rem .9rem;margin-top:.4rem;font-size:.8rem" data-popgo="${s.id}">Route here</button>`);
    m.on('popupopen', e => {
      const b = e.popup.getElement().querySelector('[data-popgo]');
      if (b) b.addEventListener('click', () => { state.selected = s.id; $('#dest-select').value = s.id; map.closePopup(); calcRoute(); });
    });
    markers[s.id] = m;
  });
  map.fitBounds(L.latLngBounds(SPOTS.map(s => [s.lat, s.lng])).pad(0.15));
  renderLegend();
  if (state.selected) calcRoute();
}

const toRad = d => d * Math.PI / 180;
function haversine(a, b) {
  const R = 6371, dLat = toRad(b[0] - a[0]), dLng = toRad(b[1] - a[1]);
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a[0])) * Math.cos(toRad(b[0])) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}
function origin() {
  // if the user is far outside the island, fall back to Virac
  if (state.userPos && haversine(state.userPos, [VIRAC.lat, VIRAC.lng]) < 120) return { pos: state.userPos, label: 'Your live location', live: true };
  return { pos: [VIRAC.lat, VIRAC.lng], label: 'Virac Town Center', live: false };
}
let routeToken = 0;
async function calcRoute() {
  initMap(); if (!map) return;
  const id = $('#dest-select').value || state.selected;
  if (!id) { toast('Pick a destination first 🧭'); return; }
  state.selected = id;
  const s = spotById(id), o = origin(), token = ++routeToken;
  $('#rp-from').textContent = o.label; $('#rp-to').textContent = s.name;
  Object.entries(markers).forEach(([k, m]) => m.setIcon(pinIcon(spotById(k), k === id)));
  state.lastRoutePos = o.pos;

  let coords = [o.pos, [s.lat, s.lng]], km = haversine(o.pos, [s.lat, s.lng]) * 1.35, min = km / 40 * 60, exact = false;
  try {
    const url = `https://router.project-osrm.org/route/v1/driving/${o.pos[1]},${o.pos[0]};${s.lng},${s.lat}?overview=full&geometries=geojson`;
    const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 6000);
    const r = await fetch(url, { signal: ctl.signal }); clearTimeout(to);
    const j = await r.json();
    if (j.routes && j.routes[0]) { const rt = j.routes[0]; coords = rt.geometry.coordinates.map(c => [c[1], c[0]]); km = rt.distance / 1000; min = rt.duration / 60; exact = true; }
  } catch (e) { /* fallback estimate */ }
  if (token !== routeToken) return;

  if (routeLine) map.removeLayer(routeLine);
  routeLine = L.polyline(coords, { color: '#e8b86d', weight: 5, dashArray: '10 10', opacity: .95, lineCap: 'round' }).addTo(map);
  map.fitBounds(routeLine.getBounds().pad(0.25));
  $('#rp-dist').textContent = `${km.toFixed(1)} km`;
  $('#rp-time').textContent = min >= 60 ? `${Math.floor(min / 60)}h ${Math.round(min % 60)}m` : `${Math.round(min)} min`;
  setStatus(exact ? 'Road route calculated from OpenStreetMap data.' : 'Offline estimate (straight line × road factor, ~40 km/h).');
}
function setStatus(msg) { $('#gps-status').textContent = msg; }
$('#route-btn').addEventListener('click', calcRoute);
$('#dest-select').addEventListener('change', e => { state.selected = e.target.value || null; if (e.target.value) calcRoute(); });
$('#book-from-map').addEventListener('click', () => goTo(3));

$('#gps-btn').addEventListener('click', () => {
  initMap();
  if (!navigator.geolocation) return setStatus('Geolocation is not supported on this device.');
  if (state.watchId !== null) {
    navigator.geolocation.clearWatch(state.watchId); state.watchId = null;
    $('#gps-btn').innerHTML = '<i data-lucide="locate-fixed"></i> Use My GPS'; icons(); setStatus('Live tracking stopped.'); return;
  }
  setStatus('Locating you…');
  $('#gps-btn').innerHTML = '<i data-lucide="loader"></i> Tracking… (tap to stop)'; icons();
  state.watchId = navigator.geolocation.watchPosition(pos => {
    state.userPos = [pos.coords.latitude, pos.coords.longitude];
    if (!meMarker && map) meMarker = L.marker(state.userPos, { icon: L.divIcon({ className: '', html: '<div class="me-dot"></div>', iconSize: [18, 18] }), zIndexOffset: 900 }).addTo(map).bindPopup('You are here');
    else if (meMarker) meMarker.setLatLng(state.userPos);
    const far = haversine(state.userPos, [VIRAC.lat, VIRAC.lng]) >= 120;
    setStatus(far ? 'You\'re outside Catanduanes — routes start from Virac Town Center.' : `Live: ${state.userPos[0].toFixed(4)}, ${state.userPos[1].toFixed(4)}`);
    if (state.selected && (!state.lastRoutePos || haversine(state.lastRoutePos, origin().pos) > 0.15)) calcRoute();
  }, err => {
    state.watchId = null; $('#gps-btn').innerHTML = '<i data-lucide="locate-fixed"></i> Use My GPS'; icons();
    setStatus(err.code === 1 ? 'Location permission denied — using Virac Town Center.' : 'Could not get your location — using Virac Town Center.');
  }, { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 });
});

/* ============================================================
   PAGE 2 — TRANSIT
   ============================================================ */
const SERVICES = [
  { id: 'roro', type: 'RORO', icon: 'ship', name: 'Tabaco → San Andres RORO', note: 'Ferry · ~3h crossing', interval: 360, eta: 3400 },
  { id: 'puraran', type: 'Van', icon: 'bus', name: 'Virac → Baras / Puraran Van', note: 'Shared van · ~1.5h', interval: 60, eta: 720 },
  { id: 'pandan', type: 'Jeep', icon: 'truck', name: 'Virac → Pandan Coastal Jeep', note: 'Coastal jeep · ~3–4h', interval: 120, eta: -25 },
  { id: 'maribina', type: 'Tricycle', icon: 'bike', name: 'Bato → Maribina Tricycle Hub', note: 'Tricycle · ~20 min', interval: 15, eta: 40 },
  { id: 'bato', type: 'Van', icon: 'bus', name: 'Virac → Bato Van', note: 'Shared van · ~40 min', interval: 45, eta: 1500 }
];
let transitFilter = 'All';
function fmtClock(sec) { return new Date(Date.now() + sec * 1000).toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit', hour12: true }); }
function statusOf(sv) {
  if (sv.eta < 0) return { cls: 'active', label: 'ACTIVE', time: 'En route' };
  if (sv.eta <= 60) return { cls: 'boarding', label: 'BOARDING', time: 'Now' };
  if (sv.eta <= 900) return { cls: 'soon', label: `IN ${Math.ceil(sv.eta / 60)} MIN`, time: fmtClock(sv.eta) };
  return { cls: 'ontime', label: 'ON TIME', time: fmtClock(sv.eta) };
}
function renderTransitPills() {
  const types = ['All', ...new Set(SERVICES.map(s => s.type))];
  $('#transit-pills').innerHTML = types.map(t => `<button class="chip ${transitFilter === t ? 'active' : ''}" data-t="${t}">${t}</button>`).join('');
  $$('#transit-pills .chip').forEach(c => c.addEventListener('click', () => { transitFilter = c.dataset.t; renderTransitPills(); renderBoard(); }));
}
function renderBoard() {
  $('#board').innerHTML = SERVICES.filter(s => transitFilter === 'All' || s.type === transitFilter).map(sv => {
    const st = statusOf(sv);
    return `<div class="dep"><div class="dep-ico"><i data-lucide="${sv.icon}"></i></div>
      <div class="dep-info"><b>${esc(sv.name)}</b><small>${esc(sv.note)}</small></div>
      <div class="dep-right"><span class="dep-time">${st.time}</span><span class="status ${st.cls}">${st.label}</span></div></div>`;
  }).join('');
  icons();
}
setInterval(() => {
  SERVICES.forEach(sv => { sv.eta -= 1; if (sv.eta < -90) sv.eta = sv.interval * 60; });
  if (state.page === 2) renderBoard();
}, 1000);

/* ============================================================
   PAGE 3 — BOOKING
   ============================================================ */
const OFFERS = [
  { id: 'trek', title: 'Binurong Sunrise Trek + Guide', badge: '⛰️ Adventure', price: 650, unit: 'pax', per: 'per person', icon: PHOTO.view, grad: GRAD.Viewpoints, bookingUrl: 'https://www.booking.holidayys.com/en/tours/catanduanes-philippines-binurong-point-and-puraran-surf-beach-day-tour',
    blurb: 'Pre-dawn hike with a local guide, trail snacks and the best sunrise on the island.', dateLabel: 'Trek date', guestLabel: 'Guests (pax)', max: 15, nights: false },
  { id: 'surf', title: 'Puraran Surf Lesson + Board', badge: '🏄 Surf', price: 900, unit: 'session', per: 'per session', icon: PHOTO.surf, grad: GRAD.Beaches, bookingUrl: 'https://www.booking.holidayys.com/en/tours/catanduanes-philippines-binurong-point-and-puraran-surf-beach-day-tour',
    blurb: 'Learn to ride the waves with a certified local coach. Board and rash guard included.', dateLabel: 'Lesson date', guestLabel: 'Learners', max: 8, nights: false },
  { id: 'lodge', title: 'Nipa Eco-Lodge Beachfront', badge: '🛖 Stay', price: 2200, unit: 'night', per: 'per night', icon: PHOTO.lodge, grad: GRAD.Waterfalls,
    blurb: 'Nipa-thatched beachfront cottage with sea breeze, hammock and local breakfast.', dateLabel: 'Check-in date', guestLabel: 'Nights', max: 14, nights: true }
];
$('#book-grid').innerHTML = OFFERS.map(o => `
  <article class="card book-card">
    <div class="card-bg" style="background-image:url('${o.icon}'),${o.grad}"></div>
    <div class="card-top"><span class="badge">${o.badge}</span></div>
    <div class="card-body">
      <h3>${esc(o.title)}</h3>
      <p>${esc(o.blurb)}</p>
      <div class="price">${peso(o.price)} <small>/ ${o.unit}</small></div>
      <div class="card-actions">${o.bookingUrl
        ? `<a class="btn-gold" href="${o.bookingUrl}" target="_blank" rel="noopener noreferrer"><i data-lucide="ticket"></i> Book</a>`
        : `<button class="btn-gold" data-book="${o.id}"><i data-lucide="ticket"></i> Book</button>`}</div>
    </div>
  </article>`).join('');
$('#book-grid').addEventListener('click', e => { const b = e.target.closest('[data-book]'); if (b) openBooking(b.dataset.book); });

let offer = null, guests = 2;
const isoToday = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
function updateTotal() { $('#bk-guests').textContent = guests; $('#bk-total').textContent = peso(offer.price * guests); }
function openBooking(id) {
  offer = OFFERS.find(o => o.id === id); guests = offer.nights ? 1 : 2;
  $('#bk-badge').textContent = offer.badge; $('#bk-title').textContent = offer.title;
  $('#bk-sub').textContent = `${peso(offer.price)} ${offer.per}`;
  $('#bk-date-label').textContent = offer.dateLabel; $('#bk-guest-label').textContent = offer.guestLabel;
  const d = $('#bk-date'); d.min = isoToday(); d.value = '';
  $('#bk-error').textContent = ''; $('#book-form-view').classList.remove('hidden'); $('#book-done-view').classList.add('hidden');
  updateTotal(); openModal($('#book-modal'));
}
$('#bk-minus').addEventListener('click', () => { if (guests > 1) { guests--; updateTotal(); } });
$('#bk-plus').addEventListener('click', () => { if (guests < offer.max) { guests++; updateTotal(); } });
$('#bk-confirm').addEventListener('click', () => {
  const date = $('#bk-date').value;
  if (!date) return $('#bk-error').textContent = 'Please choose a date.';
  if (date < isoToday()) return $('#bk-error').textContent = 'That date has already passed.';
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = ''; for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
  const ref = `EC-${code}`;
  const pretty = new Date(date + 'T00:00').toLocaleDateString('en-PH', { weekday: 'short', month: 'long', day: 'numeric', year: 'numeric' });
  const all = store.get('ec_bookings', []); all.push({ ref, offer: offer.id, date, guests, total: offer.price * guests }); store.set('ec_bookings', all);
  if (bridge.ok) fetch(API + 'api/bookings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ref, offer: offer.id, title: offer.title, date, guests, total: offer.price * guests }) }).catch(() => {});
  $('#bk-ref').textContent = ref;
  $('#bk-summary').textContent = `${offer.title} · ${pretty} · ${guests} ${offer.nights ? (guests > 1 ? 'nights' : 'night') : (guests > 1 ? 'guests' : 'guest')} · ${peso(offer.price * guests)}`;
  $('#book-form-view').classList.add('hidden'); $('#book-done-view').classList.remove('hidden');
  icons(); confetti();
});

/* ============================================================
   PAGE 4 — CULTURE
   ============================================================ */
const CULTURE = [
  { icon: 'scissors', title: 'Abaca Capital Heritage', text: 'Catanduanes is the Philippines\' Abaca Capital, and abaca fiber shapes island life and livelihood. Pinukpok is an abaca fabric whose stalk fibers are pounded soft before weaving — strong and linen-like.',
    list: ['Abaca Festival: 4th week of May in Virac', 'Look for abaca crafts, bags and home décor', 'Buy direct from weavers when you can'] },
  { icon: 'utensils', title: 'Local Gastronomy', text: 'Island flavors lean on coconut milk and the sea. Don\'t leave without trying these two.',
    list: ['Tilmok — seafood (crab or freshwater shrimp) cooked with coconut, aromatics and chili', 'Garyang — sweet cassava cooked in gata, a favorite snack', 'Also try latik (rice cake with coconut syrup) and fresh crab and lobster'] },
  { icon: 'leaf', title: 'Eco-Tourism Etiquette', text: 'The Happy Island stays happy when visitors treat it gently.',
    list: ['Pack out all trash — even from remote beaches', 'Use reef-safe sunscreen and never touch coral', 'Hire local guides and ask before photographing people', 'Dress modestly in churches and villages', 'Follow trail rules and stay off fragile cliff edges'] }
];
$('#culture-grid').innerHTML = CULTURE.map(c => `
  <article class="glass culture-card">
    <div class="ico"><i data-lucide="${c.icon}"></i></div>
    <h3>${c.title}</h3><p>${c.text}</p>
    <ul>${c.list.map(li => `<li>${li}</li>`).join('')}</ul>
  </article>`).join('');

const PHRASES = [
  { t: 'Marhay na aldaw!', m: 'Good day!', s: 'mar-HAI na AL-daw' },
  { t: 'Marhay na banggi!', m: 'Good evening!', s: 'mar-HAI na BANG-gi' },
  { t: 'Marhay na kaagahon!', m: 'Good morning!', s: 'mar-HAI na ka-a-ga-HON' },
  { t: 'Dios mabalos!', m: 'Thank you!', s: 'dee-OS ma-ba-LOS' },
  { t: 'Taga-sain ka?', m: 'Where are you from?', s: 'ta-ga-SA-in ka' },
  { t: 'Magkano ini?', m: 'How much is this?', s: 'mag-KA-no i-NI' }
];
let phraseIdx = 0;
function showPhrase(animate) {
  const p = PHRASES[phraseIdx];
  $('#phrase-text').textContent = p.t; $('#phrase-meaning').textContent = p.m; $('#phrase-say').textContent = `Say it: ${p.s} · Bikol; local usage may vary`;
  if (animate) { const c = $('#phrase-card'); c.classList.remove('swap'); void c.offsetWidth; c.classList.add('swap'); }
}
$('#phrase-btn').addEventListener('click', () => { phraseIdx = (phraseIdx + 1) % PHRASES.length; showPhrase(true); });

/* ============================================================
   TOWN FILTER (Discover)
   ============================================================ */
function initTownFilter() {
  const counts = {};
  SPOTS.forEach(s => { counts[s.town] = (counts[s.town] || 0) + 1; });
  $('#town-filter').innerHTML = `<option value="All">All towns</option>` +
    Object.keys(counts).sort().map(t => `<option value="${esc(t)}">${esc(t)} (${counts[t]})</option>`).join('');
  $('#town-filter').onchange = e => { state.town = e.target.value; renderSpots(); };
}

/* ============================================================
   THEMES  (Settings → Choose your theme)
   Each theme is 5 colors: deep + forest backgrounds, p = primary,
   s = secondary, a = accent. Everything else is derived from them.
   ============================================================ */
const THEMES = [
  { id: 'happy',   name: 'Happy Island',    emoji: '🌴', deep: '#06140f', forest: '#0b241b', p: '#246a4e', s: '#1d8a7e', a: '#e8b86d' },
  { id: 'sunset',  name: 'Pacific Sunset',  emoji: '🌅', deep: '#1c0a14', forest: '#2e1020', p: '#b3402e', s: '#e8743a', a: '#ffc371' },
  { id: 'ocean',   name: 'Ocean Deep',      emoji: '🌊', deep: '#04131f', forest: '#0a2540', p: '#1f5fa8', s: '#19a0c9', a: '#ff9f7a' },
  { id: 'sakura',  name: 'Sakura Bloom',    emoji: '🌸', deep: '#210c18', forest: '#341325', p: '#a8336f', s: '#d9648f', a: '#ffc2d6' },
  { id: 'volcano', name: 'Mayon Volcano',   emoji: '🌋', deep: '#150806', forest: '#26100c', p: '#992b1b', s: '#d9531e', a: '#ffb347' },
  { id: 'galaxy',  name: 'Midnight Galaxy', emoji: '🌌', deep: '#060612', forest: '#10113a', p: '#4a3fb5', s: '#8a5cf6', a: '#f0abfc' },
  { id: 'abaca',   name: 'Golden Abaca',    emoji: '🌾', deep: '#171103', forest: '#2a1f08', p: '#8a6a1f', s: '#b8892b', a: '#f4d27a' },
  { id: 'mint',    name: 'Mint Lagoon',     emoji: '💎', deep: '#031a19', forest: '#0a3330', p: '#11806e', s: '#22c3b0', a: '#d4f66a' },
  { id: 'storm',   name: 'Typhoon Storm',   emoji: '⛈️', deep: '#090e14', forest: '#131c27', p: '#3b5b78', s: '#5b8db8', a: '#cfd8e3' },
  { id: 'neon',    name: 'Surf Neon',       emoji: '🏄', deep: '#08040f', forest: '#150a2a', p: '#0a8fa0', s: '#e0307f', a: '#fff35c' },
  { id: 'mango',   name: 'Tropical Mango',  emoji: '🥭', deep: '#101a07', forest: '#1c300e', p: '#4d8f1f', s: '#e59a14', a: '#ffd54a' },
  { id: 'mocha',   name: 'Pili Mocha',      emoji: '🌰', deep: '#150e09', forest: '#271a11', p: '#7a4e2d', s: '#a8743a', a: '#f1c98f' }
];

/* tiny color helpers */
const hexRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const rgbHex = a => '#' + a.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
const mixHex = (a, b, t) => { const x = hexRgb(a), y = hexRgb(b); return rgbHex(x.map((v, i) => v * (1 - t) + y[i] * t)); };
const luminance = h => {
  const [r, g, b] = hexRgb(h).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
// keep button/nav colors dark enough for white text
const darkenFor = (h, max = 0.24) => { let c = h, i = 0; while (luminance(c) > max && i++ < 12) c = mixHex(c, '#000000', 0.08); return c; };

function themeTokens(t) {
  const p = darkenFor(t.p), s = darkenFor(t.s);
  const text = mixHex('#ffffff', s, 0.05);
  return {
    '--forest-deep': t.deep, '--forest': t.forest, '--emerald': p, '--teal': s, '--sand': t.a,
    '--sand-soft': mixHex(t.a, '#ffffff', 0.45), '--sand-deep': mixHex(t.a, '#000000', 0.22), '--on-sand': mixHex(t.a, '#000000', 0.82),
    '--aqua': mixHex(s, '#ffffff', 0.55), '--text': text, '--text-soft': mixHex(text, t.deep, 0.18),
    '--muted': mixHex(mixHex('#ffffff', s, 0.3), t.deep, 0.15),
    '--deep-rgb': hexRgb(t.deep).join(', '), '--glass-rgb': hexRgb(mixHex(t.forest, p, 0.18)).join(', '),
    '--sand-rgb': hexRgb(t.a).join(', '), '--teal-rgb': hexRgb(s).join(', '), '--emerald-rgb': hexRgb(p).join(', ')
  };
}

function themeFlash() {
  let f = $('#theme-flash');
  if (!f) { f = document.createElement('div'); f.id = 'theme-flash'; document.body.appendChild(f); }
  if (f.animate) f.animate([{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'scale(1.1)' }, { opacity: 0, transform: 'scale(1.3)' }], { duration: 800, easing: 'ease-out' });
}

function applyTheme(id, animate) {
  const t = THEMES.find(x => x.id === id) || THEMES[0];
  const root = document.documentElement;
  Object.entries(themeTokens(t)).forEach(([k, v]) => {
    if (t.id === 'happy') root.style.removeProperty(k);   // default theme = the values in style.css
    else root.style.setProperty(k, v);
  });
  root.dataset.theme = t.id;
  const meta = document.querySelector('meta[name="theme-color"]'); if (meta) meta.content = t.deep;
  state.theme = t.id; store.set('ec_theme', t.id);
  $$('.theme-tile').forEach(b => b.classList.toggle('active', b.dataset.theme === t.id));
  if (animate) themeFlash();
}

function renderThemeGrid() {
  $('#theme-grid').innerHTML = THEMES.map(t => {
    const k = themeTokens(t);
    return `<button class="theme-tile ${state.theme === t.id ? 'active' : ''}" data-theme="${t.id}"
      style="--tt-bg:linear-gradient(135deg,${t.deep},${t.forest} 38%,${k['--emerald']} 72%,${k['--teal']});--tt-a:${t.a}">
      <span class="tt-preview"><i></i></span><span class="tt-check">✓</span>
      <span class="tt-name">${t.emoji} ${esc(t.name)}</span></button>`;
  }).join('');
}
$('#theme-grid').addEventListener('click', e => {
  const b = e.target.closest('[data-theme]'); if (!b) return;
  const t = THEMES.find(x => x.id === b.dataset.theme);
  applyTheme(t.id, true); toast(`${t.emoji} Theme: ${t.name}`); setFlag('theme');
});

/* ============================================================
   SORT & "NEAR ME"
   ============================================================ */
function distKm(s) { return haversine(origin().pos, [s.lat, s.lng]) * 1.35; }   // straight line × road factor

function sortList(list) {
  if (state.sort === 'near') return [...list].sort((a, b) => distKm(a) - distKm(b));
  if (state.sort === 'budget') return [...list].sort((a, b) => a.low - b.low || a.high - b.high);
  if (state.sort === 'az') return [...list].sort((a, b) => a.name.localeCompare(b.name));
  return list;
}

function initSort() {
  $('#sort-select').addEventListener('change', e => {
    state.sort = e.target.value; renderSpots();
    if (state.sort === 'near' && !state.userPos && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(pos => {
        state.userPos = [pos.coords.latitude, pos.coords.longitude]; renderSpots();
        toast(haversine(state.userPos, [VIRAC.lat, VIRAC.lng]) < 120 ? '📍 Sorted from your location' : 'You\'re outside Catanduanes — measuring from Virac');
      }, () => toast('Location is off — measuring from Virac Town Center'), { timeout: 8000, maximumAge: 60000 });
    }
  });
}

/* ============================================================
   TIME OF DAY — greeting + sky tint
   ============================================================ */
function skyNow() {
  const d = new Date(), h = d.getHours() + d.getMinutes() / 60;
  return h >= 5 && h < 8 ? 'dawn' : h >= 8 && h < 16.5 ? 'day' : h >= 16.5 && h < 19 ? 'dusk' : 'night';
}
function renderHello() {
  const h = new Date().getHours(), sky = skyNow();
  document.body.dataset.sky = sky;
  const word = h < 5 ? 'Hello' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  let emoji, tip;
  if (sky === 'dawn') { emoji = '🌅'; tip = 'Sunrise spots are waiting for you.'; }
  else if (sky === 'day') { emoji = h < 12 ? '☀️' : '🌴'; tip = h < 12 ? 'A great time to start exploring.' : 'Cool off at a waterfall or a beach?'; }
  else if (sky === 'dusk') { emoji = '🌇'; tip = 'Golden hour — chase a sunset view.'; }
  else { emoji = '🌙'; tip = 'Plan tomorrow\'s adventure.'; }
  $('#hello-line').innerHTML = `<b>${emoji} ${word}!</b><span>${tip}</span>`;
}
setInterval(renderHello, 5 * 60 * 1000);

/* ============================================================
   PARALLAX — card photos drift slightly while scrolling
   ============================================================ */
function applyParallax() {
  const vh = innerHeight;
  $$('#spot-grid .card').forEach(c => {
    const r = c.getBoundingClientRect();
    if (r.bottom < 0 || r.top > vh) return;
    const off = ((r.top + r.height / 2) - vh / 2) / vh;
    c.style.setProperty('--py', (off * -26).toFixed(1) + 'px');
  });
}
let pxRaf = 0;
$$('.page-scroll')[0].addEventListener('scroll', () => {
  if (!pxRaf) pxRaf = requestAnimationFrame(() => { pxRaf = 0; applyParallax(); });
}, { passive: true });

/* ============================================================
   SPOT PHOTOS — hero image or swipeable gallery
   ============================================================ */
function renderHero(s) {
  const ph = photosOf(s), hero = $('#spot-hero');
  if (!ph.length) { hero.innerHTML = `<span class="spot-hero-emoji" aria-hidden="true">${s.emoji}</span>`; return; }
  if (ph.length === 1) { hero.innerHTML = ''; return; }
  hero.innerHTML = `<div class="gal">${ph.map(p => `<div class="gal-slide" style="background-image:url('${esc(p)}')"></div>`).join('')}</div>
    <div class="gal-dots">${ph.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>`;
  const g = hero.querySelector('.gal'), dots = [...hero.querySelectorAll('.gal-dots i')];
  g.addEventListener('scroll', () => {
    const i = Math.round(g.scrollLeft / g.clientWidth);
    dots.forEach((d, k) => d.classList.toggle('on', k === i));
  }, { passive: true });
}

/* ============================================================
   MAP LEGEND — show / hide pins by category
   ============================================================ */
const hiddenGroups = new Set();
function renderLegend() {
  if (!map) return;
  $('#map-legend').innerHTML = CATS.filter(c => c.id !== 'All' && c.id !== 'Saved').map(c =>
    `<button class="lg-btn ${hiddenGroups.has(c.id) ? 'off' : ''}" data-g="${c.id}" style="--pc:${GROUP_COLOR[c.id]}"><i></i>${c.id}</button>`).join('');
}
$('#map-legend').addEventListener('click', e => {
  const b = e.target.closest('[data-g]'); if (!b || !map) return;
  const g = b.dataset.g;
  if (hiddenGroups.has(g)) hiddenGroups.delete(g); else hiddenGroups.add(g);
  SPOTS.filter(s => s.group === g).forEach(s => {
    const m = markers[s.id]; if (!m) return;
    if (hiddenGroups.has(g)) map.removeLayer(m); else m.addTo(map);
  });
  renderLegend();
});

/* ============================================================
   ACHIEVEMENTS
   ============================================================ */
const flags = store.get('ec_flags', {});
const unlocked = new Set(store.get('ec_ach', []));
const stampedIn = g => SPOTS.filter(s => state.stamps.has(s.id) && s.group === g).length;
const stampedTowns = () => new Set(SPOTS.filter(s => state.stamps.has(s.id)).map(s => s.town)).size;

const ACH = [
  { id: 'first',    emoji: '📍', name: 'First Stamp',      desc: 'Collect your first stamp',          goal: 1,  val: () => state.stamps.size },
  { id: 'half',     emoji: '🧭', name: 'Halfway There',    desc: 'Explore 15 spots',                  goal: 15, val: () => state.stamps.size },
  { id: 'all',      emoji: '🏆', name: 'Island Complete',  desc: 'Explore every spot',                goal: SPOTS.length, val: () => state.stamps.size },
  { id: 'beach',    emoji: '🏖️', name: 'Beach Hopper',     desc: 'Stamp 3 beaches',                   goal: 3,  val: () => stampedIn('Beaches') },
  { id: 'falls',    emoji: '💦', name: 'Waterfall Hunter', desc: 'Stamp 3 waterfalls',                goal: 3,  val: () => stampedIn('Waterfalls') },
  { id: 'view',     emoji: '⛰️', name: 'View Chaser',      desc: 'Stamp 3 viewpoints',                goal: 3,  val: () => stampedIn('Viewpoints') },
  { id: 'lagoon',   emoji: '💎', name: 'Lagoon Diver',     desc: 'Stamp both lagoons',                goal: 2,  val: () => stampedIn('Lagoons') },
  { id: 'eco',      emoji: '🌿', name: 'Eco Warrior',      desc: 'Stamp all 3 eco-parks',             goal: 3,  val: () => stampedIn('Eco-Parks') },
  { id: 'heritage', emoji: '⛪', name: 'History Buff',     desc: 'Stamp 3 heritage sites',            goal: 3,  val: () => stampedIn('Heritage') },
  { id: 'towns',    emoji: '🗺️', name: 'Town Hopper',      desc: 'Stamp spots in 5 different towns',  goal: 5,  val: stampedTowns },
  { id: 'saver',    emoji: '❤️', name: 'Trip Dreamer',     desc: 'Save 5 spots',                      goal: 5,  val: () => state.favs.size },
  { id: 'planner',  emoji: '🗓️', name: 'Trip Planner',     desc: 'Build an itinerary',                goal: 1,  val: () => flags.planner ? 1 : 0 },
  { id: 'quiz',     emoji: '🧠', name: 'Quiz Whiz',        desc: 'Score 5/5 in a game',               goal: 1,  val: () => flags.quiz ? 1 : 0 },
  { id: 'style',    emoji: '🎨', name: 'Style Icon',       desc: 'Change your theme',                 goal: 1,  val: () => flags.theme ? 1 : 0 }
];

function setFlag(k) {
  if (!flags[k]) { flags[k] = true; store.set('ec_flags', flags); }
  checkAchievements();
}
function checkAchievements() {
  const fresh = ACH.filter(a => !unlocked.has(a.id) && a.val() >= a.goal);
  if (!fresh.length) return;
  fresh.forEach(a => unlocked.add(a.id));
  store.set('ec_ach', [...unlocked]);
  fresh.forEach((a, i) => setTimeout(() => toast(`🏅 Achievement unlocked: ${a.name} ${a.emoji}`), 1600 + i * 2700));
  setTimeout(() => confetti(), 1600);
  if ($('#passport-modal').classList.contains('open')) renderPassport();
}

/* ============================================================
   ISLAND PASSPORT
   ============================================================ */
function renderPassport() {
  const n = state.stamps.size, total = SPOTS.length, C = 2 * Math.PI * 42;
  $('#pp-ring').innerHTML = `<svg viewBox="0 0 100 100" role="img" aria-label="${n} of ${total} spots explored">
    <circle class="r-bg" cx="50" cy="50" r="42"/>
    <circle class="r-fg" cx="50" cy="50" r="42" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${C.toFixed(1)}" transform="rotate(-90 50 50)" id="pp-arc"/>
    <text x="50" y="52" class="r-num">${n}</text><text x="50" y="66" class="r-of">of ${total}</text></svg>`;
  requestAnimationFrame(() => requestAnimationFrame(() => {
    const arc = $('#pp-arc'); if (arc) arc.style.strokeDashoffset = (C * (1 - n / total)).toFixed(1);
  }));
  $('#pp-name').textContent = 'Island Explorer';
  $('#pp-sub').textContent = n === total ? 'Every spot explored — island complete! 🏆' : `${n} of ${total} spots explored`;
  $('#pp-stamps').innerHTML = SPOTS.map((s, i) =>
    `<button class="stamp ${state.stamps.has(s.id) ? 'on' : ''}" data-spot="${s.id}" style="--rot:${((i * 37) % 13) - 6}deg" title="${esc(s.name)}">
      <span class="st-emoji">${state.stamps.has(s.id) ? s.emoji : '❔'}</span><small>${esc(s.name)}</small></button>`).join('');
  const done = ACH.filter(a => unlocked.has(a.id)).length;
  $('#pp-ach-count').textContent = `${done}/${ACH.length} unlocked`;
  $('#pp-ach').innerHTML = ACH.map(a => {
    const v = Math.min(a.val(), a.goal), ok = unlocked.has(a.id);
    return `<div class="ach ${ok ? 'done' : ''}"><span class="ach-e">${a.emoji}</span>
      <div><b>${esc(a.name)}</b><small>${esc(a.desc)}</small><div class="sc-bar"><i style="width:${(v / a.goal) * 100}%"></i></div></div>
      <span class="ach-n">${ok ? '✓' : `${v}/${a.goal}`}</span></div>`;
  }).join('');
}
function openPassport() { renderPassport(); openModal($('#passport-modal')); icons(); }
$('#pp-stamps').addEventListener('click', e => {
  const b = e.target.closest('[data-spot]'); if (!b) return;
  closeModal($('#passport-modal')); openSpot(b.dataset.spot);
});

/* Shareable passport picture (PNG) */
function sharePassport() {
  const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'), cs = getComputedStyle(document.documentElement), v = n => cs.getPropertyValue(n).trim() || '#06140f';
  const n = state.stamps.size, total = SPOTS.length;
  const F = 'Outfit, "Plus Jakarta Sans", system-ui, sans-serif', E = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';

  const bg = x.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, v('--forest-deep')); bg.addColorStop(0.55, v('--forest')); bg.addColorStop(1, v('--emerald'));
  x.fillStyle = bg; x.fillRect(0, 0, W, H);
  const glow = (cx, cy, r, col) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H); };
  glow(930, 120, 620, `rgba(${v('--sand-rgb')},.28)`); glow(100, 1260, 680, `rgba(${v('--teal-rgb')},.38)`);

  x.textAlign = 'center';
  x.fillStyle = v('--sand'); x.font = `700 32px ${F}`; x.fillText('I S L A N D   P A S S P O R T', W / 2, 105);
  x.fillStyle = v('--text'); x.font = `800 78px ${F}`; x.fillText('EXPLORE CATANDUANES', W / 2, 200);
  x.fillStyle = v('--muted'); x.font = `500 32px ${F}`; x.fillText('The Happy Island', W / 2, 250);
  x.fillStyle = v('--sand-soft'); x.font = `700 50px ${F}`; x.fillText('Island Explorer', W / 2, 340);

  const cx = W / 2, cy = 560, r = 150;                         // progress ring
  x.lineWidth = 34; x.lineCap = 'round';
  x.strokeStyle = 'rgba(255,255,255,.14)'; x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.stroke();
  if (n > 0) { x.strokeStyle = v('--sand'); x.beginPath(); x.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (n / total)); x.stroke(); }
  x.fillStyle = v('--text'); x.font = `800 120px ${F}`; x.fillText(String(n), cx, cy + 30);
  x.fillStyle = v('--muted'); x.font = `600 30px ${F}`; x.fillText(`of ${total} spots`, cx, cy + 80);

  const cols = 10, cell = (W - 120) / cols, gx = 60, gy = 900;   // stamp grid
  SPOTS.forEach((s, i) => {
    const ex = gx + (i % cols) * cell + cell / 2, ey = gy + Math.floor(i / cols) * cell + cell / 2, on = state.stamps.has(s.id);
    x.globalAlpha = on ? 1 : 0.2; x.font = `50px ${E}`; x.fillStyle = v('--text'); x.fillText(s.emoji, ex, ey + 18);
    if (on) { x.strokeStyle = v('--sand'); x.lineWidth = 3; x.beginPath(); x.arc(ex, ey, cell / 2 - 6, 0, Math.PI * 2); x.stroke(); }
  });
  x.globalAlpha = 1;
  x.fillStyle = v('--muted'); x.font = `600 30px ${F}`;
  x.fillText(`${ACH.filter(a => unlocked.has(a.id)).length}/${ACH.length} achievements`, W / 2, 1255);
  x.fillStyle = v('--sand'); x.font = `700 28px ${F}`; x.fillText('EXPLORE CATANDUANES', W / 2, 1305);

  c.toBlob(async blob => {
    if (!blob) return toast('Could not create the image');
    const file = new File([blob], 'my-catanduanes-passport.png', { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: 'My Catanduanes Passport', text: `I've explored ${n}/${total} spots in Catanduanes! 🌴` }); return; }
      catch (e) { if (e && e.name === 'AbortError') return; }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    toast('📸 Passport image saved');
  }, 'image/png');
}
$('#pp-share').addEventListener('click', sharePassport);

/* ============================================================
   TRIP PLANNER — groups saved spots into days, adds up budgets
   ============================================================ */
const plan = { per: 3, days: [] };
function buildPlan() {
  const left = SPOTS.filter(s => state.favs.has(s.id)).sort((a, b) => b.lat - a.lat);   // start in the north
  const days = [];
  while (left.length) {
    const day = [left.shift()];
    while (day.length < plan.per && left.length) {                                    // add the nearest spot within 25 km
      const last = day[day.length - 1]; let bi = -1, bd = Infinity;
      left.forEach((s, i) => { const d = haversine([last.lat, last.lng], [s.lat, s.lng]); if (d < bd) { bd = d; bi = i; } });
      if (bd > 25) break;
      day.push(left.splice(bi, 1)[0]);
    }
    days.push(day);
  }
  return days;
}
function renderPlanner() {
  $('#pl-per').textContent = plan.per;
  const days = plan.days = buildPlan(), box = $('#pl-days');
  if (!days.length) {
    $('#pl-summary').innerHTML = '';
    box.innerHTML = '<div class="pl-empty">🗺️<p>No saved spots yet.<br>Tap the ❤️ on any spot card and it will show up here.</p></div>';
    $('#pl-copy').disabled = true; return;
  }
  $('#pl-copy').disabled = false;
  let tl = 0, th = 0, count = 0;
  box.innerHTML = days.map((day, di) => {
    const lo = Math.max(...day.map(s => s.low)), hi = Math.max(...day.map(s => s.high)); tl += lo; th += hi; count += day.length;
    return `<div class="pl-day"><div class="pl-day-head">Day ${di + 1}<span>${peso(lo)} – ${peso(hi)}</span></div>` +
      day.map((s, i) => {
        const leg = i ? ` · ≈${Math.round(haversine([day[i - 1].lat, day[i - 1].lng], [s.lat, s.lng]) * 1.35)} km from previous` : '';
        return `<div class="pl-stop"><span class="pl-n">${i + 1}</span><div><b>${esc(s.name)}</b><small>${esc(s.town)}${leg}</small></div><button class="btn-ghost" data-go="${s.id}">Go</button></div>`;
      }).join('') + '</div>';
  }).join('');
  $('#pl-summary').innerHTML = `<div class="fact"><small>Saved spots</small><b>${count} in ${days.length} day${days.length > 1 ? 's' : ''}</b></div>
    <div class="fact"><small>Estimated budget</small><b>${peso(tl)} – ${peso(th)}</b></div>`;
  setFlag('planner');
}
function openPlanner() { renderPlanner(); openModal($('#planner-modal')); icons(); }
$('#pl-minus').addEventListener('click', () => { if (plan.per > 1) { plan.per--; renderPlanner(); } });
$('#pl-plus').addEventListener('click', () => { if (plan.per < 5) { plan.per++; renderPlanner(); } });
$('#pl-days').addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) { closeModal($('#planner-modal')); goSpot(b.dataset.go); } });
$('#pl-browse').addEventListener('click', () => { closeModal($('#planner-modal')); goTo(0); });
$('#pl-copy').addEventListener('click', async () => {
  const lines = ['My Catanduanes trip 🌴'];
  plan.days.forEach((day, di) => {
    lines.push('', `Day ${di + 1} (${peso(Math.max(...day.map(s => s.low)))} – ${peso(Math.max(...day.map(s => s.high)))})`);
    day.forEach((s, i) => lines.push(`${i + 1}. ${s.name} — ${s.town}`));
  });
  const text = lines.join('\n');
  try { await navigator.clipboard.writeText(text); }
  catch (e) { const t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); } catch (_) {} t.remove(); }
  toast('📋 Itinerary copied');
});

/* ============================================================
   PLAY & LEARN — two 5-question games
   ============================================================ */
const quiz = { game: null, qs: [], i: 0, score: 0, locked: false };
const shuffle = a => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
const quizBest = () => store.get('ec_quiz', {});

function maskNames(text) {            // hide every spot name inside a description
  let out = text;
  [...SPOTS].sort((a, b) => b.name.length - a.name.length).forEach(s => {
    out = out.replace(new RegExp(s.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), '____');
  });
  return out;
}
function makeSpotQs() {
  return shuffle(SPOTS).slice(0, 5).map(s => {
    const same = shuffle(SPOTS.filter(x => x !== s && x.group === s.group)).slice(0, 2);
    const other = shuffle(SPOTS.filter(x => x !== s && x.group !== s.group)).slice(0, 3 - same.length);
    return { prompt: `Which spot is this? “${maskNames(s.desc)}”`, clue: `📍 ${s.town} · ${s.cat}`, opts: shuffle([s, ...same, ...other]).map(x => x.name), answer: s.name };
  });
}
function makePhraseQs() {
  return shuffle(PHRASES).slice(0, 5).map(p => ({
    prompt: `What does “${p.t}” mean?`, clue: `Say it: ${p.s}`,
    opts: shuffle([p.m, ...shuffle(PHRASES.filter(x => x.m !== p.m).map(x => x.m)).slice(0, 3)]), answer: p.m
  }));
}
function showQuizView(id) { ['quiz-menu', 'quiz-play', 'quiz-end'].forEach(v => $('#' + v).classList.toggle('hidden', v !== id)); }
function openQuiz() {
  const b = quizBest(), parts = [];
  if (b.spots != null) parts.push(`Guess the Spot best: ${b.spots}/5`);
  if (b.phrases != null) parts.push(`Phrases best: ${b.phrases}/5`);
  $('#quiz-best').textContent = parts.join(' · ');
  showQuizView('quiz-menu'); openModal($('#quiz-modal'));
}
function startGame(game) {
  Object.assign(quiz, { game, qs: game === 'spots' ? makeSpotQs() : makePhraseQs(), i: 0, score: 0, locked: false });
  showQuizView('quiz-play'); renderQuestion();
}
function renderQuestion() {
  const q = quiz.qs[quiz.i]; quiz.locked = false;
  $('#quiz-q').textContent = `Question ${quiz.i + 1}/${quiz.qs.length}`;
  $('#quiz-score').textContent = `Score ${quiz.score}`;
  $('#quiz-fill').style.width = (quiz.i / quiz.qs.length) * 100 + '%';
  $('#quiz-prompt').textContent = q.prompt; $('#quiz-clue').textContent = q.clue;
  $('#quiz-opts').innerHTML = q.opts.map((o, i) => `<button class="q-opt" data-i="${i}">${esc(o)}</button>`).join('');
  $('#quiz-next').classList.add('hidden');
}
$('#quiz-opts').addEventListener('click', e => {
  const b = e.target.closest('.q-opt'); if (!b || quiz.locked) return;
  quiz.locked = true;
  const q = quiz.qs[quiz.i], ok = q.opts[+b.dataset.i] === q.answer;
  if (ok) quiz.score++;
  $$('#quiz-opts .q-opt').forEach(o => { o.disabled = true; if (q.opts[+o.dataset.i] === q.answer) o.classList.add('right'); });
  if (!ok) b.classList.add('wrong');
  $('#quiz-score').textContent = `Score ${quiz.score}`;
  $('#quiz-next').textContent = quiz.i === quiz.qs.length - 1 ? 'See results' : 'Next question';
  $('#quiz-next').classList.remove('hidden');
});
$('#quiz-next').addEventListener('click', () => {
  if (quiz.i < quiz.qs.length - 1) { quiz.i++; renderQuestion(); } else finishGame();
});
function finishGame() {
  const n = quiz.score, total = quiz.qs.length, b = quizBest();
  if ((b[quiz.game] == null || n > b[quiz.game])) { b[quiz.game] = n; store.set('ec_quiz', b); }
  const [emoji, title] = n === total ? ['🏆', 'Perfect score!'] : n >= 4 ? ['🌟', 'Island expert!'] : n >= 3 ? ['🌴', 'Getting there!'] : ['🧭', 'Keep exploring!'];
  $('#quiz-emoji').textContent = emoji; $('#quiz-title').textContent = title;
  $('#quiz-result').textContent = `You got ${n} of ${total} right.`;
  $('#quiz-fill').style.width = '100%';
  showQuizView('quiz-end');
  if (n >= 4) confetti();
  if (n === total) setFlag('quiz');
}
$$('#quiz-menu [data-game]').forEach(b => b.addEventListener('click', () => startGame(b.dataset.game)));
$('#quiz-again').addEventListener('click', () => startGame(quiz.game));
$('#quiz-menu-btn').addEventListener('click', openQuiz);

/* ============================================================
   MENU / QUICK-ACTION BUTTONS
   ============================================================ */
$('#qa-passport').addEventListener('click', openPassport);
$('#qa-planner').addEventListener('click', openPlanner);
$('#qa-play').addEventListener('click', openQuiz);
$('#menu-passport').addEventListener('click', () => { closeMenu(); openPassport(); });
$('#menu-planner').addEventListener('click', () => { closeMenu(); openPlanner(); });
$('#menu-play').addEventListener('click', () => { closeMenu(); openQuiz(); });

/* ============================================================
   INSTALL + OFFLINE (needs the site to be served over https)
   ============================================================ */
let installEvent = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvent = e; $('#menu-install').classList.remove('hidden'); });
window.addEventListener('appinstalled', () => { installEvent = null; $('#menu-install').classList.add('hidden'); toast('🎉 App installed'); });
$('#menu-install').addEventListener('click', async () => {
  closeMenu(); if (!installEvent) return;
  installEvent.prompt(); try { await installEvent.userChoice; } catch (e) {}
  installEvent = null; $('#menu-install').classList.add('hidden');
});
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

/* ============================================================
   FX — fireflies + confetti
   ============================================================ */
(function fireflies() {
  const c = $('#fireflies'), x = c.getContext('2d'); let W, H, dots = [];
  const size = () => { W = c.width = innerWidth; H = c.height = innerHeight; dots = Array.from({ length: Math.min(60, Math.floor(W / 22)) }, () => ({ x: Math.random() * W, y: Math.random() * H, r: Math.random() * 2 + .6, vx: (Math.random() - .5) * .25, vy: -Math.random() * .35 - .05, p: Math.random() * 6 })); };
  size(); addEventListener('resize', size);
  (function loop(t) {
    if (!welcome.classList.contains('up')) {
      x.clearRect(0, 0, W, H);
      dots.forEach(d => {
        d.x += d.vx + Math.sin(t / 1500 + d.p) * .2; d.y += d.vy;
        if (d.y < -10) { d.y = H + 10; d.x = Math.random() * W; }
        x.beginPath(); x.fillStyle = `rgba(232,184,109,${.35 + .45 * Math.sin(t / 600 + d.p) ** 2})`;
        x.shadowColor = '#e8b86d'; x.shadowBlur = 12; x.arc(d.x, d.y, d.r, 0, 7); x.fill();
      });
    }
    requestAnimationFrame(loop);
  })(0);
})();

function confetti() {
  const c = $('#confetti'), x = c.getContext('2d'); c.width = innerWidth; c.height = innerHeight;
  const cols = ['#e8b86d', '#1d8a7e', '#246a4e', '#f6dba8', '#7fe3d3', '#ff8d8d'];
  const ps = Array.from({ length: 140 }, () => ({ x: innerWidth / 2, y: innerHeight * .55, vx: (Math.random() - .5) * 16, vy: -Math.random() * 16 - 4, s: Math.random() * 7 + 4, r: Math.random() * 6, vr: (Math.random() - .5) * .4, c: cols[Math.floor(Math.random() * cols.length)] }));
  let f = 0;
  (function tick() {
    x.clearRect(0, 0, c.width, c.height);
    ps.forEach(p => { p.vy += .4; p.x += p.vx; p.y += p.vy; p.r += p.vr; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 3, p.s, p.s / 1.6); x.restore(); });
    if (++f < 150) requestAnimationFrame(tick); else x.clearRect(0, 0, c.width, c.height);
  })();
}

/* ============================================================
   JAVA BRIDGE — talks to server/Server.java when it is running.
   Without it (plain static hosting) everything still works from
   the data inside this file + photos/manifest.json.
   ============================================================ */
const API = window.EC_API ? window.EC_API.replace(/\/?$/, '/') : '';   // '' = same server, or e.g. 'http://localhost:8080/'
const bridge = { ok: false };

async function getJSON(url, ms = 6000) {
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(url, { signal: ctl.signal, cache: 'no-store' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.json();
  } finally { clearTimeout(to); }
}

function applyRemoteSpots(list) {
  if (!Array.isArray(list) || !list.length) return;
  list.forEach(r => {
    let s = spotById(r.id);
    if (!s) { s = { id: r.id }; SPOTS.push(s); }
    ['name', 'town', 'cat', 'group', 'emoji', 'lat', 'lng', 'budget', 'desc', 'photos'].forEach(k => { if (r[k] != null) s[k] = r[k]; });
    parseBudget(s);
  });
}
function applyPhotos(map) {
  if (!map || typeof map !== 'object') return;
  SPOTS.forEach(s => { if (Array.isArray(map[s.id]) && map[s.id].length) s.photos = map[s.id]; });
}
function refreshSpotUi() {
  initTownFilter(); renderChips(); renderSpots(); buildDestSelect(); renderSotd(); buildCover();
  $('#pill-spots').textContent = `${SPOTS.length} Spots`;
}
async function connectBridge() {
  try { const h = await getJSON(API + 'api/health', 2500); bridge.ok = !!(h && h.ok); } catch (e) { bridge.ok = false; }
  document.documentElement.dataset.java = bridge.ok ? 'on' : 'off';
  $('#cover-tip').textContent = bridge.ok ? '🟢 Connected to the Java server' : '';
  try {
    if (bridge.ok) applyRemoteSpots(await getJSON(API + 'api/spots'));
    else applyPhotos(await getJSON('photos/manifest.json'));
  } catch (e) { /* no photos yet, cards keep their gradient + emoji */ }
  refreshSpotUi();
  loadWeather(false);
}

/* ============================================================
   WEATHER — real temperature for where the visitor is
   (GPS → Open-Meteo; falls back to Virac when location is off)
   ============================================================ */
const WMO = [
  [[0], '☀️', '🌙', 'Clear'], [[1], '🌤️', '🌙', 'Mostly clear'], [[2], '⛅', '☁️', 'Partly cloudy'], [[3], '☁️', '☁️', 'Overcast'],
  [[45, 48], '🌫️', '🌫️', 'Fog'], [[51, 53, 55, 56, 57], '🌦️', '🌧️', 'Drizzle'], [[61, 63, 65, 66, 67], '🌧️', '🌧️', 'Rain'],
  [[71, 73, 75, 77, 85, 86], '❄️', '❄️', 'Snow'], [[80, 81, 82], '🌦️', '🌧️', 'Showers'], [[95, 96, 99], '⛈️', '⛈️', 'Thunderstorm']
];
function wmo(code, isDay) {
  const m = WMO.find(x => x[0].includes(code));
  return m ? { ico: isDay ? m[1] : m[2], label: m[3] } : { ico: '🌡️', label: 'Weather' };
}
const wx = { lat: VIRAC.lat, lng: VIRAC.lng, place: 'Virac', live: false, data: null };

async function fetchWeather(lat, lng) {
  if (bridge.ok) { try { return await getJSON(`${API}api/weather?lat=${lat}&lng=${lng}`, 9000); } catch (e) { /* Java couldn't reach the weather service — ask it directly */ } }
  const [w, g] = await Promise.all([
    getJSON(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,is_day&timezone=auto`, 9000),
    getJSON(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`, 5000).catch(() => null)
  ]);
  const c = w.current || {};
  return {
    temp: c.temperature_2m, feels: c.apparent_temperature, humidity: c.relative_humidity_2m, wind: c.wind_speed_10m,
    code: c.weather_code, isDay: c.is_day === 1, place: g ? (g.city || g.locality || g.principalSubdivision || '') : ''
  };
}
function renderWeather() {
  const d = wx.data, pill = $('#weather');
  pill.classList.toggle('loading', !d);
  if (!d || d.temp == null) return;
  const m = wmo(d.code, d.isDay);
  $('#w-ico').textContent = m.ico; $('#w-temp').textContent = `${Math.round(d.temp)}°C`; $('#w-desc').innerHTML = `&nbsp;${esc(m.label)}`;
  pill.title = `${wx.place}${wx.live ? '' : ' (location off)'} · feels like ${Math.round(d.feels)}°C · tap to refresh`;
}
async function loadWeather(announce) {
  $('#weather').classList.add('loading');
  try {
    const d = await fetchWeather(wx.lat, wx.lng);
    wx.place = d.place || wx.place || 'your area'; wx.data = d; store.set('ec_wx', { t: Date.now(), lat: wx.lat, lng: wx.lng, place: wx.place, d });
    renderWeather();
    if (announce) { const m = wmo(d.code, d.isDay); toast(`${m.ico} ${wx.place}: ${Math.round(d.temp)}°C, ${m.label.toLowerCase()} · feels ${Math.round(d.feels)}°C · humidity ${Math.round(d.humidity)}%`); }
  } catch (e) {
    $('#weather').classList.remove('loading');
    if (announce) toast('Could not get the weather — check your connection');
  }
}
/* ask the phone where it is, then load the weather there */
function locateWeather(announce) {
  if (!navigator.geolocation) return loadWeather(announce);
  navigator.geolocation.getCurrentPosition(pos => {
    wx.lat = pos.coords.latitude; wx.lng = pos.coords.longitude; wx.live = true; wx.place = '';
    loadWeather(announce);
  }, () => { wx.live = false; wx.lat = VIRAC.lat; wx.lng = VIRAC.lng; wx.place = 'Virac'; loadWeather(announce); },
  { timeout: 8000, maximumAge: announce ? 0 : 10 * 60 * 1000 });
}
$('#weather').addEventListener('click', () => locateWeather(true));
setInterval(() => loadWeather(false), 10 * 60 * 1000);
(function showCachedWeather() {                       // instant value from the last visit
  const c = store.get('ec_wx', null);
  if (c && c.d && Date.now() - c.t < 3 * 3600e3) { wx.lat = c.lat; wx.lng = c.lng; wx.place = c.place; wx.data = c.d; renderWeather(); }
})();

/* ============================================================
   SPOT OF THE DAY (same spot all day, changes at midnight)
   ============================================================ */
function renderSotd() {
  const d = new Date(), day = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5), s = SPOTS[day % SPOTS.length];
  $('#sotd').innerHTML = `<div class="sotd-bg" style="background-image:${bgFor(s)}"></div>${photosOf(s).length ? '' : `<span class="sotd-emoji" aria-hidden="true">${s.emoji}</span>`}
    <div class="sotd-body"><small>Spot of the day</small><b>${esc(s.name)}</b><span class="sotd-sub">📍 ${esc(s.town)} · 💰 ${esc(s.budget)}</span></div>`;
  $('#sotd').onclick = () => openSpot(s.id);
}

/* ============================================================
   COVER — floating photos of Catanduanes' spots
   ============================================================ */
// x, y = % of the screen · s = size · r = tilt · depth = parallax strength · blur/op = far-away look
const FLOAT_SLOTS = [
  { x: 4,  y: 4,  s: 26, r: -8, depth: 1.3, d: 9 },  { x: 60, y: 2,  s: 30, r: 6,  depth: 1.5, d: 11 },
  { x: 78, y: 24, s: 22, r: 10, depth: 0.7, d: 10, blur: 1.2, op: 0.75 }, { x: -6, y: 28, s: 23, r: -12, depth: 0.7, d: 12, blur: 1.2, op: 0.75 },
  { x: 66, y: 70, s: 28, r: -6, depth: 1.4, d: 10 }, { x: 2,  y: 70, s: 30, r: 8,  depth: 1.6, d: 12 },
  { x: 38, y: 84, s: 22, r: -3, depth: 1.0, d: 9 },  { x: 82, y: 50, s: 18, r: 12, depth: 0.4, d: 13, blur: 2, op: 0.6 }
];
function buildCover() {
  const field = $('#float-field'); if (!field) return;
  const withPhoto = shuffle(SPOTS.filter(s => photosOf(s).length)), rest = shuffle(SPOTS.filter(s => !photosOf(s).length));
  const pick = [...withPhoto, ...rest].slice(0, FLOAT_SLOTS.length);
  field.innerHTML = pick.map((s, i) => {
    const k = FLOAT_SLOTS[i];
    return `<div class="fl" data-id="${s.id}" style="--x:${k.x};--y:${k.y};--s:${k.s};--r:${k.r};--depth:${k.depth};--d:${k.d}s;--i:${i};--z:${k.depth > 1 ? 3 : 1};--blur:${k.blur || 0}px;--op:${k.op || 1};--dx:${6 + i * 2}px;--dy:${12 + (i % 3) * 5}px">
      <figure style="background-image:${bgFor(s)}">${photosOf(s).length ? '' : `<span class="fl-emoji">${s.emoji}</span>`}<figcaption>${esc(s.name)}<br><span style="opacity:.75;font-weight:600">${esc(s.town)}</span></figcaption></figure></div>`;
  }).join('');
}
$('#float-field').addEventListener('click', e => {
  const f = e.target.closest('.fl'); if (!f) return;
  enterApp(); setTimeout(() => openSpot(f.dataset.id), 950);
});
(function coverParallax() {                           // cards drift with the pointer / phone tilt
  const field = $('#float-field'), set = (x, y) => { field.style.setProperty('--px', x.toFixed(1)); field.style.setProperty('--py', y.toFixed(1)); };
  welcome.addEventListener('pointermove', e => set((e.clientX / innerWidth - 0.5) * -36, (e.clientY / innerHeight - 0.5) * -36));
  window.addEventListener('deviceorientation', e => { if (e.gamma != null) set(Math.max(-30, Math.min(30, e.gamma)) * -0.9, Math.max(-30, Math.min(30, (e.beta || 0) - 40)) * -0.9); });
})();
(function bikolGreeting() {
  const h = new Date().getHours();
  $('#cover-bikol').textContent = h < 12 ? 'Marhay na kaagahon!' : h >= 18 ? 'Marhay na banggi!' : 'Marhay na aldaw!';
})();

/* ---------- init ---------- */
initTownFilter(); $('#pill-spots').textContent = `${SPOTS.length} Spots`; renderSotd(); buildCover();
applyTheme(store.get('ec_theme', 'happy'), false); renderThemeGrid();
initSort(); renderHello();
renderChips(); renderSpots(); renderTransitPills(); renderBoard(); showPhrase(false);
goTo(0); icons(); connectBridge();
window.addEventListener('load', icons);
})();
