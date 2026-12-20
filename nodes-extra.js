export const extraNodes = {};
const add = (name, ports, expr) =>
  (extraNodes[name] = [ports.split(",").filter(Boolean), expr]);
for (const [n, e] of Object.entries({
  "Arctangent 2": "atan(A,B)",
  Hypotenuse: "sqrt(A*A+B*B)",
  Remainder: "A-B*trunc(A/B)",
  "Ping Pong": "B-abs(mod(A,2.*B)-B)",
  Difference: "abs(A-B)",
  Average: "(A+B)*.5",
  "Screen Blend": "1.-(1.-A)*(1.-B)",
  "Overlay Blend": "mix(2.*A*B,1.-2.*(1.-A)*(1.-B),step(.5,A))",
  "Hard Light": "mix(2.*A*B,1.-2.*(1.-A)*(1.-B),step(.5,B))",
  "Greater Than": "step(B,A)*(1.-step(A,B))",
  "Less Than": "step(A,B)*(1.-step(B,A))",
  Equal: "1.-step(.00001,abs(A-B))",
  And: "step(.5,A)*step(.5,B)",
  Or: "max(step(.5,A),step(.5,B))",
  Xor: "abs(step(.5,A)-step(.5,B))",
}))
  add(n, "A,B", e);
for (const [n, e] of Object.entries({
  Exp2: "exp2(A)",
  Log2: "log2(A)",
  Truncate: "sign(A)*floor(abs(A))",
  Not: "1.-step(.5,A)",
  Red: "vec4(A.r)",
  Green: "vec4(A.g)",
  Blue: "vec4(A.b)",
  Alpha: "vec4(A.a)",
  "Flip X": "vec4(1.-A.x,A.yzw)",
  "Flip Y": "vec4(A.x,1.-A.y,A.zw)",
  "Length Squared": "vec4(dot(A.xyz,A.xyz))",
  DDX: "dFdx(A)",
  DDY: "dFdy(A)",
  Fwidth: "fwidth(A)",
  "RGB To HSV": "vec4(rgb2hsv(A.rgb),A.a)",
  "HSV To RGB": "vec4(hsv2rgb(A.rgb),A.a)",
}))
  add(n, "In", e);
add("Branch", "Predicate,True,False", "mix(C,B,step(.5,A))");
add("Combine RGBA", "R,G,B,A", "vec4(A.x,B.x,C.x,D.x)");
add("Replace Alpha", "Color,Alpha", "vec4(A.rgb,B.x)");
add(
  "Ellipse",
  "UV,Width,Height",
  "vec4(1.-step(1.,length((A.xy-.5)/max(vec2(B.x,C.x)*.5,vec2(.0001)))))",
);
add(
  "Rectangle",
  "UV,Width,Height",
  "vec4(1.-max(step(B.x*.5,abs(A.x-.5)),step(C.x*.5,abs(A.y-.5))))",
);
add("Radial Gradient", "UV", "vec4(clamp(1.-length(A.xy-.5)*2.,0.,1.))");
add("Linear Gradient", "UV", "vec4(A.x)");
add(
  "Flipbook",
  "UV,Columns,Rows,Frame",
  "vec4((A.xy+vec2(mod(floor(D.x),max(B.x,1.)),floor(floor(D.x)/max(B.x,1.))))/max(vec2(B.x,C.x),vec2(1.)),0.,1.)",
);
add("Screen Position", "", "vec4(uv,0.,1.)");
add("Pi", "", "vec4(3.14159265)");
add("Tau", "", "vec4(6.2831853)");
add("One", "", "vec4(1.)");
add("Zero", "", "vec4(0.)");
add(
  "Fresnel Approximation",
  "UV,Power",
  "vec4(pow(clamp(length(A.xy-.5)*2.,0.,1.),max(B.x,.001)))",
);
export const extraHelpers = `
vec3 rgb2hsv(vec3 c){vec4 K=vec4(0.,-1./3.,2./3.,-1.);vec4 p=mix(vec4(c.bg,K.wz),vec4(c.gb,K.xy),step(c.b,c.g));vec4 q=mix(vec4(p.xyw,c.r),vec4(c.r,p.yzx),step(p.x,c.r));float d=q.x-min(q.w,q.y);return vec3(abs(q.z+(q.w-q.y)/(6.*d+1e-10)),d/(q.x+1e-10),q.x);}
vec3 hsv2rgb(vec3 c){return c.z*mix(vec3(1.),clamp(abs(fract(c.xxx+vec3(0.,2./3.,1./3.))*6.-3.)-1.,0.,1.),c.y);}
`;
