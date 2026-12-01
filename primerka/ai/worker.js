importScripts('ort.wasm.min.js');
ort.env.wasm.numThreads = 1;
ort.env.wasm.wasmPaths = new URL('.',self.location.href).href;
const sessions = new Map();
let cachedPhoto, embedding;
async function session(name) {
  if (!sessions.has(name)) {
    sessions.set(name, ort.InferenceSession.create(new URL(name+'.onnx',self.location.href).href,{executionProviders:['wasm']}).catch(error => {
      sessions.delete(name);
      throw error;
    }));
  }
  return sessions.get(name);
}
function input(image,size,pad) {
  const ratio = pad ? size/Math.max(image.width,image.height) : 0;
  const w = pad ? Math.max(1,Math.round(image.width*ratio)) : size;
  const h = pad ? Math.max(1,Math.round(image.height*ratio)) : size;
  const canvas=new OffscreenCanvas(w,h);
  const ctx=canvas.getContext('2d');
  ctx.drawImage(image,0,0,w,h);
  const rgba=ctx.getImageData(0,0,w,h).data;
  const pixels=new Float32Array(3*size*size);
  const mean=[.485,.456,.406],std=[.229,.224,.225];
  for(let y=0;y<h;y++) for(let x=0;x<w;x++) for(let c=0;c<3;c++)
    pixels[c*size*size+y*size+x]=(rgba[(y*w+x)*4+c]/255-mean[c])/std[c];
  return new ort.Tensor('float32',pixels,[1,3,size,size]);
}
async function classify(image) {
  const model=await session('segformer-b2-ade');
  const outputs=await model.run({pixel_values:input(image,512,false)});
  const logits=outputs[model.outputNames[0]];
  const [,classes,h,w]=logits.dims;
  const wall=new Uint8Array(w*h);
  const margin=new Float32Array(w*h),openings=new Uint8Array(w*h);
  for(let p=0;p<wall.length;p++) {
    let maximum=-Infinity,label=0;
    for(let c=1;c<classes;c++){
      const value=logits.data[c*w*h+p];
      if(value>maximum){maximum=value;label=c;}
    }
    margin[p]=logits.data[p]-maximum;
    wall[p]=Number(margin[p]>=0);
    openings[p]=Number(!wall[p] && [8,14,27].includes(label));
  }
  return {wall,w,h,margin,openings};
}
// Doorframes often enclose glass that the wall model labels separately.
function openingInteriors({w,h,openings}){
  const filled=openings.slice(), seen=new Uint8Array(w*h), seeds=[];
  for(let i=0;i<seen.length;i++){
    if(seen[i]||!openings[i])continue;
    const region=[i], left=new Int32Array(h).fill(w),right=new Int32Array(h).fill(-1);
    seen[i]=1;let top=h,bottom=0;
    for(let k=0;k<region.length;k++){
      const p=region[k],x=p%w,y=Math.floor(p/w);
      left[y]=Math.min(left[y],x);right[y]=Math.max(right[y],x);
      top=Math.min(top,y);bottom=Math.max(bottom,y);
      for(const j of [x?p-1:-1,x<w-1?p+1:-1,p-w,p+w]){
        if(j>=0&&j<seen.length&&!seen[j]&&openings[j]){seen[j]=1;region.push(j);}
      }
    }
    if(bottom-top<h*.12||region.length<w*h*.006)continue;
    const center=region.reduce((best,p)=>Math.abs(Math.floor(p/w)-(top+bottom)/2)<Math.abs(Math.floor(best/w)-(top+bottom)/2)?p:best);
    seeds.push([(center%w+.5)/w,(Math.floor(center/w)+.5)/h]);
    for(let y=top;y<=bottom;y++){
      if(right[y]-left[y]>w*.48)continue;
      filled.fill(1,y*w+left[y],y*w+right[y]+1);
    }
  }
  return {filled,seeds};
}
// Use the full frame for context and overlapping crops for small foreground objects.
async function segment(image,preview){
  const full=await classify(image);
  const {filled:fullOpen,seeds}=openingInteriors(full);
  for(let i=0;i<full.wall.length;i++)if(fullOpen[i])full.wall[i]=0;
  if(preview)preview({wall:full.wall.slice(),w:full.w,h:full.h});
  const w=full.w*2,h=full.h*2;
  const openingVote=new Float32Array(w*h);
  const scores=new Float32Array(w*h), weights=new Float32Array(w*h);
  const cw=Math.ceil(image.width*.58), ch=Math.ceil(image.height*.58);
  for(const top of [0,image.height-ch])for(const left of [0,image.width-cw]){
    const tile=await createImageBitmap(image,left,top,cw,ch);
    let local;
    try{local=await classify(tile);}finally{tile.close();}
    const {filled:localOpen}=openingInteriors(local);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const u=((x+.5)*image.width/w-left)/cw, v=((y+.5)*image.height/h-top)/ch;
      if(u<0||u>=1||v<0||v>=1)continue;
      const weight=Math.min(1,left?u*8:1,top?v*8:1,left?1:(1-u)*8,top?1:(1-v)*8);
      const i=y*w+x;
      scores[i]+=weight*local.margin[Math.floor(v*local.h)*local.w+Math.floor(u*local.w)];
      weights[i]+=weight;openingVote[i]+=weight*localOpen[Math.floor(v*local.h)*local.w+Math.floor(u*local.w)];
    }
  }
  const wall=new Uint8Array(w*h),protectedPixels=new Uint8Array(w*h);
  for(let i=0;i<wall.length;i++){
    const context=full.margin[Math.floor(Math.floor(i/w)/2)*full.w+Math.floor(i%w/2)];
    const detail=scores[i]/(weights[i]||1);
    protectedPixels[i]=Number(detail < -1.2 || context < -2 || fullOpen[Math.floor(Math.floor(i/w)/2)*full.w+Math.floor(i%w/2)] || openingVote[i]>(weights[i]||1)*.65);
    wall[i]=Number(!protectedPixels[i] && context*.55+detail*.45>=0);
  }
  // Smooth uncertain boundaries using neighbours with similar source colours.
  const canvas=new OffscreenCanvas(w,h), ctx=canvas.getContext('2d');
  ctx.drawImage(image,0,0,w,h);
  const rgb=ctx.getImageData(0,0,w,h).data, refined=wall.slice();
  if(rgb)for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++){
    const i=y*w+x;
    if(protectedPixels[i] || Math.abs(scores[i]/(weights[i]||1))>1.5)continue;
    let vote=0,total=0;
    for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
      const j=i+dy*w+dx;
      const diff=Math.abs(rgb[i*4]-rgb[j*4])+Math.abs(rgb[i*4+1]-rgb[j*4+1])+Math.abs(rgb[i*4+2]-rgb[j*4+2]);
      const weight=1/((1+diff/24)**2*(1+dx*dx+dy*dy));
      vote+=wall[j]*weight;total+=weight;
    }
    if(vote/total>.62)refined[i]=1;
    if(vote/total<.38)refined[i]=0;
  }
  return {wall:refined,w,h,protectedPixels,seeds};
}
async function tap(image,id,prompts) {
  const enc=await session('slimsam-encoder');
  if(cachedPhoto!==id){
    embedding=await enc.run({pixel_values:input(image,1024,true)});
    cachedPhoto=id;
  }
  const dec=await session('slimsam-decoder');
  const scale=1024/Math.max(image.width,image.height);
  const width=Math.round(image.width*scale),height=Math.round(image.height*scale);
  const coords=new Float32Array(prompts.length*2);
  const labels=new BigInt64Array(prompts.length);
  prompts.forEach(([x,y,label],i)=>{
    coords[2*i]=x*width;coords[2*i+1]=y*height;labels[i]=BigInt(label);
  });
  const feeds={...embedding,input_points:new ort.Tensor('float32',coords,[1,1,prompts.length,2]),
    input_labels:new ort.Tensor('int64',labels,[1,1,prompts.length])};
  const {pred_masks,iou_scores}=await dec.run(feeds);
  const [h,w]=pred_masks.dims.slice(-2);
  let best=0,highest=-Infinity;
  for(let k=0;k<iou_scores.data.length;k++){
    let score=iou_scores.data[k];
    for(const [x,y,label] of prompts){
      const px=Math.min(w-1,Math.floor(x*width*w/1024));
      const py=Math.min(h-1,Math.floor(y*height*h/1024));
      if(Number(pred_masks.data[k*w*h+py*w+px]>0)!==label)score-=2;
    }
    if(score>highest){highest=score;best=k;}
  }
  const cw=Math.max(1,Math.round(w*width/1024)),ch=Math.max(1,Math.round(h*height/1024));
  const wall=new Uint8Array(cw*ch);
  for(let y=0;y<ch;y++)for(let x=0;x<cw;x++)wall[y*cw+x]=Number(pred_masks.data[best*w*h+y*w+x]>0);
  return {wall,w:cw,h:ch};
}
let semanticPhoto,semanticMask;
function autoPoint(mask){
  const {w,h,wall}=mask;
  const distance=Float32Array.from(wall,value=>value?w+h:0);
  for(let i=0;i<wall.length;i++)if(wall[i]){
    const x=i%w,y=Math.floor(i/w);
    distance[i]=Math.min(distance[i],x?distance[i-1]+1:1,y?distance[i-w]+1:1);
  }
  let best=-1,score=-1;
  for(let i=wall.length-1;i>=0;i--)if(wall[i]){
    const x=i%w,y=Math.floor(i/w);
    distance[i]=Math.min(distance[i],x<w-1?distance[i+1]+1:1,y<h-1?distance[i+w]+1:1);
    const s=distance[i]/(1+3*Math.abs(x/w-.5)+1.5*Math.abs(y/h-.42));
    if(s>score){best=i;score=s;}
  }
  return best<0?null:[(best%w+.5)/w,(Math.floor(best/w)+.5)/h];
}
async function oneWall(image,id,point,history=[]){
  if(semanticPhoto!==id){
    semanticMask=await segment(image);
    semanticPhoto=id;
  }
  const seed=point||autoPoint(semanticMask);
  if(!seed)return semanticMask;
  const prompts=history.length ? history : [[...seed,1]];
  const sam=await tap(image,id,prompts);
  sam.prompts=prompts;
  // A positive correction can recover a wall patch misclassified by SegFormer.
  const recover=prompts.slice(1).filter(([x,y,label])=>label===1 &&
    !semanticMask.wall[Math.floor(y*semanticMask.h)*semanticMask.w+Math.floor(x*semanticMask.w)]);
  for(let y=0;y<sam.h;y++)for(let x=0;x<sam.w;x++){
    const sy=Math.floor((y+.5)*semanticMask.h/sam.h),sx=Math.floor((x+.5)*semanticMask.w/sam.w);
    // SAM resolves finer contours than the semantic grid. Accept its boundary
    // up to one semantic cell from confirmed wall pixels.
    let nearby=false;
    for(let dy=-1;dy<=1&&!nearby;dy++)for(let dx=-1;dx<=1;dx++){
      const yy=sy+dy,xx=sx+dx;
      if(xx>=0&&yy>=0&&xx<semanticMask.w&&yy<semanticMask.h&&semanticMask.wall[yy*semanticMask.w+xx]){nearby=true;break;}
    }
    if((!nearby || semanticMask.protectedPixels?.[sy*semanticMask.w+sx]) &&
       !recover.some(([px,py])=>Math.hypot((x+.5)/sam.w-px,(y+.5)/sam.h-py)<.09))
      sam.wall[y*sam.w+x]=0;
  }
  // A decoder may ignore a point. Keep the current selection in that case.
  for(const [px,py,label] of prompts){
    const ix=Math.min(sam.w-1,Math.floor(px*sam.w)),iy=Math.min(sam.h-1,Math.floor(py*sam.h));
    if(sam.wall[iy*sam.w+ix]!==label)return {rejected:true};
  }
  return sam;
}

