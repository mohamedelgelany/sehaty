/* صحتي — النواة: التخزين، التنقل، الرئيسية، الأكل، الإعدادات */
const KEY = "sehaty.v2";
const DEF = {
  profile: { name: "محمد", goalKm: 5, kcal: 1900, prot: 150, weight: 80, waterGoal: 8 },
  days: {}
};
let S = load();

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return JSON.parse(JSON.stringify(DEF));
    const d = JSON.parse(raw);
    d.profile = Object.assign({}, DEF.profile, d.profile || {});
    d.days = d.days || {};
    return d;
  } catch (e) { return JSON.parse(JSON.stringify(DEF)); }
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); }
  catch (e) { toast("مش قادر أحفظ البيانات 😕"); }
}
function pad(n) { return String(n).padStart(2, "0"); }
function keyOf(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
function todayKey() { return keyOf(new Date()); }
function day(k) {
  k = k || todayKey();
  if (!S.days[k]) S.days[k] = { meals: { breakfast: [], lunch: [], dinner: [], snack: [] }, log: { water: 0 }, walks: [] };
  const d = S.days[k];
  d.meals = d.meals || { breakfast: [], lunch: [], dinner: [], snack: [] };
  ["breakfast", "lunch", "dinner", "snack"].forEach(t => { d.meals[t] = d.meals[t] || []; });
  d.log = d.log || { water: 0 };
  d.walks = d.walks || [];
  return d;
}
function arDate(k) {
  const [y, m, dd] = k.split("-").map(Number);
  return new Intl.DateTimeFormat("ar-EG", { weekday: "long", day: "numeric", month: "long" }).format(new Date(y, m - 1, dd));
}
function toast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg; t.classList.add("on");
  clearTimeout(window.__tt); window.__tt = setTimeout(() => t.classList.remove("on"), 2200);
}
function openSheet(html) {
  document.getElementById("sheetBody").innerHTML = html;
  document.getElementById("sheet").classList.add("on");
  document.body.style.overflow = "hidden";
}
function closeSheet() {
  document.getElementById("sheet").classList.remove("on");
  document.body.style.overflow = "";
}
function go(tab) {
  document.querySelectorAll(".page").forEach(p => p.classList.remove("on"));
  const pg = document.getElementById("p-" + tab);
  if (pg) pg.classList.add("on");
  document.querySelectorAll("nav.tabs button").forEach(b => b.classList.toggle("on", b.dataset.tab === tab));
  window.scrollTo({ top: 0, behavior: "smooth" });
  if (tab === "walk" && typeof onWalkTab === "function") onWalkTab();
  if (tab === "settings") fillSettings();
  if (tab === "home") renderHome();
  if (tab === "meals") renderMeals();
  if (tab === "recipes" && typeof renderRecipes === "function") renderRecipes();
}

/* ---------- الحسابات ---------- */
function mealsTotal(k) {
  const d = day(k); let kcal = 0, prot = 0;
  Object.values(d.meals).forEach(list => list.forEach(it => { kcal += it.kcal; prot += it.prot; }));
  return { kcal: Math.round(kcal), prot: Math.round(prot) };
}
function walkTotal(k) {
  const d = day(k);
  const km = d.walks.reduce((a, w) => a + (w.km || 0), 0);
  const sec = d.walks.reduce((a, w) => a + (w.sec || 0), 0);
  return { km: +km.toFixed(2), sec: Math.round(sec) };
}
function walkKcal(km) { return Math.round(km * S.profile.weight * 0.55); }

