// Roda dentro do Chrome sem janela: transforma cada forma de veiculos.glsl em malha e manda de volta. Quem chama e o malhas.mjs.
// Vertice de 12 bytes: posicao 3 x u16 na caixa da peca, material u16, normal 3 x i8 e sombra de contato u8.
const diz=t=>fetch('/diz',{method:'POST',body:String(t)});
try{
const gl=document.createElement('canvas').getContext('webgl2'); gl.getExtension('EXT_color_buffer_float');
const V='#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0,1);}';
const prog=f=>{
  const p=gl.createProgram();
  for(const [t,s] of [[gl.VERTEX_SHADER,V],[gl.FRAGMENT_SHADER,f]]){
    const o=gl.createShader(t);
    gl.shaderSource(o,s); gl.compileShader(o);
    if(!gl.getShaderParameter(o,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o));
    gl.attachShader(p,o);
  }
  gl.bindAttribLocation(p,0,'a'); gl.linkProgram(p);
  return p;
};
const formas=await (await fetch('/formas')).text();
const CAB='#version 300 es\nprecision highp float; precision highp int; precision highp sampler2D;\n'+formas;
const grade=prog(CAB+'uniform vec3 uMin; uniform float uPasso; uniform ivec3 uN; uniform int uQ; uniform int uLarg; out vec4 o; void main(){ ivec2 p=ivec2(gl_FragCoord.xy); int i=p.y*uLarg+p.x; ivec3 c=ivec3(i%uN.x,(i/uN.x)%uN.y,i/(uN.x*uN.y)); o=vec4(peca(uMin+vec3(c)*uPasso,uQ).x); }');
const ponto=prog(CAB+`uniform sampler2D uP; uniform int uQ; uniform float uPasso; layout(location=0) out vec4 o; layout(location=1) out vec4 oN;
vec3 nor(vec3 p,float e) {
  vec2 k=vec2(1,-1);
  vec3 n=k.xyy*peca(p+k.xyy*e,uQ).x+k.yyx*peca(p+k.yyx*e,uQ).x+k.yxy*peca(p+k.yxy*e,uQ).x+k.xxx*peca(p+k.xxx*e,uQ).x;
  return n/max(length(n),1e-9); // bem no meio de duas formas nao ha direcao, e dividir por zero estragava a malha inteira
}
void main() {
  vec3 p=texelFetch(uP,ivec2(gl_FragCoord.xy),0).xyz;
  for(int i=0;i<4;i++) p-=nor(p,.002)*clamp(peca(p,uQ).x,-uPasso,uPasso)*.9;
  vec3 n=nor(p,.004);
  float ao=0.;
  for(int i=1;i<=5;i++) { float h=.07*float(i)*float(i)*.45; ao+=clamp((h-peca(p+n*h,uQ).x)/h,0.,1.)/float(i); }
  ao=1.-clamp(ao*.55,0.,.8); ao*=mix(.45,1.,smoothstep(0.,.75,p.y+max(n.y,0.)*.5)); o=vec4(p,peca(p,uQ).y);
  oN=vec4(n,ao);
}`);
const b=gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER,b);
gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
const tex=(w,h,d=null)=>{
  const t=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,t); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,w,h,0,gl.RGBA,gl.FLOAT,d);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
  return t;
};
const roda=(p,w,h,n,u)=>{
  const fb=gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
  const T=[];
  for(let i=0;i<n;i++){ const t=tex(w,h); T.push(t); gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0+i,gl.TEXTURE_2D,t,0);}
  gl.drawBuffers(T.map((_,i)=>gl.COLOR_ATTACHMENT0+i)); gl.viewport(0,0,w,h); gl.useProgram(p);
  u(k=>gl.getUniformLocation(p,k)); gl.drawArrays(gl.TRIANGLES,0,3);
  const r=T.map((_,i)=>{
    gl.readBuffer(gl.COLOR_ATTACHMENT0+i);
    const f=new Float32Array(w*h*4);
    gl.readPixels(0,0,w,h,gl.RGBA,gl.FLOAT,f);
    return f;
  });
  T.forEach(t=>gl.deleteTexture(t)); gl.deleteFramebuffer(fb);
  return r;
};
for(const [nome,q,cx,passo,gordo] of await (await fetch('/pecas')).json()){
  const N=[0,1,2].map(i=>Math.ceil((cx[i+3]-cx[i])/passo)+3), mn=[0,1,2].map(i=>cx[i]-passo), tot=N[0]*N[1]*N[2],
    L=Math.min(4096,Math.ceil(Math.sqrt(tot))), A=Math.ceil(tot/L);
  const g=roda(grade,L,A,1,u=>{
    gl.uniform3fv(u('uMin'),mn); gl.uniform1f(u('uPasso'),passo); gl.uniform3iv(u('uN'),N);
    gl.uniform1i(u('uQ'),q); gl.uniform1i(u('uLarg'),L); gl.uniform1f(u('uGordo'),gordo);
  })[0], D=(x,y,z)=>g[(x+N[0]*(y+N[1]*z))*4];
  // redes de superficie: um vertice por celula onde a distancia troca de sinal, um quadrado por aresta que cruza
  const vert=[], onde=new Int32Array(tot).fill(-1), id=(x,y,z)=>x+N[0]*(y+N[1]*z), AR=[];
  for(let a=0;a<8;a++) for(let e=0;e<3;e++) if(!(a>>e&1)) AR.push([a,a|1<<e]);
  for(let z=0;z<N[2]-1;z++) for(let y=0;y<N[1]-1;y++) for(let x=0;x<N[0]-1;x++){
    const d=[];
    let s=0;
    for(let c=0;c<8;c++){ d[c]=D(x+(c&1),y+(c>>1&1),z+(c>>2)); if(d[c]<0) s++; }
    if(!s||s===8) continue;
    let k=0,px=0,py=0,pz=0;
    for(const [a,b] of AR) if(d[a]<0!==d[b]<0){
      const t=d[a]/(d[a]-d[b]);
      px+=(a&1)+((b&1)-(a&1))*t; py+=(a>>1&1)+((b>>1&1)-(a>>1&1))*t; pz+=(a>>2)+((b>>2)-(a>>2))*t; k++;
    }
    onde[id(x,y,z)]=vert.length/4;
    vert.push(mn[0]+(x+px/k)*passo,mn[1]+(y+py/k)*passo,mn[2]+(z+pz/k)*passo,0);
  }
  const tri=[], quad=(a,b,c,d,vira)=>{ if(a<0||b<0||c<0||d<0) return; vira?tri.push(a,c,b,a,d,c):tri.push(a,b,c,a,c,d); };
  for(let z=1;z<N[2]-1;z++) for(let y=1;y<N[1]-1;y++) for(let x=1;x<N[0]-1;x++){ const d=D(x,y,z)<0;
    if(d!==D(x+1,y,z)<0) quad(onde[id(x,y-1,z-1)],onde[id(x,y,z-1)],onde[id(x,y,z)],onde[id(x,y-1,z)],!d);
    if(d!==D(x,y+1,z)<0) quad(onde[id(x-1,y,z-1)],onde[id(x-1,y,z)],onde[id(x,y,z)],onde[id(x,y,z-1)],!d);
    if(d!==D(x,y,z+1)<0) quad(onde[id(x-1,y-1,z)],onde[id(x,y-1,z)],onde[id(x,y,z)],onde[id(x-1,y,z)],!d); }
  const nv=vert.length/4, W=Math.min(4096,Math.ceil(Math.sqrt(nv))), H=Math.ceil(nv/W), ent=new Float32Array(W*H*4);
  ent.set(vert);
  const te=tex(W,H,ent);
  const [P,Nn]=roda(ponto,W,H,2,u=>{
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D,te); gl.uniform1i(u('uP'),0);
    gl.uniform1i(u('uQ'),q); gl.uniform1f(u('uPasso'),passo); gl.uniform1f(u('uGordo'),gordo);
  });
  gl.deleteTexture(te);
  const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];
  for(let i=0;i<nv;i++) for(let k=0;k<3;k++){ lo[k]=Math.min(lo[k],P[i*4+k]); hi[k]=Math.max(hi[k],P[i*4+k]); }
  if(!P.every(Number.isFinite)||!Nn.every(Number.isFinite)) throw new Error(nome+': vertice sem posicao');
  const grande=nv>65535, cab=40, bi=tri.length*(grande?4:2), buf=new ArrayBuffer(cab+nv*12+bi), dv=new DataView(buf);
  dv.setUint32(0,nv,true); dv.setUint32(4,tri.length,true); dv.setUint32(8,grande?4:2,true);
  for(let k=0;k<3;k++){ dv.setFloat32(12+k*4,lo[k],true); dv.setFloat32(24+k*4,hi[k]-lo[k],true); }
  for(let i=0;i<nv;i++){
    const o=cab+i*12;
    for(let k=0;k<3;k++){
      dv.setUint16(o+k*2,Math.round((P[i*4+k]-lo[k])/(hi[k]-lo[k])*65535),true);
      dv.setInt8(o+8+k,Math.round(Nn[i*4+k]*127));
    }
    dv.setUint16(o+6,Math.round(P[i*4+3]*2),true); dv.setUint8(o+11,Math.round(Nn[i*4+3]*255));
  }
  (grande?new Uint32Array(buf,cab+nv*12,tri.length):new Uint16Array(buf,cab+nv*12,tri.length)).set(tri);
  await fetch('/malha?'+nome,{method:'POST',body:buf});
  await diz(nome+': '+nv+' vertices, '+tri.length/3+' triangulos, '+Math.round(buf.byteLength/1024)+' KB');
}
await fetch('/fim',{method:'POST',body:'ok'}); }catch(e){ await diz('ERRO '+(e.stack||e)); await fetch('/fim',{method:'POST',body:''}); }
