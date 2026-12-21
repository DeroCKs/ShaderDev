import * as T from "three";
// Render a volume bounded by the selected mesh. March in world space.
export function lens(){
 return new T.ShaderMaterial({
 side:T.FrontSide, uniforms:{sky:{value:null},clock:{value:0},strength:{value:1},size:{value:new T.Vector2()},origin:{value:new T.Vector3()},radius:{value:1},pixels:{value:0}},
 vertexShader:`varying vec3 world;
 void main(){world=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`,
 fragmentShader:`varying vec3 world;
 uniform mat4 projectionMatrix;
 uniform sampler2D sky;
 uniform vec2 size;
 uniform vec3 origin;
 uniform float radius,clock,strength,pixels;
 float hash(vec2 p){vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 vec3 srgb(vec3 x){return mix(12.92*x,1.055*pow(x,vec3(1./2.4))-.055,step(.0031308,x));}
 void main(){
 vec2 uv=gl_FragCoord.xy/size;
 if(pixels>1.)uv=(floor(gl_FragCoord.xy/pixels)+.5)*pixels/size;
 vec3 ray=normalize(world-cameraPosition);
 vec3 c=(origin-cameraPosition)/radius;
 vec4 clip=projectionMatrix*viewMatrix*vec4(origin,1.);
 vec2 ctr=.5+.5*clip.xy/clip.w;
 vec2 p=(uv-ctr)*vec2(size.x/size.y,1.)*2.*clip.w/(radius*projectionMatrix[1][1]);
 float r=length(p);
 vec3 axis=normalize(c);
 vec3 right=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);
 vec3 up=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
 if(pixels>1.)ray=normalize(axis*length(c)+right*p.x+up*p.y);
 vec3 x=ray*dot(c,ray)-c-ray*1.12;
 vec3 n=normalize(vec3(-.14,1.,.19));
 vec3 col=vec3(0.);float trans=1.;
 for(int i=0;i<76;i++){
 float d=length(x);
 if(d<.165){trans=0.;break;}
 if(d>1.3&&dot(x,ray)>0.)break;
 float stepLen=min(.055,.105*d);
 ray=normalize(ray-strength*.116*x*stepLen/(d*d*d));
 vec3 y=x+ray*stepLen;
 float a=dot(x,n),b=dot(y,n);
 if(a*b<0.){
 vec3 hit=mix(x,y,a/(a-b));float h=length(hit);
 float mask=smoothstep(.31,.38,h)*(1.-smoothstep(.59,.94,h));
 float ang=atan(hit.z,hit.x)+clock*.34*pow(.4/max(h,.25),1.4)+log(h)*3.;
 vec2 f=vec2(cos(ang),sin(ang));
 float v=noise(f*4.+h*13.);
 float g=.28+.65*noise(f*8.+h*68.+v*2.)+.5*noise(f*12.+h*148.+v*4.);
 vec3 hot=mix(vec3(1.,.91,.73),vec3(.95,.19,.025),smoothstep(.34,.74,h));
 col+=trans*mask*hot*g*pow(1.-.52*dot(cross(n,hit/h),axis),2.)*exp2(2.-5.*(h-.32));
 trans*=1.-mask*.95;
 }
 x=y;
 }
 float fade=1.-smoothstep(.69,.99,r);
 vec2 shift=(uv-ctr)*min(3.,.155*strength/max(.02,r*r))*fade;
 vec3 bg=srgb(texture2D(sky,clamp(uv-shift,.001,.999)).rgb);
 float edge=abs(r-.347);
 col+=vec3(1.,.52,.17)*(.28*exp(-edge*48.)+1.6*exp(-edge*330.))*strength;
 gl_FragColor=vec4(mix(srgb(texture2D(sky,uv).rgb),col+trans*bg,fade),1.);
 }`
 })
}
