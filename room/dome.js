// The pavilion on the table: a dome of flat facets. Each facet is a panel with a cut pattern, a noise pushes the whole form, and everything (panels, frame, shadows, drawings)
// is worked out again from the same numbers. Lengths are metres in the room; the model is 1:25.
import * as THREE from 'three';
import { shader } from './look.js?v=10';

export const PATTERNS = [['mix', 'Mix'], ['petals', 'Petals'], ['dots', 'Dots'], ['slats', 'Slats'], ['stars', 'Stars'], ['twist', 'Twist'], ['cells', 'Cells']];
export const FINISHES = [['white', 'White'], ['oak', 'Oak'], ['copper', 'Copper'], ['dichroic', 'Dichroic']];
export const START = { pattern: 6, finish: 1, open: 55, noise: 34, grain: 38, height: 88, facets: 2, seed: 4.2 }, FACETS = [0, 2, 4, 6, 8];
export const AT = [7.92, 3.5, .9065], BOARD = [7.286, 3.055, 8.526, 3.945], R0 = .335, SCALE = 25;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), C3 = [0, 1, 2].map(i => [Math.cos(Math.PI / 2 + i * 2 * Math.PI / 3), Math.sin(Math.PI / 2 + i * 2 * Math.PI / 3)]);   // the facet all patterns are drawn in: corners at distance 1

// ------------------------------------------------------------ the form
const hash = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647 ^ 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
function smooth(x, y, z) { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = t => t * t * t * (t * (t * 6 - 15) + 10), u = f(x - i), v = f(y - j), w = f(z - k), m = (a, b, t) => a + (b - a) * t, h = (a, b, c) => hash(i + a, j + b, k + c); return m(m(m(h(0, 0, 0), h(1, 0, 0), u), m(h(0, 1, 0), h(1, 1, 0), u), v), m(m(h(0, 0, 1), h(1, 0, 1), u), m(h(0, 1, 1), h(1, 1, 1), u), v), w) * 2 - 1; }
export const BODY = [[0, 0], [.075, 0], [.078, .03], [.062, .10], [.085, .30], [.100, .48], [.092, .60], [.125, .74], [.128, .80], [.095, .835], [.036, .855], [.034, .875], [.055, .895], [.064, .93], [.058, .97], [.034, .995], [0, 1.003]].map(([x, y]) => new THREE.Vector2(x, y));
const nets = new Map();
function net(f) {      // half of a sphere made of 20 x f x f triangles, cut exactly at the equator (f is even)
  if (nets.has(f)) return nets.get(f); const h = 1 / Math.sqrt(5), r = 2 / Math.sqrt(5), top = V3(0, 1, 0), low = V3(0, -1, 0), a = [0, 1, 2, 3, 4].map(i => V3(r * Math.cos(i * Math.PI * .4), h, r * Math.sin(i * Math.PI * .4))), b = [0, 1, 2, 3, 4].map(i => V3(r * Math.cos((i + .5) * Math.PI * .4), -h, r * Math.sin((i + .5) * Math.PI * .4))), F = [];
  for (let i = 0; i < 5; i++) { const j = (i + 1) % 5; F.push([top, a[j], a[i]], [a[i], a[j], b[i]], [b[i], a[j], b[j]], [low, b[i], b[j]]); }
  const pts = [], key = new Map(), tris = [], id = p => { const q = p.clone().normalize(); if (Math.abs(q.y) < 1e-6) q.y = 0; const k = [q.x, q.y, q.z].map(v => Math.round(v * 1e5)).join(); if (!key.has(k)) { key.set(k, pts.length); pts.push(q); } return key.get(k); };
  for (const [A, B, C] of F) { const at = (i, j) => A.clone().multiplyScalar(f - i - j).addScaledVector(B, i).addScaledVector(C, j); for (let i = 0; i < f; i++) for (let j = 0; j < f - i; j++) { const add = (...q) => { if (q.every(p => p.y > -1e-6)) tris.push(q.map(id)); }; add(at(i, j), at(i + 1, j), at(i, j + 1)); if (i + j < f - 1) add(at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)); } }
  const o = { pts, tris }; nets.set(f, o); return o; }
const DOOR = -Math.PI / 2 - .12;      // the way in looks at the person in front of the table
export function shape(p) {      // numbers in, corners and facets out
  const { pts, tris } = net(FACETS[p.facets]), s = 1 + p.grain / 100 * 3.4, k = p.noise / 100 * .46, H = p.height / 100, e = p.seed;
  const P = pts.map(q => { const n = smooth(q.x * s + e, q.y * s + 7.3, q.z * s - e) * .72 + smooth(q.x * s * 2.1 - e, q.y * s * 2.1, q.z * s * 2.1 + 3.1) * .28, r = R0 * Math.min(1.27, 1 + k * n * 1.35 * (.55 + .45 * q.y)); return V3(q.x * r, q.y * r * H, q.z * r); });
  const f = FACETS[p.facets], list = []; tris.forEach((t, i) => { const q = t.map(j => pts[j]), c = q[0].clone().add(q[1]).add(q[2]).divideScalar(3).normalize(), a = Math.atan2(-c.z, c.x), d = Math.abs(Math.atan2(Math.sin(a - DOOR), Math.cos(a - DOOR))); if ((d / (f === 2 ? .5 : .40)) ** 2 + (c.y / (f === 2 ? .3 : .44)) ** 2 < 1) return; const g = p.pattern || 1 + Math.floor(hash(i, 11, 5) * 6), o = Math.min(1, Math.max(0, p.open / 100 * (1 + .55 * smooth(c.x * 2.2 + e, c.y * 2.2, c.z * 2.2)))); list.push({ t, i, c, kind: g, open: o, rnd: hash(i, 3, 9), spin: Math.floor(hash(i, 7, 1) * 3) }); });
  const edges = new Map(); for (const { t } of list) for (let j = 0; j < 3; j++) { const a = t[j], b = t[(j + 1) % 3], q = Math.min(a, b) + '.' + Math.max(a, b); edges.set(q, [a, b]); }
  return { P, list, edges: [...edges.values()], used: [...new Set(list.flatMap(o => o.t))], dirs: pts }; }

