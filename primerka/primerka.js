function goal(name){ try { if (window.DEKORAY_METRIKA_ID && window.ym) ym(window.DEKORAY_METRIKA_ID, 'reachGoal', name); } catch(e){} }

{
let TEX = {}, ROOMS = {}, META = {}, PRICE = {}, ART = {};
const CATS = [['rec','Под ваш интерьер'],['all','Все'],['wood','Дерево'],['fabric','Ткань'],['stone','Камень'],['metal','Металл и глянец'],['plain','Однотон'],['plaster','Штукатурка']];
let SW = 1.2, SH = 3.0;
const PPM = 200, PHONE0 = '79774760888';
let PHONE = PHONE0;
const $ = id => document.getElementById(id);
const cv = $('cv'), ctx = cv.getContext('2d');
const mk = (o) => { const c = document.createElement('canvas'); return [c, c.getContext('2d', o)]; };
const [mask, mctx] = mk(), [work, wctx] = mk({willReadFrequently:true}), [wall, wl] = mk(), [base, bctx] = mk({willReadFrequently:true});
const imgs = {};
let recs = [], photo = null, baseData = null, lightData = null, zones = [], az = 0, mode = 'corner', cat = 'all';
let allTextures=false, undoWall=null;
let drag = -1, last = null, painting = false, door = null, variants = [];

const priorSelection=new WeakMap();
const TIPS = {object:"Коснитесь закрашенного предмета. Примерочная вернёт его с исходного фото.",multi:"Коснитесь каждой нужной стены по очереди. Уже выбранные стены сохраняются.",include:'Коснитесь пропущенного участка этой стены.',exclude:'Коснитесь предмета или соседней стены, которую нужно исключить.',tap:'Коснитесь стены, которую хотите отделать, — рамка и мебель определятся сами.', corner:'Тяните латунные точки к углам стены, рамку целиком — за середину. Нажмите на другую зону, чтобы выбрать её.',
  door:'Проведите линию от пола до верха двери — посчитаем размер стены (дверь ≈ 2,0 м).',
  paint:'Проведите по месту, где ранее стёрли панели. Здесь вернётся фактура.', erase:'Ластик включён. Проведите по фактуре, чтобы открыть исходное фото.'};
function tip(t){ $('tip').textContent = t; $('tip').style.opacity = 1; }

function loadImg(src){ return new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; }); }
const plural = n => (n%10===1&&n%100!==11)?'лист':(n%10>=2&&n%10<=4&&(n%100<10||n%100>=20))?'листа':'листов';
const num = (v, d) => { const x = parseFloat(String(v).replace(',', '.')); return isFinite(x) && x > 0 ? x : d; };
$('advanced').addEventListener('toggle',()=>{if(!photo)return;setMode($('advanced').open?'corner':'none');});
const newZone = (q, wm=2.4, hm=2.4, tex='t01') => ({quad:q, tex, wm, hm, orient:'v', prof:'#a29a90', shift:0});

/* ---------- swatches ---------- */
$('chips').innerHTML = CATS.map(([k,v]) => `<button class="chip" type="button" data-c="${k}" aria-pressed="${k===cat}">${v}</button>`).join('');
function drawSwatches(){
  const z = zones[az], cur = z ? z.tex : '';
  const sw=$('sw'), scroll=sw.scrollLeft;
  const recommended=recs.includes(cur)&&recs.indexOf(cur)<8?recs:[cur,...recs].filter(Boolean);
  sw.innerHTML = (!allTextures ? recommended.slice(0,8) : cat==='rec' ? recs : Object.keys(META).filter(k => cat==='all' || META[k][1]===cat))
    .map(k => `<button type="button" data-k="${k}" aria-pressed="${k===cur}" title="${META[k][0]}"><img alt="" src="${TEX[k]}"><span>${META[k][0]}</span></button>`).join('');
  sw.scrollLeft=scroll;
  if (z) $('pick').innerHTML = `<img alt="" src="${TEX[cur]}"><p><strong>${META[cur][0]}</strong><br><small>${ART[cur] ? 'Арт. ' + ART[cur] + ' · ' : 'Фото №' + (+cur.slice(1)) + ' · '}${PRICE[cur] ? PRICE[cur].toLocaleString('ru-RU') + ' ₽/лист · ' : ''}${CATS.find(c=>c[0]===META[cur][1])[1]}</small></p>`;
}
$('allTextures').onclick=()=>{
  allTextures=!allTextures;
  $('allTextures').setAttribute('aria-expanded',String(allTextures));
  $('allTextures').textContent=allTextures?'Свернуть каталог':'Все фактуры';
  $('chips').hidden=!allTextures;
  if(allTextures)cat0();
  drawSwatches();
};
let beforeValue=null;
function restoreComparison(){
  if(beforeValue===null)return;
  $('split').value=beforeValue;beforeValue=null;
  $('holdBefore').setAttribute('aria-pressed','false');schedule();
}
$('holdBefore').onpointerdown=e=>{
  if(e.button!==0)return;
  e.currentTarget.setPointerCapture(e.pointerId);
  beforeValue=$('split').value;$('split').value=0;
  e.currentTarget.setAttribute('aria-pressed','true');schedule();
};
$('holdBefore').onpointerup=$('holdBefore').onpointercancel=$('holdBefore').onlostpointercapture=restoreComparison;
$('holdBefore').onclick=e=>{if(!e.detail){$('split').value=0;schedule();}};
$('showAfter').onclick=()=>{restoreComparison();$('split').value=100;schedule();};
$('chips').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; cat = b.dataset.c;
  $('chips').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x===b))); drawSwatches(); });
$('sw').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !zones[az]) return; if($('advanced').open)zones[az].tex=b.dataset.k;else zones.forEach(z=>z.tex=b.dataset.k); drawSwatches();  schedule(); });

/* ---------- zones & controls ---------- */
function drawZones(){
  $('zones').innerHTML = zones.map((z,i) => `<button class="b" type="button" data-z="${i}" aria-pressed="${i===az}">Зона ${i+1}</button>`).join('')

    + '<button class="b" type="button" id="addZ">Добавить рамкой</button>'
    + (zones.length > 1 ? `<button class="b" type="button" id="delZ" aria-label="Удалить зону ${az+1}">Удалить</button>` : '');
  const z = zones[az]; if (!z) return;
  $('mInclude').disabled=$('mExclude').disabled=!z.prompts?.length;
  $('undoContour').disabled=!priorSelection.has(z);
  if(!z.prompts?.length && (mode==='include'||mode==='exclude'))setMode('tap');
  $('sameTexture').hidden=zones.length<2;
  $('edgeSize').value=z.contour?.edge??2;
  $('edgeSize').disabled=!z.contour;
  $('edgeValue').textContent=$('edgeSize').value+' пикс.';
  $('ww').value = z.wm; $('wh').value = z.hm; $('orient').value = z.orient; $('prof').value = z.prof; $('shift').value = z.shift;
}
$('zones').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !photo) return;
  if (b.id === 'addZ'){ const W = cv.width, H = cv.height, o = 0;
    zones.push(newZone([[W*(.3+o),H*(.3+o)],[W*(.6+o),H*(.3+o)],[W*(.6+o),H*(.6+o)],[W*(.3+o),H*(.6+o)]], 1.5, 1.5, zones[az].tex)); az = zones.length-1;setMode('corner'); }
  else if (b.id === 'delZ'){ zones.splice(az,1); az = Math.max(0, az-1); }
  else az = +b.dataset.z;
  resetScan();
  drawZones(); drawSwatches(); schedule(); });
