// Run: npm i world-atlas@2 topojson-client@3 && node tools/bake-earth-map.js assets/earth-map.png preview.png
// Bake a 512x256 Earth climate map from Natural Earth land (public domain).
// R=land, G=dry (desert), B=ice, A=shallow sea. Equirectangular, row 0 = north.
const fs=require('fs'),zlib=require('zlib');
const topo=require('topojson-client');
const land=JSON.parse(fs.readFileSync(require.resolve('world-atlas/land-50m.json')));
const geo=topo.feature(land,land.objects.land);
const W=512,H=256,SS=4,BW=W*SS,BH=H*SS;const big=new Uint8Array(BW*BH);
const rings=[];for(const f of geo.features){const g=f.geometry;const polys=g.type==='Polygon'?[g.coordinates]:g.coordinates;for(const p of polys)for(const r of p)rings.push(r)}
// scanline even-odd fill
const xs=Array.from({length:BH},()=>[]);
const edges=[];for(const r0 of rings){const r=[];let off=0;for(let i=0;i<r0.length;i++){if(i){const d=r0[i][0]-r0[i-1][0];if(d>180)off-=360;else if(d<-180)off+=360}r.push([r0[i][0]+off,r0[i][1]])}
 if(Math.abs(r[r.length-1][0]-r[0][0])>300){r.push([r[r.length-1][0],-90],[r[0][0],-90],r[0])}for(const o of[-360,0,360])for(let i=0;i<r.length-1;i++)edges.push([r[i][0]+o,r[i][1],r[i+1][0]+o,r[i+1][1]])}
for(const[x0,y0,x1,y1]of edges){
 const py0=(90-y0)/180*BH,py1=(90-y1)/180*BH,px0=(x0+180)/360*BW,px1=(x1+180)/360*BW;
 const a=Math.min(py0,py1),b=Math.max(py0,py1);for(let y=Math.ceil(a-.5);y<b-.5;y++){const yc=y+.5;if(yc<a||yc>=b||y<0||y>=BH)continue;const t=(yc-py0)/(py1-py0);xs[y].push(px0+t*(px1-px0))}}
for(let y=0;y<BH;y++){const l=xs[y].sort((a,b)=>a-b);for(let k=0;k+1<l.length;k+=2){for(let x=Math.max(0,Math.ceil(l[k]-.5));x<Math.min(BW,l[k+1]-.5);x++)big[y*BW+x]=1}}
// Antarctica: Natural Earth ring is open along the bottom; force land below -78
for(let y=Math.floor((90+89)/180*BH);y<BH;y++)for(let x=0;x<BW;x++)big[y*BW+x]=1;
const L=new Float32Array(W*H);for(let y=0;y<H;y++)for(let x=0;x<W;x++){let s=0;for(let j=0;j<SS;j++)for(let i=0;i<SS;i++)s+=big[(y*SS+j)*BW+x*SS+i];L[y*W+x]=s/(SS*SS)}
// distance (pixels) from the coast, inside land and inside sea (BFS, wraps in x)
function dist(isSrc){const d=new Float32Array(W*H).fill(1e9),q=[];for(let i=0;i<W*H;i++)if(isSrc(i)){d[i]=0;q.push(i)}
 for(let h=0;h<q.length;h++){const i=q[h],x=i%W,y=(i/W)|0;for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const nx=(x+dx+W)%W,ny=y+dy;if(ny<0||ny>=H)continue;const n=ny*W+nx;if(d[n]>d[i]+1){d[n]=d[i]+1;q.push(n)}}}return d}
const dLand=dist(i=>L[i]<.5),dSea=dist(i=>L[i]>=.5);
const sm=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
const blob=(lon,lat,cx,cy,rx,ry)=>{let dx=lon-cx;if(dx>180)dx-=360;if(dx<-180)dx+=360;const q=(dx/rx)**2+((lat-cy)/ry)**2;return Math.exp(-q*1.6)};
// rough desert regions (lon,lat centre, radii in degrees)
const DES=[[10,23,28,9,1],[46,23,14,9,1],[57,30,10,5,.8],[133,-25,17,8,.9],[22,-24,7,6,.7],[95,42,18,5,.65],[63,43,9,4,.5],[-112,33,8,6,.6],[-69,-24,3,9,.6],[-66,-44,5,7,.45],[72,27,5,4,.6]];
const px=Buffer.alloc(W*H*4);
for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x,lon=(x+.5)/W*360-180,lat=90-(y+.5)/H*180;
 let dry=0;for(const[cx,cy,rx,ry,k]of DES)dry=Math.max(dry,blob(lon,lat,cx,cy,rx,ry)*k);dry*=sm(0,4,dLand[i]);
 let ice=lat<-62?1:0;if(lon>-74&&lon<-12&&lat>59.5)ice=Math.max(ice,sm(59.5,63,lat)*sm(-74,-70,lon));if(lat>76)ice=Math.max(ice,sm(76,80,lat));ice*=sm(.2,.8,L[i]);
 const shallow=L[i]>=.5?1:Math.max(0,1-dSea[i]/7);
 px[i*4]=L[i]*255;px[i*4+1]=dry*255;px[i*4+2]=ice*255;px[i*4+3]=Math.max(shallow,0)*255}
// PNG encoder (RGBA8)
function crc(b){let c,t=[];for(let n=0;n<256;n++){c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;t[n]=c>>>0}let x=0xffffffff;for(const v of b)x=t[(x^v)&255]^(x>>>8);return(x^0xffffffff)>>>0}
function chunk(type,data){const len=Buffer.alloc(4);len.writeUInt32BE(data.length);const td=Buffer.concat([Buffer.from(type),data]);const c=Buffer.alloc(4);c.writeUInt32BE(crc(td));return Buffer.concat([len,td,c])}
const raw=Buffer.alloc((W*4+1)*H);for(let y=0;y<H;y++){raw[y*(W*4+1)]=0;px.copy(raw,y*(W*4+1)+1,y*W*4,(y+1)*W*4)}
const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(W,0);ihdr.writeUInt32BE(H,4);ihdr[8]=8;ihdr[9]=6;
const png=Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ihdr),chunk('IDAT',zlib.deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))]);
fs.writeFileSync(process.argv[2],png);
// preview: land/dry/ice as colors, opaque
const pv=Buffer.alloc(W*H*4);for(let i=0;i<W*H;i++){const l=px[i*4]/255,d=px[i*4+1]/255,c=px[i*4+2]/255,s=px[i*4+3]/255;let r=20+40*s,g=40+80*s,b=120+80*s;if(l>.5){r=60+150*d;g=140+40*d-20;b=50+40*d}if(c>.5){r=g=b=240}pv[i*4]=r;pv[i*4+1]=g;pv[i*4+2]=b;pv[i*4+3]=255}
const raw2=Buffer.alloc((W*4+1)*H);for(let y=0;y<H;y++){raw2[y*(W*4+1)]=0;pv.copy(raw2,y*(W*4+1)+1,y*W*4,(y+1)*W*4)}
fs.writeFileSync(process.argv[3],Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ihdr),chunk('IDAT',zlib.deflateSync(raw2)),chunk('IEND',Buffer.alloc(0))]));
console.log('bytes',png.length);
