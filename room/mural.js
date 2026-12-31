// The painted wall. Three noises work on each other, as in a TouchDesigner network: noise 1 draws the shapes, noise 2 bends them, noise 3 breaks up the colours.
// The painting is worked out on a flat picture first (only while something changes), then laid on the plaster with the wall's own baked light.
import * as THREE from 'three';
import { shader } from './look.js?v=11';

export const KINDS = [['clouds', 'Clouds'], ['veins', 'Veins'], ['cells', 'Cells'], ['waves', 'Waves'], ['melt', 'Melt']];
export const PALETTES = [
  { id: 'clay', name: 'Clay and sky', c: ['f1e6d2', 'e2b48c', 'c4765a', '6b8f9c', '2a4152'] },
  { id: 'dichroic', name: 'Dichroic', c: ['f7c95c', 'f0688c', '8a4fc4', '2f8fd8', '3cc9b4'] },
  { id: 'meadow', name: 'Meadow', c: ['f3eccb', 'd9b84a', '8fa35a', '3f6b52', '1f3438'] },
  { id: 'dusk', name: 'Dusk', c: ['fbe3c4', 'f2a27a', 'c95d6b', '6a4275', '252a55'] },
  { id: 'sea', name: 'Sea', c: ['f4f1e6', 'a9d3cf', '4a9fb0', '1f5f86', '142b4b'] },
  { id: 'ink', name: 'Ink', c: ['f3efe6', 'cfc6b8', '978d82', '4c4743', '1b1a1a'] } ];
// every number runs from 0 to 100, so that a slider is all it needs
export const START = { palette: 0, hue: 50, sat: 48, con: 56, kind1: 4, size1: 78, edge1: 92, kind2: 0, size2: 86, bend: 22, kind3: 4, size3: 80, mix3: 0, move: 0 }, FIRST = [5, 17];      // FIRST: the place in the noise that makes a good composition on this wall
const FLOW = ['hue', 'sat', 'con', 'size1', 'edge1', 'size2', 'bend', 'size3', 'mix3'];
export const WALL = { x: 10.795, y0: .0015, y1: 7.6358, z0: .0636, z1: 4.9396 };

