import { extraNodes, extraHelpers } from "./nodes-extra.js";
export const defs = {
  UV: [[], "vec4(uv,0.,1.)"],
  Time: [[], "vec4(t)"],
  Float: [["Value"], "A"],
  Add: [["A", "B"], "A+B"],
  Subtract: [["A", "B"], "A-B"],
  Multiply: [["A", "B"], "A*B"],
  Divide: [["A", "B"], "A/B"],
  Sine: [["In"], "sin(A)"],
  Cosine: [["In"], "cos(A)"],
  Fraction: [["In"], "fract(A)"],
  Absolute: [["In"], "abs(A)"],
  "One Minus": [["In"], "1.-A"],
  Saturate: [["In"], "clamp(A,0.,1.)"],
  Power: [["A", "B"], "pow(A,B)"],
  Lerp: [["A", "B", "T"], "mix(A,B,C)"],
  Minimum: [["A", "B"], "min(A,B)"],
  Maximum: [["A", "B"], "max(A,B)"],
  Step: [["Edge", "In"], "step(A,B)"],
  Smoothstep: [["Edge1", "Edge2", "In"], "smoothstep(A,B,C)"],
  Floor: [["In"], "floor(A)"],
  Ceiling: [["In"], "ceil(A)"],
  Color: [["R", "G", "B"], "vec4(A.x,B.x,C.x,1.)"],
  Noise: [
    ["UV"],
    "vec4(fract(sin(dot(A.xy,vec2(12.9898,78.233)))*43758.5453))",
  ],
  Output: [
    ["Position", "Normal", "Tangent", "Base Color", "Alpha"],
    "vec4(D.rgb,E.x)",
  ],
};
Object.assign(defs, {
  Voronoi: [
    ["UV", "Angle Offset", "Cell Density"],
    "vec4(voronoi(A.xy,B.x,C.x))",
  ],
  "Simple Noise": [["UV", "Scale"], "vec4(simpleNoise(A.xy*B.x))"],
  "Gradient Noise": [["UV", "Scale"], "vec4(gradientNoise(A.xy*B.x))"],
  "Tiling And Offset": [
    ["UV", "Tiling", "Offset"],
    "vec4(A.xy*B.xy+C.xy,0.,1.)",
  ],
  "Polar Coordinates": [
    ["UV", "Center", "Radial Scale", "Length Scale"],
    "vec4(length(A.xy-B.xy)*2.*C.x,atan(A.x-B.x,A.y-B.y)/6.2831853*D.x,0.,1.)",
  ],
  Rotate: [
    ["UV", "Center", "Rotation"],
    "vec4(mat2(cos(C.x),sin(C.x),-sin(C.x),cos(C.x))*(A.xy-B.xy)+B.xy,0.,1.)",
  ],
  Twirl: [["UV", "Center", "Strength"], "vec4(twirl(A.xy,B.xy,C.x),0.,1.)"],
  Checkerboard: [
    ["UV", "Frequency"],
    "vec4(mod(floor(A.x*B.x)+floor(A.y*B.y),2.))",
  ],
  Tangent: [["In"], "tan(A)"],
  Arcsine: [["In"], "asin(A)"],
  Arccosine: [["In"], "acos(A)"],
  Arctangent: [["In"], "atan(A)"],
  "Square Root": [["In"], "sqrt(A)"],
  "Reciprocal Square Root": [["In"], "inversesqrt(A)"],
  Exponential: [["In"], "exp(A)"],
  Log: [["In"], "log(A)"],
  Round: [["In"], "floor(A+0.5)"],
  Sign: [["In"], "sign(A)"],
  Negate: [["In"], "-A"],
  Reciprocal: [["In"], "1./A"],
  Clamp: [["In", "Min", "Max"], "clamp(A,B,C)"],
  Remap: [
    ["In", "In Min", "In Max", "Out Min", "Out Max"],
    "D+(A-B)/(C-B)*(E-D)",
  ],
  "Dot Product": [["A", "B"], "vec4(dot(A.xyz,B.xyz))"],
  "Cross Product": [["A", "B"], "vec4(cross(A.xyz,B.xyz),0.)"],
  Distance: [["A", "B"], "vec4(distance(A.xyz,B.xyz))"],
  Length: [["In"], "vec4(length(A.xyz))"],
  Normalize: [["In"], "vec4(normalize(A.xyz),0.)"],
  Reflect: [["In", "Normal"], "vec4(reflect(A.xyz,B.xyz),0.)"],
  Posterize: [["In", "Steps"], "floor(A*B)/B"],
  Modulo: [["A", "B"], "mod(A,B)"],
  "Degrees To Radians": [["In"], "radians(A)"],
  "Radians To Degrees": [["In"], "degrees(A)"],
  "Vector 2": [["X", "Y"], "vec4(A.x,B.x,0.,0.)"],
  "Vector 3": [["X", "Y", "Z"], "vec4(A.x,B.x,C.x,0.)"],
  "Vector 4": [["X", "Y", "Z", "W"], "vec4(A.x,B.x,C.x,D.x)"],
  "Invert Colors": [["In"], "vec4(1.-A.rgb,A.a)"],
  Grayscale: [["In"], "vec4(vec3(dot(A.rgb,vec3(.2126,.7152,.0722))),A.a)"],
  Contrast: [["In", "Contrast"], "vec4((A.rgb-.5)*B.x+.5,A.a)"],
  Saturation: [
    ["In", "Saturation"],
    "vec4(mix(vec3(dot(A.rgb,vec3(.2126,.7152,.0722))),A.rgb,B.x),A.a)",
  ],
});
Object.assign(defs, extraNodes);
export const defaults = {
  Output: [0, 0, 0, 0.5, 1],
  Voronoi: [0, 2, 5],
  "Simple Noise": [0, 10],
  "Gradient Noise": [0, 10],
  "Tiling And Offset": [0, 1, 0],
  "Polar Coordinates": [0, 0.5, 1, 1],
  Rotate: [0, 0.5, 0],
  Twirl: [0, 0.5, 2],
  Checkerboard: [0, 8],
  Clamp: [0.5, 0, 1],
  Remap: [0.5, 0, 1, 0, 1],
};
export const helpers =
  extraHelpers +
  `
vec2 random2(vec2 p,float a){vec2 q=fract(sin(vec2(dot(p,vec2(15.27,99.41)),dot(p,vec2(47.63,89.98))))*46839.32);return vec2(sin(q.y*a)*.5+.5,cos(q.x*a)*.5+.5);}
vec2 voronoi(vec2 uv,float angle,float density){vec2 g=floor(uv*density),f=fract(uv*density);float d=8.,c=0.;for(int y=-1;y<=1;y++){for(int x=-1;x<=1;x++){vec2 l=vec2(float(x),float(y));vec2 h=random2(g+l,angle);float r=length(l+h-f);if(r<d){d=r;c=h.x;}}}return vec2(d,c);}
float hash21(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float valueNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash21(i),hash21(i+vec2(1,0)),f.x),mix(hash21(i+vec2(0,1)),hash21(i+vec2(1,1)),f.x),f.y);}
float simpleNoise(vec2 p){return valueNoise(p)*.125+valueNoise(p/2.)*.25+valueNoise(p/4.)*.5;}
vec2 grad(vec2 p){p=mod(p,289.);float x=mod((34.*p.x+1.)*p.x,289.)+p.y;x=fract(mod((34.*x+1.)*x,289.)/41.)*2.-1.;return normalize(vec2(x-floor(x+.5),abs(x)-.5));}
float gradientNoise(vec2 p){vec2 i=floor(p),f=fract(p),w=f*f*f*(f*(f*6.-15.)+10.);return .5+mix(mix(dot(grad(i),f),dot(grad(i+vec2(1,0)),f-vec2(1,0)),w.x),mix(dot(grad(i+vec2(0,1)),f-vec2(0,1)),dot(grad(i+vec2(1,1)),f-vec2(1,1)),w.x),w.y);}
vec2 twirl(vec2 uv,vec2 center,float strength){vec2 d=uv-center;float a=length(d)*strength;return mat2(cos(a),sin(a),-sin(a),cos(a))*d+center;}

vec2 fb(vec2 uv,vec2 size,float tile,vec2 inv){
 size=max(floor(size),vec2(1));tile=mod(floor(tile),size.x*size.y);
 vec2 pos=vec2(mod(tile,size.x),floor(tile/size.x));
 return (uv+mix(pos,size-1.-pos,inv))/size;
}
vec3 rotateAxis(vec3 v,vec3 axis,float angle){vec3 n=axis/max(length(axis),.000001);return cos(angle)*v+sin(angle)*cross(n,v)+n*dot(n,v)*(1.-cos(angle));}
float poly(vec2 uv,float sides,vec2 wh,float rounding){
 vec2 p=(uv*2.-1.)/max(wh,vec2(.0001));float a=3.14159265/max(3.,floor(sides));float h=mod(atan(p.x,p.y)+a,2.*a)-a;
 float r=clamp(rounding,0.,1.);vec2 q=vec2(cos(h),abs(sin(h)))*length(p);
 vec2 v=q-vec2(cos(a),sin(a))*(1.-r);
 return length(vec2(max(v.x,0.),max(v.y,0.)))+min(v.x,0.)-r*cos(a);
}
float roundBox(vec2 uv,vec2 size,float r){
 r=clamp(r,0.,min(size.x,size.y));vec2 d=abs(2.*uv-1.)-size+r;
 return length(max(d,0.))+min(max(d.x,d.y),0.)-r;
}
vec3 safeN(vec3 v){return v/max(length(v),1.e-7);}
vec3 srgb(vec3 x){return mix(12.92*x,1.055*pow(max(x,0.),vec3(1./2.4))-.055,step(.0031308,x));}
vec3 linearRGB(vec3 x){return mix(x/12.92,pow(max((x+.055)/1.055,0.),vec3(2.4)),step(.04045,x));}
vec3 tempRGB(float k){float a=clamp(k*.01,10.,400.);return clamp(vec3(a<=66.?1.:1.29294*pow(a-60.,-.1332),a<=66.?.39008*log(a)-.63184:1.12989*pow(a-60.,-.07551),a>=66.?1.:(a<=19.?0.:.54321*log(a-10.)-1.19625)),0.,1.);}
vec3 balance(vec3 rgb,float t,float tint){
 float x=.31271-t*(t<0.?.1:.05)*1.666667;float y=2.87*x-3.*x*x-.27509507+tint*.08333333;
 vec3 w=vec3(x,y,1.-x-y)/max(y,.001);
 mat3 xyz=mat3(.7328,-.7036,.003,.4296,1.6975,.0136,-.1624,.0061,.9834);
 mat3 lms=mat3(.390405,.070842,.023109,.549941,.963172,.128021,.008926,.001358,.936245);
 return inverse(lms)*((lms*rgb)*vec3(.949237,1.03542,1.08728)/(xyz*w));
}
float fresnelD(float c,float ior){
 float g=ior*ior+c*c-1.;if(g<=0.)return 1.;g=sqrt(g);
 float a=(g-c)/(g+c);float b=(c*(g+c)-1.)/(c*(g-c)+1.);return .5*a*a*(1.+b*b);
}
vec2 pupil(vec2 coord,float radius,float aperture,float hi,float lo){
 vec2 p=coord*2.-1.;float r=length(p);
 float split=clamp(mix(lo,hi,clamp(aperture,0.,1.)),.0001,.9999);
 float x=r<split?r*radius/split:radius+(r-split)*(1.-radius)/(1.-split);
 return .5+.5*p*x/max(r,.000001);
}
vec3 eyeRay(vec3 p,vec3 v,vec3 n,float ior,float depth){
 vec3 ray=refract(-safeN(v),safeN(n),1./max(ior,.01));
 return p+ray*max(depth,0.)/max(-ray.z,.001);
}
float ring(float x,vec3 viewDir,float size,float fade,float intensity){
 float u=1.-smoothstep(size,size+max(.00001,fade),abs(x));
 return 1.-clamp(u*intensity*(1.25-.25*abs(safeN(viewDir).z)),0.,1.);
}
float dither(vec2 p){int i=int(mod(p.x,4.))+4*int(mod(p.y,4.));return float(int[16](1,9,3,11,13,5,15,7,4,12,2,10,16,8,14,6)[i])/17.;}
`;
export const groups = {},
  dims = {},
  options = {},
  outputs = {},
  stages = new Set(),
  textures = new Set(),
  matrices = new Set();
