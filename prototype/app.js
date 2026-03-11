// Simple state and persistence
const storageKey = 'staylocal:data:v1';
const appState = {
  role: 'tourist',
  homestays: [],
  attractions: [],
  bookings: [],
  users: [
    { id: 'u1', name: 'Admin', role: 'admin' },
    { id: 'u2', name: 'Ava Host', role: 'host' },
    { id: 'u3', name: 'Liam Traveller', role: 'tourist' },
    { id: 'u4', name: 'Noah Guide', role: 'guide' },
  ],
  tips: [],
};

function loadState(){
  const raw = localStorage.getItem(storageKey);
  if(!raw){ seedData(); return; }
  try{ Object.assign(appState, JSON.parse(raw)); }
  catch{ seedData(); }
}

function saveState(){
  localStorage.setItem(storageKey, JSON.stringify(appState));
}

function seedData(){
  appState.homestays = [
    { id:'s1', title:'Cozy Heritage Home', city:'Jaipur', price:35, beds:2, host:'Ava Host', amenities:['WiFi','AC'], rating:4.7 },
    { id:'s2', title:'Backwater Cottage', city:'Alleppey', price:28, beds:1, host:'Ava Host', amenities:['Breakfast','Lake View'], rating:4.5 },
    { id:'s3', title:'Mountain Homestay', city:'Manali', price:55, beds:3, host:'Ava Host', amenities:['Heater','WiFi'], rating:4.9 },
    { id:'s4', title:'Beachside Shack', city:'Goa', price:42, beds:2, host:'Ava Host', amenities:['Beach','Bike'], rating:4.6 },
  ];
  appState.attractions = [
    { id:'a1', title:'Amber Fort', city:'Jaipur', type:'Heritage', distanceKm:5 },
    { id:'a2', title:'Backwater Cruise', city:'Alleppey', type:'Nature', distanceKm:2 },
    { id:'a3', title:'Solang Valley', city:'Manali', type:'Adventure', distanceKm:12 },
    { id:'a4', title:'Baga Beach', city:'Goa', type:'Beach', distanceKm:1 },
  ];
  appState.bookings = [];
  appState.tips = [
    { id:'t1', city:'Jaipur', by:'Noah Guide', text:'Visit early morning to avoid crowds at Amber Fort.' },
  ];
  saveState();
}

// DOM helpers
const $ = (sel, root=document) => root.querySelector(sel);
const $$ = (sel, root=document) => Array.from(root.querySelectorAll(sel));

function showToast(message){
  const t = $('#toast');
  t.textContent = message;
  t.hidden = false;
  clearTimeout(showToast._id);
  showToast._id = setTimeout(()=> t.hidden = true, 2200);
}

// Rendering
function render(){
  // tabs
  $$('.role-tabs .tab').forEach(btn => btn.classList.toggle('is-active', btn.dataset.role === appState.role));
  $$('.view').forEach(v => {
    const isActive = v.id === `view-${appState.role}`;
    v.classList.toggle('is-active', isActive);
    v.toggleAttribute('hidden', !isActive);
  });

  renderTourist();
  renderHost();
  renderGuide();
  renderAdmin();
}

function renderTourist(){
  if(appState.role !== 'tourist') return;
  const list = $('#homestayList');
  const q = ($('#searchInput')?.value || '').toLowerCase();
  const price = $('#priceFilter')?.value || '';
  const items = appState.homestays.filter(s => {
    const matchesQ = [s.title, s.city, s.host, ...(s.amenities||[])].join(' ').toLowerCase().includes(q);
    const p = s.price;
    const matchesP = !price || (price==='low'&&p<35) || (price==='mid'&&p>=35&&p<50) || (price==='high'&&p>=50);
    return matchesQ && matchesP;
  });
  list.innerHTML = items.map(cardStay).join('') || emptyState('No homestays match your search.');

  const cityCounts = new Map();
  items.forEach(s => cityCounts.set(s.city, (cityCounts.get(s.city)||0)+1));
  const city = items[0]?.city || 'Jaipur';
  const attractions = appState.attractions.filter(a => a.city===city);
  $('#attractionList').innerHTML = attractions.map(cardAttraction).join('') || emptyState('No attractions.');

  // bind card actions
  $$('#homestayList .btn.book').forEach(btn => btn.addEventListener('click', () => openBooking(btn.dataset.id)));
}

function cardStay(s){
  return `<li class="card">
    <div class="media"></div>
    <div class="content">
      <h3>${s.title}</h3>
      <div class="meta">
        <span>📍 ${s.city}</span>
        <span>⭐ ${s.rating}</span>
        <span class="price">$${s.price}/night</span>
      </div>
      <div class="meta">Host: ${s.host} · ${s.beds} beds · ${s.amenities.join(', ')}</div>
      <div class="actions">
        <button class="btn primary book" data-id="${s.id}">Book</button>
        <button class="btn" onclick="navigator.clipboard.writeText('https://maps.google.com/?q=${encodeURIComponent(s.city)}');showToast('Map link copied')">Map</button>
      </div>
    </div>
  </li>`;
}

function cardAttraction(a){
  return `<li class="card">
    <div class="media"></div>
    <div class="content">
      <h3>${a.title}</h3>
      <div class="meta">${a.city} · ${a.type} · ${a.distanceKm} km</div>
    </div>
  </li>`;
}

function emptyState(text){
  return `<li class="card"><div class="content"><div class="meta">${text}</div></div></li>`;
}

