// Wrap both generated stages. Keep the 2D preview and exported shaders unchanged.
import * as T from "three";
export function litGraph(base) {
  const mat = new T.RawShaderMaterial({
    glslVersion: T.GLSL3,
    uniforms: {...base.uniforms, spSurface:{value:new T.Vector3()}},
    side:T.DoubleSide,
    vertexShader: `#define main spGraphMain
${base.vertexShader}
#undef main
out vec3 spRest;
void main(){
  spGraphMain();
  spRest=position;
}`,
    fragmentShader: `#define main spGraphMain
${base.fragmentShader}
#undef main
in vec3 spRest;
uniform vec3 spSurface;
vec3 spFace(vec3 p){
  vec3 c=cross(dFdx(p),dFdy(p));
  return c/max(length(c),1e-20);
}
void main(){
  spGraphMain();
  mat3 M=mat3(modelMatrix);
  vec3 P=(modelMatrix*vec4(vP,1.)).xyz;
  vec3 N=normalize(transpose(inverse(M))*vN);
  if(!gl_FrontFacing) N=-N;
  // Rotate smooth normals by the change in each triangle's orientation.
  vec3 a=spFace(M*spRest), b=spFace(P);
  vec3 axis=cross(a,b);
  float c=dot(a,b);
  if(c>-.9999) N=normalize(N+cross(axis,N)+cross(axis,cross(axis,N))/(1.+c));
  else N=b;
  if(outColor.a<.001) discard;
  vec3 V=normalize(cameraPosition-P), L=normalize(vec3(3.,4.,5.)), H=normalize(V+L);
  float nl=max(dot(N,L),0.), nv=max(dot(N,V),.001), nh=max(dot(N,H),0.);
  float r=clamp(spSurface.x,.08,1.), metal=spSurface.y;
  vec3 albedo=pow(max(outColor.rgb,vec3(0.)),vec3(2.2));
  vec3 F0=mix(vec3(.04),albedo,metal);
  vec3 F=F0+(1.-F0)*pow(1.-clamp(dot(V,H),0.,1.),5.);
  float a2=r*r*r*r, d=nh*nh*(a2-1.)+1., k=(r+1.)*(r+1.)*.125;
  float spec=a2/(4.*d*d*mix(nl,1.,k)*mix(nv,1.,k));
  vec3 direct=((1.-F)*(1.-metal)*albedo+spec*F)*nl*spSurface.z/3.141593;
  vec3 sky=mix(vec3(.09,.10,.16),vec3(.48,.54,.65),.5+.5*N.y);
  vec3 rgb=sky*albedo*(1.-metal)+sky*F0+direct;
  outColor.rgb=pow(max(rgb,vec3(0.)),vec3(1./2.2));
}`
  });
  mat.defaultAttributeValues=base.defaultAttributeValues;
  base.addEventListener("dispose",()=>mat.dispose());
  return mat;
}