async function protectOpenings(image,id,mask){
  const {w,h,wall,protectedPixels,seeds}=mask;
  for(const seed of seeds.slice(0,4)){
    const cut=await tap(image,id,[[...seed,1]]);
    let area=0, overlap=0;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      if(!cut.wall[Math.floor((y+.5)*cut.h/h)*cut.w+Math.floor((x+.5)*cut.w/w)])continue;
      area++;overlap+=protectedPixels[y*w+x];
    }
    if(area<w*h*.005||area>w*h*.30||overlap<area*.55)continue;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      if(cut.wall[Math.floor((y+.5)*cut.h/h)*cut.w+Math.floor((x+.5)*cut.w/w)]){
        wall[y*w+x]=0;
        protectedPixels[y*w+x]=1;
      }
    }
  }
}
async function allWalls(image,id,preview){
  if(semanticPhoto!==id){semanticMask=await segment(image,preview);semanticPhoto=id;}
  if(preview)preview({w:semanticMask.w,h:semanticMask.h,wall:semanticMask.wall.slice()});
  await protectOpenings(image,id,semanticMask);
  const {w,h,wall}=semanticMask;
  const remaining={w,h,wall:wall.slice()}, layers=[];
  for(let i=0;i<4;i++){
    const point=autoPoint(remaining);
    if(!point)break;
    const layer=await oneWall(image,id,point);
    if(!layer.wall)break;
    // Assign every classified pixel to a single plane.
    for(let y=0;y<layer.h;y++)for(let x=0;x<layer.w;x++){
      const i=Math.floor((y+.5)*h/layer.h)*w+Math.floor((x+.5)*w/layer.w);
      if(wall[i]&&!remaining.wall[i])layer.wall[y*layer.w+x]=0;
    }
    let removed=0;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const px=Math.floor((x+.5)*layer.w/w),py=Math.floor((y+.5)*layer.h/h);
      if(layer.wall[py*layer.w+px]&&remaining.wall[y*w+x]){remaining.wall[y*w+x]=0;removed++;}
    }
    if(removed<Math.max(12,w*h*.003))break;
    layers.push(layer);
  }
  if(remaining.wall.reduce((n,v)=>n+v,0)>12)layers.push(remaining);
  return layers;
}
let queue=Promise.resolve();
self.onmessage=({data})=>{
  queue=queue.then(async()=>{
    const {id,image,photo,point}=data;
    try{
      if(data.object){
        const result=await tap(image,photo,[[...point,1]]);
        postMessage({id,...result},[result.wall.buffer]);return;
      }
      if(data.room){
        const layers=await allWalls(image,photo,preview=>postMessage({id,preview},[preview.wall.buffer]));
        postMessage({id,layers},layers.map(layer=>layer.wall.buffer));return;
      }
      const result=await oneWall(image,photo,point,data.prompts);
      postMessage({id,...result},result.wall?[result.wall.buffer]:[]);
    }catch(error){postMessage({id,error:String(error.message||error)});}
    finally{image.close();}
  });
};
