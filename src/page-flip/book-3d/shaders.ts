// GLSL for the page turn: the leaf (a plane bent on the cone of paper.ts), the
// two resting top sheets, the page block's edges and the desk's shadow.
// PAPER-FLIP.md sections 3 and 4. The surface in GLSL_CURVE is the same
// function as `surf` in paper.ts; keep them in step.
//
// Lighting is one rig: key light from the upper left in front, bounce from the
// lower right. A page in the air is matte; a page at rest keeps its sheen.

export const GLSL_CURVE = /* glsl */ `
#define PI 3.14159265
uniform float uR, uKap, uInvD, uSide;
uniform vec2 uSize;
// The flat page wrapped on a cone that touches the page plane along the spine, then hinged about the spine.
// Distances along the surface are kept exactly: it is the development of a cone, run backwards.
vec4 surf(float u, float v){
  float x = u*uSize.x, y = (v - .5)*uSize.y, z = 0., wrap = 0.;
  if (uKap > 1e-4) {
    float d = 1./max(uInvD, 0.04);
    float th = atan(uSize.x, uKap*d), sn = sin(th), cs = cos(th);
    float Y = uSide*y + d;
    float R = length(vec2(x, Y)), phi = atan(x, Y);
    wrap = phi/sn;
    x = R*sn*sin(wrap); z = R*sn*cs*(1. - cos(wrap)); y = uSide*(R*(cs*cs + sn*sn*cos(wrap)) - d);
  }
  float a = PI*uR, c = cos(a), s = sin(a);
  return vec4(x*c - z*s, y, max(x*s + z*c, 0.), wrap);
}`;

export const GLSL_SURFACE = /* glsl */ `
uniform vec3 uL;            // light, view space
uniform float uGrain;
const float AMB = 0.60, DIF = 0.40;
float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x*p.y); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f);
  return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y); }
// What a face looks like lying in the book: the gutter falls into shadow on an inside page,
// an outside cover carries the crease of its hinge instead. Identical in the leaf and the stack
// so nothing changes on the frame a landed leaf becomes the top of the stack.
float gutter(float u, float open, float outer){
  float inner = 1. - open*(0.55*exp(-u/0.035) + 0.20*exp(-u/0.16));
  float d = (u - 0.040)/0.005, e = (u - 0.052)/0.008;
  float crease = 1. - 0.30*exp(-d*d) + 0.10*exp(-e*e);
  return mix(inner, crease, outer);
}
// A page AT REST: lit so that flat and square on it is exactly its texture, with the sheen of ink as the book leans.
vec3 lit(vec3 albedo, vec3 n, float shin, float gloss){
  float lam = (AMB + DIF*max(dot(n, uL), 0.))/(AMB + DIF*uL.z);
  vec3 h = normalize(uL + vec3(0., 0., 1.));
  float sp = pow(max(dot(n, h), 0.), shin) - pow(h.z, shin);
  return albedo*min(lam, 1.2) + vec3(1.0, 0.97, 0.92)*max(sp, 0.)*gloss;
}
// A page IN THE AIR: matte. A faint change with its angle to the light and nothing else. No highlight.
vec3 matte(vec3 albedo, vec3 n){
  return albedo*clamp((0.82 + 0.18*max(dot(n, uL), 0.))/(0.82 + 0.18*uL.z), 0.84, 1.04);
}`;

export const LEAF_VERT = /* glsl */ `
${GLSL_CURVE}
uniform float uZ0, uZ1, uZeps;
varying vec2 vUv; varying vec3 vN; varying float vWrap; varying float vH;
float sstep(float x){ x = clamp(x, 0., 1.); return x*x*x*(x*(x*6. - 15.) + 10.); }
void main(){
  vec4 p = surf(uv.x, uv.y);
  const float e = 0.01;
  vec3 du = surf(uv.x + e, uv.y).xyz - p.xyz, dv = surf(uv.x, uv.y + e).xyz - p.xyz;
  vN = normalMatrix*normalize(cross(du, dv));
  vUv = uv; vWrap = p.w; vH = p.z;
  gl_Position = projectionMatrix*modelViewMatrix*vec4(p.x, p.y, p.z + mix(uZ0, uZ1, sstep(uR)) + uZeps, 1.);
}`;