let category = "Input";
function def(name, ports, expr, d = 0, vals = [], out, opts) {
  defs[name] = [ports ? ports.split(",") : [], expr];
  groups[name] = category;
  dims[name] = d;
  if (vals.length) defaults[name] = vals;
  if (out) outputs[name] = out.split(",");
  if (opts) options[name] = opts.split(",");
}
const channels = "RGBA,R,G,B,A";
category="Scene";
def("Scene Color","Screen Position","spRead(A.xy)",4,[0],channels);
def("Distortion","Offset,Strength","spRead(spScreen.xy+A.xy*B.x)",4,[0,.1],channels);
stages.add("Scene Color"); stages.add("Distortion");
category="Input";
def("UV", "", "vec4(spUV,0.,0.)", 2);
def(
  "Time",
  "",
  "vec4(t)",
  1,
  [],
  "Time,Sine Time,Cosine Time,Delta Time,Smooth Delta",
);
def(
  "Color",
  "R,G,B,A",
  "vec4(A.x,B.x,C.x,D.x)",
  4,
  [0.37, 0.27, 1, 1],
  channels,
);
def("Boolean", "Value", "vec4(float(A.x!=0.))", 1, [1]);
def("Integer", "Value", "vec4(trunc(A.x))", 1, [1]);
def(
  "Slider",
  "Value,Min,Max",
  "vec4(clamp(A.x,min(B.x,C.x),max(B.x,C.x)))",
  1,
  [0.5, 0, 1],
);
def("Constant", "", "vec4(3.14159265)", 1, [], null, "Pi,Tau,Phi,E,Sqrt 2");
def("Float", "Value", "vec4(A.x)", 1, [0.5]);
for (let i = 2; i <= 4; i++) dims["Vector " + i] = i;
for (const name of [
  "Position",
  "Normal Vector",
  "Tangent Vector",
  "Bitangent Vector",
  "View Direction",
  "View Vector",
  "Vertex Color",
  "Screen Position",
  "Vertex ID",
  "Instance ID",
  "Is Front Face",
  "Screen",
  "Camera",
  "Object",
]) {
  let expr = {
    Position: "spP",
    "Normal Vector": "spN",
    "Tangent Vector": "spT",
    "Bitangent Vector": "safeN(cross(spN,spT))*spHand",
    "View Direction": "safeN(spEye-spP)",
    "View Vector": "spEye-spP",
    "Vertex Color": "spColor",
    "Vertex ID": "vec4(spID)",
    "Instance ID": "vec4(spInstance)",
    "Is Front Face": "vec4(float(gl_FrontFacing))",
    "Screen Position": "spScreen",
    Screen: "vec4(spSize.x)",
    Camera: "spCamera",
    Object: "modelMatrix[3].xyz",
  }[name];
  let d = ["Screen", "Vertex ID", "Instance ID", "Is Front Face"].includes(name)
    ? 1
    : ["Vertex Color", "Screen Position"].includes(name)
      ? 4
      : 3;
  def(
    name,
    "",
    d === 3 ? "vec4(" + expr + ",0.)" : expr,
    d,
    [],
    {
      Screen: "Width,Height",
      Camera: "Position,Direction,Near,Far",
      Object: "Position,Scale",
    }[name],
  );
}
category = "Channel";
def("Split", "In", "vec4(A.r)", 1, [0.5], "R,G,B,A");
def(
  "Combine",
  "R,G,B,A",
  "vec4(A.x,B.x,C.x,D.x)",
  4,
  [0.2, 0.7, 1, 1],
  "RGBA,RGB,RG",
);
def("Append", "A,B", "A", 0, [0.4, 0.8]);
def("Swizzle", "In", "A", 0, [0.5]);
def("Flip", "In", "-A", 0, [0.5], null, "R,G,B,A,RG,RGB,RGBA");
def("Channel Mask", "In", "A", 0, [1], null, "R,G,B,A,RG,RGB,RGBA");
category = "Math";
for (const [n, e] of Object.entries({
  "Hyperbolic Cosine": "cosh(A)",
  "Hyperbolic Sine": "sinh(A)",
  "Hyperbolic Tangent": "tanh(A)",
  Round: "roundEven(A)",
  DDXY: "dFdx(A)+dFdy(A)",
  "Sawtooth Wave": "2.*(fract(A+.5)-.5)",
  "Square Wave": "sign(.5-fract(A))",
  "Triangle Wave": "4.*abs(fract(A+.5)-.5)-1.",
}))
  def(n, "In", e);
