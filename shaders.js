const VERT = `
varying vec2 vUv; varying vec3 vN, vP;
void main(){ vUv=uv; vN=normalize(mat3(modelMatrix)*normal); vec4 p=modelMatrix*vec4(position,1.); vP=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }`;
export const NOISE = `
float h(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return .5*n3(p)+.25*n3(p*2.1)+.125*n3(p*4.3)+.0625*n3(p*8.7);}`;

export const planet = { vertexShader: VERT, fragmentShader: `
uniform sampler2D map, clouds, night, ring, veil; uniform float veilK;
uniform vec3 light, air, center, ringN; uniform float airK, bump, radius, isEarth, hasRing, shift;
varying vec2 vUv; varying vec3 vN, vP;
float lum(vec2 u){return dot(texture2D(map,u).rgb,vec3(.33));}
void main(){
  vec3 N=normalize(vN), V=normalize(cameraPosition-vP), G=N;
  vec3 c=texture2D(map,vUv).rgb;
  if(bump>0.){ // 사진의 밝기로 울퉁불퉁한 느낌
    vec3 dx=dFdx(vP), dy=dFdy(vP); float b=lum(vUv);
    float bx=lum(vUv+dFdx(vUv))-b, by=lum(vUv+dFdy(vUv))-b;
    if(abs(dFdx(vUv.x))<.1 && abs(dFdy(vUv.x))<.1){
      vec3 r1=cross(dy,N), r2=cross(N,dx); float d=dot(dx,r1);
      N=normalize(abs(d)*N-sign(d)*(bx*r1+by*r2)*bump*(1.-veilK)*radius*.12);
    }
  }
  if(veilK>0.) c=mix(c,texture2D(veil,vUv+vec2(shift*2.,0.)).rgb,veilK);
  float g=dot(G,light), day=smoothstep(-.12,.3,g), diff=max(dot(N,light),0.);
  float sh=1.;
  if(hasRing>.5){ // 고리가 드리우는 그림자
    float t=dot(center-vP,ringN)/dot(light,ringN);
    if(t>0.){ float r=length(vP+t*light-center)/radius; float u=(r-1.2)/1.1; if(u>0.&&u<1.) sh=1.-.75*texture2D(ring,vec2(u,.5)).a; }
  }
  vec3 col=c*(diff*1.25*sh+.055);
  if(isEarth>.5){
    float sea=smoothstep(.0,.08,c.b-c.r);
    col=mix(col, c*vec3(.5,.75,.9)*(diff*1.2+.03), sea*.6);
    vec3 H=normalize(light+V); col+=sea*vec3(1.,.9,.75)*pow(max(dot(G,H),0.),60.)*.55*day;
    float cl=texture2D(clouds,vUv+vec2(shift,0.)).r; cl=smoothstep(.08,.85,cl);
    float cs=texture2D(clouds,vUv+vec2(shift+.003,.002)).r;
    col*=1.-.4*smoothstep(.2,.9,cs)*(1.-cl);
    col=mix(col, vec3(1.)*(max(g,0.)*1.15+.02), cl*.92);
    vec3 ni=texture2D(night,vUv).rgb; ni=max(ni-vec3(.012,.012,.03),0.);
    col+=ni*vec3(3.2,2.4,1.5)*(1.-smoothstep(-.15,.08,g))*(1.-cl*.7);
  }
  float rim=pow(1.-max(dot(G,V),0.),2.6);
  col=mix(col, air*day*1.1, clamp(rim*airK*.75,0.,.85));
  gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
}`};

export const halo = { vertexShader: VERT, fragmentShader: `
uniform vec3 light, air, center; uniform float airK, radius, outer; varying vec3 vP, vN; varying vec2 vUv;
void main(){ // 시선이 행성 가장자리를 스치는 높이로 대기 빛을 계산
  vec3 D=normalize(vP-cameraPosition), q=center-cameraPosition; float t=dot(q,D);
  vec3 p=cameraPosition+D*t-center; float a=1.-clamp((length(p)/radius-1.)/(outer-1.),0.,1.);
  float day=smoothstep(-.35,.45,dot(normalize(p),light));
  gl_FragColor=vec4(air,a*a*a*day*airK*.75);
  #include <colorspace_fragment>
}`};

export const ringS = { vertexShader: VERT, fragmentShader: `
uniform sampler2D map; uniform vec3 light, center; uniform float radius; varying vec3 vP, vN; varying vec2 vUv;
void main(){
  float u=(length(vP-center)/radius-1.2)/1.1; vec4 c=texture2D(map,vec2(u,.5));
  vec3 q=vP-center; float t=dot(q,light); float d=length(q-t*light)/radius;
  float sh=t<0.?smoothstep(.96,1.03,d):1.;
  gl_FragColor=vec4(c.rgb*(vec3(1.75,1.55,1.25)*sh+.02),c.a*smoothstep(0.,.03,u)*smoothstep(1.,.97,u));
  #include <colorspace_fragment>
}`};

