// يبني كتاب الوصفات (book.html) من بيانات recipes.js
import fs from "fs";

const src = fs.readFileSync(new URL("./recipes.js", import.meta.url), "utf8");
const sandbox = {};
new Function("exports", src + "\nexports.RECIPES = RECIPES;")(sandbox);
const R = sandbox.RECIPES;

const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

const cards = R.map((r, i) => `
  <article class="rec">
    <header>
      <div class="num">${String(i + 1).padStart(2, "0")}</div>
      <div class="ttl"><h2>${esc(r.n)}</h2>
        <div class="meta">${r.cat} · ${r.time} دقيقة · ${r.k} كالوري · ${r.p} جم بروتين</div></div>
    </header>
    <div class="cols">
      <div class="col">
        <h3>المكونات</h3>
        <ul>${r.ing.map(x => `<li>${esc(x)}</li>`).join("")}</ul>
      </div>
      <div class="col">
        <h3>الطريقة</h3>
        <ol>${r.steps.map(x => `<li>${esc(x)}</li>`).join("")}</ol>
      </div>
    </div>
    <div class="tip">${esc(r.tip)}</div>
  </article>`).join("");

const html = `<!DOCTYPE html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8">
<title>كتاب الوصفات الصحية — صحتي</title>
<style>
  @page { size: A4; margin: 14mm 13mm; }
  @page :first { margin: 0; }
  * { box-sizing: border-box; }
  body { font-family: "Noto Naskh Arabic", "Noto Sans Arabic", serif; color: #10231C; margin: 0; font-size: 11.5pt; line-height: 1.75; }
  h1,h2,h3 { font-family: "Noto Kufi Arabic", sans-serif; margin: 0; }
  .cover { height: 296mm; width: 210mm; display: flex; flex-direction: column; justify-content: center; page-break-after: always;
           background: linear-gradient(160deg,#0B3B2C 0%,#0E5A41 55%,#127A57 100%); color: #EAFBF3;
           padding: 34mm 22mm; position: relative; overflow: hidden; }
  .cover:after { content: ""; position: absolute; width: 420px; height: 420px; border-radius: 50%;
                 background: rgba(52,229,160,.20); filter: blur(40px); left: -120px; bottom: -140px; }
  .cover .kicker { font-family: "Noto Kufi Arabic"; font-size: 11pt; letter-spacing: 2px; color: #7BF0C2; }
  .cover h1 { font-size: 44pt; line-height: 1.25; margin: 8mm 0 4mm; }
  .cover p { font-size: 13pt; color: #C6EFDD; max-width: 120mm; margin: 0 0 3mm; }
  .cover .badges { display: flex; gap: 4mm; margin-top: 12mm; flex-wrap: wrap; }
  .cover .badges span { border: 1px solid rgba(255,255,255,.35); border-radius: 20px; padding: 2mm 5mm; font-size: 10.5pt; color: #EAFBF3; }
  .cover .foot { position: absolute; bottom: 22mm; right: 22mm; left: 22mm; display: flex; justify-content: space-between;
                 font-size: 10pt; color: #9EDCC4; border-top: 1px solid rgba(255,255,255,.18); padding-top: 4mm; }
  .intro { page-break-after: always; }
  .intro h2 { font-size: 20pt; color: #0E5A41; margin-bottom: 6mm; }
  .intro .lead { font-size: 12pt; color: #2C4A40; margin-bottom: 8mm; }
  .grid3 { display: flex; gap: 4mm; margin-bottom: 8mm; }
  .box { flex: 1; border: 1px solid #CFE6DC; border-radius: 5mm; padding: 4mm; background: #F4FBF7; }
  .box b { font-family: "Noto Kufi Arabic"; display: block; font-size: 16pt; color: #0E5A41; }
  .box span { font-size: 10pt; color: #4A6B60; }
  .rules li { margin-bottom: 2.5mm; }
  .rules { padding-inline-start: 6mm; }
  .rules b { color: #0E5A41; }
  .rec { border: 1px solid #D5E9E0; border-radius: 5mm; padding: 6mm; margin-bottom: 6mm; page-break-inside: avoid; }
  .rec header { display: flex; gap: 4mm; align-items: flex-start; border-bottom: 1px dashed #CFE6DC; padding-bottom: 3mm; margin-bottom: 3mm; }
  .rec .num { font-family: "Noto Kufi Arabic"; font-size: 13pt; color: #127A57; background: #EAF9F1; border-radius: 3mm; padding: 1mm 3mm; }
  .rec h2 { font-size: 14pt; color: #0B3B2C; }
  .rec .meta { font-size: 9.5pt; color: #5B7A6E; margin-top: 1mm; }
  .rec .cols { display: flex; gap: 7mm; }
  .rec .col { flex: 1; }
  .rec h3 { font-size: 10.5pt; color: #127A57; margin-bottom: 1.5mm; }
  .rec ul, .rec ol { margin: 0; padding-inline-start: 5mm; font-size: 10.5pt; }
  .rec li { margin-bottom: 1.2mm; }
  .rec .tip { margin-top: 3mm; background: #F1F7FF; border: 1px solid #D3E2FA; color: #2B4A7A;
              border-radius: 3mm; padding: 2.5mm 4mm; font-size: 9.5pt; }
  .shop { page-break-before: always; }
  .shop h2 { font-size: 20pt; color: #0E5A41; margin-bottom: 5mm; }
  .shop .cols2 { display: flex; gap: 8mm; }
  .shop ul { padding-inline-start: 5mm; font-size: 11pt; }
  .shop li { margin-bottom: 1.5mm; }
  .endnote { margin-top: 8mm; font-size: 9.5pt; color: #6A857A; border-top: 1px solid #D5E9E0; padding-top: 3mm; }
</style></head>
<body>

<section class="cover">
  <div class="kicker">صحتي · HEALTHY RECIPES</div>
  <h1>كتاب الوصفات<br>الصحية</h1>
  <p>${R.length} وصفة بيتية سهلة — بروتين عالي، سكر قليل، وبدون عيش أو زيوت. معمولة على مقاس هدفك اليومي.</p>
  <div class="badges"><span>بروتين عالي</span><span>بدون سكر</span><span>بدون عيش</span><span>بدون زيوت</span></div>
  <div class="foot"><span>١٩٠٠ كالوري · ١٥٠ جم بروتين</span><span>ديسمبر ٢٠٢٦</span></div>
</section>

<section class="intro">
  <h2>قواعد الخطة</h2>
  <p class="lead">الفكرة بسيطة: بروتين في كل وجبة، خضار كتير، نشويات قليلة ومحسوبة، ومفيش سكر ولا زيوت ولا أكل بره البيت.</p>
  <div class="grid3">
    <div class="box"><b>1900</b><span>كالوري في اليوم</span></div>
    <div class="box"><b>150 جم</b><span>بروتين في اليوم</span></div>
    <div class="box"><b>2.5–3 لتر</b><span>مياه في اليوم</span></div>
  </div>
  <ul class="rules">
    <li><b>الفطار:</b> بروتين + خضار. بيض أو فول أو قريش، من غير عيش.</li>
    <li><b>الغدا:</b> ٢٠٠ جم بروتين (فراخ/سمك/لحم) + ٥ ملاعق رز أو بطاطس مسلوقة + سلطة كبيرة.</li>
    <li><b>العشا:</b> خفيف — زبادي أو بيض أو تونة أو قريش مع خضار.</li>
    <li><b>بين الوجبات:</b> لوز أو زبادي أو شيك لبن وموز لو حسيت بجوع.</li>
    <li><b>القهوة:</b> كوباية واحدة بعد الغدا بساعة، ومش بعد ٤ العصر.</li>
    <li><b>بعد الغدا:</b> ١٥ دقيقة راحة بالظبط، وبعدها مشي ٥ دقايق — ده بيقتل الهبوط اللي بتحس بيه.</li>
    <li><b>المشي:</b> ٥ كم في اليوم كهدف، وسجّلها في التطبيق على الخريطة.</li>
  </ul>
</section>

${cards}

<section class="shop">
  <h2>قائمة تسوق الأسبوع</h2>
  <div class="cols2">
    <div>
      <h3 style="font-family:'Noto Kufi Arabic';color:#127A57">بروتين</h3>
      <ul>
        <li>بيض — ٣٠ بيضة</li>
        <li>صدور فراخ — ٢ كجم</li>
        <li>فراخ مفرومة — ١ كجم</li>
        <li>تونة معلبة — ٦ علب</li>
        <li>سمك بلطي — ٢ سمكة</li>
        <li>جبنة قريش — ١ كجم</li>
        <li>زبادي طبيعي/يوناني — ١٠ علب</li>
        <li>لبن — ٤ لتر</li>
        <li>كبدة — ٣٠٠ جم</li>
      </ul>
      <h3 style="font-family:'Noto Kufi Arabic';color:#127A57">نشويات</h3>
      <ul>
        <li>رز — ١ كجم</li>
        <li>شوفان — ٥٠٠ جم</li>
        <li>عدس أصفر — ٥٠٠ جم</li>
        <li>فول — ١ كجم</li>
        <li>بطاطس — ١ كجم</li>
      </ul>
    </div>
    <div>
      <h3 style="font-family:'Noto Kufi Arabic';color:#127A57">خضار وفواكه</h3>
      <ul>
        <li>خيار وطماطم — ٢ كجم</li>
        <li>خس وبقدونس وبصل أخضر</li>
        <li>كوسة وبروكلي وجزر</li>
        <li>فلفل ألوان</li>
        <li>بصل وتوم</li>
        <li>ليمون — ١ كجم</li>
        <li>موز وتفاح وبرتقان</li>
      </ul>
      <h3 style="font-family:'Noto Kufi Arabic';color:#127A57">باقي الحاجات</h3>
      <ul>
        <li>لوز — ٢٥٠ جم</li>
        <li>بهارات: كمون، زعتر، قرفة، فلفل أسود</li>
        <li>ورق زبدة</li>
        <li>مياه معدنية</li>
      </ul>
    </div>
  </div>
  <p class="endnote">القيم الغذائية في الكتاب تقديرية للاسترشاد. لو عندك أي حالة صحية أو بتاخد دوا، استشير دكتور الأول.</p>
</section>

</body></html>`;

fs.writeFileSync(new URL("./book.html", import.meta.url), html);
console.log("book.html written:", R.length, "recipes");