def(
  "Noise Sine Wave",
  "In,Min,Max",
  "sin(A)+mix(B,C,fract(sin((sin(A)-sin(A+1.))*91.2228)*43758.5453))",
  0,
  [0, -0.5, 0.5],
);
def("Modulo", "A,B", "A-B*trunc(A/B)", 0, [0.5, 1]);
def("Inverse Lerp", "A,B,T", "(C-A)/(B-A)", 0, [0, 1, 0.5]);
def(
  "Random Range",
  "Seed,Min,Max",
  "vec4(mix(B.x,C.x,hash21(A.xy)))",
  1,
  [0.42, 0, 1],
);
def("Projection", "A,B", "B*dot(A,B)/max(dot(B,B),1.e-12)");
def("Rejection", "A,B", "A-B*dot(A,B)/max(dot(B,B),1.e-12)");
def("Reflection", "In,Normal", "reflect(A,B)");
def("Refract", "In,Normal,IOR", "refract(A,B,C.x)", 0, [0.2, 1, 0.68]);
def(
  "Rotate About Axis",
  "In,Axis,Rotation",
  "vec4(rotateAxis(A.xyz,B.xyz,C.x),0.)",
  3,
  [1, [0, 0, 1], 0.5],
  null,
  "Radians,Degrees",
);
def(
  "Sphere Mask",
  "Coords,Center,Radius,Hardness",
  "vec4(1.-clamp((distance(A,B)-C.x)/max(1.-D.x,.00001),0.,1.))",
  1,
  [[0.5, 0.5], 0.5, 0.25, 0.9],
);
def(
  "Fresnel Effect",
  "Normal,View Dir,Power",
  "vec4(pow(1.-clamp(dot(safeN(A.xyz),safeN(B.xyz)),0.,1.),C.x))",
  1,
  [0, 0, 2],
);

