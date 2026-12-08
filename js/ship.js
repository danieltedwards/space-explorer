// The player ship model and engine plumes.
import {ADD,T,ctex} from './core.js';
import {envMap,ren,scene} from './renderer.js';
import {outlineMat} from './shaders.js';

// ===== The ship =====
const ship=new T.Group(),hull=new T.Group();ship.add(hull);scene.add(ship);
const hullTex=ctex(512,256,(x,w,h)=>{x.fillStyle='#d7dce4';x.fillRect(0,0,w,h);x.fillStyle='#2a3140';x.fillRect(0,0,w,h*.06);
 x.strokeStyle='rgba(40,50,64,.45)';x.lineWidth=1.5;for(const v of[.18,.34,.52,.7,.86]){x.beginPath();x.moveTo(0,v*h);x.lineTo(w,v*h);x.stroke()}
 for(let i=0;i<16;i++){const u=i/16*w;x.beginPath();x.moveTo(u,h*.18);x.lineTo(u,h*.86);x.stroke()}
 x.fillStyle='#ff9f2e';x.fillRect(0,h*.4,w,h*.05);x.fillStyle='#2a3140';x.fillRect(w*.2,h*.55,w*.1,h*.08);x.fillRect(w*.7,h*.55,w*.1,h*.08);
 x.fillStyle='rgba(40,50,64,.8)';x.font='bold 20px sans-serif';x.fillText('SE-01',w*.42,h*.66);x.fillText('SE-01',w*.92,h*.66)});
hullTex.anisotropy=ren.capabilities.getMaxAnisotropy();
{const std=(o)=>new T.MeshStandardMaterial({envMap,envMapIntensity:1.5,metalness:.5,roughness:.32,...o});
 const mHull=std({map:hullTex}),mWing=std({color:0xc9d0da}),mDark=std({color:0x262d3a,roughness:.5}),mAmber=std({color:0xffa53a,emissive:0x5a2c00,roughness:.4}),
 mGlass=std({color:0x173a5c,metalness:.9,roughness:.05,envMapIntensity:1.6,emissive:0x061c30}),mGlow=new T.MeshBasicMaterial({color:0x9ae9ff});
 const OL=outlineMat(.008);
 const part=(geo,m,x=0,y=0,z=0,outl=true)=>{const me=new T.Mesh(geo,m);me.position.set(x,y,z);if(outl)me.add(new T.Mesh(geo,OL));hull.add(me);return me};
 const lathe=(pts,seg=40)=>new T.LatheGeometry(pts.map(p=>new T.Vector2(p[0],p[1])),seg);
 const fus=lathe([[0,.56],[.028,.5],[.065,.39],[.1,.22],[.122,.02],[.128,-.2],[.118,-.35],[.09,-.45],[0,-.45]]);fus.rotateX(-Math.PI/2);part(fus,mHull).scale.set(1.25,.82,1);
 const can=new T.SphereGeometry(.075,32,16,0,Math.PI*2,0,Math.PI/2);part(can,mGlass,0,.06,-.17,false).scale.set(1,.85,2.3);
 const ws=new T.Shape();ws.moveTo(0,-.12);ws.lineTo(.5,.18);ws.lineTo(.53,.27);ws.lineTo(.12,.3);ws.lineTo(0,.26);ws.lineTo(-.12,.3);ws.lineTo(-.53,.27);ws.lineTo(-.5,.18);ws.closePath();
 const wg=new T.ExtrudeGeometry(ws,{depth:.016,bevelEnabled:true,bevelThickness:.007,bevelSize:.007,bevelSegments:3});wg.rotateX(Math.PI/2);part(wg,mWing,0,-.01,0);
 const st=new T.Shape();st.moveTo(.1,.18);st.lineTo(.42,.2);st.lineTo(.4,.215);st.lineTo(.1,.205);const sg=new T.ExtrudeGeometry(st,{depth:.004,bevelEnabled:false});sg.rotateX(Math.PI/2);
 part(sg,mAmber,0,-.002,0,false);const s2=part(sg.clone(),mAmber,0,-.002,0,false);s2.scale.x=-1;s2.material=mAmber.clone();s2.material.side=T.DoubleSide;
 for(const sx of[-1,1]){
  const pod=new T.CylinderGeometry(.022,.026,.24,16);pod.rotateX(Math.PI/2);part(pod,mDark,sx*.52,-.004,.2);
  const nav=new T.Mesh(new T.SphereGeometry(.02,12,8),new T.MeshBasicMaterial({color:sx<0?0xff3040:0x30ff70}));nav.position.set(sx*.52,-.004,.07);hull.add(nav);nav.userData.nav=true;
  const nac=lathe([[0,.2],[.05,.18],[.07,.1],[.075,-.12],[.062,-.18],[0,-.18]],28);nac.rotateX(-Math.PI/2);part(nac,mHull,sx*.17,-.035,.33);
  const ring=new T.Mesh(new T.TorusGeometry(.058,.012,12,32),mDark);ring.position.set(sx*.17,-.035,.51);hull.add(ring);
  const glow=new T.Mesh(new T.CircleGeometry(.05,24),mGlow);glow.position.set(sx*.17,-.035,.515);hull.add(glow);
  const fs=new T.Shape();fs.moveTo(0,0);fs.lineTo(.17,0);fs.lineTo(.24,.17);fs.lineTo(.17,.17);fs.closePath();
  const fg=new T.ExtrudeGeometry(fs,{depth:.012,bevelEnabled:true,bevelThickness:.004,bevelSize:.004,bevelSegments:2});fg.rotateY(-Math.PI/2);const fin=part(fg,mWing,sx*.075,.05,.2);fin.rotation.z=-sx*.38;
  const intake=new T.BoxGeometry(.05,.04,.16);part(intake,mDark,sx*.14,.04,-.02)}
 // engine plumes
 const plMat=new T.ShaderMaterial({uniforms:{uA:{value:1},uBoost:{value:0}},transparent:true,depthWrite:false,blending:ADD,side:T.DoubleSide,vertexShader:`varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 vU;uniform float uA,uBoost;void main(){float a=pow(1.-vU.y,1.6)*uA;vec3 c=mix(vec3(.35,.85,1.),vec3(1.,.7,.35),uBoost);gl_FragColor=vec4(mix(c,vec3(1.),pow(1.-vU.y,6.))*a*1.4,1.);}`});
 const pg=new T.ConeGeometry(.045,.6,20,1,true);pg.rotateX(Math.PI/2);pg.translate(0,0,.3);
 ship.userData.plumes=[-1,1].map(sx=>{const m=new T.Mesh(pg,plMat);m.position.set(sx*.17,-.035,.52);hull.add(m);return m});ship.userData.plMat=plMat}
export {hull,ship};
