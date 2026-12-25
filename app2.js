/* صحتي — المشي والخريطة + الوصفات */
const WKEY = "sehaty.walk";
let W = { active: false, paused: false, points: [], km: 0, sec: 0, watchId: null, timer: null, startedAt: null };
let map = null, line = null, meMark = null, goalCircle = null, baseSat = null;

function onWalkTab() {
  initMap();
  setTimeout(() => { if (map) map.invalidateSize(); }, 250);
  renderWalk();
}
function initMap() {
  if (map || typeof L === "undefined") return;
  const home = [27.1816, 30.9700]; // المنفلوط
  map = L.map("map", { zoomControl: false, attributionControl: true }).setView(home, 15);
  const ESRI = "https://server.arcgisonline.com/ArcGIS/rest/services/";
  baseSat = L.tileLayer(ESRI + "World_Imagery/MapServer/tile/{z}/{y}/{x}", {
    maxZoom: 19, attribution: "© Esri, Maxar, Earthstar Geographics"
  }).addTo(map);
  // خلفية الخريطة: قمر صناعي (Esri) — بيشتغل من غير مفتاح وواضح في المنفلوط
  L.control.zoom({ position: "topleft" }).addTo(map);
  const Locate = L.Control.extend({
    options: { position: "topright" },
    onAdd: function () {
      const b = L.DomUtil.create("button", "leaflet-bar");
      b.innerHTML = "🎯"; b.title = "موقعي";
      b.style.cssText = "width:34px;height:34px;font-size:16px;cursor:pointer;background:#121b24;color:#fff;border:1px solid #243039;border-radius:10px";
      b.onclick = () => {
        if (!navigator.geolocation) return toast("جهازك مش بيدعم تحديد الموقع");
        navigator.geolocation.getCurrentPosition(p => {
          map.setView([p.coords.latitude, p.coords.longitude], 17);
          toast("دي حتة موقعك الحالي 📍");
        }, () => toast("مش قادر أوصل للموقع — اسمح بالـ Location"), { enableHighAccuracy: true, timeout: 12000 });
      };
      return b;
    }
  });
  map.addControl(new Locate());
  restoreWalk();
  if (!W.points.length) {
    // آخر مسار متسجل: افتح الخريطة عليه بدل ما تبدأ على مكان فاضي
    const prev = Object.values(S.days).flatMap(d => d.walks || []).filter(w => w.points && w.points.length).pop();
    if (prev) {
      const latlngs = prev.points.map(p => [p[0], p[1]]);
      line = L.polyline(latlngs, { color: "#5B8CFF", weight: 5, opacity: .8, dashArray: "6 8" }).addTo(map);
      map.fitBounds(line.getBounds(), { padding: [28, 28] });
      document.getElementById("wHint").textContent = "دي آخر مشية ليك. دوس ابدأ عشان نسجل مسار جديد.";
    }
  }
}
function restoreWalk() {
  try {
    const raw = localStorage.getItem(WKEY);
    if (!raw) return;
    const s = JSON.parse(raw);
    if (!s || !s.points || !s.points.length) return;
    W = Object.assign(W, s, { watchId: null, timer: null });
    W.active = true; W.paused = true;
    drawRoute(true);
    updateWalkUI();
    toast("لقيت مشية مفتوحة — دوس استكمال");
  } catch (e) { }
}
function saveWalkState() {
  try {
    if (!W.active || !W.points.length) { localStorage.removeItem(WKEY); return; }
    localStorage.setItem(WKEY, JSON.stringify({ active: W.active, paused: W.paused, points: W.points, km: W.km, sec: W.sec, startedAt: W.startedAt }));
  } catch (e) { }
}
function haversine(a, b) {
  const R = 6371000, t = x => x * Math.PI / 180;
  const dLat = t(b[0] - a[0]), dLon = t(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(t(a[0])) * Math.cos(t(b[0])) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
function toggleWalk() {
  if (!W.active) startWalk();
  else if (W.paused) resumeWalk();
  else pauseWalk();
}
function startWalk() {
  if (!navigator.geolocation) return toast("جهازك مش بيدعم تحديد الموقع");
  W = { active: true, paused: false, points: [], km: 0, sec: 0, watchId: null, timer: null, startedAt: Date.now() };
  if (map) { if (line) { map.removeLayer(line); line = null; } }
  document.getElementById("wHint").textContent = "بندور على موقعك… اسمح بالـ Location لو ظهرلك سؤال.";
  navigator.geolocation.getCurrentPosition(p => {
    addPoint(p, true);
    if (map) map.setView([p.coords.latitude, p.coords.longitude], 17);
    watch();
    document.getElementById("wHint").textContent = "سيب الشاشة مفتوحة أثناء المشي — الآيفون بيوقف تحديد الموقع لو قفلت الصفحة.";
  }, err => {
    W.active = false;
    document.getElementById("wHint").textContent = "مش قادر أوصل للموقع. من Settings › Safari › Location اسمح للموقع، أو استخدم الإضافة اليدوية تحت.";
    toast(err.code === 1 ? "لازم تسمح بالموقع الأول 🙏" : "إشارة الـ GPS ضعيفة — جرّب في مكان مفتوح");
    updateWalkUI();
  }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
  if ("wakeLock" in navigator) {
    navigator.wakeLock.request("screen").then(l => { window.__wl = l; }).catch(() => { });
  }
  updateWalkUI();
}
function watch() {
  if (W.watchId !== null) return;
  W.watchId = navigator.geolocation.watchPosition(p => addPoint(p, false), () => { }, {
    enableHighAccuracy: true, timeout: 20000, maximumAge: 2000
  });
  clearInterval(W.timer);
  W.timer = setInterval(() => { if (!W.paused) { W.sec++; updateWalkUI(); saveWalkState(); } }, 1000);
}
function pauseWalk() {
  W.paused = true;
  if (W.watchId !== null) { navigator.geolocation.clearWatch(W.watchId); W.watchId = null; }
  if (window.__wl) { try { window.__wl.release(); } catch (e) { } window.__wl = null; }
  saveWalkState(); updateWalkUI();
  toast("وقفت مؤقتاً ⏸️");
}
function resumeWalk() {
  W.paused = false;
  document.getElementById("wHint").textContent = "سيب الشاشة مفتوحة أثناء المشي — الآيفون بيوقف تحديد الموقع لو قفلت الصفحة.";
  if ("wakeLock" in navigator) navigator.wakeLock.request("screen").then(l => { window.__wl = l; }).catch(() => { });
  watch(); updateWalkUI(); toast("كملنا ▶️");
}
function addPoint(pos, first) {
  const c = pos.coords;
  const pt = { lat: c.latitude, lng: c.longitude, acc: Math.round(c.accuracy || 0), t: Date.now() };
  const last = W.points[W.points.length - 1];
  if (last) {
    const d = haversine([last.lat, last.lng], [pt.lat, pt.lng]);
    const dt = Math.max(1, (pt.t - last.t) / 1000);
    if (pt.acc > 50) return;                     // إشارة ضعيفة
    if (d < 3) return;                           // ضوضاء
    if (d / dt > 9) return;                      // قفزة غير منطقية
    W.km += d / 1000;
    W.points.push(pt);
  } else {
    W.points.push(pt);
  }
  drawRoute(first);
  updateWalkUI();
  if (!W.paused) saveWalkState();
  if (W.km >= S.profile.goalKm && !window.__goalHit) {
    window.__goalHit = true;
    toast("وصلت لهدف النهاردة 🎉 ماشاء الله");
    confetti();
  }
}
function drawRoute(recenter) {
  if (!map || !W.points.length) return;
  const latlngs = W.points.map(p => [p.lat, p.lng]);
  if (!line) {
    line = L.polyline(latlngs, { color: "#34E5A0", weight: 6, opacity: .95, lineJoin: "round", lineCap: "round" }).addTo(map);
  } else line.setLatLngs(latlngs);
  const last = latlngs[latlngs.length - 1];
  if (!meMark) {
    meMark = L.circleMarker(last, { radius: 8, color: "#04140E", weight: 3, fillColor: "#34E5A0", fillOpacity: 1 }).addTo(map);
  } else meMark.setLatLng(last);
  if (recenter) map.setView(last, 17);
  else if (W.points.length > 1) map.panTo(last, { animate: true, duration: .4 });
}
function fmtTime(s) { return pad(Math.floor(s / 60)) + ":" + pad(s % 60); }
function updateWalkUI() {
  const km = W.km, P = S.profile;
  document.getElementById("wKm").textContent = km.toFixed(2);
  document.getElementById("wTime").textContent = fmtTime(W.sec);
  const pace = km > 0.05 ? (W.sec / 60) / km : 0;
  document.getElementById("wPace").textContent = pace ? fmtTime(Math.round(pace * 60)) : "—";
  const btn = document.getElementById("wBtn");
  btn.textContent = !W.active ? "▶ ابدأ المشي" : W.paused ? "▶ استكمل" : "⏸ وقف مؤقت";
  document.getElementById("wSave").style.display = W.active ? "flex" : "none";
  const total = walkTotal(todayKey()).km + (W.active ? 0 : 0);
  document.getElementById("wBar").style.width = Math.min(100, km / P.goalKm * 100) + "%";
  document.getElementById("wGoal").textContent = "الهدف " + P.goalKm + " كم";
  document.getElementById("wState").innerHTML = W.active
    ? (W.paused ? "متوقف مؤقتاً" : '<span class="pulse"></span>بنسجل مسارك دلوقتي')
    : "جاهز تبدأ";
  document.querySelector("#p-walk").classList.toggle("walking", W.active && !W.paused);
  renderWalk();
}
function finishWalk() {
  if (!W.points.length) { cancelWalk(); return; }
  if (W.km < 0.02) { toast("المسافة صغيرة جداً — كمل شوية أو الغي المشية"); return; }
  const d = day();
  const start = new Date(W.startedAt || Date.now()).toISOString();
  d.walks.push({
    id: "w" + Date.now(), start, km: +W.km.toFixed(2), sec: W.sec,
    points: W.points.map(p => [+p.lat.toFixed(5), +p.lng.toFixed(5)])
  });
  save();
  const km = W.km;
  resetWalk();
  renderWalk(); renderHome();
  toast("اتسجلت مشية " + km.toFixed(2) + " كم ✅");
  confetti();
}
function cancelWalk() {
  if (W.active && !confirm("تحب تلغي المشية دي؟")) return;
  resetWalk(); renderWalk(); renderHome();
}
function resetWalk() {
  if (W.watchId !== null) navigator.geolocation.clearWatch(W.watchId);
  clearInterval(W.timer);
  if (window.__wl) { try { window.__wl.release(); } catch (e) { } window.__wl = null; }
  window.__goalHit = false;
  W = { active: false, paused: false, points: [], km: 0, sec: 0, watchId: null, timer: null, startedAt: null };
  localStorage.removeItem(WKEY);
  if (map) { if (line) { map.removeLayer(line); line = null; } if (meMark) { map.removeLayer(meMark); meMark = null; } }
  document.getElementById("wHint").textContent = "سيب الشاشة مفتوحة أثناء المشي — الآيفون بيوقف تحديد الموقع لو قفلت الصفحة.";
  updateWalkUI();
}
function showWalkRoute(id) {
  const d = day(), w = d.walks.find(x => x.id === id);
  if (!w || !w.points || !w.points.length) return toast("المشية دي متسجلة يدوي — مفيش مسار");
  initMap();
  if (line) { map.removeLayer(line); line = null; }
  const latlngs = w.points.map(p => [p[0], p[1]]);
  line = L.polyline(latlngs, { color: "#5B8CFF", weight: 6, opacity: .95, lineJoin: "round" }).addTo(map);
  map.fitBounds(line.getBounds(), { padding: [26, 26] });
  toast("دي خريطة مشية " + w.km.toFixed(2) + " كم 🔵");
}
function renderWalk() {
  const k = todayKey(), d = day(k), t = walkTotal(k);
  document.getElementById("wToday").textContent = t.km.toFixed(2) + " كم · " + Math.round(t.sec / 60) + " دقيقة";
  document.getElementById("walkList").innerHTML = d.walks.length ? d.walks.slice().reverse().map(w => `
    <div class="li" onclick="showWalkRoute('${w.id}')" style="cursor:pointer">
      <span>🚶 ${w.km.toFixed(2)} كم ${w.points && w.points.length ? '<span class="badge gray">مسار</span>' : ''}</span>
      <span class="s">${Math.round(w.sec / 60)} دقيقة · ${walkKcal(w.km)} كالوري</span>
    </div>`).join("") : '<div class="empty">لسه مفيش مشي متسجل النهاردة</div>';
}
function manualWalk() {
  openSheet(`
    <div class="grab"></div>
    <h3>إضافة مشي يدوي</h3>
    <div class="sub">لو مشيت من غير التطبيق أو الـ GPS مقطع</div>
    <div class="field"><label>المسافة (كم)</label><input type="number" step="0.1" id="mwKm" placeholder="3.5"></div>
    <div class="field"><label>المدة (دقيقة)</label><input type="number" id="mwMin" placeholder="40"></div>
    <button class="btn" onclick="saveManualWalk()">أضف</button>
  `);
}
function saveManualWalk() {
  const km = +document.getElementById("mwKm").value || 0;
  const min = +document.getElementById("mwMin").value || 0;
  if (!km) return toast("اكتب المسافة الأول");
  const d = day();
  d.walks.push({ id: "w" + Date.now(), start: new Date().toISOString(), km, sec: min * 60, points: [] });
  save(); closeSheet(); renderWalk(); renderHome();
  toast("اتسجلت " + km + " كم ✅");
}

/* ---------- الوصفات ---------- */
let recipeCat = "الكل";
function renderRecipes() {
  const chips = document.getElementById("rChips");
  if (chips && !chips.dataset.done) {
    chips.innerHTML = RECIPE_CATS.map(c => `<button class="chip ${c === "الكل" ? "on" : ""}" onclick="setRecipeCat('${c}')">${c}</button>`).join("");
    chips.dataset.done = "1";
  }
  const grid = document.getElementById("rGrid");
  const list = RECIPES.filter(r => recipeCat === "الكل" || r.cat === recipeCat);
  grid.innerHTML = list.map((r, i) => `
    <div class="rcard" style="animation-delay:${i * 30}ms" onclick="openRecipe('${r.id}')">
      <div class="em">${r.em}</div>
      <h4>${r.n}</h4>
      <p>${r.cat} · ${r.time} دقيقة</p>
      <div class="mac"><span>${r.k} كالوري</span><span>${r.p} جم بروتين</span></div>
    </div>`).join("");
}
function setRecipeCat(c) {
  recipeCat = c;
  document.querySelectorAll("#rChips .chip").forEach(b => b.classList.toggle("on", b.textContent === c));
  renderRecipes();
}
function openRecipe(id) {
  const r = RECIPES.find(x => x.id === id); if (!r) return;
  openSheet(`
    <div class="grab"></div>
    <h3>${r.em} ${r.n}</h3>
    <div class="sub">${r.cat} · ${r.time} دقيقة · ${r.k} كالوري · ${r.p} جم بروتين</div>
    <h5>المكونات</h5>
    <ul>${r.ing.map(i => "<li>" + i + "</li>").join("")}</ul>
    <h5>الطريقة</h5>
    <ol>${r.steps.map(s => "<li>" + s + "</li>").join("")}</ol>
    <div class="tip">💡 ${r.tip}</div>
    <button class="btn ghost" style="margin-top:14px" onclick="closeSheet()">تمام</button>
  `);
}
function openBook() { window.open("recipes.pdf", "_blank"); }

/* ---------- احتفال بسيط ---------- */
function confetti() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const box = document.createElement("div");
  box.className = "confetti";
  const colors = ["#34E5A0", "#5B8CFF", "#FFC15E", "#FF7A90", "#FFFFFF"];
  for (let i = 0; i < 40; i++) {
    const s = document.createElement("span");
    s.style.cssText = `position:absolute;top:-14px;left:${Math.random() * 100}%;width:7px;height:11px;border-radius:2px;background:${colors[i % colors.length]};opacity:.9;transform:rotate(${Math.random() * 360}deg)`;
    box.appendChild(s);
    const dur = 1400 + Math.random() * 1200;
    s.animate([
      { transform: `translateY(0) rotate(0deg)`, opacity: 1 },
      { transform: `translateY(${window.innerHeight + 40}px) rotate(${Math.random() * 720 - 360}deg)`, opacity: 0 }
    ], { duration: dur, easing: "cubic-bezier(.3,.7,.5,1)", delay: Math.random() * 300 });
  }
  document.body.appendChild(box);
  setTimeout(() => box.remove(), 3200);
}
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && W.active && !W.paused) {
    saveWalkState();
    if (map) setTimeout(() => map.invalidateSize(), 200);
  }
});