def(
  "Transform",
  "In",
  "A",
  3,
  [[0, 1, 0]],
  null,
  "Object → World,World → Object,Object → View,View → Object,World → View,View → World",
);
category = "Matrix";
for (const size of [2, 3, 4]) {
  def(
    "Matrix " + size + "x" + size,
    Array.from({ length: size }, (_, i) => "Row " + i).join(","),
    "A",
    size,
    Array.from({ length: size }, (_, i) =>
      Array.from({ length: size }, (_, j) => +(i === j)),
    ),
  );
  matrices.add("Matrix " + size + "x" + size);
}
def(
  "Matrix Construction",
  "A,B,C,D",
  "A",
  4,
  defaults["Matrix 4x4"],
  "4x4,3x3,2x2",
  "Rows,Columns",
);
def("Matrix Split", "Matrix", "A", 4, [], "M0,M1,M2,M3", "Rows,Columns");
def("Matrix Determinant", "Matrix", "A", 1);
def("Matrix Transpose", "Matrix", "A", 4);
def(
  "Transformation Matrix",
  "",
  "vec4(1.)",
  4,
  [],
  null,
  "Model,View,Projection,Model View,View Projection,Inverse Model,Inverse View",
);
for (let name of [
  "Matrix Construction",
  "Matrix Transpose",
  "Transformation Matrix",
])
  matrices.add(name);