// Booking flow
let bookingStayId = null;
function openBooking(stayId){
  bookingStayId = stayId;
  $('#bookingDialog').showModal();
}

$('#bookingForm')?.addEventListener('submit', (e)=>{
  e.preventDefault();
  const checkIn = $('#checkIn').value;
  const checkOut = $('#checkOut').value;
  const guests = parseInt($('#numGuests').value, 10);
  if(!checkIn || !checkOut || isNaN(guests)) return;
  const stay = appState.homestays.find(s=>s.id===bookingStayId);
  appState.bookings.push({ id: `b${Date.now()}`, stayId: stay.id, stayTitle: stay.title, city: stay.city, guest: 'Liam Traveller', guests, checkIn, checkOut, status:'requested' });
  saveState();
  $('#bookingDialog').close();
  showToast('Booking request sent');
  render();
});

// Host view
function renderHost(){
  if(appState.role !== 'host') return;
  const myStays = appState.homestays.filter(s=>s.host==='Ava Host');
  $('#hostStayList').innerHTML = myStays.map(s => `<li class="card"><div class="media"></div><div class="content"><h3>${s.title}</h3><div class="meta">${s.city} · $${s.price}/night</div><div class="actions"><button class="btn" data-id="${s.id}" data-act="edit">Edit</button><button class="btn danger" data-id="${s.id}" data-act="remove">Remove</button></div></div></li>`).join('') || emptyState('No homestays yet. Add one!');

  const myBookings = appState.bookings.filter(b => myStays.some(s=>s.id===b.stayId));
  $('#hostBookingList').innerHTML = myBookings.map(b => `<li class="card"><div class="content"><h3>${b.stayTitle}</h3><div class="meta">${b.checkIn} → ${b.checkOut} · ${b.guests} guests</div><div class="actions"><button class="btn primary" data-id="${b.id}" data-act="approve">Approve</button><button class="btn" data-id="${b.id}" data-act="reject">Reject</button></div></div></li>`).join('') || emptyState('No booking requests yet.');

  // actions
  $('#addStayBtn')?.addEventListener('click', ()=>{
    const title = prompt('Title');
    const city = prompt('City');
    const price = Number(prompt('Price per night'))||30;
    if(!title||!city) return;
    appState.homestays.push({ id:`s${Date.now()}`, title, city, price, beds:2, host:'Ava Host', amenities:['WiFi'], rating:4.5 });
    saveState();
    render();
    showToast('Homestay added');
  }, { once:true });

  $('#hostStayList')?.addEventListener('click', (e)=>{
    const btn = e.target.closest('button'); if(!btn) return;
    const id = btn.dataset.id; const act = btn.dataset.act;
    if(act==='remove'){
      appState.homestays = appState.homestays.filter(s=>s.id!==id);
      saveState(); render(); showToast('Removed');
    } else if(act==='edit'){
      const stay = appState.homestays.find(s=>s.id===id);
      const price = Number(prompt('New price', stay.price))||stay.price;
      stay.price = price; saveState(); render(); showToast('Updated');
    }
  }, { once:true });

  $('#hostBookingList')?.addEventListener('click', (e)=>{
    const btn = e.target.closest('button'); if(!btn) return;
    const id = btn.dataset.id; const act = btn.dataset.act;
    const b = appState.bookings.find(x=>x.id===id);
    b.status = act==='approve' ? 'approved' : 'rejected';
    saveState(); render(); showToast(`Booking ${b.status}`);
  }, { once:true });
}

// Guide view
function renderGuide(){
  if(appState.role !== 'guide') return;
  $('#guideTips').innerHTML = appState.tips.map(t => `<li class="card"><div class="content"><h3>${t.city}</h3><div class="meta">By ${t.by}</div><p>${t.text}</p></div></li>`).join('') || emptyState('No tips yet. Share one!');
}

$('#addTipBtn')?.addEventListener('click', ()=>{
  const city = $('#guideCity').value.trim();
  const text = $('#guideTip').value.trim();
  if(!city || !text) return showToast('Add city and tip');
  appState.tips.unshift({ id:`t${Date.now()}`, city, text, by:'Noah Guide' });
  $('#guideCity').value=''; $('#guideTip').value='';
  saveState(); render(); showToast('Tip posted');
});

// Admin view
function renderAdmin(){
  if(appState.role !== 'admin') return;
  $('#adminListingList').innerHTML = appState.homestays.map(s => `<li class="card"><div class="content"><h3>${s.title}</h3><div class="meta">${s.city} · $${s.price}</div><div class="actions"><button class="btn danger" data-id="${s.id}" data-act="delete">Delete</button></div></div></li>`).join('') || emptyState('No listings.');
  $('#adminUserList').innerHTML = appState.users.map(u => `<li class="card"><div class="content"><h3>${u.name}</h3><div class="meta">${u.role}</div></div></li>`).join('');

  $('#adminListingList')?.addEventListener('click', (e)=>{
    const btn = e.target.closest('button'); if(!btn) return;
    const id = btn.dataset.id; appState.homestays = appState.homestays.filter(s=>s.id!==id);
    saveState(); render(); showToast('Listing deleted');
  }, { once:true });
}

// Role switching
function bindTabs(){
  $$('.role-tabs .tab').forEach(btn => btn.addEventListener('click', () => {
    appState.role = btn.dataset.role; saveState(); render();
  }));
  $('#searchInput')?.addEventListener('input', render);
  $('#priceFilter')?.addEventListener('change', render);
}

loadState();
bindTabs();
render();