/* ---------- الرئيسية ---------- */
function renderHome() {
  const k = todayKey(), d = day(k), w = walkTotal(k), m = mealsTotal(k), P = S.profile;
  document.getElementById("todayLabel").textContent = arDate(k);

  const pct = Math.min(1, w.km / P.goalKm);
  const C = 2 * Math.PI * 45;
  const ring = document.getElementById("homeRing");
  ring.setAttribute("stroke-dasharray", C.toFixed(1));
  ring.setAttribute("stroke-dashoffset", (C * (1 - pct)).toFixed(1));
  document.getElementById("ringTxt").innerHTML = w.km.toFixed(2) + "<i>من " + P.goalKm + " كم</i>";

  const h = new Date().getHours();
  const greet = h < 12 ? "صباح الخير يا " + P.name : h < 17 ? "نهارك سعيد يا " + P.name : "مساء الخير يا " + P.name;
  document.getElementById("greet").textContent = greet;
  const left = Math.max(0, P.goalKm - w.km);
  document.getElementById("greetSub").textContent = left > 0
    ? "فاضل " + left.toFixed(1) + " كم على هدف النهاردة. أنا معاك خطوة بخطوة."
    : "خلصت هدف المشي النهاردة ✅ ماشاء الله.";

  document.getElementById("homeKcal").innerHTML = m.kcal + " <small>/ " + P.kcal + " كالوري</small>";
  document.getElementById("homeKcalBar").style.width = Math.min(100, m.kcal / P.kcal * 100) + "%";
  document.getElementById("homeProt").innerHTML = m.prot + " <small>/ " + P.prot + " جم</small>";
  document.getElementById("homeProtBar").style.width = Math.min(100, m.prot / P.prot * 100) + "%";

  document.getElementById("homeWalkSub").textContent = w.km.toFixed(2) + " / " + P.goalKm + " كم";
  document.getElementById("homeWalkKm").textContent = w.km.toFixed(2);
  document.getElementById("homeWalkMin").textContent = Math.round(w.sec / 60);
  document.getElementById("homeWalkKcal").textContent = walkKcal(w.km);

  document.getElementById("waterCount").textContent = d.log.water || 0;
  document.getElementById("sleepVal").textContent = d.log.sleep ? d.log.sleep + " ساعة" : "—";
  document.getElementById("energyVal").textContent = d.log.energy ? d.log.energy + " من 5" : "—";
  const filled = (d.log.water || 0) > 0 || d.log.sleep || d.log.mood || d.log.energy;
  document.getElementById("logState").textContent = filled ? "متسجل ✅" : "لسه فاضي";

  document.getElementById("streakPill").textContent = "🔥 " + streak() + " يوم";
  renderBars7();
}