category = "UV";
def(
  "Twirl",
  "UV,Center,Strength,Offset",
  "vec4(twirl(A.xy,B.xy,C.x)+D.xy,0.,0.)",
  2,
  [0, 0.5, 2, 0],
);
def(
  "Radial Shear",
  "UV,Center,Strength,Offset",
  "vec4(A.xy+dot(A.xy-B.xy,A.xy-B.xy)*C.xy*vec2(A.y-B.y,B.x-A.x)+D.xy,0.,0.)",
  2,
  [0, 0.5, 1, 0],
);
def(
  "Spherize",
  "UV,Center,Strength,Offset",
  "vec4(A.xy+pow(length(A.xy-B.xy),4.)*C.xy*(A.xy-B.xy)+D.xy,0.,0.)",
  2,
  [0, 0.5, 1, 0],
);
def(
  "Flipbook",
  "UV,Width,Height,Tile",
  "vec4(fb(A.xy,vec2(B.x,C.x),D.x,INV),0.,0.)",
  2,
  [0, 4, 4, 0],
  null,
  "Invert Y,None,Invert X,Invert XY",
);
options.Rotate = ["Radians", "Degrees"];
for (const name of ["Tiling And Offset", "Rotate", "Polar Coordinates"])
  dims[name] = 2;