[['ww','wm'],['wh','hm']].forEach(([id,k]) => $(id).addEventListener('input', () => { if (zones[az]) { zones[az][k] = num($(id).value, zones[az][k]); schedule(); } }));
$('orient').addEventListener('change', () => { zones[az].orient = $('orient').value; schedule(); });
$('prof').addEventListener('change', () => { zones[az].prof = $('prof').value; schedule(); });
$('shift').addEventListener('input', () => { zones[az].shift = +$('shift').value; schedule(); });
['light','split'].forEach(id => $(id).addEventListener('input', schedule));

function setMode(m){ mode = m; cv.style.cursor=['paint','erase'].includes(m)?'crosshair':''; $('quickWall').setAttribute('aria-pressed',String(m==='multi')); $('objectTool').setAttribute('aria-pressed',String(m==='object'));cv.style.touchAction=m==='none'?'pan-y':'none';$('stage').style.touchAction=cv.style.touchAction; [['multi','multi'],['mTap','tap'],['mInclude','include'],['mExclude','exclude'],['mCorner','corner'],['mDoor','door'],['mPaint','paint'],['mErase','erase']].forEach(([id,v]) => $(id).setAttribute('aria-pressed', String(v===m)));
  $('brushRow').hidden = !(m==='paint' || m==='erase'); if(TIPS[m])tip(TIPS[m]);else $('tip').style.opacity=0; schedule(); }
$('multi').onclick=()=>{resetScan();setMode(mode==='multi'?'tap':'multi');};
$('sameTexture').onclick=()=>{const texture=zones[az].tex;zones.forEach(z=>z.tex=texture);drawSwatches();schedule();};
$('edgeSize').oninput=()=>{
  const contour=zones[az]?.contour;
  if(!contour)return;
  contour.edge=Number($('edgeSize').value);
  refinedContours.delete(contour);
  $('edgeValue').textContent=contour.edge+' пикс.';
  schedule();
};
$('mInclude').onclick=()=>setMode('include');
$('mExclude').onclick=()=>setMode('exclude');
$('undoContour').onclick=()=>{
  resetScan();
  const zone=zones[az], previous=priorSelection.get(zone);
  if(!previous)return;
  Object.assign(zone,previous);
  priorSelection.delete(zone);
  setMode(zone.contour?'tap':'corner');drawZones();schedule();
};
$('mTap').onclick = () => setMode('tap'); $('auto').onclick = () => { if (photo) runAuto(null); };
$('mCorner').onclick = () => setMode('corner'); $('mDoor').onclick = () => setMode('door'); $('mPaint').onclick = () => setMode('paint'); $('mErase').onclick = () => setMode('erase');

/* ---------- photo ---------- */
async function setPhoto(img, preset){
  resetScan();restoreComparison();$('corrections').open=false;undoWall=null;undoObjectMask=null;$('undoObject').hidden=true;photoId++;variants=[];drawVars();$('advanced').open=false;$('split').value=100;if(!preset)$('demoRoom').value='';
  const k = Math.min(1, 1200 / Math.max(img.width, img.height));
  const w = Math.round(img.width*k), h = Math.round(img.height*k);
  for (const c of [cv, mask, work, base]) { c.width = w; c.height = h; }
  bctx.drawImage(img, 0, 0, w, h); baseData = bctx.getImageData(0, 0, w, h);
  const [sm, sc] = mk(); sm.width = Math.max(8, Math.round(w/14)); sm.height = Math.max(8, Math.round(h/14)); sc.imageSmoothingQuality = 'high'; sc.drawImage(img, 0, 0, sm.width, sm.height);
  const [bg, gc] = mk({willReadFrequently:true}); bg.width = w; bg.height = h; gc.imageSmoothingQuality = 'high'; gc.drawImage(sm, 0, 0, w, h); lightData = gc.getImageData(0, 0, w, h).data;
  mctx.clearRect(0, 0, w, h); photo = img; az = 0;
  const tex = zones[0] ? zones[0].tex : 't01';
  zones = preset ? preset.zones.map(z => newZone(z.q.map(p => [p[0]*w, p[1]*h]), z.wm, z.hm, z.tex || tex))
                 : [newZone([[w*.25,h*.2],[w*.75,h*.2],[w*.75,h*.62],[w*.25,h*.62]], 2.4, 2.4, tex)];
  recommend(); if (!preset && recs[0]) zones[0].tex = recs[0];
  drawZones(); drawSwatches(); setMode('none');$('tip').style.opacity=0;
  if (!preset){zones[0].pending=true;runAuto(null,[],false,true);}
}
$('file').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; goal('primerka_upload'); const r = new FileReader();
  r.onload = async () => { try { await setPhoto(await loadImg(r.result)); } catch(err) { tip('Не удалось открыть фото. Если это HEIC с iPhone — сохраните его как JPG или загрузите прямо с телефона.'); } };
  r.readAsDataURL(f); });
$('demoRoom').onchange=async()=>{const R=ROOMS[$('demoRoom').value];if(R)await setPhoto(await loadImg(R.src),R);};

/* ---------- geometry ---------- */
function homography(p){
  const [x0,y0]=p[0],[x1,y1]=p[1],[x2,y2]=p[2],[x3,y3]=p[3];
  const dx1=x1-x2, dx2=x3-x2, dy1=y1-y2, dy2=y3-y2, sx=x0-x1+x2-x3, sy=y0-y1+y2-y3;
  let g=0, hh=0;
  if (Math.abs(sx) > 1e-9 || Math.abs(sy) > 1e-9) { const den = dx1*dy2 - dx2*dy1; if (den) { g = (sx*dy2 - dx2*sy)/den; hh = (dx1*sy - sx*dy1)/den; } }
  const a=x1-x0+g*x1, b=x3-x0+hh*x3, c=x0, d=y1-y0+g*y1, e=y3-y0+hh*y3, f=y0;
  return (u,v) => { const w = g*u + hh*v + 1; return [(a*u+b*v+c)/w, (d*u+e*v+f)/w]; };
}
function inside(q, p){ let c = false; for (let i=0,j=3;i<4;j=i++){ const [xi,yi]=q[i],[xj,yj]=q[j]; if ((yi>p[1])!==(yj>p[1]) && p[0] < (xj-xi)*(p[1]-yi)/(yj-yi)+xi) c = !c; } return c; }
function layout(z){
  const v = z.orient === 'v', a = v ? SW : SH, b = v ? SH : SW, off = z.shift/100*a;
  const cols = Math.ceil((z.wm + off)/a - 1e-9), rows = Math.ceil(z.hm/b - 1e-9);
  const vertical = [], horizontal = [];
  if (z.prof) {
    for (let c = 1; c < cols; c++) {
      const x = c*a - off;
      if (x > 1e-9 && x < z.wm - 1e-9) vertical.push(x);
    }
    for (let r = 1; r < rows; r++) horizontal.push(r*b);
  }
  const profileLength = vertical.length*z.hm + horizontal.length*z.wm;
  return {a, b, off, cols, rows, n: cols*rows, vertical, horizontal, profileLength};
}

/* ---------- wall texture ---------- */
function buildWall(z){
  const W = Math.round(z.wm*PPM), H = Math.round(z.hm*PPM); wall.width = W; wall.height = H;
  const t = imgs[z.tex]; if (!t) return;
  const L = layout(z), v = z.orient === 'v';
  for(let c=0;c<L.cols;c++) for(let r=0;r<L.rows;r++){
    const x=(c*L.a-L.off)*PPM,y=H-(r+1)*L.b*PPM;
    wl.save();wl.translate(x,y);
    if(!v){wl.translate(L.a*PPM,0);wl.rotate(Math.PI/2);}
    wl.drawImage(t,0,0,SW*PPM,SH*PPM);
    wl.restore();
  }
  return L;
}