const NOISE = `
vec3 m289( vec3 x ) { return x - floor( x / 289.0 ) * 289.0; } vec4 m289( vec4 x ) { return x - floor( x / 289.0 ) * 289.0; } vec4 perm( vec4 x ) { return m289( ( x * 34.0 + 10.0 ) * x ); }
float simplex( vec3 v ) { const vec2 C = vec2( 1.0 / 6.0, 1.0 / 3.0 ); vec3 i = floor( v + dot( v, C.yyy ) ), x0 = v - i + dot( i, C.xxx ), g = step( x0.yzx, x0.xyz ), l = 1.0 - g, i1 = min( g, l.zxy ), i2 = max( g, l.zxy ), x1 = x0 - i1 + C.xxx, x2 = x0 - i2 + C.yyy, x3 = x0 - 0.5; i = m289( i );
  vec4 p = perm( perm( perm( i.z + vec4( 0.0, i1.z, i2.z, 1.0 ) ) + i.y + vec4( 0.0, i1.y, i2.y, 1.0 ) ) + i.x + vec4( 0.0, i1.x, i2.x, 1.0 ) ), j = p - 49.0 * floor( p / 49.0 ), x_ = floor( j / 7.0 ), y_ = floor( j - 7.0 * x_ ), x = x_ * 2.0 / 7.0 - 13.0 / 14.0, y = y_ * 2.0 / 7.0 - 13.0 / 14.0, h = 1.0 - abs( x ) - abs( y );
  vec4 b0 = vec4( x.xy, y.xy ), b1 = vec4( x.zw, y.zw ), s0 = floor( b0 ) * 2.0 + 1.0, s1 = floor( b1 ) * 2.0 + 1.0, sh = - step( h, vec4( 0.0 ) ), a0 = b0.xzyw + s0.xzyw * sh.xxyy, a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3( a0.xy, h.x ), p1 = vec3( a0.zw, h.y ), p2 = vec3( a1.xy, h.z ), p3 = vec3( a1.zw, h.w ); vec4 n = 1.79284291400159 - 0.85373472095314 * vec4( dot( p0, p0 ), dot( p1, p1 ), dot( p2, p2 ), dot( p3, p3 ) ); p0 *= n.x; p1 *= n.y; p2 *= n.z; p3 *= n.w;
  vec4 m = max( 0.5 - vec4( dot( x0, x0 ), dot( x1, x1 ), dot( x2, x2 ), dot( x3, x3 ) ), 0.0 ); m *= m; return 105.0 * dot( m * m, vec4( dot( p0, x0 ), dot( p1, x1 ), dot( p2, x2 ), dot( p3, x3 ) ) ); }
float fbm( vec3 p ) { return simplex( p ) * 0.6 + simplex( p * 2.03 + 7.1 ) * 0.27 + simplex( p * 4.1 + 13.7 ) * 0.13; }
vec3 h33( vec3 p ) { p = fract( p * vec3( 0.1031, 0.1030, 0.0973 ) ); p += dot( p, p.yxz + 33.33 ); return fract( ( p.xxy + p.yxx ) * p.zyx ); }
float cells( vec3 p ) { vec2 g = floor( p.xy ), f = p.xy - g; float a = 8.0, b = 8.0; for ( int y = -1; y <= 1; y ++ ) for ( int x = -1; x <= 1; x ++ ) { vec2 o = vec2( float( x ), float( y ) ); vec3 r = h33( vec3( g + o + 50.0, 3.0 ) ); vec2 d = o + 0.5 + 0.38 * sin( p.z * 1.4 + 6.2831853 * r.xy ) - f; float q = dot( d, d ); if ( q < a ) { b = a; a = q; } else if ( q < b ) b = q; } a = sqrt( a ); b = sqrt( b ); return clamp( ( b - a ) * 1.7 - 0.62 + 0.35 * ( 0.6 - a ), -1.0, 1.0 ); }
float field( vec3 p ) {      // one noise, about -1 to 1
  #if KIND == 1
    float a = 1.0 - abs( simplex( p * 0.8 ) ), b = 1.0 - abs( simplex( p * 1.7 + 4.0 ) ); return a * a * 1.35 + b * b * 0.55 - 1.0;
  #elif KIND == 2
    return cells( p * 1.15 );
  #elif KIND == 3
    return sin( p.y * 3.6 + 1.7 * simplex( vec3( p.xy * 0.42, p.z ) ) + 0.5 * simplex( p ) ) * 0.95;
  #elif KIND == 4
       // melting paint: big pools that run down in long rounded tongues, one colour inside the other
    float side = simplex( vec3( p.x * 0.22, p.y * 0.12, p.z + 2.0 ) ), run = simplex( vec3( p.x * 0.80, 3.0, p.z ) ) * 0.85 + simplex( vec3( p.x * 1.9, 11.0, p.z ) ) * 0.30; vec2 g = vec2( p.x + 0.55 * simplex( vec3( p.xy * 0.42, p.z + 14.0 ) ), p.y * 0.55 + run * ( 0.75 + 0.5 * side ) );
    float h = simplex( vec3( g.x * 0.40, g.y * 0.52, p.z + 6.0 ) ) + 0.22 * simplex( vec3( g.x * 0.95, g.y * 0.9, p.z + 31.0 ) ); return sin( h * 3.5 + side * 1.6 );
  #else
    return fbm( p ) * 1.35;
  #endif
}`;

// one noise at a time, each into its own picture. The place where it is read is moved by the noises before it (wx, wy, a)
const LAYER = `precision highp float; varying vec2 at; uniform vec2 dim; uniform vec3 off; uniform float scale, kw, ka; uniform sampler2D wx, wy, ta;
${NOISE}
void main() { vec2 w = vec2( texture2D( wx, at ).r, texture2D( wy, at ).r ); gl_FragColor = vec4( field( vec3( at * dim * scale + off.xy + w * kw + texture2D( ta, at ).r * ka, off.z ) ), 0.0, 0.0, 1.0 ); }`;
const PAINT = `precision highp float; varying vec2 at; uniform vec3 pal[ 5 ]; uniform float hue, sat, con, edge1, mix3; uniform sampler2D ta, tb;
vec3 turn( vec3 c, float a ) { const vec3 k = vec3( 0.57735 ); float s = sin( a ), q = cos( a ); return c * q + cross( k, c ) * s + k * dot( k, c ) * ( 1.0 - q ); }
vec3 ramp( float v, float e, out float lay ) { v = clamp( v, 0.0, 0.9999 ) * 4.0; float i = floor( v ), f = v - i, w = max( mix( 0.5, 0.0, smoothstep( 0.0, 0.94, sqrt( e ) ) ), min( fwidth( v ) * 0.8, 0.5 ) ), k = smoothstep( 0.5 - w, 0.5 + w, f ); int j = int( i ); vec3 a = j == 0 ? pal[ 0 ] : j == 1 ? pal[ 1 ] : j == 2 ? pal[ 2 ] : pal[ 3 ], b = j == 0 ? pal[ 1 ] : j == 1 ? pal[ 2 ] : j == 2 ? pal[ 3 ] : pal[ 4 ]; lay = ( i + k ) / 4.0; return mix( a, b, k ); }
void main() { float a = texture2D( ta, at ).r, b = texture2D( tb, at ).r;
  float v = 0.5 + a * mix( 0.36, 0.44, con ) + b * mix3 * 0.42, lay; vec3 c = ramp( v, edge1, lay );
  float line = smoothstep( 0.62, 0.86, b ) * mix3; c = mix( c, pal[ int( mod( floor( lay * 4.0 + 2.5 ), 5.0 ) ) ], line * 0.55 * smoothstep( 0.2, 0.6, edge1 ) );
  c = max( turn( c, ( hue - 0.5 ) * 6.2831853 ), 0.0 ); float g = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) ); c = max( mix( vec3( g ), c, sat * 2.0 ), 0.0 );
  c = pow( c / 0.22, vec3( mix( 0.35, 1.65, con ) ) ) * 0.22; c = c / ( 1.0 + max( 0.0, max( c.r, max( c.g, c.b ) ) - 0.86 ) ); gl_FragColor = vec4( clamp( c, 0.004, 0.9 ), lay + line * 0.12 ); }`;