category = "Procedural";
def(
  "Voronoi",
  "UV,Angle Offset,Cell Density",
  "vec4(voronoi(A.xy,B.x,C.x).x)",
  1,
  [0, 2, 5],
  "Out,Cells",
);
def(
  "Checkerboard",
  "UV,Frequency,Color A,Color B",
  "mix(C,D,mod(floor(A.x*B.x)+floor(A.y*B.y),2.))",
  3,
  [0, 8, 0, 1],
);
def(
  "Polygon",
  "UV,Sides,Width,Height",
  "vec4(maskAA(poly(A.xy,B.x,vec2(C.x,D.x),0.)))",
  1,
  [0, 6, 0.7, 0.7],
);
def(
  "Rounded Polygon",
  "UV,Sides,Width,Height,Roundness",
  "vec4(maskAA(poly(A.xy,B.x,vec2(C.x,D.x),E.x)))",
  1,
  [0, 5, 0.8, 0.8, 0.28],
);
def(
  "Rounded Rectangle",
  "UV,Width,Height,Radius",
  "vec4(maskAA(roundBox(A.xy,vec2(B.x,C.x),D.x)))",
  1,
  [0, 0.8, 0.6, 0.15],
);
def(
  "Rectangle",
  "UV,Width,Height",
  "vec4(maskAA(roundBox(A.xy,vec2(B.x,C.x),0.)))",
  1,
  [0, 0.65, 0.65],
);
def(
  "Ellipse",
  "UV,Width,Height",
  "vec4(maskAA(length((A.xy*2.-1.)/max(vec2(B.x,C.x),vec2(.0001)))-1.))",
  1,
  [0, 0.7, 0.7],
);
category = "Artistic";
def(
  "Hue",
  "In,Offset",
  "vec4(hsv2rgb(rgb2hsv(A.rgb)+vec3(B.x,0.,0.)),A.a)",
  4,
  [[1, 0.3, 0, 1], 0.25],
  null,
  "Normalized,Degrees",
);
def(
  "Color Mask",
  "In,Mask Color,Range,Fuzziness",
  "vec4(1.-clamp((distance(A.rgb,B.rgb)-C.x)/max(.00001,D.x),0.,1.))",
  1,
  [1, 1, 0.1, 0.1],
);
def(
  "Replace Color",
  "In,From,To,Range,Fuzziness",
  "vec4(mix(C.rgb,A.rgb,clamp((distance(A.rgb,B.rgb)-D.x)/max(.00001,E.x),0.,1.)),A.a)",
  4,
  [1, 1, [0.25, 0.5, 1], 0.1, 0.1],
);
def(
  "Channel Mixer",
  "In,Red,Green,Blue",
  "vec4(dot(A.rgb,B.rgb),dot(A.rgb,C.rgb),dot(A.rgb,D.rgb),A.a)",
  4,
  [
    [0.2, 0.6, 1, 1],
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ],
);
def(
  "White Balance",
  "In,Temperature,Tint",
  "vec4(balance(A.rgb,B.x,C.x),A.a)",
  4,
  [0.7, 0.1, 0],
);
def(
  "Colorspace Conversion",
  "In",
  "vec4(srgb(A.rgb),A.a)",
  4,
  [[0.6, 0.4, 0.8, 1]],
  null,
  "Linear → RGB,RGB → Linear,RGB → HSV,HSV → RGB,Linear → HSV,HSV → Linear",
);
def(
  "Contrast",
  "In,Contrast",
  "vec4((A.rgb-.21763764)*B.x+.21763764,A.a)",
  4,
  [0.5, 1],
);
def("Blackbody", "Temperature", "vec4(tempRGB(A.x),1.)", 3, [3200]);
def("Dither", "In,Screen Position", "A-dither(B.xy*spSize)", 0, [0.5, 0]);
def(
  "Fade Transition",
  "Fade,Noise,Contrast",
  "clamp(A+(A+B-1.)*C,0.,1.)",
  0,
  [0.5, 0.5, 4],
);
def(
  "Blend",
  "Base,Blend,Opacity",
  "mix(A,BLEND,C.x)",
  0,
  [0.25, 0.8, 1],
  null,
  "Normal,Multiply,Screen,Overlay,Hard Light,Darken,Lighten,Add,Subtract,Difference,Exclusion,Divide,Burn,Dodge,Linear Burn,Linear Light,Negation,Soft Light,Pin Light,Hard Mix",
);
def("Normal Blend", "A,B", "vec4(safeN(vec3(A.xy+B.xy,A.z*B.z)),0.)", 3, [
  [0, 0, 1],
  [0, 0, 1],
]);
def(
  "Normal Strength",
  "In,Strength",
  "vec4(A.xy*B.x,mix(1.,A.z,clamp(B.x,0.,1.)),0.)",
  3,
  [[0, 0, 1], 1],
);
def(
  "Normal Reconstruct Z",
  "In",
  "vec4(A.xy,sqrt(max(1.-dot(A.xy,A.xy),0.)),0.)",
  3,
  [[0.3, 0.5]],
);
def("Normal Unpack", "In", "vec4(A.xyz*2.-1.,0.)", 3, [[0.5, 0.5, 1]]);
def(
  "Normal From Height",
  "In,Strength",
  "vec4(safeN(vec3(-dFdx(A.x)*B.x,-dFdy(A.x)*B.x,1.)),0.)",
  3,
  [0.5, 1],
);
category = "Logic";
def(
  "Comparison",
  "A,B",
  "vec4(float(A.x OP B.x))",
  1,
  [0.5, 0],
  null,
  "==,!=,>,>=,<,<=",
);
def("Branch", "Predicate,True,False", "A.x!=0.?B:C", 0, [1, 1, 0]);
def(
  "Branch On Input Connection",
  "Connection,Connected,Not Connected",
  "C",
  0,
  [0, 1, 0],
);
for (const [n, e] of Object.entries({
  And: "A.x!=0.&&B.x!=0.",
  Or: "A.x!=0.||B.x!=0.",
  Nand: "!(A.x!=0.&&B.x!=0.)",
  Xor: "(A.x!=0.)!=(B.x!=0.)",
  Not: "A.x==0.",
  All: "all(notEqual(A,vec4(0.)))",
  Any: "any(notEqual(A,vec4(0.)))",
  "Is NaN": "isnan(A.x)",
  "Is Infinite": "isinf(A.x)",
}))
  def(n, e.includes("B.") ? "A,B" : "In", "vec4(float(" + e + "))", 1);