// ------------------------------------------------------------ light on the table: measured round the old model, plus the sun through the roof window with the shadow of its bars
const SITES = [[.02, .62], [-.27, .16], [.25, .20], [0, -.02], [-.50, -.28], [-.18, -.27], [.17, -.30], [.52, -.26], [.03, .33], [-.02, -.44]];
const DOWN = V3(-.3, -1, -.06).normalize();      // way of the sun, in the axes of the scene
const LIGHT = `uniform sampler2D dayT, eveT, sunMap; uniform mat4 toSun; uniform vec3 mid; uniform float reach, airy;
const vec3 SUN = vec3( ${(-DOWN.x).toFixed(5)}, ${(-DOWN.y).toFixed(5)}, ${(-DOWN.z).toFixed(5)} );
vec3 round_( vec3 n, float h ) { vec2 q = vec2( atan( -n.z, n.x ) / 6.2831853 + 0.5 / 48.0, clamp( ( h - 0.92 ) / 0.66, 0.0, 1.0 ) * 13.0 / 14.0 + 0.5 / 14.0 ); return mix( texture2D( dayT, q ).rgb, texture2D( eveT, q ).rgb, night ); }
float bars( vec3 p ) { float h = p.y - 0.885; vec2 q = vec2( p.x - 0.3 * h, -p.z + 0.06 * h ); float y = abs( fract( ( q.y - 3.757 ) / 0.2 + 0.5 ) - 0.5 ) * 0.2, x = min( abs( q.x - 6.10 ), abs( q.x - 7.222 ) ); return smoothstep( 0.014, 0.027, y ) * smoothstep( 0.014, 0.027, x ) * ( 1.0 - smoothstep( 8.29, 8.312, q.x ) ); }
vec3 through( vec3 p ) { vec3 s = ( toSun * vec4( p, 1.0 ) ).xyz * 0.5 + 0.5; if ( s.x < 0.0 || s.x > 1.0 || s.y < 0.0 || s.y > 1.0 ) return vec3( 1.0 ); vec3 c = vec3( 0.0 ); float a = 6.2831853 * fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) );
  for ( int i = 0; i < 6; i ++ ) { float r = sqrt( ( float( i ) + 0.5 ) / 6.0 ) * 1.7 / 1024.0, b = a + float( i ) * 2.399963; vec4 t = texture2D( sunMap, s.xy + r * vec2( cos( b ), sin( b ) ) ); c += t.a < s.z - 0.0022 ? t.rgb : vec3( 1.0 ); } return c / 6.0; }
vec3 lamp( vec3 p, vec3 n ) { vec3 d = mid + vec3( 0.0, 0.11, 0.0 ) - p; float q = dot( d, d ); return night * vec3( 1.0, 0.58, 0.28 ) * 0.17 * max( dot( n, d ) / sqrt( q ), 0.0 ) / ( q + 0.012 ); }
vec3 irr( vec3 p, vec3 n, float ao ) { vec3 side = round_( normalize( vec3( n.x, 0.0, n.z ) + vec3( 1e-4, 0.0, 0.0 ) ), p.y ) * mix( 0.8, 1.0, night ), up = mix( vec3( 1.69, 1.90, 2.45 ), vec3( 0.135, 0.112, 0.105 ), night ), down = mix( vec3( 1.25, 0.98, 0.70 ), vec3( 0.080, 0.058, 0.042 ), night );
  vec3 a = mix( side, n.y > 0.0 ? up : down, n.y * n.y ) * ao, s = mix( vec3( 5.93, 5.82, 5.44 ) * bars( p ), vec3( 0.232, 0.173, 0.147 ), night ) * max( dot( n, SUN ), 0.0 ); if ( s.r > 0.001 ) s *= through( p + n * 0.0016 ); return a + s; }`;
const PATTERN = `
uniform int only;
const vec2 K0 = vec2( 0.0, 1.0 ), K1 = vec2( -0.8660254, -0.5 ), K2 = vec2( 0.8660254, -0.5 );
float seg( vec2 p, vec2 b ) { float h = clamp( dot( p, b ) / dot( b, b ), 0.0, 1.0 ); return length( p - b * h ); }
vec2 rot( vec2 p, float a ) { float s = sin( a ), c = cos( a ); return vec2( c * p.x - s * p.y, s * p.x + c * p.y ); }
float petal( vec2 p, vec2 d, float o ) { vec2 q = vec2( dot( p, d ), abs( dot( p, vec2( -d.y, d.x ) ) ) ) - vec2( 0.40, 0.0 ); float L = 0.31, w = mix( 0.03, 0.17, o ), r = ( L * L + w * w ) / ( 2.0 * w ); return length( q + vec2( 0.0, r - w ) ) - r; }
const vec2 SITE[ 10 ] = vec2[ 10 ]( ${SITES.map(s => `vec2( ${s[0].toFixed(3)}, ${s[1].toFixed(3)} )`).join(', ')} );
float pat( vec2 p, vec4 f ) {      // more than 0 = panel, less than 0 = hole. f = kind, how open, spin, chance
  int k = int( f.x + 0.5 ); float o = f.y, s = -1.0; p = rot( p, f.z * 2.0943951 );
  if ( k == 1 ) s = min( petal( p, K0, o ), min( petal( p, K1, o ), petal( p, K2, o ) ) );
  else if ( k == 2 ) { const vec2 g = vec2( 0.19, 0.3290897 ); vec2 a = mod( p + g * 0.5, g ) - g * 0.5, b = mod( p, g ) - g * 0.5; vec2 c = dot( a, a ) < dot( b, b ) ? a : b; float r = length( p - c ); s = length( c ) - mix( 0.012, 0.088, o ) * mix( 1.12, 0.55, smoothstep( 0.1, 0.7, r ) ); }
  else if ( k == 3 ) { float y = abs( fract( p.y / 0.155 + 0.5 ) - 0.5 ) * 0.155; s = y - mix( 0.010, 0.060, o ); }
  else if ( k == 4 ) { vec2 q = abs( p ); float d1 = max( q.x * 0.8660254 + p.y * 0.5, -p.y ), d2 = max( q.x * 0.8660254 - p.y * 0.5, p.y ), r = mix( 0.07, 0.235, o ), st = min( d1, d2 ) - r; float ring = 9.0; for ( int i = 0; i < 3; i ++ ) { vec2 c = ( i == 0 ? K0 : i == 1 ? K1 : K2 ) * 0.62; ring = min( ring, length( p - c ) - r * 0.36 ); vec2 e = -( i == 0 ? K0 : i == 1 ? K1 : K2 ) * 0.40; } s = min( st, ring ); }
  else if ( k == 5 ) { float r = length( p ); vec2 q = rot( p, -1.7 * r ); float a = atan( q.x, q.y ), t = 6.2831853 / 6.0; a = ( fract( a / t + 0.5 ) - 0.5 ) * t; float w = r * sin( abs( a ) ), g = r * 0.5 * mix( 0.12, 0.80, o ); s = max( w - g * 0.9, 0.10 - r ); s = max( s, r - 0.80 ); }
  else { float a = 9.0, b = 9.0; for ( int i = 0; i < 10; i ++ ) { float d = length( p - SITE[ i ] ); if ( d < a ) { b = a; a = d; } else if ( d < b ) b = d; } s = mix( 0.105, 0.018, o ) - ( b - a ) * 0.62; }
  return s; }
float panel( vec2 p, vec4 f, float rim ) { float e = min( 0.5 - dot( p, -K0 ), min( 0.5 - dot( p, -K1 ), 0.5 - dot( p, -K2 ) ) ); return max( pat( p, f ), rim - e ); }`;
const PV = `attribute vec2 can; attribute vec3 gx, gy, face; attribute vec4 fac; attribute vec2 more; varying vec3 vP, vN; varying vec2 vC; flat varying vec3 vX, vY; flat varying vec4 vF; flat varying vec2 vM;
  void main() { vec4 p = modelMatrix * vec4( position, 1.0 ); vP = p.xyz; vN = face; vC = can; vX = gx; vY = gy; vF = fac; vM = more; gl_Position = projectionMatrix * viewMatrix * p; }`;