export const LEAF_FRAG = /* glsl */ `
#define PI 3.14159265
uniform sampler2D uFront, uBack;
uniform float uR, uKap, uOpenF, uOpenB, uOuterF, uOuterB, uShin, uGloss;
varying vec2 vUv; varying vec3 vN; varying float vWrap; varying float vH;
${GLSL_SURFACE}
void main(){
  bool front = gl_FrontFacing;
  vec3 n = normalize(vN); if (!front) n = -n;
  float u = vUv.x;
  vec3 col = front ? texture2D(uFront, vUv).rgb : texture2D(uBack, vec2(1. - u, vUv.y)).rgb;
  float air = sin(PI*uR);                               // 0 lying on either stack, 1 upright
  float rest = front ? 1. - smoothstep(0., .5, uR) : smoothstep(.5, 1., uR);
  col *= mix(1., gutter(u, front ? uOpenF : uOpenB, front ? uOuterF : uOuterB), rest);
  // Lying on a stack it is lit like the stack (so the swap is invisible). The moment it lifts it is matte.
  float lifted = smoothstep(0.0, 0.10, air);
  col = mix(lit(col, n, uShin, uGloss), matte(col, n), lifted);
  // Shade follows the bend. The inside of the curl (the printed side the sheet rolls towards) darkens
  // with how far round it has gone; the underside sits a step darker all over.
  float bend = clamp(uKap, 0., 1.2)/1.2;
  float inside = 1. - 0.30*bend*smoothstep(0.05, 1.1, vWrap);
  col *= front ? inside : mix(1., 0.86, lifted);
  // the trimmed edge of the sheet shows its paper core: one pixel, only while it is in the air
  float edge = 1. - smoothstep(0., fwidth(u)*1.5, 1. - u);
  col = mix(col, vec3(0.62, 0.58, 0.50), edge*0.5*lifted);
  col *= 1. + uGrain*(hash(gl_FragCoord.xy) - .5)*0.035;
  gl_FragColor = vec4(col, 1.);
  #include <colorspace_fragment>
}`;

export const TOP_VERT = /* glsl */ `
varying vec2 vUv; varying vec3 vN; varying vec3 vP;
void main(){ vUv = uv; vN = normalMatrix*normal; vec4 wp = modelMatrix*vec4(position, 1.); vP = wp.xyz;
  gl_Position = projectionMatrix*viewMatrix*wp; }`;

export const TOP_FRAG = /* glsl */ `
uniform sampler2D uFace, uShadow;
uniform float uOpen, uOuter, uSide, uShin, uGloss, uShadowK, uBookX;
uniform vec2 uSize;
varying vec2 vUv; varying vec3 vN; varying vec3 vP;
${GLSL_SURFACE}
void main(){
  float u = uSide > 0. ? vUv.x : 1. - vUv.x;          // distance from the spine, 0..1
  vec3 col = texture2D(uFace, vUv).rgb*gutter(u, uOpen, uOuter);
  col = lit(col, normalize(vN), uShin, uGloss);
  // the shadow of whatever is turning above, in spread space
  float sx = ((uSide > 0. ? u : -u)*uSize.x + uSize.x)/(2.*uSize.x);
  col *= 1. - uShadowK*texture2D(uShadow, vec2(sx, vUv.y)).r;
  col *= 1. + uGrain*(hash(gl_FragCoord.xy) - .5)*0.035;
  gl_FragColor = vec4(col, 1.);
  #include <colorspace_fragment>
}`;

// The page block, seen edge on. Procedural, so it filters correctly at any size: when the sheets
// get thinner than a pixel the lines fade to their mean instead of aliasing.
export const EDGE_VERT = /* glsl */ `
varying vec3 vLocal; varying vec3 vN; varying vec3 vNl;
void main(){ vLocal = position; vNl = normal; vN = normalMatrix*normal;
  gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); }`;