category = "Texture";
for (const [n, ports, d, vals, out] of [
  ["Sample Texture 2D", "UV,Texture,Sampler", 4, [0, 0, 0], channels],
  [
    "Sample Texture 2D LOD",
    "UV,LOD,Texture,Sampler",
    4,
    [0, 0, 0, 0],
    channels,
  ],
  ["Texture 2D Asset", "", 4, [], "Texture"],
  ["Texture Size", "Texture", 1, [0], "Width,Height,Texel Width,Texel Height"],
  ["Calculate Level Of Detail Texture 2D", "UV,Texture", 1, [0, 0]],
  ["Gather Texture 2D", "UV,Texture", 4, [0, 0], "R,G,B,A"],
  ["Normal From Texture", "UV,Offset,Strength,Texture", 3, [0, 1, 1, 0]],
  ["Triplanar", "Position,Normal,Tile,Blend,Texture", 4, [0, 0, 1, 4, 0]],
  ["Parallax Mapping", "UV,Amplitude,View Dir,Texture", 2, [0, 0.05, 0, 0]],
  [
    "Parallax Occlusion Mapping",
    "UV,Amplitude,View Dir,Steps,Texture",
    2,
    [0, 0.05, 0, 16, 0],
    "UV,Depth",
  ],
]) {
  def(n, ports, "A", d, vals, out);
  textures.add(n);
}
def(
  "Sampler State",
  "",
  "vec4(1.)",
  1,
  [],
  null,
  "Point Clamp,Bilinear Clamp,Point Repeat,Bilinear Repeat,Trilinear Repeat,Trilinear Clamp",
);
def("Gradient", "Time", "A", 4, [0.5], "Gradient", "Blend,Fixed");
def("Sample Gradient", "Gradient,Time", "A", 4, [0, 0.5], channels);
category = "Utility";
for (let n of ["Redirect", "Preview"]) def(n, "In", "A");
def("Custom Function", "A,B,UV,Time", "A", 4, [0.1, 1, 0, 0]);
def("Emission", "Color,Intensity", "vec4(A.rgb*B.x,A.a)", 3, [1, 1]);
def("Dropdown", "A,B", "A", 0, [0, 1], null, "A,B");
category = "Input";
def(
  "Dielectric Specular",
  "Range,IOR",
  "vec4(mix(.034,.048,A.x))",
  1,
  [0.5, 1.5],
  null,
  "Common,Rusted Metal,Water,Ice,Glass,Custom",
);
def(
  "Metal Reflectance",
  "",
  "vec4(1.)",
  3,
  [],
  null,
  "Iron,Silver,Aluminium,Gold,Copper,Chromium,Nickel,Titanium,Cobalt,Platinum",
);
def("Keyword", "On,Off", "B", 0, [1, 0], null, "Off,On");
def(
  "Surface Gradient Resolve Normal",
  "Normal,Gradient Vector",
  "vec4(safeN(A.xyz-B.xyz),0.)",
  3,
  [0, [0, 0, 0]],
);
category = "UV";
def(
  "UVCombine",
  "Tiling,Offset",
  "vec4(spUV*A.xy+B.xy,0.,0.)",
  2,
  [
    [1, 1],
    [0, 0],
  ],
  null,
  "UV0,UV1,UV2,UV3",
);
options.UV = options.UVCombine;
category = "Texture";
def(
  "Split Texture Transform",
  "Texture",
  "vec4(1.)",
  4,
  [0],
  "Texture,Tiling,Offset",
);
textures.add("Split Texture Transform");
def(
  "Texture 2D Asset",
  "Tiling,Offset",
  "vec4(1.)",
  4,
  [
    [1, 1],
    [0, 0],
  ],
  "Texture",
);
export const multi = {};
for (const [kind, label, asset, inputs, values] of [
  [
    "cube",
    "Sample Cubemap",
    "Cubemap Asset",
    "Direction,Texture",
    [[0, 0, 1], 0],
  ],
  [
    "cube",
    "Sample Reflected Cubemap",
    null,
    "Normal,View Dir,Texture",
    [0, 0, 0],
  ],
  [
    "array",
    "Sample Texture 2D Array",
    "Texture 2D Array Asset",
    "UV,Index,Texture",
    [0, 0, 0],
  ],
  [
    "volume",
    "Sample Texture 3D",
    "Texture 3D Asset",
    "UVW,Texture",
    [[0.5, 0.5, 0.5], 0],
  ],
]) {
  def(label, inputs, "A", 4, values, channels);
  multi[label] = kind;
  textures.add(label);
  if (asset) {
    def(asset, "", "vec4(1.)", 4, [], "Texture");
    multi[asset] = kind;
    textures.add(asset);
  }
}
options["Fresnel Equation"] = ["Dielectric", "Schlick", "Conductor"];
def(
  "Fresnel Equation",
  "Normal,View Dir,IOR,F0,K",
  "vec4(fresnelD(abs(dot(safeN(A.xyz),safeN(B.xyz))),C.x))",
  1,
  [0, 0, 1.5, 0.04, 2.4],
);
options["Normal Blend"] = ["Default", "Reoriented"];
options["Invert Colors"] = ["RGB", "R", "G", "B", "A", "RGBA"];
options["Exponential"] = ["Natural", "Base 2"];
options["Log"] = ["Natural", "Base 2", "Base 10"];
options["Sample Texture 2D"] = ["Default", "Normal map"];
options["Sample Texture 2D LOD"] = options["Sample Texture 2D"];

for (const n of [
  "DDX",
  "DDY",
  "DDXY",
  "Fwidth",
  "Normal From Height",
  "Is Front Face",
  "Calculate Level Of Detail Texture 2D",
  "Gather Texture 2D",
  "Parallax Occlusion Mapping",
])
  stages.add(n);
for (const n of [
  "Red",
  "Green",
  "Blue",
  "Alpha",
  "Dot Product",
  "Length",
  "Length Squared",
  "Distance",
  "Pi",
  "Tau",
  "One",
  "Zero",
  "Linear Gradient",
  "Radial Gradient",
  "Noise",
  "Simple Noise",
  "Gradient Noise",
  "Fresnel Approximation",
])
  dims[n] = 1;