function drawProfiles(ctx, project, z, layout, minWidth){
  function seam(start, end, width){
    const [x,y] = start, [ex,ey] = end;
    const length = Math.hypot(ex-x,ey-y);
    if (!length || !Number.isFinite(width)) return;
    const nx = -(ey-y)/length, ny = (ex-x)/length;
    const stroke = (color, lineWidth, offset=0) => {
      ctx.beginPath();
      ctx.moveTo(x+nx*offset,y+ny*offset);
      ctx.lineTo(ex+nx*offset,ey+ny*offset);
      ctx.strokeStyle = color;
      ctx.lineWidth = lineWidth;
      ctx.stroke();
    };
    stroke('rgba(26,21,18,.86)',width);
    stroke(z.prof,width*.65);
    stroke('rgba(255,255,255,.72)',width*.20,-width*.19);
  }
  // Keep the seam readable in the preview at phone sizes.
  for(const x of layout.vertical){
    const u = x/z.wm, [left,top] = project(u,.5);
    const [right,bottom] = project(u+.012/z.wm,.5);
    seam(project(u,0),project(u,1),Math.max(minWidth,Math.hypot(right-left,bottom-top)));
  }
  for(const y of layout.horizontal){
    const v = 1-y/z.hm, [left,top] = project(.5,v);
    const [right,bottom] = project(.5,v+.012/z.hm);
    seam(project(0,v),project(1,v),Math.max(minWidth,Math.hypot(right-left,bottom-top)));
  }
}

function tri(s, d, wctx){
  const [[u0,v0],[u1,v1],[u2,v2]] = s, [[x0,y0],[x1,y1],[x2,y2]] = d;
  const den = u0*(v2-v1) - u1*v2 + u2*v1 + (u1-u2)*v0; if (!den) return;
  const a = -(v0*(x2-x1) - v1*x2 + v2*x1 + (v1-v2)*x0)/den, b = (u0*(x2-x1) - u1*x2 + u2*x1 + (u1-u2)*x0)/den,
        c = (u0*(v2*x1-v1*x2) + v0*(u1*x2-u2*x1) + (u2*v1-u1*v2)*x0)/den,
        dd = -(v0*(y2-y1) - v1*y2 + v2*y1 + (v1-v2)*y0)/den, e = (u0*(y2-y1) - u1*y2 + u2*y1 + (u1-u2)*y0)/den,
        f = (u0*(v2*y1-v1*y2) + v0*(u1*y2-u2*y1) + (u2*v1-u1*v2)*y0)/den;
  const cx = (x0+x1+x2)/3, cy = (y0+y1+y2)/3, grow = p => { const dx=p[0]-cx, dy=p[1]-cy, l=Math.hypot(dx,dy)||1; return [p[0]+dx/l*.7, p[1]+dy/l*.7]; };
  const g = d.map(grow);
  wctx.save(); wctx.beginPath(); wctx.moveTo(...g[0]); wctx.lineTo(...g[1]); wctx.lineTo(...g[2]); wctx.closePath(); wctx.clip();
  wctx.transform(a, dd, b, e, c, f); wctx.drawImage(wall, 0, 0); wctx.restore();
}

/* ---------- render ---------- */
const refinedContours = new WeakMap();
function contourCanvas(contour) {
  if(refinedContours.has(contour)) return refinedContours.get(contour);
  const {w,h,runs}=contour, W=cv.width,H=cv.height;
  const coarse=new Uint8Array(w*h);
  for(const [x,y,length] of runs) coarse.fill(1,y*w+x,y*w+x+length);
  const [canvas,paint]=mk();
  canvas.width=W;canvas.height=H;
  const output=paint.createImageData(W,H), source=baseData.data;
  const lowRGB=new Uint8Array(w*h*3);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const pixel=4*(Math.min(H-1,Math.floor((j+.5)*H/h))*W+Math.min(W-1,Math.floor((i+.5)*W/w)));
    lowRGB.set(source.subarray(pixel,pixel+3),3*(j*w+i));
  }
  const boundary=new Uint8Array(w*h);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const k=j*w+i;
    for(let y=Math.max(0,j-2);y<=Math.min(h-1,j+2)&&!boundary[k];y++)
      for(let x=Math.max(0,i-2);x<=Math.min(w-1,i+2);x++)
        if(coarse[y*w+x]!==coarse[k]){boundary[k]=1;break;}
  }
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const gx=(x+.5)*w/W-.5,gy=(y+.5)*h/H-.5;
    const i=Math.round(gx),j=Math.round(gy),k=j*w+i,p=4*(y*W+x);
    let alpha=coarse[k];
    if(boundary[k]){
      let insideWeight=0,total=0;
      for(let yy=Math.max(0,j-2);yy<=Math.min(h-1,j+2);yy++)
        for(let xx=Math.max(0,i-2);xx<=Math.min(w-1,i+2);xx++){
          const index=yy*w+xx,offset=3*index;
          const color=(source[p]-lowRGB[offset])**2+(source[p+1]-lowRGB[offset+1])**2+(source[p+2]-lowRGB[offset+2])**2;
          const weight=Math.exp(-.65*((xx-gx)**2+(yy-gy)**2))/(1+color/350)**2;
          total+=weight;insideWeight+=weight*coarse[index];
        }
      alpha=Math.max(0,Math.min(1,(insideWeight/total-.38)/.28));
    }
    output.data[p+3]=Math.round(255*alpha);
  }
  // Extend only into nearby pixels of similar colour to the selected surface.
  // Read the original alpha each pass so the requested distance stays bounded.
  const radius=contour.edge??2;
  if(radius){
    const alpha=new Uint8Array(W*H);
    for(let i=0;i<alpha.length;i++)alpha[i]=output.data[i*4+3];
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      const i=y*W+x,p=4*i;
      if(alpha[i]===255)continue;
      const cell=Math.min(h-1,Math.floor(y*h/H))*w+Math.min(w-1,Math.floor(x*w/W));
      if(!boundary[cell])continue;
      let best=alpha[i];
      for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],[.707,.707],[-.707,.707],[.707,-.707],[-.707,-.707]]){
        for(let d=1;d<=radius;d++){
          const xx=x+Math.round(dx*d),yy=y+Math.round(dy*d);
          if(xx<0||yy<0||xx>=W||yy>=H)break;
          const j=yy*W+xx,q=j*4;
          const delta=Math.max(Math.abs(source[p]-source[q]),Math.abs(source[p+1]-source[q+1]),Math.abs(source[p+2]-source[q+2]));
          if(delta>32)break;
          best=Math.max(best,alpha[j]*Math.min(1,(33-delta)/12));
          if(best===255)break;
        }
        if(best===255)break;
      }
      output.data[p+3]=best;
    }
  }
  paint.putImageData(output,0,0);refinedContours.set(contour,canvas);
  return canvas;
}