export const EDGE_FRAG = /* glsl */ `
uniform float uThick, uSheets, uSide; uniform vec2 uSize;
varying vec3 vLocal; varying vec3 vN; varying vec3 vNl;
${GLSL_SURFACE}
void main(){
  float z = (vLocal.z + .5)*uThick;                    // 0 at the desk, uThick under the top sheet
  float zc = z*uSheets;
  float id = floor(zc), f = fract(zc), w = fwidth(zc);
  float along = abs(vNl.x) > .5 ? vLocal.y*uSize.y : vLocal.x*uSize.x;
  // each sheet has its own tone and sits a hair in or out of line with its neighbours
  float tone = 0.90 + 0.10*hash(vec2(id, 7.)) + 0.05*(vnoise(vec2(along*9., id*0.37)) - .5);
  // the dark hairline between sheets, deeper every eighth (a signature)
  float gap = smoothstep(0., 0.16 + w, f)*smoothstep(1., 0.84 - w, f);
  float sig = mod(id, 4.) < 0.5 ? 0.50 : 0.74;
  tone *= mix(1., mix(sig, 1., gap), clamp(1.25 - w*1.6, 0., 1.));
  vec3 paper = vec3(0.807, 0.745, 0.630)*tone;         // #e9e2d3 in linear light: off-white, warm
  // head and foot: the pages pinch into the binding, so the block darkens towards the spine
  float s = abs(vNl.y) > .5 ? (uSide > 0. ? vLocal.x + .5 : .5 - vLocal.x) : 1.;
  paper *= mix(0.50, 1., smoothstep(0., 0.30, s));
  paper *= mix(vec3(1.), vec3(1.0, 0.93, 0.82), 0.35*(1. - smoothstep(0., 0.5, s)));   // and warms
  // contact shade: under the overhanging top sheet, and where the block meets the desk
  paper *= 1. - 0.42*exp(-(uThick - z)/0.0035);
  paper *= 1. - 0.28*exp(-z/0.008);
  vec3 n = normalize(vN);
  // edges are matte: wide, soft response, lit relative to a face turned 45 degrees to the light
  // key light plus the bounce off the desk (lower right), so an edge turned from the key still reads as paper
  float lam = 0.56 + 0.56*max(dot(n, uL), 0.) + 0.35*max(dot(n, normalize(vec3(0.60, -0.30, 0.74))), 0.);
  vec3 col = paper*min(lam, 1.15);
  col *= 1. + uGrain*(hash(gl_FragCoord.xy*1.7) - .5)*0.07;
  gl_FragColor = vec4(col, 1.);
  #include <colorspace_fragment>
}`;

export const DESK_FRAG = /* glsl */ `
uniform vec4 uRect;   // xMin, xMax, yMin, yMax of the blocks resting on the desk
uniform float uLift;  // 0..1, how much of the book is in the air (softens the shadow)
uniform sampler2D uShadow; uniform vec2 uSize;
varying vec3 vP;
float box(vec2 p, vec4 r, float blur){
  vec2 c = vec2(r.x + r.y, r.z + r.w)*.5, hsz = vec2(r.y - r.x, r.w - r.z)*.5;
  vec2 d = abs(p - c) - hsz; float sd = length(max(d, 0.)) + min(max(d.x, d.y), 0.);
  return 1. - smoothstep(-blur, blur, sd);
}
void main(){
  vec2 p = vP.xy;
  float contact = box(p - vec2(0.006, -0.010), uRect, 0.018)*0.55;
  float soft = box(p - vec2(0.035, -0.070), uRect, 0.16 + 0.06*uLift)*0.50;
  // a leaf in the air also shades the desk it passes over
  vec2 suv = vec2((p.x - 0.02 + uSize.x)/(2.*uSize.x), p.y/uSize.y + .5 + 0.03);
  float inY = smoothstep(-0.02, 0.03, suv.y)*smoothstep(1.02, 0.97, suv.y)*step(0., suv.x)*step(suv.x, 1.);
  float air = texture2D(uShadow, suv).r*inY*0.6;
  gl_FragColor = vec4(0., 0., 0., max(max(contact, soft), air));
}`;
