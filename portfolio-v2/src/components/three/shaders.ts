/**
 * GLSL cho canh hero. Tach rieng de file scene chi con logic React.
 *
 * Simplex noise 3D: Ashima Arts / Stefan Gustavson (MIT).
 */
const SIMPLEX = /* glsl */ `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+10.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0);
  const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy));
  vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);
  vec3 l=1.0-g;
  vec3 i1=min(g.xyz,l.zxy);
  vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;
  vec3 x2=x0-i2+C.yyy;
  vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(
    i.z+vec4(0.0,i1.z,i2.z,1.0))
    +i.y+vec4(0.0,i1.y,i2.y,1.0))
    +i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857;
  vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z);
  vec4 x_=floor(j*ns.z);
  vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy;
  vec4 y=y_*ns.x+ns.yyyy;
  vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);
  vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0;
  vec4 s1=floor(b1)*2.0+1.0;
  vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;
  vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);
  vec3 p1=vec3(a0.zw,h.y);
  vec3 p2=vec3(a1.xy,h.z);
  vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(0.5-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);
  m=m*m;
  return 105.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
`;

/* ---------------------------------------------------------------
   Blob: hinh cau bi day theo noise. Phap tuyen tinh lai bang hai
   diem lan can de anh sang bam dung be mat da bien dang.
   --------------------------------------------------------------- */
export const blobVertex = /* glsl */ `
uniform float uTime;
uniform float uAmp;
varying vec3 vNormal;
varying vec3 vView;
varying float vNoise;

${SIMPLEX}

float field(vec3 p){
  float t=uTime*0.22;
  float n=snoise(p*0.85+vec3(t,t*0.7,-t*0.5));
  n+=snoise(p*1.9-vec3(t*1.3))*0.18;
  return n;
}

vec3 displace(vec3 p){
  return p+normalize(p)*field(p)*uAmp;
}

void main(){
  vec3 p=position;
  vec3 n=normalize(normal);
  vec3 tangent=normalize(cross(n,abs(n.y)<0.99?vec3(0.0,1.0,0.0):vec3(1.0,0.0,0.0)));
  vec3 bitangent=normalize(cross(n,tangent));
  float e=0.01;
  vec3 d0=displace(p);
  vec3 d1=displace(p+tangent*e);
  vec3 d2=displace(p+bitangent*e);
  vec3 dn=normalize(cross(d1-d0,d2-d0));
  if(dot(dn,n)<0.0) dn=-dn;

  vNoise=field(p);
  vNormal=normalize(normalMatrix*dn);
  vec4 mv=modelViewMatrix*vec4(d0,1.0);
  vView=normalize(-mv.xyz);
  gl_Position=projectionMatrix*mv;
}
`;

export const blobFragment = /* glsl */ `
uniform float uTime;
uniform vec3 uDeep;
uniform vec3 uMid;
uniform vec3 uGlow;
uniform float uIrid;
varying vec3 vNormal;
varying vec3 vView;
varying float vNoise;

vec3 palette(float t){
  // Cosine palette: teal -> cyan -> xanh dem, khong lan sang tim hong.
  vec3 a=vec3(0.32,0.62,0.66);
  vec3 b=vec3(0.30,0.32,0.34);
  vec3 c=vec3(1.0,1.0,1.0);
  vec3 d=vec3(0.52,0.36,0.24);
  return a+b*cos(6.28318*(c*t+d));
}

void main(){
  vec3 N=normalize(vNormal);
  vec3 V=normalize(vView);
  vec3 L=normalize(vec3(-0.6,0.8,0.7));
  float diff=max(dot(N,L),0.0);
  float fres=pow(1.0-max(dot(N,V),0.0),2.4);
  vec3 H=normalize(L+V);
  float spec=pow(max(dot(N,H),0.0),48.0);

  vec3 base=mix(uDeep,uMid,smoothstep(-0.7,0.9,vNoise)*0.85+diff*0.25);
  vec3 film=palette(fres*0.9+vNoise*0.25+uTime*0.03);
  vec3 col=base*(0.45+0.55*diff);
  col=mix(col,film,fres*uIrid);
  col+=uGlow*fres*0.55;
  col+=spec*0.45;
  gl_FragColor=vec4(col,1.0);
}
`;

/* ---------------------------------------------------------------
   Hat: moi diem troi nhe quanh vi tri goc, dia tron mem o fragment.
   --------------------------------------------------------------- */
export const particleVertex = /* glsl */ `
uniform float uTime;
uniform float uSize;
uniform float uPixelRatio;
attribute float aSeed;
attribute float aScale;
varying float vAlpha;

void main(){
  vec3 p=position;
  float s=aSeed*6.28318;
  p.x+=sin(uTime*0.35+s)*0.12;
  p.y+=cos(uTime*0.28+s*1.3)*0.12;
  p.z+=sin(uTime*0.22+s*0.7)*0.12;
  vec4 mv=modelViewMatrix*vec4(p,1.0);
  gl_PointSize=uSize*aScale*uPixelRatio*(1.0/-mv.z);
  vAlpha=0.35+0.65*fract(aSeed*7.13);
  vAlpha*=0.6+0.4*sin(uTime*1.2+s*3.0);
  gl_Position=projectionMatrix*mv;
}
`;

export const particleFragment = /* glsl */ `
uniform vec3 uColor;
uniform float uOpacity;
varying float vAlpha;

void main(){
  float d=length(gl_PointCoord-0.5);
  float a=smoothstep(0.5,0.0,d);
  a*=a;
  gl_FragColor=vec4(uColor,a*vAlpha*uOpacity);
}
`;