function render(){
  if (!photo) return;
  const W = cv.width, H = cv.height;
  const minProfileWidth = 2.75*W/(cv.clientWidth || W);
  const gloss = new Uint8Array(W*H);
  const [gl, gctx] = mk(); gl.width = W; gl.height = H;
  wctx.clearRect(0, 0, W, H);
  zones.forEach(z => {
    if(z.pending)return;
    const [layer,layerCtx]=mk();
    layer.width=W;layer.height=H;
    const sheetLayout = buildWall(z);
    if (!sheetLayout) return;
    const hm = homography(z.quad), N = 14, ww = wall.width, wh = wall.height;
    for (let i=0;i<N;i++) for (let j=0;j<N;j++){
      const u0=i/N, u1=(i+1)/N, v0=j/N, v1=(j+1)/N;
      const P = [hm(u0,v0), hm(u1,v0), hm(u1,v1), hm(u0,v1)], S = [[u0*ww,v0*wh],[u1*ww,v0*wh],[u1*ww,v1*wh],[u0*ww,v1*wh]];
      tri([S[0],S[1],S[2]], [P[0],P[1],P[2]],layerCtx); tri([S[0],S[2],S[3]], [P[0],P[2],P[3]],layerCtx);
    }
    drawProfiles(layerCtx, hm, z, sheetLayout, minProfileWidth);
    if(z.contour){
      layerCtx.globalCompositeOperation='destination-in';
      layerCtx.drawImage(contourCanvas(z.contour),0,0);
    }
    wctx.drawImage(layer,0,0);
    if (META[z.tex][2]){ gctx.fillStyle = '#fff'; gctx.beginPath(); z.quad.forEach((p,i) => i ? gctx.lineTo(...p) : gctx.moveTo(...p)); gctx.fill(); }
  });
  const gd = gctx.getImageData(0, 0, W, H).data;
  const td = wctx.getImageData(0, 0, W, H).data, md = mctx.getImageData(0, 0, W, H).data, pd = baseData.data, ld = lightData;
  const s = (+$('light').value)/100, split = (1 - (+$('split').value)/100)*W;
  let sum = 0, n = 0;
  for (let i=0;i<td.length;i+=16) if (td[i+3] > 0) { sum += .3*ld[i] + .59*ld[i+1] + .11*ld[i+2]; n++; }
  const avg = n ? sum/n : 128, out = ctx.createImageData(W, H), o = out.data;
  // общий оттенок освещения в зоне (тёплый/холодный свет) — нормализован, чтобы не менять яркость
  let cr0=0, cg0=0, cb0=0, c0=0; for (let i=0;i<td.length;i+=64) if (td[i+3] > 0){ cr0+=ld[i]; cg0+=ld[i+1]; cb0+=ld[i+2]; c0++; }
  const CAST = c0 ? (() => { const m = (cr0+cg0+cb0)/3 || 1; return [cr0/m, cg0/m, cb0/m].map(v => 1 + (v-1)*.0); })() : [1,1,1];
  for (let i=0, px=0; i<td.length; i+=4, px++){
    const x = px % W, ta = td[i+3]/255 * (1 - md[i+3]/255);
    if (x < split || ta <= 0) { o[i]=pd[i]; o[i+1]=pd[i+1]; o[i+2]=pd[i+2]; o[i+3]=255; continue; }
    const L = .3*ld[i] + .59*ld[i+1] + .11*ld[i+2], r = (L+4)/(avg+4), isG = gd[i+3] > 0;
    const spec = isG ? Math.max(0, r - 1) * 35 * s : 0, e = s*(isG ? 1.6 : 1), hi = isG ? 1.85 : 1.65, lo = isG ? .36 : .42;
    for (let k=0;k<3;k++){
      const tint = Math.pow((ld[i+k]+6)/(L+6), s*.55) * CAST[k];
      const f = Math.min(hi, Math.max(lo, Math.pow(r, e))) * tint;
      const v = Math.max(0,Math.min(255, td[i+k]*f + spec)); o[i+k] = pd[i+k]*(1-ta) + v*ta; }
    o[i+3] = 255;
  }
  ctx.putImageData(out, 0, 0);
  if (split < W && split > 0){ ctx.fillStyle = '#fff'; ctx.fillRect(split - 1.5, 0, 3, H); }
  overlay();
  summary();
}
function overlay(){
  if (['none','object','tap','multi','include','exclude'].includes(mode)) return;
  const k = cv.width / (cv.getBoundingClientRect().width || cv.width), r = 13*k;
  ctx.save();
  zones.forEach((z,i) => {
    if (mode !== 'corner' && i !== az) return;
    ctx.strokeStyle = i===az ? 'rgba(210,163,95,.95)' : 'rgba(255,255,255,.55)'; ctx.lineWidth = 2*k; ctx.setLineDash([8*k,6*k]);
    ctx.beginPath(); z.quad.forEach((p,j) => j ? ctx.lineTo(...p) : ctx.moveTo(...p)); ctx.closePath(); ctx.stroke(); ctx.setLineDash([]);
    if (mode === 'corner' && i === az) for (const p of z.quad){ ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, 7); ctx.fillStyle = '#d2a35f'; ctx.fill(); ctx.lineWidth = 3*k; ctx.strokeStyle = '#fff'; ctx.stroke(); }
    if (zones.length > 1){ const c = z.quad.reduce((a,p) => [a[0]+p[0]/4, a[1]+p[1]/4], [0,0]);
      ctx.font = `700 ${14*k}px 'Golos Text',sans-serif`; ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(c[0]-14*k, c[1]-12*k, 28*k, 22*k); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText(String(i+1), c[0], c[1]+4*k); }
  });
  if (door && door[1]){ ctx.strokeStyle = '#3fd07a'; ctx.lineWidth = 4*k; ctx.beginPath(); ctx.moveTo(...door[0]); ctx.lineTo(...door[1]); ctx.stroke(); }
  ctx.restore();
}
function summary(){
  let total = 0, area = 0, profileLength = 0;
  const meters = value => value.toLocaleString('ru-RU', {maximumFractionDigits: 2}) + ' пог. м';
  const items = zones.map((z,i) => { const L = layout(z); total += L.n; area += z.wm*z.hm; profileLength += L.profileLength;
    return `<li><span>Зона ${i+1}: ${META[z.tex][0]} (№${+z.tex.slice(1)}), ${z.wm.toFixed(2).replace('.',',')}×${z.hm.toFixed(2).replace('.',',')} м</span><span>${L.n} ${plural(L.n)}${L.profileLength ? ' · профиль ' + meters(L.profileLength) : ''}</span></li>`; });
  $('sum').innerHTML = items.join('');
  let cost = 0, priced = true; zones.forEach(z => { if (PRICE[z.tex]) cost += PRICE[z.tex]*layout(z).n; else priced = false; });
  $('total').textContent = `${total} ${plural(total)} · ${area.toFixed(1).replace('.',',')} м²` + (profileLength ? ' · профиль ' + meters(profileLength) : '') + (priced && cost ? ` · ${cost.toLocaleString('ru-RU')} ₽` : '');
  const finishes=[...new Set(zones.map(z=>z.tex))].map(tex=>META[tex][0]+(ART[tex]?' (арт. '+ART[tex]+')':' (фото №'+Number(tex.slice(1))+')'));
  const quote='Здравствуйте! Подскажите наличие и стоимость панелей ДЕКОРАЙ: '+finishes.join(', ')+'.'+(profileLength ? ' Также нужен стыковочный профиль.' : '');
  $('wa').onclick = () => {  goal('primerka_whatsapp'); };
  $('wa').href = 'https://wa.me/' + PHONE + '?text=' + encodeURIComponent(quote);
}
let raf = 0; function schedule(){ if (!raf) raf = requestAnimationFrame(() => { raf = 0; render(); }); }

/* ---------- pointer ---------- */
function pos(e){ const b = cv.getBoundingClientRect(); return [(e.clientX-b.left)*cv.width/b.width, (e.clientY-b.top)*cv.height/b.height]; }
function paint(p){ const r = +$('brush').value * cv.width/700; mctx.globalCompositeOperation = mode==='paint' ? 'destination-out' : 'source-over'; mctx.fillStyle = '#000'; mctx.lineWidth=2*r;mctx.lineCap='round';mctx.strokeStyle='#000';
  if(last){mctx.beginPath();mctx.moveTo(...last);mctx.lineTo(...p);mctx.stroke();}
  mctx.beginPath();mctx.arc(p[0],p[1],r,0,7);mctx.fill();last=p;schedule(); }
