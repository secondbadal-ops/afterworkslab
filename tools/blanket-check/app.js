import { BEDS, BLANKETS, judge, recommendedWidth, bedById, blanketById } from './core.js';
import { AFFILIATE_OPTIONS } from './affiliate-options.js';

const $ = id => document.getElementById(id);
const bedSel = $('bed'), blkSel = $('blanket');
const bedW = $('bedW'), bedL = $('bedL'), blkW = $('blkW'), blkL = $('blkL'), bedHeight = $('bedHeight'), shrinkW = $('shrinkW'), shrinkL = $('shrinkL');
const result = $('result');

for (const b of BEDS) bedSel.add(new Option(`${b.label} · ${b.width}×${b.length}cm`, b.id));
for (const b of BLANKETS) blkSel.add(new Option(`${b.label} · ${b.width}×${b.length}cm`, b.id));

const preset = document.body.dataset.bed;
if (preset && bedById(preset)) bedSel.value = preset;
blkSel.value = document.body.dataset.blanket && blanketById(document.body.dataset.blanket)
  ? document.body.dataset.blanket : 'ss-quilt';

function syncBed() {
  const bed = bedById(bedSel.value);
  if (bed) { bedW.value = bed.width; bedL.value = bed.length; $('bedNote').textContent = bed.note; }
  render();
}
function syncBlanket() {
  if(shrinkW)shrinkW.value=''; if(shrinkL)shrinkL.value='';
  const blk = blanketById(blkSel.value);
  if (blk) { blkW.value = blk.width; blkL.value = blk.length; }
  render();
}
function syncFromPreset() { syncBed(); syncBlanket(); }

function fmt(n) { return Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/0$/, ''); }

function floorText(drop){
  const h=bedHeight?parseFloat(bedHeight.value):NaN;
  if(!isFinite(h)||h<5||h>150) return drop>35?' 침대가 낮으면 바닥에 끌릴 수 있어요. 높이를 넣으면 바닥 여유를 계산해요.':'';
  const gap=h-drop;
  if(gap>0) return ` 바닥까지 약 ${fmt(gap)}cm 여유가 있어요(예상치).`;
  if(gap===0) return ' 바닥에 닿을 수 있어요(예상치).';
  return ` 바닥에 약 ${fmt(-gap)}cm 끌릴 수 있어요(예상치).`;
}
function renderAffiliateOptions(bw, bl) {
  document.querySelectorAll('[data-affiliate-option-result]').forEach(el => el.remove());
  document.querySelectorAll('a[data-product]').forEach(a => {
    const note = document.createElement('p');
    note.className = 'note';
    note.dataset.affiliateOptionResult = a.dataset.product;
    const options = AFFILIATE_OPTIONS[a.dataset.product];
    if (!Array.isArray(options) || !options.length || !Number.isFinite(bw) || !Number.isFinite(bl)) {
      note.textContent = '이 상품 옵션의 실측 cm는 아직 확인되지 않아 현재 침대 적합 결과를 표시하지 않아요. 상품 상세에서 가로×세로를 확인해 주세요.';
    } else {
      note.textContent = options.map(o => {
        const r = judge(bw, bl, o.width, o.length);
        return `${o.label} ${o.width}×${o.length}cm: ${r.label}, 양쪽 ${fmt(r.dropEach)}cm`;
      }).join(' · ');
    }
    a.insertAdjacentElement('afterend', note);
  });
}
function render() {
  const bw = parseFloat(bedW.value), bl = parseFloat(bedL.value);
  const kw = parseFloat(blkW.value), kl = parseFloat(blkL.value);
  try {
    const r = judge(bw, bl, kw, kl);
    const rec = recommendedWidth(bw);
    const dropText = r.dropEach < 0
      ? `이불이 침대보다 ${fmt(-r.dropEach * 2)}cm 좁아서 양옆이 덮이지 않아요.`
      : r.dropEach === 0
        ? '이불 폭이 침대와 같아서 양옆으로 내려오는 부분이 없어요.'
        : `가운데에 맞춰 덮으면 양옆으로 ${fmt(r.dropEach)}cm씩 내려와요.` + floorText(r.dropEach);
    const footText = r.footExtra < 0
      ? `길이는 침대보다 ${fmt(-r.footExtra)}cm 짧아요.`
      : r.footExtra === 0
        ? '길이는 침대와 같아서 발쪽으로 남는 부분이 없어요.'
        : `머리쪽을 맞추면 발쪽으로 ${fmt(r.footExtra)}cm가 남아요.`;
    renderAffiliateOptions(bw, bl);
    const rot=judge(bw,bl,kl,kw);
    const rotText=kw===kl?'정사각형 이불이라 두 방향 결과가 같아요.':`90도 돌리면: ${rot.label}, 양옆 ${fmt(rot.dropEach)}cm씩, 발쪽 ${fmt(rot.footExtra)}cm. 무늬·방향성이 있는 이불은 돌려 덮을 수 있는지 별도로 확인하세요.`;
    let shrinkText='';
    const swRaw=shrinkW?shrinkW.value:'', slRaw=shrinkL?shrinkL.value:'';
    if(swRaw!==''||slRaw!==''){
      const sw=parseFloat(swRaw), sl=parseFloat(slRaw);
      if(swRaw===''||slRaw===''||!isFinite(sw)||!isFinite(sl)||sw<0||sl<0||sw>50||sl>50){
        shrinkText='<p>세탁 후 예상 치수는 가로·세로 수축률(0~50%)을 모두 넣으면 계산해요. 수축률은 제품 표기값을 쓰세요.</p>';
      }else{
        const aw=kw*(1-sw/100), al=kl*(1-sl/100), ar=judge(bw,bl,aw,al);
        shrinkText=`<p>세탁 후 예상 치수 약 ${fmt(aw)}×${fmt(al)}cm: ${ar.label}, 양옆 ${fmt(ar.dropEach)}cm씩, 발쪽 ${fmt(ar.footExtra)}cm (예상치).</p>`;
      }
    }
    result.innerHTML =
      `<p class="verdict ${r.level}">${r.label}</p>` +
      `<p>${dropText} ${footText}</p>` + shrinkText +
      `<p>${rotText}</p>` +
      `<p class="rec">이 침대에는 폭 ${rec.min}~${rec.max}cm 이불이 무난해요 (양쪽 드롭 15~25cm).</p>`;
  } catch (e) {
    renderAffiliateOptions(NaN, NaN);
    result.innerHTML = `<p class="verdict short">${e.message}</p>`;
  }
}

bedSel.addEventListener('change', syncBed);
blkSel.addEventListener('change', syncBlanket);
let judgeTimer;
for (const el of [bedW, bedL, blkW, blkL, bedHeight, shrinkW, shrinkL].filter(Boolean)) el.addEventListener('input', () => { if(el===blkW||el===blkL){if(shrinkW)shrinkW.value='';if(shrinkL)shrinkL.value='';}
  $('bedNote').textContent = '직접 입력한 실측 cm 기준으로 판정해요.';
  render();
  clearTimeout(judgeTimer);
  judgeTimer = setTimeout(() => {
    if (window.gtag) window.gtag('event', 'blanket_judge', { bed: bedSel.value, blanket: blkSel.value });
  }, 800);
});
syncFromPreset();