export const sun = { vertexShader: VERT.replace('varying vec3 vN, vP;','varying vec3 vN, vP, vO;').replace('vUv=uv;','vUv=uv; vO=normalize(position);'), fragmentShader: `
uniform sampler2D map; uniform float time; varying vec2 vUv; varying vec3 vN,vP,vO; ${NOISE}
void main(){
  float a=fbm(vO*7.+vec3(0.,time*.05,time*.04)), b=fbm(vO*22.+a*3.-vec3(time*.07));
  vec3 c=texture2D(map,vUv+vec2(a-.45,b-.45)*.012).rgb;
  float m=max(dot(normalize(vN),normalize(cameraPosition-vP)),0.);
  c=c*(.75+.9*b)+vec3(1.,.42,.08)*smoothstep(.45,.75,b)*.5;
  c+=vec3(1.,.55,.18)*pow(1.-m,2.2)*.75; c*=1.25;
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
}`};

export const corona = { vertexShader:`varying vec2 q; uniform float size;
void main(){ q=position.xy; vec4 p=viewMatrix*modelMatrix*vec4(0.,0.,0.,1.); p.xy+=position.xy*size; gl_Position=projectionMatrix*p; }`, fragmentShader:`
varying vec2 q; uniform float time,k,o; ${NOISE}
void main(){
  float r=length(q)*k; if(r<.9||length(q)>1.) discard; // r=1 이 태양 표면
  vec2 d=normalize(q); float ray=fbm(vec3(d*3.5,time*.06))*.6+fbm(vec3(d*11.,r*.6-time*.12))*.5;
  float e=max(r-1.,0.), f=exp(-e*5.)*.85+exp(-e*1.5)*.42*(.45+ray*1.3); f*=1.-smoothstep(.55,1.,length(q));
  gl_FragColor=vec4(mix(vec3(1.,.32,.06),vec3(1.,.72,.36),exp(-e*3.)),f*o);
  #include <colorspace_fragment>
}`};

// 혜성 꼬리: 태양 반대쪽으로 뻗는, 늘 카메라를 보는 띠
export const tail = { vertexShader:`uniform vec3 head,dir; uniform float len,wid; varying vec2 q;
void main(){ q=vec2(position.x,position.y*2.); vec3 p=head+dir*position.x*len; vec3 s=normalize(cross(dir,cameraPosition-p)); p+=s*position.y*wid*(.12+position.x); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`, fragmentShader:`
varying vec2 q; uniform float time,o; uniform vec3 col; ${NOISE}
void main(){ float a=pow(1.-q.x,1.7)*exp(-q.y*q.y*3.5)*smoothstep(1.,.7,abs(q.y));
  a*=.5+fbm(vec3(q.y*7.,q.x*3.-time*.35,1.))*1.1; gl_FragColor=vec4(col,a*o);
  #include <colorspace_fragment>
}`};
export const coma = { vertexShader:`uniform float size; varying vec2 q; void main(){ q=position.xy; vec4 p=viewMatrix*modelMatrix*vec4(0.,0.,0.,1.); p.xy+=q*size; gl_Position=projectionMatrix*p; }`, fragmentShader:`
varying vec2 q; uniform float o; void main(){ float r=length(q); if(r>1.) discard; gl_FragColor=vec4(.62,1.,.9,(exp(-r*7.)+.25*exp(-r*2.5))*(1.-r)*o);
  #include <colorspace_fragment>
}`};

// 여러 색 항성: c0 어두운 무늬, c1 바탕, c2 밝은 무늬. 거대한 별일수록 무늬(가스 덩어리)가 크고 모양이 살짝 울퉁불퉁해요
export const giant = { vertexShader:`uniform float lump,time; varying vec3 vN,vP,vO; ${NOISE}
void main(){ vO=normalize(position); vec3 p=position*(1.+lump*(fbm(vO*1.7+vec3(time*.03))-.5)); vec4 w=modelMatrix*vec4(p,1.); vP=w.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }`, fragmentShader:`
uniform vec3 c0,c1,c2; uniform float time,cell,dim; varying vec3 vN,vP,vO; ${NOISE}
void main(){ float a=fbm(vO*cell+vec3(0.,time*.05,time*.04)), b=fbm(vO*cell*3.1+a*2.5-vec3(time*.06)), k=a*.62+b*.38;
  vec3 c=mix(mix(c0,c1,smoothstep(.3,.47,k)),c2,smoothstep(.48,.68,k)); float m=max(dot(normalize(vN),normalize(cameraPosition-vP)),0.);
  c*=mix(.5,1.08,pow(m,.55)); c+=c1*pow(1.-m,3.)*.6; gl_FragColor=vec4(c*dim,1.);
  #include <colorspace_fragment>
}`};