let undoObjectMask=null;
$('quickWall').onclick=()=>{if(photo)setMode(mode==='multi'?'none':'multi');};
$('objectTool').onclick=()=>{if(photo)setMode(mode==='object'?'none':'object');};
$('undoObject').onclick=()=>{
  resetScan();
  if(undoWall){zones=zones.filter(z=>z!==undoWall);az=Math.min(az,zones.length-1);undoWall=null;drawZones();drawSwatches();}
  else if(undoObjectMask){
    mctx.putImageData(undoObjectMask,0,0);
  }
  undoObjectMask=null;$('undoObject').hidden=true;setMode('none');
};
async function restoreObject(p){
  if($('scan').classList.contains('on')){tip('Дождитесь окончания распознавания и коснитесь предмета.');return;}
  const id=++requestId;
  const point=[Math.min(.99999,Math.max(0,p[0]/cv.width)),Math.min(.99999,Math.max(0,p[1]/cv.height))];
  $('scan').classList.add('on');tip('Выделяем предмет…');
  function failed(){if(id!==requestId)return;resetScan();setMode('erase');tip('Проведите по предмету, чтобы вернуть его кистью.');}
  try{
    if(!neuralWorker)neuralWorker=new Worker('ai/worker.js?rev=brush3');
    neuralWorker.onerror=()=>{neuralWorker?.terminate();neuralWorker=null;failed();};
    neuralWorker.onmessage=({data})=>{
      if(data.id!==id||id!==requestId)return;
      if(!data.wall){failed();return;}
      const {w,h,wall}=data;
      const size=wall.reduce((a,b)=>a+b,0);
      if(!wall[Math.floor(point[1]*h)*w+Math.floor(point[0]*w)]||size>w*h*.38){failed();return;}
      resetScan();
      const [cut,c]=mk();cut.width=w;cut.height=h;
      const pixels=c.createImageData(w,h);
      for(let i=0;i<wall.length;i++)pixels.data[4*i+3]=255*wall[i];
      c.putImageData(pixels,0,0);
      undoWall=null;undoObjectMask=mctx.getImageData(0,0,cv.width,cv.height);
      mctx.globalCompositeOperation='source-over';mctx.drawImage(cut,0,0,cv.width,cv.height);
      $('undoObject').hidden=false;setMode('none');
    };
    const image=await createImageBitmap(base);
    if(id!==requestId){image.close();return;}
    neuralWorker.postMessage({id,photo:photoId,object:true,point,image},[image]);
    scanTimer=setTimeout(failed,120000);
  }catch{failed();}
}
cv.addEventListener('pointerdown', e => {
  if (!photo||mode==='none'||!e.isPrimary) return; e.preventDefault(); const p = pos(e); cv.setPointerCapture(e.pointerId);
  if(mode==='object'){restoreObject(p);return;}
  if (mode === 'corner'){
    const k = cv.width / cv.getBoundingClientRect().width, r = 34*k, q = zones[az].quad; let best = -1, bd = 1e9;
    q.forEach((c,i) => { const d = Math.hypot(c[0]-p[0], c[1]-p[1]); if (d < bd) { bd = d; best = i; } });
    if (bd < r) drag = best;
    else if (inside(q, p)) { drag = 4; last = p; }
    else { const other = zones.findIndex(z => inside(z.quad, p)); if (other >= 0) { az = other; drawZones(); drawSwatches(); drag = 4; last = p; } else drag = -1; }
    if (drag >= 0) $('tip').style.opacity = 0;
  } else if (['tap','multi','include','exclude'].includes(mode)){
    const point=[Math.max(0,Math.min(.99999,p[0]/cv.width)),Math.max(0,Math.min(.99999,p[1]/cv.height))];
    if(mode==='multi' && $('scan').classList.contains('on')){tip('Подождите, идёт выделение стены.');return;}
    const prompts=(mode==='tap'||mode==='multi')?[]:[...(zones[az].prompts||[]),[...point,mode==='include'?1:0]];
    runAuto(point,prompts,mode==='multi');
  }
  else if (mode === 'door'){ door = [p, null]; }
  else { resetScan();undoWall=null;undoObjectMask=mctx.getImageData(0,0,cv.width,cv.height);$('undoObject').hidden=false;painting = true;last=null;paint(p); }
});
cv.addEventListener('pointermove', e => {
  if(!e.isPrimary)return;
  if (!photo) return;
  
  if (mode === 'corner' && drag === 4){ const p = pos(e), dx = p[0]-last[0], dy = p[1]-last[1]; last = p; zones[az].quad = zones[az].quad.map(q => [q[0]+dx, q[1]+dy]); schedule(); }
  else if (mode === 'corner' && drag >= 0){ const p = pos(e); zones[az].quad[drag] = [Math.max(0, Math.min(cv.width, p[0])), Math.max(0, Math.min(cv.height, p[1]))]; schedule(); }
  else if (mode === 'door' && door){ door[1] = pos(e); schedule(); }
  else if (painting) paint(pos(e));
});
function end(){
  if (mode === 'door' && door && door[1]){
    const dl = Math.hypot(door[1][0]-door[0][0], door[1][1]-door[0][1]);
    if (dl > 20){ const q = zones[az].quad, hl = (Math.hypot(q[3][0]-q[0][0], q[3][1]-q[0][1]) + Math.hypot(q[2][0]-q[1][0], q[2][1]-q[1][1]))/2,
        wl2 = (Math.hypot(q[1][0]-q[0][0], q[1][1]-q[0][1]) + Math.hypot(q[2][0]-q[3][0], q[2][1]-q[3][1]))/2;
      const hm = Math.round(2.0 * hl/dl * 20)/20, wm = Math.round(hm * wl2/hl * 20)/20;
      zones[az].hm = Math.max(.3, hm); zones[az].wm = Math.max(.3, wm); drawZones();
      tip(`Стена ≈ ${zones[az].wm.toFixed(2).replace('.',',')} × ${zones[az].hm.toFixed(2).replace('.',',')} м. Поправьте цифры, если знаете точные.`); }
    door = null; schedule();
  }
  drag = -1; painting = false;last=null;
}
cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
window.addEventListener('resize', schedule);

/* ---------- шаги ---------- */


/* ---------- автоопределение стены (компьютерное зрение в браузере) ---------- */
let neuralWorker, requestId=0, photoId=0;
let scanTimer;
function resetScan(){
  requestId++;
  clearTimeout(scanTimer);
  $('scan').classList.remove('on');
}
function planeCorners(result,left,right,top,bottom){
  const {w,wall}=result, samples=[];
  for(let x=left;x<right;x++){
    let a=top,b=bottom-1;
    while(a<=b&&!wall[a*w+x])a++;
    while(b>=a&&!wall[b*w+x])b--;
    if(b-a>(bottom-top)*.25)samples.push({x:x+.5,a,b:b+1});
  }
  function envelope(key,upper){
    let best=null;
    const stride=Math.max(1,Math.floor(samples.length/24));
    for(let i=0;i<samples.length;i+=stride)for(let j=i+stride;j<samples.length;j+=stride){
      const p=samples[i],q=samples[j];
      if(q.x-p.x<(right-left)*.3)continue;
      const slope=(q[key]-p[key])/(q.x-p.x);
      const intercept=p[key]-slope*p.x;
      const support=samples.filter(s=>Math.abs(s[key]-slope*s.x-intercept)<2).length;
      if(!best||support>best.support)best={slope,intercept,support};
    }
    if(!best||best.support<samples.length*.35)return ()=>upper?top:bottom;
    const slope=best.slope;
    let offset=upper?Infinity:-Infinity;
    for(let x=left;x<right;x++)for(let y=top;y<bottom;y++){
      if(!wall[y*w+x])continue;
      const bound=(upper?y:y+1)-slope*(slope>0?(upper?x+1:x):(upper?x:x+1));
      offset=upper?Math.min(offset,bound):Math.max(offset,bound);
    }
    return x=>slope*x+offset;
  }
  const ceiling=envelope('a',true), floor=envelope('b',false);
  return [[left,ceiling(left)],[right,ceiling(right)],[right,floor(right)],[left,floor(left)]];
}

