/* one stock in a glass tank: the coal stands as high as the stock, behind it the name in big letters.
   A swipe pours a new colour over the screen and the next stock comes up */
import * as T from './three.module.min.js';
const cl=(v,a,b)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t,sm=t=>t*t*(3-2*t),rgb=h=>{const n=parseInt(h.slice(1),16);return[(n>>16)/255,(n>>8&255)/255,(n&255)/255]};
let sd=7;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};
const Y0=.2,Y1=2.62,HT=2.86,NL=34;
/* shared by the picture behind, the glass (which bends it) and the liquid */
const COM=`precision highp float;
uniform vec3 uA,uB;uniform sampler2D uL;uniform vec4 uR,uC;uniform vec2 uP;uniform float uT,uAsp,uLa,uK;
float L(vec2 q,float b){return q.x<0.||q.x>1.||q.y<0.||q.y>1.?0.:texture2D(uL,q,b).r;}
vec3 back(vec2 u){float y=u.y;vec3 c=mix(uB,uA,smoothstep(-.05,1.,y));vec2 g=(u-uC.xy)*vec2(uAsp,1.);c+=uA*.20*exp(-dot(g,g)*5.)+.04*exp(-dot(g,g)*9.);
 /* letters with real thickness */
 vec2 q=(u-uR.xy)/uR.zw+.5+uP*vec2(.012,.02);vec2 d=vec2(-.010+uP.x*.030,.058+uP.y*.05);
 float sh=L(q+d*1.6,4.5)*.5+L(q+d*2.4,5.5)*.4;c*=1.-.42*sh*uLa;float f=L(q,0.),s=0.,k=0.;for(int i=1;i<=14;i++){float e=float(i)/14.,m=L(q+d*e,0.);if(m>s){s=m;k=e;}}
 vec3 side=mix(uA*1.12+.08,uB*.62,k);c=mix(c,side,s*uLa);c=mix(c,vec3(1.)-(1.-uA)*.07-.05*(1.-q.y),f*uLa);
 /* the floor: soft shadow and rings of water around the foot */
 vec2 e=(u-uC.xy-vec2(0.,uC.w))*vec2(uAsp,3.3)/uC.z;float r=length(e);c*=1.-.5*exp(-r*r*.55)*step(0.,1.);float w=sin(r*7.5-uT*2.1)*.5+.5;w=pow(w,6.)*exp(-max(r-1.15,0.)*1.15)*smoothstep(1.,1.3,r);c+=w*(.10+.22*uK)*mix(uA,vec3(1.),.55);return c;}
vec3 env(vec3 d){float t=d.y*.5+.5;vec3 c=mix(uB*.55,mix(uA,vec3(1.),.45),smoothstep(.1,.95,t));c+=vec3(1.)*smoothstep(.80,.93,dot(d,normalize(vec3(-.55,.72,.45))))*1.5;c+=vec3(.75)*smoothstep(.90,.97,dot(d,normalize(vec3(.78,.42,.46))));c+=.35*smoothstep(.12,.0,abs(d.y-.28))*step(0.,d.z);return c;}
`;
const FS='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const lump=(k,d)=>{const g=new T.IcosahedronGeometry(1,d),p=g.attributes.position,m=new Map();for(let i=0;i<p.count;i++){const id=[p.getX(i),p.getY(i),p.getZ(i)].map(x=>x.toFixed(3)).join();if(!m.has(id))m.set(id,.72+rnd()*.5);const s=m.get(id);p.setXYZ(i,p.getX(i)*s*(k===1?1.25:1),p.getY(i)*s*(k===2?.8:.95),p.getZ(i)*s)}g.computeVertexNormals();return g};
export async function glass(o){
 const cv=o.canvas,R=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true,powerPreference:'high-performance'});R.localClippingEnabled=true;R.toneMapping=T.NoToneMapping;R.setClearColor(0,0);
 let dpr=Math.min(o.dpr||devicePixelRatio||1,2),W=1,H=1;const calm=!!o.calm;
 const S=new T.Scene(),cam=new T.PerspectiveCamera(24,1,.1,60),G=new T.Group();S.add(G);
 const U={uA:{value:new T.Color()},uB:{value:new T.Color()},uL:{value:null},uR:{value:new T.Vector4(.5,.7,1,.3)},uC:{value:new T.Vector4(.5,.5,.2,-.2)},uP:{value:new T.Vector2()},uT:{value:0},uAsp:{value:1},uLa:{value:1},uK:{value:0}};
 const setC=(u,h)=>u.value.setRGB(...rgb(h),T.LinearSRGBColorSpace);
 /* letters */
 const tc=document.createElement('canvas');tc.width=1024;tc.height=512;const tt=new T.CanvasTexture(tc);tt.colorSpace=T.NoColorSpace;tt.generateMipmaps=true;tt.minFilter=T.LinearMipmapLinearFilter;tt.anisotropy=4;U.uL.value=tt;let word='',wr=.4;
 const letters=t=>{word=t;const g=tc.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,1024,512);g.fillStyle='#fff';g.textAlign='center';g.textBaseline='alphabetic';try{g.fontStretch='expanded'}catch(e){}g.font='850 300px Archivo, Arial, sans-serif';const m=g.measureText(t),f=Math.min(940/m.width,380/(m.actualBoundingBoxAscent||215));g.font=`850 ${Math.round(300*f)}px Archivo, Arial, sans-serif`;const a=g.measureText(t),h=a.actualBoundingBoxAscent||215*f;g.fillText(t,512,256+h/2);wr=[a.width/1024,h/512];tt.needsUpdate=true;place()};
 /* the picture behind */
 const bg=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:U,vertexShader:FS,fragmentShader:COM+'varying vec2 v;void main(){gl_FragColor=vec4(back(v),1.);}',depthTest:false,depthWrite:false}));bg.renderOrder=-10;bg.frustumCulled=false;S.add(bg);
 /* light */
 S.add(new T.HemisphereLight(0xffffff,0x223038,1.1));const key=new T.DirectionalLight(0xffffff,3.4);key.position.set(-3.2,5,4.2);S.add(key);const rim=new T.DirectionalLight(0xffffff,3.2);rim.position.set(4.2,2.2,-2.6);S.add(rim);const fr=new T.DirectionalLight(0xffffff,.9);fr.position.set(3,1,5);S.add(fr);
 {const e=new T.Scene(),p=(w,h,x,y,z,c)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c,c,c),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);e.add(m)};e.background=new T.Color(.10,.12,.14);p(5,3,-4,5,3,7);p(1.2,6,5,1,3,4.5);p(7,1,0,-1,6,1.4);p(3,5,1,3,-6,2.6);const g=new T.PMREMGenerator(R);S.environment=g.fromScene(e,.03).texture;g.dispose()}
 /* coal */
 const clip=new T.Plane(new T.Vector3(0,-1,0),0),coal=new T.MeshStandardMaterial({color:0x15181c,roughness:.40,metalness:.28,envMapIntensity:.85,flatShading:true}),coalC=coal.clone();coalC.clippingPlanes=[clip];
 const g1=lump(0,1),g2=lump(1,1),M=new T.Matrix4(),Q=new T.Quaternion(),Eu=new T.Euler(),V=new T.Vector3(),Sc=new T.Vector3();
 const put=(m,i,x,y,z,s,a,b,c)=>{Eu.set(a,b,c);Q.setFromEuler(Eu);M.compose(V.set(x,y,z),Q,Sc.set(s,s,s));m.setMatrixAt(i,M)};
 const rows=15,shell=[g1,g2].map((g,k)=>{const n=rows*NL/2,m=new T.InstancedMesh(g,coalC,n);let i=0;for(let r=0;r<rows;r++)for(let j=k;j<NL;j+=2){const a=(j+(r%2)*.5+rnd()*.35)/NL*6.2832,q=.865+rnd()*.03;put(m,i++,Math.cos(a)*q,Y0+.03+r*(Y1-Y0+.1)/rows+rnd()*.06,Math.sin(a)*q,.092+rnd()*.035,rnd()*6,rnd()*6,rnd()*6)}m.count=i;m.frustumCulled=false;G.add(m);return m});
 const core=new T.Mesh(new T.CylinderGeometry(.85,.85,Y1-Y0+.2,40,1,false),new T.MeshStandardMaterial({color:0x07090b,roughness:.9,clippingPlanes:[clip]}));core.position.y=(Y0+Y1)/2+.1;G.add(core);
 const top=new T.Group();G.add(top);const cap=new T.Mesh(new T.ConeGeometry(.86,.26,36,1),new T.MeshStandardMaterial({color:0x090b0d,roughness:.9}));cap.scale.y=.8;cap.position.y=-.03;top.add(cap);
 {const m=new T.InstancedMesh(g2,coal,150);let i=0;for(let r=0;r<6;r++){const q=.88-r*.158,n=Math.max(1,Math.round(q*32));for(let j=0;j<n&&i<150;j++){const a=(j+rnd()*.5)/n*6.2832;put(m,i++,Math.cos(a)*q,-.075+(1-q/.88)*.21+rnd()*.03,Math.sin(a)*q,.088+rnd()*.05,rnd()*6,rnd()*6,rnd()*6)}}m.count=i;m.frustumCulled=false;top.add(m)}
 /* the tank: glass, steel foot and rim, marks */
 const steel=new T.MeshStandardMaterial({color:0xcfd8dc,roughness:.24,metalness:1,envMapIntensity:1.25}),dark=new T.MeshStandardMaterial({color:0x1b262c,roughness:.42,metalness:.75});
 const foot=new T.Group(),post=new T.Group(),rimG=new T.Group();G.add(foot,post,rimG);const add=(g,m,y,o=foot)=>{const e=new T.Mesh(g,m);e.position.y=y;o.add(e);return e};
 add(new T.CylinderGeometry(1.07,1.12,.17,64),dark,.085);{const t=add(new T.TorusGeometry(1.06,.028,12,72),steel,.175);t.rotation.x=Math.PI/2}{const t=add(new T.TorusGeometry(1.115,.022,10,72),steel,.012);t.rotation.x=Math.PI/2}
 {const t=add(new T.TorusGeometry(1.0,.036,14,80),steel,HT,rimG);t.rotation.x=Math.PI/2}
 for(let i=0;i<4;i++){const a=i*Math.PI/2+Math.PI/4+.35,p=add(new T.CylinderGeometry(.017,.017,HT-.17,8),steel,(HT-.17)/2,post);p.position.x=Math.cos(a)*1.035;p.position.z=Math.sin(a)*1.035}
 const GV='varying vec3 n,p,q;varying vec4 s;void main(){n=normalMatrix*normal;vec4 m=modelViewMatrix*vec4(position,1.);p=m.xyz;q=position;s=projectionMatrix*m;gl_Position=s;}';
 const GF=k=>COM+`uniform float uTh;varying vec3 n,p,q;varying vec4 s;void main(){vec3 N=normalize(n)*${k?'1.':'-1.'},V=normalize(-p);float f=1.-abs(dot(N,V)),h=q.y/${(HT-.17).toFixed(2)}+.5,e=smoothstep(0.,.05,h)*smoothstep(1.,.95,h);
 float a=atan(N.x,N.z);${k?`vec2 u=s.xy/s.w*.5+.5;vec2 off=vec2(-N.x*(.012+.15*pow(f,2.4))/uAsp,-N.y*.05);vec3 c=mix(back(u+off),uA*1.1,uTh)*1.02;float ed=smoothstep(.55,.97,f);
 float b1=smoothstep(.085,.045,abs(a+.80))*smoothstep(.02,.16,h)*smoothstep(.99,.84,h),b2=smoothstep(.022,.008,abs(a+.62))*smoothstep(.1,.3,h)*smoothstep(.95,.7,h)*.7,b3=smoothstep(.20,.05,abs(a-1.02))*smoothstep(.05,.3,h)*smoothstep(.96,.6,h)*.42;float w=max(b1*.82,max(b2,b3));
 float ln=smoothstep(.955,.995,f);c=mix(c,vec3(1.),w);c=mix(c,vec3(1.),ln*.75);c*=1.-.28*smoothstep(.80,.93,f)*(1.-ln);gl_FragColor=vec4(c,clamp(.045+.84*ed*ed+w*.86+ln*.5,0.,1.)*mix(.55,1.,e));`:`float w=smoothstep(.16,.03,abs(a-.75))*.22+smoothstep(.09,.02,abs(a+.95))*.25;gl_FragColor=vec4(vec3(1.),(.03+.10*smoothstep(.6,1.,f)+w)*e);`}}`;
 const Th={value:0},gu={...U,uTh:Th},cyl=new T.CylinderGeometry(1,1,HT-.17,72,1,true),gB=new T.Mesh(cyl,new T.ShaderMaterial({uniforms:gu,vertexShader:GV,fragmentShader:GF(0),side:T.BackSide,transparent:true,depthWrite:false})),gF=new T.Mesh(cyl,new T.ShaderMaterial({uniforms:gu,vertexShader:GV,fragmentShader:GF(1),side:T.FrontSide,transparent:true,depthWrite:false}));gB.position.y=gF.position.y=(HT+.17)/2;gB.renderOrder=1;gF.renderOrder=20;G.add(gB,gF);
 post.position.y=.17;
 const lev=mt=>cl(mt/full,0,1.02)*(Y1-Y0);let full=80000;
 const mc=document.createElement('canvas');mc.width=512;mc.height=1024;const mt=new T.CanvasTexture(mc);mt.colorSpace=T.SRGBColorSpace;mt.anisotropy=4;
 const marks=()=>{const g=mc.getContext('2d'),k=1024/(HT-.17),st=full<=40000?5000:full<=100000?10000:20000;g.clearRect(0,0,512,1024);g.fillStyle='#fff';g.strokeStyle='#fff';g.textAlign='left';g.textBaseline='middle';g.shadowColor='rgba(0,0,0,.65)';g.shadowBlur=9;for(let v=st,i=1;v<=full;v+=st,i++){const y=1024-(lev(v)+Y0-.17)*k,b=i%2===0;g.globalAlpha=b?1:.72;g.fillRect(150,y-(b?4:2.5),b?92:52,b?8:5);if(b){g.font='680 47px Archivo, Arial, sans-serif';g.fillText(v.toLocaleString('en-IN'),258,y+3)}}mt.needsUpdate=true};
 const mk=new T.Mesh(new T.CylinderGeometry(1.004,1.004,HT-.17,24,1,true,-.02,.86),new T.MeshBasicMaterial({map:mt,transparent:true,depthWrite:false,toneMapped:false}));mk.position.y=(HT+.17)/2;mk.renderOrder=21;S.add(mk);
 /* where the stock stood yesterday */
 const yr=new T.Mesh(new T.TorusGeometry(1.03,.013,8,90),new T.MeshBasicMaterial({color:0xffc21a}));yr.rotation.x=Math.PI/2;yr.renderOrder=22;G.add(yr);const nr=new T.Mesh(new T.TorusGeometry(1.032,.011,8,90),new T.MeshBasicMaterial({color:0xffffff}));nr.rotation.x=Math.PI/2;nr.renderOrder=22;G.add(nr);
 /* water around the foot */
 const SP=`float cr(float a){float p=.5+.5*sin(a*8.+sin(a*3.+uT*.5)*1.6+uT*.22),q=.5+.5*sin(a*13.-uT*.34+sin(a*5.)*1.3);p=p*p*(3.-2.*p);return .24+.62*p*(.55+.45*q)+.14*q;}
 vec3 sf(float a,float v){float h=cr(a)*(.30+uK*.95),r=1.12+v*(.24+.30*h)+.10*sin(v*3.14159)*h+.20*h*v*v*v,y=-.02+h*(1.34*v-.34*v*v);return vec3(cos(a)*r,y,sin(a)*r);}
 vec3 pd(float a,float v){float R=1.75+.20*sin(a*3.+1.+uT*.12)+.13*sin(a*5.-uT*.16)+.06*sin(a*8.+2.)+uK*.35,r=R*v,b=smoothstep(1.,.86,v);float w=.012*sin(r*13.-uT*3.4)*smoothstep(.55,.75,v)*b*(1.+uK*3.);return vec3(cos(a)*r,-.045+.05*sqrt(max(b,0.))+w,sin(a)*r);}`;
 const LV=f=>`uniform float uT,uK;varying vec3 n,p;varying float e;${SP}void main(){float a=position.x,v=position.y;vec3 c=${f}(a,v),x=${f}(a+.012,v)-c,y=${f}(a,min(v+.012,1.02))-c;vec3 N=normalize(cross(y,x));e=v;n=normalMatrix*N;vec4 m=modelViewMatrix*vec4(c,1.);p=m.xyz;gl_Position=projectionMatrix*m;}`;
 const LF=k=>COM+`varying vec3 n,p;varying float e;void main(){vec3 N=normalize(n),V=normalize(-p);if(dot(N,V)<0.)N=-N;float f=pow(1.-max(dot(N,V),0.),2.6);vec3 r=reflect(-V,N);vec3 b=mix(uA,vec3(1.),${k?'.34+.22*e':'.30'});vec3 c=b*(${k?'.80':'.66'}+.36*max(dot(N,normalize(vec3(-.5,.8,.5))),0.));c=mix(c,env(r),${k?'.16+.55*f':'.20+.65*f'});${k?'c=mix(c,vec3(1.),smoothstep(.90,1.,e)*.62);':''}gl_FragColor=vec4(c,${k?'.985':'.97'});}`;
 const grid=(n,m)=>{const g=new T.BufferGeometry(),p=[],x=[];for(let j=0;j<=m;j++)for(let i=0;i<=n;i++)p.push(i/n*6.283185,j/m,0);for(let j=0;j<m;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i;x.push(a,a+1,a+n+1,a+1,a+n+2,a+n+1)}g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(x);return g};
 const liq=(f,k,n,m)=>{const e=new T.Mesh(grid(n,m),new T.ShaderMaterial({uniforms:U,vertexShader:LV(f),fragmentShader:LF(k),side:T.DoubleSide,transparent:true}));e.frustumCulled=false;S.add(e);return e},pud=liq('pd',0,120,26),spl=liq('sf',1,220,16);pud.renderOrder=0;spl.renderOrder=3;
 /* pieces of coal in the air, and the ones that fall in */
 const FN=15,fl=[g1,g2].map(g=>{const m=new T.InstancedMesh(g,coal,FN);m.frustumCulled=false;S.add(m);return m}),fd=[];for(let i=0;i<FN*2;i++){const l=i%2?1:-1,z=mix(-2.6,2.0,rnd());fd.push({x:l*(1.42+rnd()*1.5),y:i<25?-.1+rnd()*2.15:3.7+rnd()*.5,z,s:.055+Math.pow(rnd(),2)*.17,a:rnd()*6,b:rnd()*6,v:.25+rnd()*.5,f:rnd()*6,k:.55+rnd()})}
 const soft=[],blur=()=>{const m=new T.Mesh(g1,coal),q=new T.Scene();q.environment=S.environment;q.add(m,key.clone(),rim.clone(),fr.clone());const c=new T.PerspectiveCamera(30,1,.1,20);c.position.z=5.4;const n=Math.min(200,cv.width,cv.height),f=1/R.getPixelRatio();return[0,1,2].map(k=>{m.rotation.set(k*1.7,k*2.3+.4,k);R.setScissorTest(true);R.setViewport(0,0,n*f,n*f);R.setScissor(0,0,n*f,n*f);R.clear();R.render(q,c);const mk2=z=>{const e=document.createElement('canvas');e.width=e.height=z;const g=e.getContext('2d');g.imageSmoothingQuality='high';return[e,g]};let[a,g]=mk2(k===2?34:20);g.drawImage(cv,0,cv.height-n,n,n,0,0,a.width,a.width);for(const z of[44,88,176]){if(z<=a.width)continue;const[b,h]=mk2(z);h.drawImage(a,0,0,z,z);a=b}R.setScissorTest(false);R.setViewport(0,0,W,H);const t=new T.CanvasTexture(a);t.colorSpace=T.SRGBColorSpace;t.premultiplyAlpha=true;return t})},
 near=new T.Group();S.add(near);const nearMake=()=>{if(soft.length)return;soft.push(...blur());[0,1,2,1].forEach((k,i)=>{const e=new T.Sprite(new T.SpriteMaterial({map:soft[k],transparent:true,depthTest:false,depthWrite:false,toneMapped:false,premultipliedAlpha:true}));e.renderOrder=30;near.add(e)})};
 const DN=30,dr=new T.InstancedMesh(new T.IcosahedronGeometry(1,2),new T.MeshStandardMaterial({color:0xffffff,roughness:.12,metalness:.05,envMapIntensity:1.1}),DN);dr.frustumCulled=false;dr.visible=false;S.add(dr);const dd=[];for(let i=0;i<DN;i++)dd.push({a:rnd()*6.28,v:1.5+rnd()*2.1,o:.45+rnd()*.95,s:.022+rnd()*.05,d:rnd()*.16});let dt0=9;
 const PN=54,pr=new T.InstancedMesh(g1,coal,PN);pr.frustumCulled=false;G.add(pr);const pd=[];for(let i=0;i<PN;i++)pd.push({t:i/PN,x:(rnd()-.5)*.26,z:(rnd()-.5)*.26,s:.05+rnd()*.06,a:rnd()*6,b:rnd()*9});
 /* the new colour that pours over the whole screen */
 const wu={...U,uQ:{value:0},uN:{value:new T.Color()},uM:{value:new T.Color()},uD:{value:1}};
 const wipe=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:wu,vertexShader:FS,fragmentShader:COM+`uniform float uQ,uD;uniform vec3 uN,uM;varying vec2 v;
 float g(float x,float c,float w){x=abs((x-c)/w);return exp(-pow(x,2.7)*.8);}
 float ed(float x){float q=uQ,a=sin(clamp(q,0.,1.)*3.14159);x=uD>0.?x:1.-x;float d=.29*g(x,.17,.080)+.17*g(x,.375,.056)+.36*g(x,.62,.092)+.19*g(x,.86,.066)+.09*g(x,.03,.05)+.07*g(x,.99,.05)+.05*g(x,.50,.05);d*=a*1.05;d+=.022*sin(x*9.+uT*3.)*a+.05*(1.-x)*a;return 1.06-q*1.16-d;}
 float ht(vec2 u){float d=(u.y-ed(u.x)),s=(ed(u.x+.004)-ed(u.x-.004))/.008;d/=sqrt(1.+s*s*.55);float t=clamp(d/.062,0.,1.),h=sqrt(max(1.-(1.-t)*(1.-t),0.))*.062;float k=max(d-.03,0.);h+=.010*sin(k*58.-uT*2.6+sin(u.x*7.+uT*.8)*1.6)*exp(-k*4.2)*smoothstep(0.,.05,k);return d<0.?d*.0:h;}
 void main(){vec2 u=v;float s=(ed(u.x+.004)-ed(u.x-.004))/.008,d=(u.y-ed(u.x))/sqrt(1.+s*s*.55);if(d<0.){gl_FragColor=vec4(0.,0.,0.,.42*exp(d*16.)*step(.001,uQ));return;}
 float e=.0022;vec2 G=vec2(ht(u+vec2(e,0.))-ht(u-vec2(e,0.)),ht(u+vec2(0.,e))-ht(u-vec2(0.,e)))/(2.*e);vec3 N=normalize(vec3(-G.x,-G.y,.62));vec3 c=mix(uM,uN,smoothstep(-.05,1.,u.y));vec3 L1=normalize(vec3(-.5,.75,.55));float df=max(dot(N,L1),0.);vec3 r=reflect(vec3(0.,0.,-1.),N);
 float near=exp(-max(d-.03,0.)*5.);c=mix(c,c*(.55+.62*df),near);float sp=pow(max(dot(r,L1),0.),26.)*1.0+pow(max(dot(r,normalize(vec3(.65,.35,.6))),0.),40.)*.55;c+=sp*near*vec3(1.);c+=(1.-N.z)*(1.-N.z)*.30*near*mix(uN,vec3(1.),.5);gl_FragColor=vec4(c,smoothstep(0.,.004,d));}`,transparent:true,depthTest:false,depthWrite:false}));wipe.renderOrder=100;wipe.frustumCulled=false;wipe.visible=false;S.add(wipe);
 /* place: the tank stands in the free part of the screen, above the panel */
 let box={t:70,b:260},goal=null,puff=0,K=100,off=0;const F2=Math.tan(12*Math.PI/180);
 const place=()=>{const free=Math.max(120,H-box.t-box.b),px=Math.min(free*.80,W*.86);K=px/3.05;const cy=box.t+free-px*.5-4,d=H/(2*K*F2);cam.aspect=W/H;cam.fov=24;cam.near=.5;cam.far=d+30;off=H/2-cy;cam.setViewOffset(W,H,0,off,W,H);cam.position.set(0,1.42+d*.13,d);cam.lookAt(0,1.42,0);cam.updateMatrixWorld();cam.updateProjectionMatrix();U.uAsp.value=W/H;U.uC.value.set(.5,1-cy/H,K*1.0/H,-1.42*K/H);
  const w=Math.min(W*.965/(wr[0]||.8),(free*.40)/(wr[1]||.4)*2),h=w*.5,rim=cy-(HT-1.42)*K,lh=h*(wr[1]||.4);U.uR.value.set(.5,1-Math.max(box.t+lh*.5+6,rim+lh*.02)/H,w/W,h/H)};
 const size=()=>{const r=cv.parentElement.getBoundingClientRect();if(!r.width)return;W=r.width;H=r.height;R.setPixelRatio(dpr);R.setSize(W,H,false);cv.style.width='100%';cv.style.height='100%';place();nearMake()};
 /* one frame */
 /* falls, touches down and jumps a little */const bnc=(t,a,d)=>{t=(t-a)/d;return t<=0?1:t<.55?1-(t/.55)*(t/.55):t<.82?.085*(1-Math.pow((t-.685)/.135,2)):t<1?.018*(1-Math.pow((t-.91)/.09,2)):0};
 let it=null,lv=0,to=0,yl=null,pour=0,t0=0,time=0,px=0,py=0,sx=0,sy=0,spin=.35,sv=0,W0=null,pop=1,burst=0,run=false,alive=true,dirX=0,hold=0,slow=0,fc=0;
 const tag=new T.Vector3();
 const step=(dt,q)=>{time+=dt;if(goal){const k=1-Math.exp(-dt*7),e=goal.b-box.b;box.t=goal.t;if(Math.abs(e)<.6){box.b=goal.b;goal=null}else box.b+=e*k;place()}puff=Math.max(0,puff-dt);U.uT.value=time;px+=(sx-px)*Math.min(1,dt*7);py+=(sy-py)*Math.min(1,dt*7);U.uP.value.set(px,py);
  const d=to-lv;if(pop>.80&&hold<=0){const v=Math.sign(d)*Math.min(Math.abs(d),dt*(.18+Math.abs(d)*2.1));lv+=v;const w=d>.012||puff>0;pour+=((w?1:0)-pour)*Math.min(1,dt*(w?9:5))}else hold-=dt;
  dt0+=dt;U.uK.value=Math.max(0,U.uK.value-dt*.62);burst=Math.max(0,burst-dt*.9);dirX*=Math.exp(-dt*2.6);
  {const a=pop;pop=Math.min(1,pop+dt*.86);if(a<.27&&pop>=.27&&a>0){U.uK.value=Math.max(U.uK.value,.8);dt0=0}if(a<.78&&pop>=.78){U.uK.value=Math.max(U.uK.value,.34);burst=Math.max(burst,.55)}}const up=HT+2.6;foot.position.y=up*bnc(pop,0,.42);const gr=cl((pop-.30)/.24,0,1);post.scale.y=Math.max(.001,1-Math.pow(1-gr,3));post.visible=gr>0;gB.position.y=gF.position.y=(HT+.17)/2+up*bnc(pop,.36,.46);gB.visible=gF.visible=pop>.36;rimG.position.y=up*bnc(pop,.55,.45);rimG.visible=pop>.55;mk.visible=pop>.9;sv*=Math.exp(-dt*2.4);spin+=dt*sv;G.rotation.y=spin+Math.sin(time*.32)*.16+px*.55;G.rotation.z=-dirX*.035;G.rotation.x=0;S.rotation.y=px*.10;S.rotation.x=py*.05;
  if(W0){W0.p+=dt/W0.d;const q=W0.p;wu.uQ.value=q<1?mix(sm(cl(q,0,1)),q,.35):1;if(q>=1){U.uA.value.copy(wu.uN.value);U.uB.value.copy(wu.uM.value);wipe.visible=false;const f=W0.f;W0=null;pop=0;f()}}
  if(!q)draw()};
 const draw=()=>{clip.constant=G.position.y+Y0+lv-.02;top.position.y=Y0+lv;const e=lv<.004;top.visible=!e;top.scale.setScalar(cl(lv/.05,.35,1));core.visible=!e;shell.forEach(m=>m.visible=!e);yr.visible=yl!=null&&Math.abs(yl-lv)>.012&&pop>.9;if(yl!=null)yr.position.y=Y0+yl;nr.visible=!e;nr.position.y=Y0+lv;
  for(let i=0;i<fd.length;i++){const f=fd[i],b=burst*burst,x=f.x*(1+b*.35)+px*f.k*.35+dirX*f.k*.9,y=f.y+Math.sin(time*f.v+f.f)*.09+b*.55*f.k;put(fl[i%2],i>>1,x,y,f.z,f.s,f.a+time*f.v*.5,f.b+time*f.v*.35+dirX,f.f)}fl.forEach(m=>m.instanceMatrix.needsUpdate=true);
  const hw=W/K*.5;[[-hw*1.02,1.55,1.05,.4],[hw*1.03,.35,1.6,-.3],[-hw*.98,-.62,.95,.5],[hw*.86,4.02,.7,-.5]].forEach((a,i)=>{const e=near.children[i];if(!e)return;e.position.set(a[0]+px*.8+dirX*1.5,a[1]+Math.sin(time*.45+i*2)*.08+burst*burst*.5,1.6);e.scale.setScalar(a[2]);e.material.rotation=time*.05*a[3]*2+i});
  pr.visible=pour>.03&&pop>.80;if(pr.visible){const yb=Y0+lv+.05,yt=HT+1.7;for(let i=0;i<PN;i++){const q=pd[i],t=(q.t+time*1.15)%1,y=yt-(yt-yb)*(t*.35+t*t*.65);put(pr,i,q.x*(1+t*.5),y,q.z*(1+t*.5),q.s*pour*(y<yb+.03?.01:1),q.a+time*6,q.b+time*4,0)}pr.instanceMatrix.needsUpdate=true}
  dr.visible=dt0<1.5;if(dr.visible){dr.material.color.copy(U.uA.value).lerp(new T.Color(1,1,1),.45).convertSRGBToLinear();for(let i=0;i<DN;i++){const q=dd[i],t=dt0-q.d,y=t<0?-1:.12+q.v*t-2.6*t*t,g=1.25+q.o*Math.max(t,0);put(dr,i,Math.cos(q.a)*g,y,Math.sin(q.a)*g,y<-.05?.0001:q.s,0,0,0)}dr.instanceMatrix.needsUpdate=true}
  R.render(S,cam);if(o.tag){const ok=pop>.9&&!W0,pt=(x,y)=>{tag.set(x,y+G.position.y,0).project(cam);return[(tag.x*.5+.5)*W,(.5-tag.y*.5)*H]};o.tag(ok&&yr.visible?pt(-1.04,Y0+yl):null,ok&&!e?pt(1.04,Y0+lv):null)}};
 const loop=t=>{if(!alive)return;requestAnimationFrame(loop);if(!run||document.hidden){t0=0;return}const busy=W0||goal||pop<1||pour>.05||Math.abs(to-lv)>.004||U.uK.value>.02||Math.abs(sx-px)>.004||Math.abs(dirX)>.01;if(!busy&&t-t0<30)return;const dt=t0?Math.min(.05,(t-t0)/1000):.016;t0=t;step(dt);
  /* a slow phone gets a lighter picture */if(busy&&dt>.037&&dpr>1.01&&++slow>14){slow=0;dpr=Math.max(1,dpr*.8);size()}else if(dt<.026)slow=Math.max(0,slow-.3)};
 if(document.fonts?.load)try{await Promise.race([document.fonts.load('850 100px Archivo'),new Promise(r=>setTimeout(r,1200))])}catch(e){}
 const show=x=>{it=x;letters(x.word);yl=x.y==null?null:lev(x.y);to=lev(x.mt)};
 const api={full:n=>{if(n!==full){full=n;marks()}},
  set(x,now){setC(U.uA,x.a);setC(U.uB,x.b);show(x);if(now){lv=calm?to:0;pop=calm?1:0}size();if(calm)draw()},
  /* pour the next colour, then the next stock comes up and the coal falls in */
  next(x,dir){if(calm||!run){api.set(x);lv=to;draw();return}if(W0){W0.f=()=>{show(x);lv=0};setC(wu.uN,x.a);setC(wu.uM,x.b);return}setC(wu.uN,x.a);setC(wu.uM,x.b);wu.uD.value=dir;dirX=-dir*1.0;W0={p:0,d:.92,f:()=>{show(x);lv=0;U.uK.value=.15;spin=.35;hold=.05}};wipe.visible=true},
  level(mt,y){const n=lev(mt);if(y!==undefined)yl=y==null?null:lev(y);if(Math.abs(n-to)>.001)to=n;if(calm){lv=to;draw()}},
  hit(){U.uK.value=calm?.15:1;burst=calm?0:1;dt0=calm?9:0;sv=1.6;if(calm)draw()},drag(x,y){sx=cl(x,-1,1);sy=cl(y||0,-1,1)},fling(v){sv=v},run(b){run=b},size,pad(t,b,now){if(now||calm||!run){box={t,b};goal=null;place();if(calm)draw()}else goal={t,b}},drop(){puff=.5;U.uK.value=Math.max(U.uK.value,.22);if(calm)draw()},
  /* small pictures for the cards */
  thumb(x,c){const w=c.width,h=c.height,sv0=[lv,yl,G.position.y,pop,pour,spin];const keep=[bg.visible,near.visible,pud.visible,spl.visible,wipe.visible,mk.visible,dr.visible];bg.visible=near.visible=wipe.visible=mk.visible=dr.visible=false;fl.forEach(m=>m.visible=false);const a=U.uA.value.clone(),b=U.uB.value.clone();setC(U.uA,x.a);setC(U.uB,x.b);Th.value=1;const pp=[foot.position.y,post.scale.y,gB.position.y,rimG.position.y,post.visible,gB.visible,rimG.visible];foot.position.y=rimG.position.y=0;post.scale.y=1;gB.position.y=gF.position.y=(HT+.17)/2;post.visible=gB.visible=gF.visible=rimG.visible=true;lv=lev(x.mt);yl=x.y==null?null:lev(x.y);G.position.y=0;pour=0;G.rotation.set(0,.35,0);S.rotation.set(0,0,0);clip.constant=Y0+lv-.02;top.position.y=Y0+lv;const e=lv<.004;top.visible=core.visible=!e;shell.forEach(m=>m.visible=!e);top.scale.setScalar(cl(lv/.05,.35,1));yr.visible=yl!=null&&Math.abs(yl-lv)>.012;if(yl!=null)yr.position.y=Y0+yl;nr.visible=false;pr.visible=false;
   const c2=new T.PerspectiveCamera(24,w/h,.5,60);c2.position.set(0,1.3+1.25,9.4);c2.lookAt(0,1.32,0);const f=1/dpr;R.setScissorTest(true);R.setViewport(0,0,w*f,h*f);R.setScissor(0,0,w*f,h*f);R.clear();R.render(S,c2);const g=c.getContext('2d');g.clearRect(0,0,w,h);g.drawImage(cv,0,cv.height-h,w,h,0,0,w,h);
   R.setScissorTest(false);R.setViewport(0,0,W,H);setC2(a,b);Th.value=0;foot.position.y=pp[0];post.scale.y=pp[1];gB.position.y=gF.position.y=pp[2];rimG.position.y=pp[3];post.visible=pp[4];gB.visible=gF.visible=pp[5];rimG.visible=pp[6];[bg.visible,near.visible,pud.visible,spl.visible,wipe.visible,mk.visible,dr.visible]=keep;fl.forEach(m=>m.visible=true);[lv,yl,G.position.y,pop,pour,spin]=sv0;nr.visible=lv>=.004;draw()},
  sleep(){run=false;R.setSize(2,2,false)},redraw:()=>draw(),step,now:()=>({lv,to,pop,q:W0?W0.p:null,k:U.uK.value,dpr,info:R.info.render}),stop(){alive=false;R.dispose()}};
 const setC2=(a,b)=>{U.uA.value.copy(a);U.uB.value.copy(b)};
 marks();requestAnimationFrame(loop);return api}