const PH = 'varying vec2 vC; flat varying vec3 vX, vY; flat varying vec4 vF; flat varying vec2 vM;\n';
const IRI = `vec3 film( float t ) { return clamp( 0.5 + 0.5 * cos( 6.2831853 * ( t + vec3( 0.0, 0.36, 0.66 ) ) ), 0.0, 1.0 ); }`;

export function dome(renderer, table, oak) {      // table = [day, evening], each 48 x 14 values round the model
  const tex = table.map(a => { const h = new Uint16Array(48 * 14 * 4); for (let i = 0; i < 48 * 14; i++) { for (let j = 0; j < 3; j++) h[i * 4 + j] = THREE.DataUtils.toHalfFloat(a[i * 3 + j]); h[i * 4 + 3] = THREE.DataUtils.toHalfFloat(1); } const t = new THREE.DataTexture(h, 48, 14, THREE.RGBAFormat, THREE.HalfFloatType); t.wrapS = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; });
  const sunRT = new THREE.WebGLRenderTarget(1024, 1024, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), mid = V3(AT[0], AT[2], -AT[1]), sunCam = new THREE.OrthographicCamera(-.66, .66, .5, -.5, .1, 1.4); sunCam.position.copy(mid).addScaledVector(DOWN, -.9); sunCam.up.set(0, 0, -1); sunCam.lookAt(mid); sunCam.updateMatrixWorld();
  const U = { dayT: { value: tex[0] }, eveT: { value: tex[1] }, sunMap: { value: sunRT.texture }, toSun: { value: new THREE.Matrix4().multiplyMatrices(sunCam.projectionMatrix, sunCam.matrixWorldInverse) }, mid: { value: mid }, reach: { value: R0 }, airy: { value: .4 } };
  const S = { finish: { value: 0 }, only: { value: 0 }, thick: { value: .0042 }, wood: { value: oak[0] }, woodD: { value: oak[1] }, woodMean: { value: V3(...oak[2]) } };
  const group = new THREE.Group(), stand = new THREE.Group(); group.position.copy(mid); group.add(stand);

  // the panels. A look into the thickness of the sheet gives every hole its edge
  const CUT = `uniform float thick; uniform int finish; uniform sampler2D wood, woodD; uniform vec3 woodMean; ${LIGHT} ${PATTERN} ${IRI}
    void main() { vec3 v = normalize( cameraPosition - vP ), n = normalize( vN ); bool in_ = dot( n, v ) < 0.0; if ( in_ ) n = -n; float rim = 0.055, w = max( length( vec2( dFdx( vC.x ), dFdy( vC.x ) ) ), length( vec2( dFdx( vC.y ), dFdy( vC.y ) ) ) ) + 1e-5, sd = panel( vC, vF, rim ), cover = clamp( sd / w + 0.5, 0.0, 1.0 ), deep = 0.0;
      if ( cover < 0.99 ) { vec3 d = -v; vec3 l = ( d - n * dot( d, n ) ) / max( -dot( d, n ), 0.12 ) * thick; vec2 m = vec2( dot( vX, l ), dot( vY, l ) ); for ( int i = 1; i <= 5; i ++ ) { float h = float( i ) / 5.0; if ( panel( vC + m * h, vF, rim ) > 0.0 ) { deep = h; break; } } if ( deep > 0.0 ) cover = max( cover, 1.0 ); }
      if ( cover < 0.03 ) discard; vec3 nn = n; bool edge = deep > 0.0 && sd < 0.0; if ( edge ) { vec2 g = vec2( panel( vC + vec2( 0.01, 0.0 ), vF, rim ) - sd, panel( vC + vec2( 0.0, 0.01 ), vF, rim ) - sd ); nn = normalize( n * 0.35 - normalize( vX ) * g.x * 60.0 - normalize( vY ) * g.y * 60.0 ); if ( dot( nn, v ) < 0.0 ) nn = normalize( nn - v * dot( nn, v ) * 1.4 ); }
      float ao = in_ ? 0.34 + 0.4 * airy : 1.0; ao *= mix( 0.62, 1.0, smoothstep( 0.0, 0.10, vP.y - mid.y ) ); if ( edge ) ao *= mix( 0.72, 0.4, deep ); vec3 L = irr( vP, nn, ao ) + ( in_ || edge ? lamp( vP, in_ ? n : -n ) * ( edge ? 0.6 : 1.0 ) : vec3( 0.0 ) ), c; float r = vM.x;
      #ifdef FILM
        float nv = clamp( dot( n, v ), 0.0, 1.0 ), t = r * 0.42 + vC.x * 0.10 + vC.y * 0.07 + 0.55 * nv + 0.1 * vP.y; vec3 f = film( t );
        #ifdef PASS
          vec3 k = mix( vec3( 1.0 ), mix( vec3( 1.0 ), film( t + 0.5 ), 0.95 ) * 0.94, sd > 0.0 ? 1.0 : 0.55 ); gl_FragColor = vec4( mix( vec3( 1.0 ), k, cover ), 1.0 );
        #else
          c = shine( n, v, 0.07, mix( vec3( 0.10 ), f * f, 0.85 ) * mix( 1.0, 0.45, nv ), L ) * 1.1 + f * L * 0.055 + film( t + 0.5 ) * lamp( vP, n ) * 0.0 + film( t + 0.5 ) * lamp( vP, -n ) * ( in_ ? 0.0 : 0.15 ) + ( edge ? vec3( 0.5 ) * L * 0.3 : vec3( 0.0 ) ); vec4 q = keep( c, 1.0 ); gl_FragColor = vec4( q.rgb * cover, 0.0 );
        #endif
      #else
        if ( finish == 1 ) { float a = floor( r * 6.0 ) * 1.0472 + r * 0.2; vec2 q = rot( vC * vM.y * 2.0 * 1.6, a ) / 1.83 + vec2( r * 7.3, fract( r * 91.7 ) ); vec3 tx = texture2D( wood, q ).rgb; c = tx * woodMean * mix( 0.84, 1.14, fract( r * 57.3 ) ); if ( edge ) c *= vec3( 0.72, 0.62, 0.52 ); c = c * L + shine( n, v, 0.55, vec3( 0.04 ), L ); }
        else if ( finish == 2 ) { vec3 f0 = mix( vec3( 0.92, 0.47, 0.29 ), vec3( 0.80, 0.36, 0.20 ), r ); float ro = mix( 0.26, 0.42, fract( r * 33.1 ) ); c = f0 * L * ( edge ? 0.4 : 0.13 ) + ( edge ? vec3( 0.0 ) : shine( normalize( n + 0.03 * vec3( sin( r * 90.0 ), 0.0, cos( r * 70.0 ) ) ), v, ro, f0, L ) * 0.95 ); }
        else { c = vec3( 0.74, 0.725, 0.69 ) * mix( 0.965, 1.02, r ) * L + shine( n, v, 0.62, vec3( 0.035 ), L ); }
        gl_FragColor = keep( c, cover );
      #endif
    }`;
  const panelMat = (defines, o) => shader({ side: THREE.DoubleSide, uniforms: { ...U, ...S }, defines, vertexShader: PV, fragmentShader: PH + CUT, ...o });
  const solid = panelMat({}, { alphaToCoverage: true }), filmMul = side => panelMat({ FILM: 1, PASS: 1 }, { side, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }), filmAdd = side => panelMat({ FILM: 1 }, { side, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
  const depthOf = (vertexShader, frag, extra = {}) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, blending: THREE.NoBlending, toneMapped: false, uniforms: { ...S, ...extra }, vertexShader, fragmentShader: frag });
  const PD = depthOf(PV, `precision highp float; varying vec3 vP, vN; ${PH} uniform int finish; ${PATTERN} ${IRI} void main() { if ( panel( vC, vF, 0.055 ) < 0.0 ) discard; float t = vM.x * 0.42 + vC.x * 0.10 + vC.y * 0.07 + 0.55 * abs( dot( normalize( vN ), vec3( ${DOWN.toArray().map(v => v.toFixed(5)).join(', ')} ) ) ) + 0.1 * vP.y; gl_FragColor = vec4( finish == 3 ? pow( film( t + 0.5 ), vec3( 1.5 ) ) * 0.95 : vec3( 0.0 ), gl_FragCoord.z ); }`);
  const PARTV = `varying vec3 vP, vN; varying float vR; void main() { vec4 q = vec4( position, 1.0 ); vec3 n = normal; vR = 0.0;
      #ifdef USE_INSTANCING
        q = instanceMatrix * q; n = mat3( instanceMatrix ) * ( n / vec3( dot( instanceMatrix[ 0 ], instanceMatrix[ 0 ] ), dot( instanceMatrix[ 1 ], instanceMatrix[ 1 ] ), dot( instanceMatrix[ 2 ], instanceMatrix[ 2 ] ) ) ); vR = fract( sin( dot( instanceMatrix[ 3 ].xyz, vec3( 127.1, 311.7, 74.7 ) ) ) * 437.5 );
      #endif
      q = modelMatrix * q; vP = q.xyz; vN = normalize( mat3( modelMatrix ) * n ); gl_Position = projectionMatrix * viewMatrix * q; }`, OD = depthOf(PARTV, 'void main() { gl_FragColor = vec4( vec3( 0.0 ), gl_FragCoord.z ); }');
  // one solid part. o = color, rough, metal, skin (a scanned surface), foam, ground (the plate below the dome)
  const part = o => shader({ side: o.side ?? THREE.FrontSide, defines: { ...(o.skin ? { SKIN: 1 } : {}), ...(o.foam ? { FOAM: 1 } : {}), ...(o.ground ? { GROUND: 1 } : {}), ...(o.metal ? { METAL: 1 } : {}), ...(o.cloth ? { CLOTH: 1 } : {}) }, uniforms: { ...U, only: S.only, color: { value: V3(...(o.color ?? [.8, .78, .74])) }, rough: { value: o.rough ?? .6 }, ...(o.skin ?? {}) }, vertexShader: PARTV,
    fragmentShader: `uniform vec3 color; uniform float rough; varying float vR; ${LIGHT}
    #ifdef SKIN
      uniform sampler2D map, detail; uniform vec2 size; uniform vec3 tint; uniform vec4 mean, how;
    #endif
    void main() { vec3 v = normalize( cameraPosition - vP ), n = normalize( vN ); if ( dot( n, v ) < 0.0 ) n = -n; vec3 col = color; float ro = rough, ao = 1.0;
      #ifdef SKIN
        vec2 q = ( abs( n.y ) > 0.5 ? vP.xz : abs( n.x ) > 0.5 ? vP.zy : vP.xy ) / size; vec3 d = texture2D( detail, q ).rgb; col = texture2D( map, q ).rgb * mean.rgb; ro = clamp( d.b * how.y, 0.05, 1.0 ); vec2 w = ( d.xy * 2.0 - 1.0 ) * how.x * 0.6; if ( n.y > 0.5 ) n = normalize( n + vec3( w.x, 0.0, w.y ) );
      #endif
      #ifdef FOAM
        n = normalize( n + 0.9 * ( fract( sin( vec3( dot( floor( vP * 900.0 ), vec3( 12.99, 78.23, 37.7 ) ), dot( floor( vP * 900.0 ), vec3( 39.3, 11.1, 83.1 ) ), dot( floor( vP * 900.0 ), vec3( 73.1, 52.2, 9.1 ) ) ) ) * 4375.5 ) - 0.5 ) ); col *= mix( 0.72, 1.25, vR ); ao = 0.8;
      #endif
      float s = length( vP.xz - mid.xz );
      #ifdef GROUND
        ao = 1.0 - ( 1.0 - airy ) * 0.72 * ( 1.0 - smoothstep( reach * 0.55, reach * 1.18, s ) );
      #else
        if ( s < reach * 0.93 && vP.y < mid.y + 0.06 ) ao *= mix( 0.5, 1.0, airy );
      #endif
      vec3 L = irr( vP, n, ao ) + lamp( vP, n ) * mix( 1.0, 0.16 + 0.5 * airy, smoothstep( reach * 0.86, reach * 1.02, s ) ); float nv = max( dot( n, v ), 0.0 );
      #ifdef METAL
        vec3 c = col * L * 0.14 + shine( n, v, ro, col, L );
      #elif defined( CLOTH )
        vec3 c = col * L * ( 1.0 + 0.45 * pow( 1.0 - nv, 3.0 ) );
      #else
        vec3 c = col * L + shine( n, v, ro, vec3( 0.04 ), L );
      #endif
      gl_FragColor = keep( c, 1.0 ); }` });
  const hold = (m, d = OD) => { m.userData.depth = d; m.frustumCulled = false; group.add(m); return m; };

  // the plate, the ground, trees and people
  const [bx0, by0, bx1, by1] = BOARD, bw = bx1 - bx0, bd = by1 - by0, rounded = (w, h, r) => { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2); s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5); return s; };
  const slab = (s, t, b = .0012) => { const g = new THREE.ExtrudeGeometry(s, { depth: t - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: 2, curveSegments: 20 }); g.translate(0, 0, b); g.rotateX(-Math.PI / 2); return g; };
  const board = hold(new THREE.Mesh(slab(rounded(bw, bd, .075), .0195), part({ skin: oak[3], ground: true }))); board.position.set((bx0 + bx1) / 2 - AT[0], .885 - AT[2] + .0002, AT[1] - (by0 + by1) / 2);
  const ring = (n, f) => Array.from({ length: n }, (_, i) => { const a = i * 2 * Math.PI / n, r = f(a); return new THREE.Vector2(r * Math.cos(a) * 1.18 - .01, r * Math.sin(a)); }), ground = hold(new THREE.Mesh(slab(new THREE.Shape(ring(120, a => .405 + .012 * Math.sin(2 * a + .6) + .008 * Math.sin(3 * a + 2))), .0022, .0006), part({ color: [.50, .49, .465], rough: .85, ground: true }))); ground.position.y = .9045 - AT[2] - .0002;
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), A = V3(0, 0, 0), B = V3(1, 1, 1), Y = V3(0, 1, 0), rnd = (i, j = 0) => hash(i, j, 77);
  const trees = [[-.545, -.345, 1.05], [-.50, .29, .82], [-.575, -.02, .7], [.505, -.335, .95], [.555, -.22, .66], [.53, .34, 1.1], [.43, .385, .72]], blobs = [], trunks = []; trees.forEach(([x, y, s], t) => { const h = .062 * s; trunks.push([x, y, h * 1.25, s]); for (let i = 0; i < 120; i++) { const a = rnd(i, t) * 6.283, u = rnd(i, t + 20) * 2 - 1, r = Math.cbrt(.02 + .98 * rnd(i, t + 40)) * .036 * s * (.82 + .3 * rnd(Math.floor(a * 1.4) + 3 * Math.floor(u * 2 + 2), t + 80)), c = Math.sqrt(1 - u * u); blobs.push([x + r * c * Math.cos(a), h + .028 * s + r * u * .92, -y + r * c * Math.sin(a), (.0050 + .0046 * rnd(i, t + 60)) * s]); } });
  const foam = hold(new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), part({ color: [.23, .29, .145], rough: .95, foam: true }), blobs.length)); blobs.forEach(([x, y, z, r], i) => foam.setMatrixAt(i, M.compose(A.set(x, y - .002, z), Q.identity(), B.set(r, r, r))));
  const trunk = hold(new THREE.InstancedMesh(new THREE.CylinderGeometry(.5, .7, 1, 7), part({ color: [.17, .11, .07], rough: .9 }), trunks.length)); trunks.forEach(([x, y, h, s], i) => trunk.setMatrixAt(i, M.compose(A.set(x, h / 2 - .002, -y), Q.identity(), B.set(.0036 * s, h, .0036 * s))));
  const outline = BODY, folk = [[.02, -.40, .3], [.055, -.385, 2], [-.17, -.375, 1], [-.03, -.13, .5], [.10, .05, 2.2], [.42, -.10, 1.2], [.395, -.13, 0], [-.41, .15, 2.4]];
  const people = hold(new THREE.InstancedMesh(new THREE.LatheGeometry(outline, 14), part({ color: [.62, .60, .56], rough: .5, side: THREE.DoubleSide }), folk.length)); folk.forEach(([x, y, a], i) => { const h = .067 + .006 * rnd(i, 5); people.setMatrixAt(i, M.compose(A.set(x, -.0002, -y), Q.setFromAxisAngle(Y, a), B.set(h, h, h * .62))); });
  const bench = new THREE.CylinderGeometry(1, 1, 1, 40), seat = hold(new THREE.Mesh(bench, part({ color: [.80, .78, .73], rough: .6 }))); seat.scale.set(.036, .0165, .036); seat.position.set(.03, .008, -.03);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(.0075, 16, 12), shader({ vertexShader: PARTV, fragmentShader: 'varying float vR; void main() { gl_FragColor = keep( mix( vec3( 0.7 ), vec3( 5.0, 3.3, 1.8 ), night ), 1.0 ); }' })); bulb.userData.depth = null; group.add(bulb); const cord = new THREE.Mesh(new THREE.CylinderGeometry(.0006, .0006, 1, 5), part({ color: [.02, .02, .02] })); cord.userData.depth = null; group.add(cord);

  // panels and frame
  const pg = new THREE.BufferGeometry(), panels = hold(new THREE.Mesh(pg, solid), PD), film = [[filmMul, THREE.BackSide, 8.1], [filmAdd, THREE.BackSide, 8.2], [filmMul, THREE.FrontSide, 8.3], [filmAdd, THREE.FrontSide, 8.4]].map(([m, side, o]) => { const q = new THREE.Mesh(pg, m(side)); q.renderOrder = o; q.frustumCulled = false; q.visible = false; q.userData.depth = null; group.add(q); return q; });
  const frames = { white: part({ color: [.70, .685, .65], rough: .5 }), oak: part({ color: [.06, .055, .05], rough: .4 }), copper: part({ color: [.055, .045, .04], rough: .35 }), dichroic: part({ color: [.72, .72, .73], rough: .22, metal: true }) }, MAX = 1100;
  const rods = hold(new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 8, 1, true), frames.white, MAX)), knots = hold(new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), frames.white, 420));
  let form; const X = V3(0, 0, 0);
  function set(p) {
    form = shape(p); const { P, list, edges, used } = form, n = list.length, pos = new Float32Array(n * 9), face = new Float32Array(n * 9), can = new Float32Array(n * 6), gx = new Float32Array(n * 9), gy = new Float32Array(n * 9), fac = new Float32Array(n * 12), more = new Float32Array(n * 6), N = V3(0, 0, 0), e1 = V3(0, 0, 0), e2 = V3(0, 0, 0), a = V3(0, 0, 0), b = V3(0, 0, 0);
    list.forEach((o, i) => { const q = o.t.map(j => P[j]); e1.subVectors(q[1], q[0]); e2.subVectors(q[2], q[0]); N.crossVectors(e1, e2); const area2 = N.length(); N.normalize(); if (N.dot(o.c) < 0) N.negate();
      // how the drawing plane of the pattern runs over this facet
      const g11 = e1.dot(e1), g12 = e1.dot(e2), g22 = e2.dot(e2), D = g11 * g22 - g12 * g12, u = a.copy(e1).multiplyScalar(g22 / D).addScaledVector(e2, -g12 / D), w = b.copy(e2).multiplyScalar(g11 / D).addScaledVector(e1, -g12 / D), dx = [0, 1].map(k => u.clone().multiplyScalar(C3[1][k] - C3[0][k]).addScaledVector(w, C3[2][k] - C3[0][k])), r = area2 / (e1.length() + e2.length() + q[1].distanceTo(q[2]));
      for (let j = 0; j < 3; j++) { q[j].toArray(pos, (i * 3 + j) * 3); N.toArray(face, (i * 3 + j) * 3); can.set(C3[j], (i * 3 + j) * 2); dx[0].toArray(gx, (i * 3 + j) * 3); dx[1].toArray(gy, (i * 3 + j) * 3); fac.set([o.kind, o.open, o.spin, o.rnd], (i * 3 + j) * 4); more.set([o.rnd, r], (i * 3 + j) * 2); } });
    for (const [k, v, s] of [['position', pos, 3], ['face', face, 3], ['can', can, 2], ['gx', gx, 3], ['gy', gy, 3], ['fac', fac, 4], ['more', more, 2]]) pg.setAttribute(k, new THREE.BufferAttribute(v, s));
    const t = { 2: .0046, 4: .0034, 6: .0026, 8: .0021 }[FACETS[p.facets]]; S.thick.value = t * 1.15; let c = 0; for (const [i, j] of edges) { const f = P[i], g = P[j], l = f.distanceTo(g), low = f.y < 1e-6 && g.y < 1e-6 ? 1.35 : 1; rods.setMatrixAt(c++, M.compose(A.addVectors(f, g).multiplyScalar(.5), Q.setFromUnitVectors(Y, X.subVectors(g, f).divideScalar(l)), B.set(t * low, l, t * low))); } rods.count = c; rods.instanceMatrix.needsUpdate = true;
    used.forEach((i, k) => knots.setMatrixAt(k, M.compose(P[i], Q.identity(), B.setScalar(t * 1.42)))); knots.count = used.length; knots.instanceMatrix.needsUpdate = true;
    const name = FINISHES[p.finish][0]; rods.material = knots.material = frames[name]; S.finish.value = p.finish; panels.visible = name !== 'dichroic'; film.forEach(q => q.visible = name === 'dichroic'); U.airy.value = Math.min(.92, .12 + p.open / 100 * .62 + (name === 'dichroic' ? .3 : 0)); U.reach.value = P.reduce((m, q) => Math.max(m, Math.hypot(q.x, q.z)), 0);
    const top = P.reduce((m, q) => Math.max(m, Math.hypot(q.x, q.z) < .03 ? q.y : 0), 0) || .28; bulb.position.set(0, .11, 0); cord.scale.y = Math.max(.01, top - .11); cord.position.y = .11 + (top - .11) / 2; shadow(); }
  function shadow() {      // what the sun sees of the model: how far, and the colour it lets through
    const was = [], vis = panels.visible; panels.visible = true; for (const o of group.children) { was.push([o, o.material, o.visible]); if (o.userData.depth) o.material = o.userData.depth; else o.visible = false; } const t = renderer.getRenderTarget(), col = new THREE.Color(), al = renderer.getClearAlpha(); renderer.getClearColor(col); renderer.setClearColor(0xffffff, 1); renderer.setRenderTarget(sunRT); renderer.clear(); group.updateMatrixWorld(true); renderer.render(group, sunCam); renderer.setRenderTarget(t); renderer.setClearColor(col, al); for (const [o, m, v] of was) { o.material = m; if (!o.userData.depth) o.visible = v; } panels.visible = vis; }
  // a soft dark line where something stands on the table
  const contact = (w, d, r, s, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w + 6 * s, d + 6 * s), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -1, uniforms: { b: { value: new THREE.Vector4(w / 2, d / 2, r, s) }, k: { value: k } }, vertexShader: 'varying vec2 p; void main() { p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }', fragmentShader: 'varying vec2 p; uniform vec4 b; uniform float k; void main() { vec2 q = abs( p ) - b.xy + b.z; float d = length( max( q, 0.0 ) ) + min( max( q.x, q.y ), 0.0 ) - b.z; float a = k * exp( - pow( max( d, 0.0 ) / b.w, 2.0 ) ); gl_FragColor = vec4( 0.0, 0.0, 0.0, a ); }' })); m.rotation.x = -Math.PI / 2; m.renderOrder = 7.9; return m; };
  return { group, set, part, contact, U, get form() { return form; }, light: LIGHT };
}