function sameWall(contour,result){
  let oldArea=0,common=0;
  for(const [x,y,len] of contour.runs){
    oldArea+=len;
    const row=Math.floor((y+.5)*result.h/contour.h)*result.w;
    for(let i=0;i<len;i++)common+=result.wall[row+Math.floor((x+i+.5)*result.w/contour.w)];
  }
  const newArea=result.wall.reduce((a,b)=>a+b,0)*contour.w*contour.h/(result.w*result.h);
  return common/Math.max(1,oldArea+newArea-common)>.85;
}
function showMask(zone,result) {
  const {wall,w,h}=result;
  let left=w, right=-1, top=h, bottom=-1;
  const runs=[];
  for(let y=0;y<h;y++){
    for(let x=0;x<w;){
      if(!wall[y*w+x]){x++;continue;}
      const start=x;
      while(x<w && wall[y*w+x]) x++;
      runs.push([start,y,x-start]);
      left=Math.min(left,start); right=Math.max(right,x);
      top=Math.min(top,y); bottom=Math.max(bottom,y+1);
    }
  }
  if(right-left<3||bottom-top<3) return false;
  priorSelection.set(zone,{contour:zone.contour,quad:zone.quad.map(p=>p.slice()),prompts:zone.prompts});
  zone.prompts=result.prompts;
  zone.contour={w,h,runs,edge:zone.contour?.edge??2};
  zone.quad=planeCorners(result,left,right,top,bottom).map(([x,y],i)=>[
    x*cv.width/w+([0,3].includes(i)?-8:8),y*cv.height/h+(i<2?-8:8)]);
  schedule();
  return true;
}
async function runAuto(seedN,prompts=[],append=false,room=false){
  resetScan();
  const id=requestId, zone=zones[az], imageId=photoId;
  $('scan').classList.add('on');
  tip(room?'Ищем стены. Уже можно выбрать фактуру.':seedN?'SlimSAM выделяет поверхность по касанию…':'SegFormer распознаёт стену и предметы…');
  function fallback(){
    if(id!==requestId)return;
    resetScan();
    if(room){delete zone.pending;$('advanced').open=true;}
    // Keep the last valid contour when a new scan fails.
    if(append){
      setMode('multi');tip('Не удалось выделить новую стену. Попробуйте другую точку или нажмите «Добавить рамкой».');return;
    }
    setMode('corner');
    tip('Автовыбор недоступен. Подведите четыре точки к углам одной стены.');
  }
  try{
    if(!neuralWorker) neuralWorker=new Worker('ai/worker.js?rev=brush3');
    neuralWorker.onerror=()=>{neuralWorker?.terminate();neuralWorker=null;fallback();};
    neuralWorker.onmessage=({data})=>{
      if(id!==requestId||data.id!==id)return;
      if(zone!==zones[az]){resetScan();return;}
      if(room && data.preview){
        if(showMask(zone,data.preview)){delete zone.pending;tip('Фактура нанесена. Уточняем углы комнаты…');}
        return;
      }
      if(data.error && room && zone.contour){
        resetScan();delete zone.pending;setMode('none');schedule();return;
      }
      if(data.error){console.warn(data.error);fallback();return;}
      resetScan();
      if(room){
        const found=[];
        for(const layer of data.layers||[]){
          const z=newZone([],zone.wm,zone.hm,zone.tex);
          z.prof=zone.prof;z.orient=zone.orient;
          if(showMask(z,layer)){priorSelection.delete(z);found.push(z);}
        }
        if(!found.length){delete zone.pending;$('advanced').open=true;setMode('corner');tip('Стены не найдены. Укажите границы рамкой.');return;}
        zones=found;az=0;drawZones();drawSwatches();setMode('none');$('tip').style.opacity=0;schedule();return;
      }
      if(data.rejected){
        if(prompts.length && prompts[prompts.length-1][2]===0){
          setMode('erase');tip('Модель не отделила предмет. Проведите по нему кистью, чтобы вернуть его на фото.');
        }else{setMode(append?'multi':'tap');tip('Точка оказалась на границе. Коснитесь чуть глубже внутри стены.');}
        return;
      }
      if(append){
        const existing=zones.findIndex(z=>z.contour && sameWall(z.contour,data));
        if(existing>=0){az=existing;drawZones();drawSwatches();setMode('multi');tip('Эта стена уже выбрана. Коснитесь следующей.');return;}
        const next=newZone([],zone.wm,zone.hm,zone.tex);
        next.prof=zone.prof;next.orient=zone.orient;
        if(!showMask(next,data)) {tip('Поверхность слишком мала. Попробуйте ближе к центру стены.');return;}
        priorSelection.delete(next);zones.push(next);az=zones.length-1;
        undoWall=next;undoObjectMask=null;$('undoObject').hidden=false;
        drawZones();drawSwatches();setMode('none');tip('Стена добавлена.');return;
      }
      if(showMask(zone,data)){drawZones();setMode('tap');tip(prompts.length?'Граница уточнена. Можно добавить ещё одну точку или отменить выделение.':seedN?'Поверхность выделена SlimSAM.':'Выбрана одна поверхность. Для соседней стены выберите «Добавить стены касанием».');}
      else tip('Поверхность не распознана. Выберите другую точку или выставьте рамку.');
    };
    const image=await createImageBitmap(base);
    if(id!==requestId){image.close();return;}
    neuralWorker.postMessage({id,photo:imageId,image,point:seedN,prompts,room},[image]);
    scanTimer=setTimeout(()=>{neuralWorker?.terminate();neuralWorker=null;fallback();},300000);
  }catch(error){fallback();}
}
function autoWall(seedN){
  const W0 = 320, H0 = Math.max(40, Math.round(cv.height*W0/cv.width)), N = W0*H0;
  const [sc, sx] = mk({willReadFrequently:true}); sc.width = W0; sc.height = H0; sx.drawImage(base, 0, 0, W0, H0);
  const d = sx.getImageData(0, 0, W0, H0).data;
  const L = new Float32Array(N), cr = new Float32Array(N), cg = new Float32Array(N), G = new Float32Array(N);
  for (let i=0;i<N;i++){ const r=d[i*4], g=d[i*4+1], b=d[i*4+2], s=r+g+b+1; L[i]=.3*r+.59*g+.11*b; cr[i]=r/s; cg[i]=g/s; }
  for (let y=1;y<H0-1;y++) for (let x=1;x<W0-1;x++){ const i=y*W0+x;
    const gx = L[i-W0+1]+2*L[i+1]+L[i+W0+1]-L[i-W0-1]-2*L[i-1]-L[i+W0-1], gy = L[i+W0-1]+2*L[i+W0]+L[i+W0+1]-L[i-W0-1]-2*L[i-W0]-L[i-W0+1];
    G[i] = Math.hypot(gx, gy)/4; }
  const gs = []; for (let i=0;i<N;i+=7) gs.push(G[i]); gs.sort((a,b)=>a-b);
  const Tg = Math.max(7, gs[Math.floor(gs.length*.72)]*1.5);
  function grow(sx0, sy0){
    const s0 = sy0*W0 + sx0; if (G[s0] > Tg*1.2) return null;
    const m = new Uint8Array(N), q = new Int32Array(N); let h = 0, tl = 0; q[tl++] = s0; m[s0] = 1;
    let mr = cr[s0], mg = cg[s0], ml = L[s0], n = 1;
    while (h < tl){ const i = q[h++], x = i % W0, y = (i / W0) | 0;
      const nb = [x>0?i-1:-1, x<W0-1?i+1:-1, y>0?i-W0:-1, y<H0-1?i+W0:-1];
      for (const j of nb){
        if (j < 0 || m[j] || G[j] > Tg) continue;
        if (Math.abs(cr[j]-mr) > .03 || Math.abs(cg[j]-mg) > .03) continue;
        const ratio = (L[j]+6)/(ml+6); if (ratio < .42 || ratio > 2.3) continue;
        m[j] = 1; q[tl++] = j; if (n < 4000){ n++; mr += (cr[j]-mr)/n; mg += (cg[j]-mg)/n; ml += (L[j]-ml)/n; } }
    }
    return {m, count: tl};
  }
  let best = null;
  const seeds = [];
  if (seedN) seeds.push([Math.round(seedN[0]*(W0-1)), Math.round(seedN[1]*(H0-1))]);
  else for (let a=0;a<6;a++) for (let b=0;b<5;b++) seeds.push([Math.round(W0*(.18+a*.13)), Math.round(H0*(.14+b*.09))]);
  for (const [x0, y0] of seeds){
    let sxx = x0, syy = y0, gmin = 1e9;
    for (let dy=-3;dy<=3;dy++) for (let dx=-3;dx<=3;dx++){ const xx=Math.min(W0-2,Math.max(1,x0+dx)), yy=Math.min(H0-2,Math.max(1,y0+dy)); if (G[yy*W0+xx] < gmin){ gmin = G[yy*W0+xx]; sxx = xx; syy = yy; } }
    const r = grow(sxx, syy); if (!r || r.count < N*.02) continue;
    let top = 0, minY = H0, maxY = 0, sy = 0;
    for (let x=0;x<W0;x++) if (r.m[x] || r.m[W0+x]) top++;
    for (let i=0;i<N;i++) if (r.m[i]){ const y = (i/W0)|0; if (y<minY) minY=y; if (y>maxY) maxY=y; sy += y; }
    const cy = sy/r.count/H0, hf = (maxY-minY)/H0;
    let score = r.count * Math.min(1, hf*2.2);
    if (!seedN){ if (top > W0*.45) score *= .15; if (cy > .68) score *= .1; if (cy < .12) score *= .2; }
    if (!best || score > best.score) best = {m: r.m, count: r.count, score};
  }
  if (!best){ tip('Не удалось уверенно найти стену. Нажмите «Указать стену касанием» и коснитесь нужной стены — или подгоните рамку вручную.'); setMode('corner'); return; }
  const morph = (src, r, dil) => { const o = new Uint8Array(N);
    for (let y=0;y<H0;y++) for (let x=0;x<W0;x++){ let v = dil ? 0 : 1;
      outer: for (let dy=-r;dy<=r;dy++) for (let dx=-r;dx<=r;dx++){ const xx=x+dx, yy=y+dy;
        const s = (xx<0||yy<0||xx>=W0||yy>=H0) ? 0 : src[yy*W0+xx];
        if (dil && s){ v = 1; break outer; } if (!dil && !s){ v = 0; break outer; } }
      o[y*W0+x] = v; } return o; };
  const m = morph(morph(best.m, 2, true), 2, false);
  const colCnt = new Int32Array(W0), rowCnt = new Int32Array(H0);
  for (let y=0;y<H0;y++) for (let x=0;x<W0;x++) if (m[y*W0+x]){ colCnt[x]++; rowCnt[y]++; }
  let cMax = 0, rMax = 0; for (const v of colCnt) cMax = Math.max(cMax, v); for (const v of rowCnt) rMax = Math.max(rMax, v);
  const colTop = [], colBot = [], rowL = [], rowR = [];
  for (let x=0;x<W0;x++) if (colCnt[x] > cMax*.35){ let a=-1,b=-1; for (let y=0;y<H0;y++) if (m[y*W0+x]){ if (a<0) a=y; b=y; } colTop.push([x,a]); colBot.push([x,b]); }
  for (let y=0;y<H0;y++) if (rowCnt[y] > rMax*.35){ let a=-1,b=-1; for (let x=0;x<W0;x++) if (m[y*W0+x]){ if (a<0) a=x; b=x; } rowL.push([y,a]); rowR.push([y,b]); }
  if (colTop.length < 6 || rowL.length < 6){ tip('Стена на фото слишком маленькая — подгоните рамку вручную.'); setMode('corner'); return; }
  const fit = (pts) => { let P = pts.slice();
    for (let it=0;it<3;it++){ const n=P.length; let sx=0,sy=0,sxx=0,sxy=0; for (const [x,y] of P){ sx+=x; sy+=y; sxx+=x*x; sxy+=x*y; }
      const den = n*sxx - sx*sx, k = den ? (n*sxy - sx*sy)/den : 0, c = (sy - k*sx)/n;
      const res = P.map(([x,y]) => Math.abs(y - (k*x + c))), med = res.slice().sort((a,b)=>a-b)[Math.floor(res.length/2)] + .5;
      const Q = P.filter((_, i) => res[i] <= med*2.2); if (Q.length === P.length || Q.length < 5) return [k, c]; P = Q; }
    const n=P.length; let sx=0,sy=0,sxx=0,sxy=0; for (const [x,y] of P){ sx+=x; sy+=y; sxx+=x*x; sxy+=x*y; }
    const den = n*sxx - sx*sx, k = den ? (n*sxy - sx*sy)/den : 0; return [k, (sy - k*sx)/n]; };
  let [kt, ct] = fit(colTop), [kb, cb] = fit(colBot), [kl, cl] = fit(rowL), [kr, crr] = fit(rowR);
  // вертикальные края стены на фото почти вертикальны, нижний край — не круче верхнего
  const fixV = (k, c, pts) => { if (Math.abs(k) <= .12) return [k, c]; const kk = Math.sign(k)*.12, mx = pts.reduce((a,p)=>a+p[0],0)/pts.length, my = pts.reduce((a,p)=>a+p[1],0)/pts.length; return [kk, my - kk*mx]; };
  [kl, cl] = fixV(kl, cl, rowL); [kr, crr] = fixV(kr, crr, rowR);
  if (Math.abs(kb) > Math.abs(kt) + .08){ const kk = Math.sign(kb)*(Math.abs(kt)+.08), mx = colBot.reduce((a,p)=>a+p[0],0)/colBot.length, my = colBot.reduce((a,p)=>a+p[1],0)/colBot.length; kb = kk; cb = my - kk*mx; }
  const meet = (k, c, kk, cc) => { const y = (k*cc + c)/(1 - k*kk), x = kk*y + cc; return [x, y]; };
  const s2 = cv.width/W0, s3 = cv.height/H0;
  const Q = [meet(kt,ct,kl,cl), meet(kt,ct,kr,crr), meet(kb,cb,kr,crr), meet(kb,cb,kl,cl)]
    .map(([x,y]) => [Math.max(-cv.width*.05, Math.min(cv.width*1.05, x*s2)), Math.max(-cv.height*.05, Math.min(cv.height*1.05, y*s3))]);
  if (!Q.every(p => isFinite(p[0]) && isFinite(p[1]))){ tip('Не удалось построить рамку — подгоните её вручную.'); setMode('corner'); return; }
  const qs = Q.map(([x,y]) => [x/s2, y/s3]), occ = new Uint8Array(N);
  for (let y=0;y<H0;y++) for (let x=0;x<W0;x++){ const i=y*W0+x; if (!m[i] && inside(qs, [x+.5,y+.5])) occ[i] = 1; }
  let qa = 0; for (let i=0;i<4;i++){ const a = qs[i], b = qs[(i+1)%4]; qa += a[0]*b[1] - b[0]*a[1]; } qa = Math.abs(qa)/2;
  const seen = new Uint8Array(N);
  for (let s=0;s<N;s++){ if (!occ[s] || seen[s]) continue; const comp = [s]; seen[s] = 1;
    for (let h=0; h<comp.length; h++){ const i = comp[h], x = i%W0, y = (i/W0)|0;
      for (const j of [x>0?i-1:-1, x<W0-1?i+1:-1, y>0?i-W0:-1, y<H0-1?i+W0:-1]) if (j>=0 && occ[j] && !seen[j]){ seen[j]=1; comp.push(j); } }
    let edge = false; for (const i of comp){ const x = i%W0, y = (i/W0)|0; if (!inside(qs, [x+.5, y+3.5]) || !inside(qs, [x+3.5, y+.5]) || !inside(qs, [x-2.5, y+.5])) { edge = true; break; } }
    if (comp.length < qa*.012 || (!edge && comp.length < qa*.15)) for (const i of comp) occ[i] = 0; }
  const occD = morph(occ, 1, true);
  const [oc, ox] = mk(); oc.width = W0; oc.height = H0; const od = ox.createImageData(W0, H0);
  let furniture = 0; for (let i=0;i<N;i++) if (occD[i]){ od.data[i*4+3] = 255; furniture++; }
  ox.putImageData(od, 0, 0);
  mctx.globalCompositeOperation = 'source-over'; mctx.clearRect(0, 0, mask.width, mask.height);
  mctx.imageSmoothingEnabled = true; mctx.imageSmoothingQuality = 'high'; mctx.drawImage(oc, 0, 0, mask.width, mask.height);
  zones[az].quad = Q;
  const hl = (Math.hypot(Q[3][0]-Q[0][0], Q[3][1]-Q[0][1]) + Math.hypot(Q[2][0]-Q[1][0], Q[2][1]-Q[1][1]))/2,
        wl2 = (Math.hypot(Q[1][0]-Q[0][0], Q[1][1]-Q[0][1]) + Math.hypot(Q[2][0]-Q[3][0], Q[2][1]-Q[3][1]))/2;
  zones[az].wm = Math.max(.3, Math.round((zones[az].hm || 2.6) * wl2/hl * 20)/20);
  drawZones(); setMode('corner'); 
  tip(furniture > qa*.03 ? 'Стена найдена, мебель перед ней оставлена поверх панели. Не та стена? Нажмите «Указать стену касанием».' : 'Стена найдена. Не та? Нажмите «Указать стену касанием» или поправьте углы.');
  schedule();
}