Object.assign(dims, {
  "Combine RGBA": 4,
  "Replace Alpha": 4,
  "Cross Product": 3,
});
Object.assign(defaults, {
  "Cross Product": [
    [1, 0, 0],
    [0, 1, 0],
  ],
  Posterize: [0.5, 4],
  Power: [0.5, 2],
  Step: [0.5, 0.5],
  Smoothstep: [0, 1, 0.5],
  Lerp: [0, 1, 0.5],
  Multiply: [1, 1],
  Add: [0, 0],
  Subtract: [1, 0.5],
  Divide: [1, 1],
  Saturation: [0.5, 1],
  PingPong: [0.5, 1],
});
for (const k in defs)
  groups[k] ??= /Noise|Gradient|Fresnel Approx/.test(k)
    ? "Procedural"
    : /Blend|HSV|Grayscale|Invert Colors|Saturation/.test(k)
      ? "Artistic"
      : /Alpha|Red|Green|Blue|Combine|Flip/.test(k)
        ? "Channel"
        : /Tiling|Rotate|Polar/.test(k)
          ? "UV"
          : /Vector|One$|Zero|Pi$|Tau/.test(k)
            ? "Input"
            : /Less|Greater|Equal/.test(k)
              ? "Logic"
              : "Math";
export const aliases = { OneMinus: "One Minus" };
export const ports = (n) => n.ins?.map((i) => i.name) ?? defs[n.type][0];
export const outs = (n) =>
  n.outs?.map((o) => o.name) ?? outputs[n.type] ?? ["Out"];
export function makeNode(type, id, x = 0, y = 0) {
  const n = {
    id,
    type,
    x,
    y,
    vals: structuredClone(
      defaults[type] || defs[type][0].map((_, i) => (i === 1 ? 1 : 0.5)),
    ),
    links: {},
    channels: {},
  };
  if (type === "Gradient" || type === "Sample Gradient")
    n.stops = [
      [0, "#151343", 1],
      [0.48, "#5532d6", 1],
      [0.8, "#ff746d", 1],
      [1, "#fff5b4", 1],
    ];
  if (multi[type]) n.layers = [];
  if (type === "Custom Function") n.body = "return lerp(A, B, UV.x);";
  return n;
}
category = "Surface";
def(
  "Iris UV Location",
  "Position,Radius",
  "vec4(A.xy/(2.*max(.00001,B.x))+.5,0.,0.)",
  2,
  [0, 0.225],
);
def("Sclera UV Location", "Position", "vec4(A.xy*.5+.5,0.,0.)", 2, [0]);
def("Iris Offset", "UV,Offset", "vec4(A.xy+B.xy,0.,0.)", 2, [0, [0.01, 0]]);
def(
  "Iris Out Of Bound Color Clamp",
  "UV,Iris Color,Clamp Color",
  "length(A.xy-.5)>.5?C:B",
  4,
  [0, [0.4, 0.74, 1, 1], [0.05, 0.05, 0.06, 1]],
);
def(
  "Circle Pupil Animation",
  "UV,Pupil Radius,Aperture,Max,Min",
  "vec4(pupil(A.xy,B.x,C.x,D.x,E.x),0.,0.)",
  2,
  [0, 0.35, 0.5, 0.75, 0.1],
);
def(
  "Cornea Refraction",
  "Position,View Dir,Normal,IOR,Plane Offset",
  "vec4(eyeRay(A.xyz,B.xyz,C.xyz,D.x,E.x),0.)",
  3,
  [0, 0, 0, 1.333, 0.02],
);
def(
  "Iris Limbal Ring",
  "UV,View Dir,Size,Fade,Intensity",
  "vec4(ring(1.-length(A.xy*2.-1.),B.xyz,C.x,D.x,E.x))",
  1,
  [0, 0, 0.1, 0.15, 0.85],
);
def(
  "Sclera Limbal Ring",
  "Position,View Dir,Radius,Size,Fade,Intensity",
  "vec4(ring(length(A.xy)-C.x,B.xyz,D.x,E.x,F.x))",
  1,
  [0, 0, 0.225, 0.02, 0.025, 0.75],
);
def(
  "Sclera Iris Blend",
  "Sclera Color,Sclera Normal,Sclera Smoothness,Iris Color,Iris Normal,Cornea Smoothness,Radius,Position",
  "A",
  4,
  [
    [1, 0.98, 0.98, 1],
    [0, 0, 1],
    0.5,
    [0.07, 0.46, 0.54, 1],
    [0, 0, 1],
    0.92,
    0.225,
    0,
  ],
  "Color,Normal,Smoothness,Iris Mask",
);
def(
  "ThreadMapDetail",
  "UV,Texture,Use Thread Map,Base Normal,Smoothness,Alpha,AO,AO Strength,Normal Strength,Smoothness Strength",
  "A",
  3,
  [0, 0, 1, [0, 0, 1], 0.4, 1, 1, 1, 1, 1],
  "Normal,Smoothness,Ambient Occlusion,Alpha",
);
textures.add("ThreadMapDetail");