function streak() {
  let n = 0, d = new Date();
  for (let i = 0; i < 400; i++) {
    const k = keyOf(d), rec = S.days[k];
    const has = rec && ((rec.walks || []).length || (rec.log && (rec.log.mood || rec.log.sleep || rec.log.water)));
    if (has) n++; else if (i > 0) break;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

function renderBars7() {
  const box = document.getElementById("bars7"); if (!box) return;
  const P = S.profile, out = [];
  const days = [];
  for (let i = 6; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); days.push(keyOf(d)); }
  const max = Math.max(P.goalKm, ...days.map(k => walkTotal(k).km)) || 1;
  days.forEach(k => {
    const v = walkTotal(k).km;
    const nm = new Intl.DateTimeFormat("ar-EG", { weekday: "narrow" }).format(new Date(k + "T12:00:00"));
    out.push('<div class="col"><i data-h="' + (v / max * 100) + '"></i><span>' + nm + "</span></div>");
  });
  box.innerHTML = out.join("");
  requestAnimationFrame(() => box.querySelectorAll("i").forEach(i => { i.style.height = i.dataset.h + "%"; }));
}

function addWater(n) {
  const d = day();
  d.log.water = Math.max(0, (d.log.water || 0) + n);
  save(); renderHome();
  if (d.log.water === S.profile.waterGoal) toast("كملت مياه النهاردة 💧");
}

function openDayLog() {
  const d = day(), l = d.log;
  const moods = ["😩", "😕", "😐", "🙂", "😄"];
  openSheet(`
    <div class="grab"></div>
    <h3>سجل اليوم</h3>
    <div class="sub">${arDate(todayKey())}</div>
    <div class="field"><label>مزاجك</label>
      <div class="mood" id="moodRow">${moods.map((e, i) => `<button data-m="${i + 1}" class="${l.mood === i + 1 ? "on" : ""}" onclick="pickMood(${i + 1})">${e}</button>`).join("")}</div>
    </div>
    <div class="field"><label>عدد ساعات النوم</label><input type="number" step="0.5" min="0" max="14" id="dSleep" value="${l.sleep || ""}" placeholder="مثلاً 7"></div>
    <div class="field"><label>طاقتك (١ لـ ٥)</label><input type="number" min="1" max="5" id="dEnergy" value="${l.energy || ""}" placeholder="مثلاً 4"></div>
    <div class="field"><label>وزنك النهاردة (اختياري)</label><input type="number" step="0.1" id="dWeight" value="${l.weight || ""}" placeholder="مثلاً 79.5"></div>
    <div class="field"><label>ملاحظات</label><textarea id="dNotes" rows="3" placeholder="إيه اللي أثر في يومك؟">${l.notes || ""}</textarea></div>
    <button class="btn" onclick="saveDayLog()">حفظ</button>
  `);
}
function pickMood(v) {
  const d = day(); d.log.mood = v; save();
  document.querySelectorAll("#moodRow button").forEach(b => b.classList.toggle("on", +b.dataset.m === v));
}
function saveDayLog() {
  const d = day();
  d.log.sleep = +document.getElementById("dSleep").value || null;
  d.log.energy = +document.getElementById("dEnergy").value || null;
  d.log.weight = +document.getElementById("dWeight").value || null;
  d.log.notes = document.getElementById("dNotes").value.trim();
  save(); closeSheet(); renderHome(); toast("تم حفظ سجل اليوم ✍️");
}

/* ---------- الأكل ---------- */
let mealDate = todayKey();
function shiftDay(n) {
  const d = new Date(mealDate + "T12:00:00");
  d.setDate(d.getDate() + n);
  const nk = keyOf(d);
  if (nk > todayKey()) return toast("مفيش أيام جاية 😄");
  mealDate = nk; renderMeals();
}
function renderMeals() {
  const k = mealDate, d = day(k), m = mealsTotal(k), P = S.profile;
  document.getElementById("mealDay").textContent = k === todayKey() ? "النهاردة" : arDate(k);
  document.getElementById("mKcal").textContent = m.kcal;
  document.getElementById("mProt").textContent = m.prot;
  document.getElementById("mLeft").textContent = Math.max(0, P.kcal - m.kcal);
  document.getElementById("mealList").innerHTML = MEAL_TYPES.map(mt => {
    const list = d.meals[mt.id] || [];
    const sum = list.reduce((a, i) => a + i.kcal, 0);
    return `<div class="meal">
      <div class="mh">
        <div class="t"><em>${mt.em}</em>${mt.n}</div>
        <div class="k">${Math.round(sum)} كالوري</div>
      </div>
      <div class="items">${list.length ? list.map(i => `
        <div class="item">
          <span class="n">${i.name}${i.qty && i.qty > 1 ? " ×" + i.qty : ""}</span>
          <span class="m">${Math.round(i.kcal)} كالوري · ${Math.round(i.prot)} جم</span>
          <button class="x" onclick="delMeal('${mt.id}','${i.id}')">✕</button>
        </div>`).join("") : '<div class="empty" style="padding:6px 0">مفيش حاجة متسجلة</div>'}</div>
      <button class="addM" onclick="openFood('${mt.id}')">+ ضيف ${mt.n}</button>
    </div>`;
  }).join("");
}
function delMeal(type, id) {
  const d = day(mealDate);
  d.meals[type] = d.meals[type].filter(i => i.id !== id);
  save(); renderMeals(); renderHome();
}
let foodCat = "الكل";
function openFood(type) {
  const mt = MEAL_TYPES.find(t => t.id === type);
  foodCat = "الكل";
  openSheet(`
    <div class="grab"></div>
    <h3>ضيف في ${mt.n}</h3>
    <div class="sub">دوس على الأكلة عشان تتسجل — القيم تقديرية</div>
    <input id="fSearch" placeholder="دور على أكل… (فراخ، رز، بيض)" oninput="drawFoods('${type}')" style="margin-bottom:10px">
    <div class="chips" id="fChips">${FOOD_CATS.map(c => `<button class="chip ${c === "الكل" ? "on" : ""}" onclick="setFoodCat('${c}','${type}')">${c}</button>`).join("")}</div>
    <div id="fList" style="max-height:46dvh;overflow-y:auto"></div>
    <button class="btn ghost" style="margin-top:12px" onclick="openManual('${type}')">✍️ إضافة يدوية (سعرات وبروتين)</button>
  `);
  drawFoods(type);
}
function setFoodCat(c, type) {
  foodCat = c;
  document.querySelectorAll("#fChips .chip").forEach(b => b.classList.toggle("on", b.textContent === c));
  drawFoods(type);
}
function drawFoods(type) {
  const q = (document.getElementById("fSearch").value || "").trim();
  const list = FOODS.filter(f => (foodCat === "الكل" || f.c === foodCat) && (!q || f.n.includes(q)));
  document.getElementById("fList").innerHTML = list.length ? list.map((f, i) => `
    <div class="item" style="margin-bottom:6px;cursor:pointer" onclick="addFood('${type}','${f.n}')">
      <span class="n">${f.n}</span>
      <span class="m">${f.k} كالوري · ${f.p} جم · ${f.u}</span>
    </div>`).join("") : '<div class="empty">مفيش نتايج — جرّب كلمة تانية</div>';
}
function addFood(type, name) {
  const f = FOODS.find(x => x.n === name); if (!f) return;
  const d = day(mealDate);
  d.meals[type].push({ id: "i" + Date.now() + Math.random().toString(16).slice(2, 6), name: f.n + " (" + f.u + ")", kcal: f.k, prot: f.p, qty: 1 });
  save(); renderMeals(); renderHome();
  toast("اتضاف: " + f.n);
}
function openManual(type) {
  openSheet(`
    <div class="grab"></div>
    <h3>إضافة يدوية</h3>
    <div class="sub">اكتب اللي أكلته والسعرات لو تعرفها</div>
    <div class="field"><label>اسم الأكلة</label><input id="mName" placeholder="مثلاً: شاورما فراخ"></div>
    <div class="field"><label>سعرات (كالوري)</label><input type="number" id="mKcal" placeholder="350"></div>
    <div class="field"><label>بروتين (جم)</label><input type="number" id="mProt" placeholder="25"></div>
    <button class="btn" onclick="addManual('${type}')">أضف</button>
  `);
}
function addManual(type) {
  const name = document.getElementById("mName").value.trim();
  const kcal = +document.getElementById("mKcal").value || 0;
  const prot = +document.getElementById("mProt").value || 0;
  if (!name) return toast("اكتب اسم الأكلة الأول");
  const d = day(mealDate);
  d.meals[type].push({ id: "i" + Date.now(), name, kcal, prot, qty: 1 });
  save(); renderMeals(); renderHome(); closeSheet(); toast("اتضاف: " + name);
}

/* ---------- الإعدادات والنسخ الاحتياطي ---------- */
function fillSettings() {
  const P = S.profile;
  document.getElementById("sGoal").value = P.goalKm;
  document.getElementById("sKcal").value = P.kcal;
  document.getElementById("sProt").value = P.prot;
  document.getElementById("sWeight").value = P.weight;
}
function saveSettings() {
  const P = S.profile;
  P.goalKm = +document.getElementById("sGoal").value || 5;
  P.kcal = +document.getElementById("sKcal").value || 1900;
  P.prot = +document.getElementById("sProt").value || 150;
  P.weight = +document.getElementById("sWeight").value || 80;
  save(); renderHome(); toast("تم حفظ الأهداف 🎯");
}
function exportData() {
  const blob = new Blob([JSON.stringify(S, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "sehaty-backup-" + todayKey() + ".json";
  document.body.appendChild(a); a.click(); a.remove();
  toast("اتعمل ملف النسخة الاحتياطية ⬇️");
}
function importData(input) {
  const f = input.files && input.files[0]; if (!f) return;
  const r = new FileReader();
  r.onload = () => {
    try {
      const d = JSON.parse(r.result);
      if (!d.days) throw 0;
      S = { profile: Object.assign({}, DEF.profile, d.profile || {}), days: d.days };
      save(); renderHome(); renderMeals(); fillSettings(); toast("تم استرجاع البيانات ✅");
    } catch (e) { toast("الملف مش سليم 😕"); }
  };
  r.readAsText(f);
  input.value = "";
}
function wipe() {
  if (!confirm("متأكد؟ كل بياناتك هتتمسح من الجهاز.")) return;
  S = JSON.parse(JSON.stringify(DEF)); save();
  renderHome(); renderMeals(); fillSettings(); toast("اتمسحت كل البيانات");
}

/* ---------- بدء التشغيل ---------- */
window.addEventListener("DOMContentLoaded", () => {
  renderHome(); renderMeals(); fillSettings();
  document.getElementById("todayLabel").textContent = arDate(todayKey());
  const h = (location.hash || "").replace("#", "");
  if (h && document.getElementById("p-" + h)) go(h);
});