/* ---------- подбор фактур под интерьер ---------- */
const TEXSTAT = {};
function texStats(){ for (const k in imgs){ const [c, x] = mk({willReadFrequently:true}); c.width = 24; c.height = 32; x.drawImage(imgs[k], 0, 0, 24, 32);
  const dd = x.getImageData(0,0,24,32).data; let r=0,g=0,b=0; for (let i=0;i<dd.length;i+=4){ r+=dd[i]; g+=dd[i+1]; b+=dd[i+2]; } const n = dd.length/4;
  TEXSTAT[k] = {L: (.3*r+.59*g+.11*b)/n, warm: (r-b)/n}; } }
function recommend(){
  if (!baseData) return; if (!Object.keys(TEXSTAT).length) texStats();
  const dd = baseData.data; let r=0,g=0,b=0,n=0; for (let i=0;i<dd.length;i+=64){ r+=dd[i]; g+=dd[i+1]; b+=dd[i+2]; n++; }
  const RL = (.3*r+.59*g+.11*b)/n, RW = (r-b)/n;
  const score = k => { const s = TEXSTAT[k], dl = Math.abs(s.L - RL); return Math.abs(s.warm - RW)*1.2 + Math.abs(dl - 45)*.35 + (dl < 15 ? 25 : 0); };
  const byCat = {}; Object.keys(META).forEach(k => { (byCat[META[k][1]] = byCat[META[k][1]] || []).push(k); });
  const picks = []; Object.values(byCat).forEach(list => list.sort((a,b)=>score(a)-score(b)).slice(0, 2).forEach(k => picks.push(k)));
  recs = picks.sort((a,b)=>score(a)-score(b)).slice(0, 10);
  cat = 'rec'; $('chips').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.c==='rec')));
}