export function mural(renderer, wallSkin, light, small) {
  const W = WALL, w = W.y1 - W.y0, h = W.z1 - W.z0, tw = small ? 1024 : 1600, th = Math.round(tw * h / w), make = () => new THREE.WebGLRenderTarget(tw, th, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: small ? 2 : 6 });
  let now = make(), old = make(); const lin = x => { const c = new THREE.Color('#' + x); return new THREE.Vector3(c.r, c.g, c.b); };
  const U = { pal: { value: PALETTES[0].c.map(lin) }, t: { value: 0 }, seed: { value: new THREE.Vector2(...FIRST) }, dim: { value: new THREE.Vector2(w, h) } }; for (const k of FLOW) U[k] = { value: START[k] / 100 }; for (const k of ['kind1', 'kind2', 'kind3']) U[k] = { value: START[k] };
  const tri = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)), flat = new THREE.Mesh(tri, new THREE.ShaderMaterial({ uniforms: U, toneMapped: false, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 at; void main() { at = position.xy * 0.5 + 0.5; gl_Position = vec4( position.xy, 0.0, 1.0 ); }', fragmentShader: PAINT })); flat.frustumCulled = false; const eye = new THREE.Camera();
  const sheet = () => new THREE.WebGLRenderTarget(tw, th, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), wx = sheet(), wy = sheet(), one = sheet(), two = sheet(), none = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); none.needsUpdate = true; U.ta = { value: one.texture }; U.tb = { value: two.texture };
  const layers = {}, N = { dim: U.dim, off: { value: new THREE.Vector3() }, scale: { value: 1 }, kw: { value: 0 }, ka: { value: 0 }, wx: { value: none }, wy: { value: none }, ta: { value: none } }, colour = flat.material, size = (v, a, b) => a + (b - a) * v ** .6;
  const layer = (kind, to, scale, x, y, z, kw = 0, a = none, ka = 0) => { flat.material = layers[kind] ??= new THREE.ShaderMaterial({ uniforms: N, defines: { KIND: kind }, toneMapped: false, depthTest: false, depthWrite: false, vertexShader: colour.vertexShader, fragmentShader: LAYER }); N.scale.value = scale; N.off.value.set(x, y, z); N.kw.value = kw; N.ka.value = ka; N.wx.value = kw ? wx.texture : none; N.wy.value = kw ? wy.texture : none; N.ta.value = a; renderer.setRenderTarget(to); renderer.render(flat, eye); };
  const paint = () => { const r = renderer.getRenderTarget(), { x, y } = U.seed.value, t = U.t.value, k = n => U[n].value, s2 = size(k('size2'), 2.4, .14);
    layer(k('kind2'), wx, s2, y, x, t * .8); layer(k('kind2'), wy, s2, y + 5.2, x + 1.3, t * .8 + 2.7);      // noise 2 pushes the place where noise 1 is read
    layer(k('kind1'), one, size(k('size1'), 2.6, .17), x, y, t, k('bend') * 1.25); if (k('mix3') > .001) layer(k('kind3'), two, size(k('size3'), 4, .22), -x, -y, t * 1.3 + 9, k('bend') * .35, one.texture, .55);      // noise 3 is read through the other two
    flat.material = colour; renderer.setRenderTarget(now); renderer.render(flat, eye); renderer.setRenderTarget(r); };
  const V = { paint: { value: now.texture }, was: { value: old.texture }, wet: { value: 1 }, from: { value: new THREE.Vector2(3.8, 1.7) }, dayMap: { value: light.day }, nightMap: { value: light.night }, ranges: { value: new THREE.Vector2(...light.range) }, box: { value: new THREE.Vector4(W.y0, W.z0, w, h) }, texel: { value: new THREE.Vector2(1 / tw, 1 / th) }, ...wallSkin };
  const g = new THREE.PlaneGeometry(w, h); g.rotateY(-Math.PI / 2); const wall = new THREE.Mesh(g, shader({ uniforms: V, vertexShader: 'varying vec3 vP, vN; void main() { vec4 p = modelMatrix * vec4( position, 1.0 ); vP = p.xyz; vN = vec3( -1.0, 0.0, 0.0 ); gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: `uniform sampler2D paint, was, dayMap, nightMap, map, detail; uniform vec2 ranges, size, texel, from; uniform vec4 box, mean, how; uniform vec3 tint; uniform float wet;
    float h21( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
    float vn( vec2 p ) { vec2 i = floor( p ), f = p - i; f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( h21( i ), h21( i + vec2( 1, 0 ) ), f.x ), mix( h21( i + vec2( 0, 1 ) ), h21( i + 1.0 ), f.x ), f.y ); }
    vec4 coat( vec2 q, float k ) { return mix( texture2D( was, q ), texture2D( paint, q ), k ); }
    float bristle( vec2 p, float near ) {      // brush marks: short strokes that change direction from patch to patch
      vec2 g = p + 0.05 * vec2( vn( p * 2.3 ), vn( p * 2.3 + 9.0 ) ), q = vec2( 0.966 * g.x + 0.259 * g.y, -0.259 * g.x + 0.966 * g.y ), r = vec2( 0.42 * g.x + 0.907 * g.y, -0.907 * g.x + 0.42 * g.y );
      float k = smoothstep( 0.44, 0.56, vn( p * 2.9 + 21.0 ) * 0.75 + vn( p * 9.0 ) * 0.25 ), a = vn( q * vec2( 5.0, 190.0 ) ) * 0.5 + vn( q * vec2( 2.2, 62.0 ) ) * 0.5, b = vn( r * vec2( 5.0, 190.0 ) ) * 0.5 + vn( r * vec2( 2.2, 62.0 ) ) * 0.5; return mix( 0.5, mix( a, b, k ), near ); }
    void main() { vec2 m = vec2( -vP.z, vP.y ), q = ( m - box.xy ) / box.zw; vec3 v = normalize( cameraPosition - vP ), n = vN; float dist = length( cameraPosition - vP ), near = 1.0 - smoothstep( 2.5, 8.0, dist );
      vec2 lq = vec2( 1.0 - q.y, q.x ); vec3 light = night > 0.5 ? pic4( texture2D( nightMap, lq ), ranges.y ) : pic4( texture2D( dayMap, lq ), ranges.x ); light *= mix( bounce, vec3( 1.0 ), smoothstep( 1.6, 4.0, grey( light ) ) );
      // the plaster below
      vec2 uv = vec2( m.x, -m.y ) / size; vec3 t = texture2D( map, uv ).rgb, d = texture2D( detail, uv ).rgb, d2 = texture2D( detail, uv.yx * 3.7 + 0.31 ).rgb; vec3 plaster = mix( t * mean.rgb, tint, how.z * 0.6 );
      float rag = ( vn( m * 9.0 ) - 0.5 ) * 0.05 + ( vn( m * 37.0 ) - 0.5 ) * 0.022;
      // the paint: a new one spreads over the old one from where you stand
      float spread = wet * 9.5 - length( m - from ) - ( vn( m * 2.1 ) + 0.5 * vn( m * 6.0 ) ) * 1.1, k = smoothstep( 0.0, 0.22, spread ); vec4 p = coat( q, k );
      float hx = coat( q + vec2( texel.x * 1.5, 0.0 ), k ).a - coat( q - vec2( texel.x * 1.5, 0.0 ), k ).a, hy = coat( q + vec2( 0.0, texel.y * 1.5 ), k ).a - coat( q - vec2( 0.0, texel.y * 1.5 ), k ).a;
      hx *= smoothstep( 0.006, 0.05, abs( hx ) ); hy *= smoothstep( 0.006, 0.05, abs( hy ) ); float b = bristle( m, near ), bx = bristle( m + vec2( 0.004, 0.0 ), near ) - b, by = bristle( m + vec2( 0.0, 0.004 ), near ) - b;
      float low = vn( m * 0.9 ) * 0.6 + vn( m * 2.7 ) * 0.4, grit = vn( m * 260.0 ) * near + 0.5 * ( 1.0 - near );
      vec3 col = p.rgb * 1.08 * ( 0.93 + 0.16 * ( low - 0.5 ) + 0.15 * ( b - 0.5 ) ); col = mix( col, col * col * 2.2 + col * 0.35, 0.10 * smoothstep( 0.45, 0.8, low ) );
      float dry = smoothstep( 0.74, 1.02, b * 0.62 + grit * 0.2 + 0.36 * ( 1.0 - smoothstep( 0.25, 0.6, vn( m * 1.7 + 4.0 ) ) ) ) * 0.16 * near;      // thin places, where the plaster comes through
      vec2 e = min( m - box.xy + 0.06, box.xy + box.zw + 0.06 - m ); float cover = smoothstep( -0.004, 0.010, min( e.x, e.y ) + rag ) * ( 1.0 - dry ); col = mix( plaster, col, cover );
      // relief: trowel marks, edges of the paint and bristles, lit from the windows
      vec2 w = ( d.xy * 2.0 - 1.0 ) * vec2( 1.0, -1.0 ) * 0.95 + ( d2.xy * 2.0 - 1.0 ).yx * 0.45 - vec2( hx, hy ) * 1.1 * cover * near - vec2( bx, by ) * 0.34 * cover; vec3 mm = normalize( n + vec3( 0.0, 0.0, -1.0 ) * w.x + vec3( 0.0, 1.0, 0.0 ) * w.y );
      vec3 l = normalize( n * 0.62 + vec3( 0.0, 0.34, -0.82 ) ); light *= clamp( dot( mm, l ) / dot( n, l ), 0.45, 1.6 );
      float ro = clamp( mix( d.b * how.y, 0.66 + 0.2 * b - 0.1 * low, cover ), 0.3, 1.0 ); gl_FragColor = keep( col * light + shine( mm, v, ro, vec3( 0.035 ), light ), 1.0 ); }` }));
  wall.position.set(W.x, (W.z0 + W.z1) / 2, -(W.y0 + W.y1) / 2);
  const P = { ...START }; let clock = 0, need = true, seen = 0;
  const set = o => { for (const k in o) P[k] = o[k]; need = true; };
  function fresh(o, from) {      // another painting: keep the present one underneath, then let the new one spread
    [now, old] = [old, now]; V.paint.value = now.texture; V.was.value = old.texture; V.wet.value = 0; if (from) V.from.value.set(...from); Object.assign(P, o); if (o.seed) U.seed.value.set(...o.seed); U.pal.value = PALETTES[P.palette].c.map(lin); for (const k of ['kind1', 'kind2', 'kind3']) U[k].value = P[k]; for (const k of FLOW) U[k].value = P[k] / 100; need = true; }
  function step(dt, show, calm) {      // true while the wall is changing
    let busy = need; const f = calm ? 1 : 1 - Math.exp(-dt * 7); for (const k of FLOW) { const d = P[k] / 100 - U[k].value; if (Math.abs(d) > .0004) { U[k].value += d * f; busy = true; } else U[k].value = P[k] / 100; }
    if (V.wet.value < 1) V.wet.value = calm ? 1 : Math.min(1, V.wet.value + dt / 2.4); if (P.move && show && !calm) { clock += dt * (P.move / 100) ** 1.6 * .7; U.t.value = clock; seen += dt; if (seen > (small ? .045 : .03)) { seen = 0; busy = true; } } if (busy && (show || need)) { paint(); need = false; } return busy; }
  return { wall, P, U, V, set, fresh, step, paint, get texture() { return now.texture; } };
}
export function another(P) {      // a mix that belongs together, not only random numbers
  const r = (a, b) => Math.round(a + Math.random() * (b - a)), k = () => Math.floor(Math.random() * 5); let palette = Math.floor(Math.random() * PALETTES.length); if (palette === P.palette) palette = (palette + 1) % PALETTES.length;
  return { palette, kind1: Math.random() < .45 ? 4 : k(), kind2: k(), kind3: k(), hue: Math.random() < .6 ? 50 : r(38, 62), sat: r(40, 58), con: r(42, 62), size1: r(62, 96), edge1: Math.random() < .3 ? r(5, 35) : r(55, 95), size2: r(42, 88), bend: r(20, 90), size3: r(22, 70), mix3: r(8, 62), seed: [Math.random() * 40, Math.random() * 40] }; }