// ------------------------------------------------------------ the drawings on the wall, made from the same corners
function holes(kind, open, spin) {      // the cut pattern of one facet as closed lines, in the plane of the facet
  const out = [], turn = -spin * 2 * Math.PI / 3, rot = ([x, y]) => [x * Math.cos(turn) - y * Math.sin(turn), x * Math.sin(turn) + y * Math.cos(turn)], add = q => out.push(q.map(rot)), mix = (a, b) => a + (b - a) * open;
  if (kind === 1) for (const [x, y] of C3) { const L = .31, w = mix(.03, .17), r = (L * L + w * w) / (2 * w), q = []; for (const s of [1, -1]) for (let i = 0; i <= 8; i++) { const u = (i / 8 * 2 - 1) * L * s, v = (Math.sqrt(Math.max(0, r * r - u * u)) - (r - w)) * s; q.push([x * (.4 + u) - y * v, y * (.4 + u) + x * v]); } add(q); }
  else if (kind === 2) { const gx = .19, gy = .3290897; for (let i = -6; i <= 6; i++) for (let j = -4; j <= 4; j++) for (const h of [0, .5]) { const x = (i + h) * gx, y = (j + h) * gy, d = Math.hypot(x, y), t = Math.min(1, Math.max(0, (d - .1) / .6)), r = mix(.012, .088) * (1.12 - .57 * t * t * (3 - 2 * t)); if (Math.min(.5 + y, .5 - .866 * x - .5 * y, .5 + .866 * x - .5 * y) < .055 + r) continue; add(Array.from({ length: 8 }, (_, k) => [x + r * Math.cos(k * Math.PI / 4), y + r * Math.sin(k * Math.PI / 4)])); } }
  else if (kind === 3) { const w = mix(.010, .060); for (let j = -3; j <= 6; j++) { const y = j * .155, e = Y => (1 - Y) / 1.7320508 - .064, a = Math.max(-.445, y - w), b = Math.min(.86, y + w); if (b <= a || e(b) < 0) continue; add([[-e(a), a], [e(a), a], [e(b), b], [-e(b), b]]); } }
  else if (kind === 4) { const r = mix(.07, .235); add(Array.from({ length: 12 }, (_, k) => { const a = k * Math.PI / 6 + Math.PI / 2, q = k % 2 ? r * 1.1547 : r * 2; return [q * Math.cos(a), q * Math.sin(a)]; })); for (const [x, y] of C3) add(Array.from({ length: 8 }, (_, k) => [x * .62 + r * .36 * Math.cos(k * Math.PI / 4), y * .62 + r * .36 * Math.sin(k * Math.PI / 4)])); }
  else if (kind === 5) for (let k = 0; k < 6; k++) { const g = .45 * (.12 + .68 * open), q = [], at = (r, s) => { const a = k * Math.PI / 3 + Math.asin(Math.min(.49, g)) * s, x = r * Math.sin(a), y = r * Math.cos(a), t = 1.7 * r; return [x * Math.cos(t) - y * Math.sin(t), x * Math.sin(t) + y * Math.cos(t)]; }, far = k % 2 ? .43 : .74; for (let i = 0; i <= 6; i++) q.push(at(.1 + (far - .1) * i / 6, 1)); for (let i = 6; i >= 0; i--) q.push(at(.1 + (far - .1) * i / 6, -1)); add(q); }
  else for (const s of SITES) { let q = C3.map(c => [c[0] * .88, c[1] * .88]); for (const o of SITES) { if (o === s) continue; const nx = o[0] - s[0], ny = o[1] - s[1], l = Math.hypot(nx, ny), m = ((s[0] + o[0]) * nx + (s[1] + o[1]) * ny) / 2 / l - mix(.105, .018) * .8, z = []; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length], da = (a[0] * nx + a[1] * ny) / l - m, db = (b[0] * nx + b[1] * ny) / l - m; if (da <= 0) z.push(a); if (da * db < 0) { const t = da / (da - db); z.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } q = z; if (!q.length) break; } if (q.length > 2) add(q); }
  return out; }