/* ---------- variants ---------- */
function drawVars(){
  $('vars').innerHTML = [0,1,2,3].map(i => variants[i]
    ? `<button type="button" data-v="${i}" aria-label="Вариант ${i+1}: ${variants[i].label}"><img alt="" src="${variants[i].thumb}"><span>${i+1}. ${variants[i].label}</span></button>`
    : `<div class="vars empty" style="border:2px dashed var(--line);border-radius:9px;aspect-ratio:4/3;display:flex;align-items:center;justify-content:center;font-size:12px;color:var(--mute)">Вариант ${i+1}</div>`).join('');
}
$('save').onclick = () => { if (!photo) return; goal('primerka_variant'); const prev = mode; mode = 'none'; render();
  const [t, tc] = mk(); t.width = 320; t.height = Math.round(320*cv.height/cv.width); tc.drawImage(cv, 0, 0, t.width, t.height);
  mode = prev; schedule();
  variants.unshift({thumb: t.toDataURL('image/jpeg', .8), label: META[zones[0].tex][0], brushMask:mctx.getImageData(0,0,mask.width,mask.height),light:$('light').value, zones: JSON.parse(JSON.stringify(zones))}); variants = variants.slice(0,4); drawVars();
  $('ok').textContent = 'Вариант сохранён — нажмите на миниатюру, чтобы вернуться к нему.'; };
$('vars').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; resetScan();const variant=variants[+b.dataset.v];if(!variant)return;
  undoWall=null;undoObjectMask=null;$('undoObject').hidden=true;
  if(variant.brushMask)mctx.putImageData(variant.brushMask,0,0);
  $('light').value=variant.light;
  zones = JSON.parse(JSON.stringify(variant.zones)); az = 0; drawZones(); drawSwatches(); schedule(); });
$('copy').onclick = async () => { if (!photo) return; const prev = mode; mode = 'none'; render(); mode = prev;
  try { const blob = await new Promise(r => cv.toBlob(r, 'image/png')); await navigator.clipboard.write([new ClipboardItem({'image/png': blob})]); $('ok').textContent = 'Картинка скопирована — вставьте её в WhatsApp или Telegram.'; }
  catch(err) { $('ok').textContent = 'Браузер не дал скопировать картинку. На сайте здесь будет кнопка «Сохранить».'; }
  schedule(); };
drawVars();

(async () => {
  const base = new URL('.', document.currentScript ? document.currentScript.src : location.href);
  const cat = await (await fetch(new URL('catalog.json', base))).json();
  if (cat.phone) PHONE = cat.phone;
  if (cat.sheet_mm?.length === 2 && cat.sheet_mm.every(mm => Number.isFinite(mm) && mm > 0)) {
    [SW, SH] = cat.sheet_mm.map(mm => mm/1000);
  }
  for (const x of cat.textures){ TEX[x.id] = new URL(x.file, base).href; META[x.id] = [x.name, x.category, x.gloss ? 1 : 0]; if (x.price_sheet) PRICE[x.id] = x.price_sheet; if (x.article) ART[x.id] = x.article; }
  for (const r of cat.rooms){ ROOMS[r.id] = {src: new URL(r.file, base).href, zones: r.zones}; }
  await Promise.all(Object.keys(TEX).map(async k => { imgs[k] = await loadImg(TEX[k]); }));
  const q = new URLSearchParams(location.search).get('tex');
  const want = q && (META[q] ? q : Object.keys(ART).find(k => ART[k].toLowerCase() === q.toLowerCase()));
  const R = ROOMS.bedroom; await setPhoto(await loadImg(R.src), R);
  $('file').disabled=false;$('demoRoom').disabled=false;
  if (want){ zones.forEach(z=>z.tex=want); recs=[want,...recs.filter(k=>k!==want)]; cat0(); drawSwatches(); schedule(); }
})().catch(()=>tip('Не удалось загрузить каталог. Обновите страницу, чтобы повторить.'));
function cat0(){ cat = 'all'; document.querySelectorAll('#chips button').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.c === 'all'))); }
}