const INK = '#141210', RED = '#9c1f06', PAPER = '#f5f0e5';
export function draw(canvas, form, p, sheet) {      // sheet = true: front view and plan, upright. false: front view alone, wide
  const x = canvas.getContext('2d'), W = canvas.width, H = canvas.height, u = W / 1280, { P, list } = form; x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = PAPER; x.fillRect(0, 0, W, H); x.lineJoin = x.lineCap = 'round';
  const path = q => { x.beginPath(); q.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); }, put = (cx, cy, k, view, fine) => {      // hidden lines: far facets first, each covers what is behind it
    const to = view === 'plan' ? v => [cx + v.x * k, cy + v.z * k] : v => [cx + v.x * k, cy - v.y * k], deep = view === 'plan' ? v => v.y : v => v.z, order = list.map(o => ({ o, d: o.t.reduce((s, j) => s + deep(P[j]), 0) / 3, q: o.t.map(j => to(P[j])) })).sort((a, b) => a.d - b.d);
    for (const { o, q } of order) { const a = P[o.t[0]], n = V3(0, 0, 0).subVectors(P[o.t[1]], a).cross(V3(0, 0, 0).subVectors(P[o.t[2]], a)); if (n.dot(o.c) < 0) n.negate(); n.normalize(); const front = view === 'plan' ? n.y > 0 : n.z > 0, m = view === 'plan' ? n.y : n.z; path(q); x.fillStyle = front ? PAPER : '#e4ddcf'; x.fill();
      const flat = ([a_, b_]) => { const w0 = (1 + 2 * b_) / 3, w1 = (1 - Math.sqrt(3) * a_ - b_) / 3, w2 = 1 - w0 - w1; return [q[0][0] * w0 + q[1][0] * w1 + q[2][0] * w2, q[0][1] * w0 + q[1][1] * w1 + q[2][1] * w2]; };
      if (front && m > .12) { x.save(); path(q); x.clip(); x.beginPath(); for (const h of holes(o.kind, o.open, o.spin)) { h.map(flat).forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); } x.fillStyle = view === 'plan' ? 'rgb(156 31 6 / .13)' : '#ddd5c5'; x.fill(); x.lineWidth = fine * .55; x.strokeStyle = view === 'plan' ? '#7a2414' : '#4a443d'; x.globalAlpha = .35 + .65 * m; x.stroke(); x.restore(); }
      path(q); x.lineWidth = fine * (front ? 1.5 : .6); x.strokeStyle = front ? (view === 'plan' ? RED : INK) : '#8d857a'; x.stroke(); } };
  const text = (s, a, b, size, w = 500, c = INK, al = 'left') => { x.font = `${w} ${size * u}px Outfit, sans-serif`; x.fillStyle = c; x.textAlign = al; x.fillText(s, a, b); }, dim = (x0, y0, x1, y1, s) => { x.strokeStyle = x.fillStyle = RED; x.lineWidth = 2.2 * u; const v = x0 === x1; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); for (const [a, b] of [[x0, y0], [x1, y1]]) { x.moveTo(a - 8 * u, b + 8 * u); x.lineTo(a + 8 * u, b - 8 * u); } x.stroke(); x.save(); x.translate((x0 + x1) / 2, (y0 + y1) / 2); if (v) x.rotate(-Math.PI / 2); text(s, 0, -10 * u, 23, 500, RED, 'center'); x.restore(); };
  const tree = (cx, y, s) => { x.lineWidth = 2 * u; x.strokeStyle = INK; x.fillStyle = PAPER; for (const d of [-2.4, 2.4]) { x.beginPath(); x.moveTo(cx + d * u, y); x.lineTo(cx + d * u, y - s * .9); x.stroke(); } x.beginPath(); for (let i = 0; i <= 26; i++) { const a = i / 26 * 6.283, r = s * (.62 + .07 * Math.sin(i * 2.9) + .05 * Math.sin(i * 5.3)); x[i ? 'lineTo' : 'moveTo'](cx + r * Math.cos(a), y - s * 1.35 + r * Math.sin(a) * .95); } x.closePath(); x.fill(); x.stroke(); }, man = (cx, y, s) => { x.fillStyle = INK; x.beginPath(); x.arc(cx, y - s * .92, s * .085, 0, 7); x.fill(); x.beginPath(); x.moveTo(cx - s * .07, y); x.lineTo(cx - s * .13, y - s * .5); x.quadraticCurveTo(cx - s * .15, y - s * .82, cx, y - s * .82); x.quadraticCurveTo(cx + s * .15, y - s * .82, cx + s * .13, y - s * .5); x.lineTo(cx + s * .07, y); x.closePath(); x.fill(); };
  const lo = Math.min(...P.map(v => v.x)), hi = Math.max(...P.map(v => v.x)), top = Math.max(...P.map(v => v.y)), wide = ((hi - lo) * SCALE).toFixed(1) + ' m', high = (top * SCALE).toFixed(1) + ' m', name = PATTERNS[p.pattern][1].toLowerCase();
  const side = (cx, base, k, fine) => { const m = 1.7 / SCALE * k; for (const [a, s] of [[-.515, .062], [-.455, .047], [.51, .058], [.45, .044]]) tree(cx + a * k, base, s * k); x.fillStyle = PAPER; x.strokeStyle = INK; x.lineWidth = 2 * u; put(cx, base, k, 'front', fine); for (const a of [-.075, -.045, .355]) man(cx + a * k, base, m); x.fillStyle = PAPER; x.strokeStyle = INK; x.lineWidth = 2 * u; x.beginPath(); x.rect(cx - .57 * k, base, 1.14 * k, .02 * k); x.fill(); x.stroke(); };
  if (sheet) { const k = 1000 * u * Math.min(1, .43 / Math.max(top, .01)), cx = 670 * u, base = 560 * u, kp = 800 * u, py = 960 * u, px = 395 * u; side(cx, base, k, 1.15 * u); dim(cx + lo * k, 96 * u, cx + hi * k, 96 * u, wide); dim(62 * u, base, 62 * u, base - top * k, high); put(px, py, kp, 'plan', 1.05 * u); text(`${list.length} facets from one sphere,`, 790 * u, 925 * u, 34); text(p.noise ? 'pushed out of shape by noise' : 'before the noise', 790 * u, 971 * u, 34); text(p.pattern ? `Cut pattern: ${name}` : 'Six cut patterns, mixed', 790 * u, 1017 * u, 34, 300); text('Facet dome, front view and plan', 60 * u, H - 62 * u, 50); }
  else { const k = 880 * u * Math.min(1, .335 / Math.max(top, .01)), cx = 660 * u, base = H - 122 * u; side(cx, base, k, 1.05 * u); dim(cx + lo * k, 40 * u, cx + hi * k, 40 * u, wide); dim(58 * u, base, 58 * u, base - top * k, high); text('Facet dome, front view', 60 * u, H - 34 * u, 34); x.fillStyle = INK; const l = 5 / SCALE * k; x.fillRect(W - 60 * u - l, H - 42 * u, l, 6 * u); text('5 m', W - 60 * u - l, H - 54 * u, 24); }
}
