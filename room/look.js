// How surfaces look. Light is baked (day and evening), materials are scanned surfaces in their real size that can be swapped at any time,
// reflections come from a round view of the room as it stands now, and the last step uses the same picture look as our renders.
import * as THREE from 'three';
const u = v => ({ value: v });
export const G = { env: u(null), envOn: u(1), night: u(0), time: u(0), bounce: u(new THREE.Vector3(1, 1, 1)), wind: u(new THREE.Vector3(.42, .62, -.66).normalize()), avg: u(1) };
export const HEAD = `
#include <common>
precision highp float;
uniform samplerCube env; uniform float envOn, night, time, avg; uniform vec3 bounce, wind; varying vec3 vP, vN;
vec3 pic4( vec4 t, float r ) { vec3 q = t.rgb * t.rgb; return q * q * r; }
float grey( vec3 c ) { return dot( c, vec3( 0.2126, 0.7152, 0.0722 ) ); }
vec4 keep( vec3 c, float a ) { c = max( c, 0.0 ); return vec4( c / ( 1.0 + max( c.r, max( c.g, c.b ) ) ), a ); }   // squeezed, so that bright edges stay smooth
const vec3 LO = vec3( 0.0, 0.0, -7.75 ), HI = vec3( 10.8, 4.9, 0.0 ), AT = vec3( 5.4, 1.7, -4.4 );
vec3 mirrored( vec3 r, float lod ) {      // where the reflected ray meets the walls of the room
  vec3 p = clamp( vP, LO + 0.01, HI - 0.01 ), t = max( ( HI - p ) / r, ( LO - p ) / r ); float d = min( t.x, min( t.y, t.z ) ); return textureLod( env, p + r * d - AT, lod ).rgb; }
vec2 split( float rough, float nv ) { vec4 r = rough * vec4( -1.0, -0.0275, -0.572, 0.022 ) + vec4( 1.0, 0.0425, 1.04, -0.04 ); float a = min( r.x * r.x, exp2( -9.28 * nv ) ) * r.x + r.y; return vec2( -1.04, 1.04 ) * a + r.zw; }
vec3 shine( vec3 n, vec3 v, float rough, vec3 f0, vec3 light ) {
  if ( envOn < 0.5 ) return f0 * light * 0.6;
  vec3 r = reflect( -v, n ); vec2 s = split( rough, max( dot( n, v ), 0.0 ) ); vec3 c = mirrored( r, sqrt( rough ) * 5.6 );
  return c * ( f0 * s.x + s.y ) * mix( 1.0, min( 1.0, grey( light ) / avg * 1.4 ), smoothstep( 0.08, 0.5, rough ) ); }`;
const VERT = `attribute vec2 uv1;
#ifdef SOFT
 attribute float soft; varying float vS;
#endif
 varying vec3 vP, vN; varying vec2 vA, vB;
void main() { vec4 p = modelMatrix * vec4( position, 1.0 ); vP = p.xyz; vN = normalize( mat3( modelMatrix ) * normal ); vA = uv; vB = uv1;
#ifdef SOFT
 vS = soft;
#endif
 gl_Position = projectionMatrix * viewMatrix * p; }`;
export const shader = o => new THREE.ShaderMaterial({ toneMapped: false, ...o, uniforms: { ...G, ...o.uniforms }, vertexShader: o.vertexShader ?? VERT, fragmentShader: HEAD + o.fragmentShader });
const lin = h => new THREE.Color('#' + h);

// one solid surface. skin = { map, detail, size, mean, tint, normal, rough, calm } is shared, so that a new choice changes every piece at once
export function solid(kind, L, o) {
  return shader({ side: THREE.DoubleSide, defines: { [kind]: 1, ...(o.board ? { SLIDE: 1, LIT: '0.92', LIT_NIGHT: '0.42' } : {}), ...(o.cloth ? { CLOTH: 1 } : {}), ...(o.soft ? { SOFT: 1 } : {}), ...(o.shade ? { SHADE: 1 } : {}), ...(o.behind ? { BEHIND: 1 } : {}) },
    uniforms: { ...(o.behind ? { behind: u(o.behind) } : {}), lightMap: L.map, lightRange: L.range, f0: u(o.f0 ?? new THREE.Vector3(.04, .04, .04)), plain: u(o.color ?? new THREE.Vector3(1, 1, 1)), rough: u(o.rough ?? .6), diffuse: u(o.diffuse ?? 1), ...(o.skin ?? {}), ...(o.map ? { map: o.map } : {}), ...(o.board ? { map2: o.board.map2, cut: o.board.cut, grip: o.board.grip, slid: o.board.slid, dim: o.board.dim } : {}) },
    fragmentShader: `uniform sampler2D lightMap; uniform float lightRange, rough, diffuse; uniform vec3 f0, plain; varying vec2 vA, vB;
    #ifdef BEHIND
      uniform vec4 behind;
    #endif
    #ifdef SKIN
      uniform sampler2D map, detail; uniform vec2 size; uniform vec3 tint; uniform vec4 mean, how;
    #elif defined( SHOWN ) || defined( PHOTO )
      uniform sampler2D map;
    #endif
    #ifdef SLIDE
      uniform sampler2D map2; uniform float cut, grip, slid; uniform vec2 dim;
    #endif
    #ifdef SOFT
      varying float vS;
    #endif
    void main() {
      #ifdef BEHIND
        if ( vP.x < 2.0 && vP.y > behind.x && vP.y < behind.y && vP.z > behind.z && vP.z < behind.w ) discard;      // the slats behind the TV: their sides, seen edge-on, drew thin dark lines through the picture
      #endif
      vec3 v = normalize( cameraPosition - vP ), n = normalize( vN ); if ( dot( n, v ) < 0.0 ) n = -n; vec3 m = n, col = plain; float ro = rough;
      vec3 light = pic4( texture2D( lightMap, vB ), lightRange );
      #ifdef SOFT
        light *= vS * mix( 1.4, 1.0, night );
      #endif
      light *= mix( bounce, vec3( 1.0 ), smoothstep( 1.6, 4.0, grey( light ) ) );
      #ifdef SLIDE
        light = mix( light, vec3( 1.0, 0.985, 0.96 ) * mix( LIT, LIT_NIGHT, night ), grip );      // the picture being looked at has its own small lamp
      #endif
      #ifdef SKIN
        vec2 q = vA / size; vec3 t = texture2D( map, q ).rgb, d = texture2D( detail, q ).rgb; col = mix( t * mean.rgb, tint, how.z ); ro = clamp( d.b * how.y, 0.05, 1.0 );
        vec2 gx = dFdx( vA ), gy = dFdy( vA ); vec3 px = dFdx( vP ), py = dFdy( vP ); float det = gx.x * gy.y - gx.y * gy.x;
        if ( abs( det ) > 1e-14 ) {
          vec3 tu = normalize( ( px * gy.y - py * gx.y ) / det ), tv = -normalize( ( py * gx.x - px * gy.x ) / det ); vec2 w = ( d.xy * 2.0 - 1.0 ) * how.x; m = normalize( n + tu * w.x + tv * w.y );
          vec3 l = normalize( n * 0.8 + wind - n * min( 0.0, dot( n, wind ) ) ); light *= clamp( dot( m, l ) / max( dot( n, l ), 0.25 ), 0.3, 1.7 ); }
      #elif defined( SHOWN ) 
        col = texture2D( map, vA ).rgb;
        #ifdef SLIDE
          vec3 was = texture2D( map2, vA ).rgb; vec2 e = ( vA - vec2( cut, 0.5 ) ) * dim; float px = max( fwidth( e.x ), 1e-5 ); col = mix( col, was, clamp( 0.5 - e.x / px, 0.0, 1.0 ) );
          float bar = 1.0 - smoothstep( 0.0, px, abs( e.x ) - max( dim.x * 0.0013, px * 0.6 ) ), knob = grip * ( 1.0 - smoothstep( 0.0, px, length( e ) - dim.x * 0.021 ) ); col = mix( col, vec3( 0.93 ), max( bar * smoothstep( 0.0, 0.004, cut ), knob * slid ) );
        #endif
      #elif defined( PHOTO )
        col = texture2D( map, vB ).rgb;
      #endif
      float nv = max( dot( m, v ), 0.0 ); vec3 c = col * light * diffuse;
      #ifdef CLOTH
        c *= 1.0 + 0.45 * pow( 1.0 - nv, 3.0 ); c += shine( m, v, 0.95, vec3( 0.02 ), light ) * 0.4;
      #else
        c += shine( m, v, ro, f0, light );
      #endif
      #ifdef SHADE
        c += night * vec3( 1.0, 0.66, 0.38 ) * 1.5 * ( 0.55 + 0.45 * nv );
      #endif
      gl_FragColor = keep( c, 1.0 ); }` });
}
export const skin = () => ({ map: u(null), detail: u(null), size: u(new THREE.Vector2(1, 1)), tint: u(new THREE.Vector3()), mean: u(new THREE.Vector4(1, 1, 1, 1)), how: u(new THREE.Vector4(1, 1, 0, 0)) });
export function dress(s, o, map, detail, mean) {      // o = { tint, size, normal, rough, calm }
  const c = lin(o.tint); s.map.value = map; s.detail.value = detail; s.size.value.set(...o.size); s.tint.value.set(c.r, c.g, c.b); s.mean.value.set(c.r / Math.max(mean[0], .01), c.g / Math.max(mean[1], .01), c.b / Math.max(mean[2], .01), 1); s.how.value.set(o.normal ?? 1, o.rough ?? 1, o.calm ?? 0, 0); }
export const leaf = (map, range) => shader({ side: THREE.DoubleSide, alphaToCoverage: true, uniforms: { map: u(map), range: u(new THREE.Vector2(...range)) }, vertexShader: 'attribute vec4 color; varying vec4 vC;\n' + VERT.replace('attribute vec2 uv1;', '').replace('vB = uv1;', 'vC = color;'),
  fragmentShader: `uniform sampler2D map; uniform vec2 range; varying vec2 vA; varying vec4 vC; void main() { vec4 t = texture2D( map, vA ); float a = clamp( ( t.a - 0.45 ) / max( fwidth( t.a ), 1e-3 ) + 0.5, 0.0, 1.0 ); if ( a < 0.05 ) discard;
    vec3 v = normalize( cameraPosition - vP ), n = normalize( vN ); if ( dot( n, v ) < 0.0 ) n = -n; vec3 l = mix( vC.rgb * vC.rgb * range.x, vC.a * vC.a * range.y * vec3( 1.25, 0.92, 0.6 ), night ); gl_FragColor = keep( t.rgb * l + shine( n, v, 0.45, vec3( 0.04 ), l ) * 0.6, a ); }` });
export const card = (day, eve, sway) => shader({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { map: u(day.map), map2: u(eve.map), r: u(new THREE.Vector2(day.r, eve.r)), sway: u(sway) }, vertexShader: VERT.replace('attribute vec2 uv1;', '').replace('vB = uv1;', ''),
  fragmentShader: `uniform sampler2D map, map2; uniform vec2 r; uniform float sway; varying vec2 vA; void main() { float h = 1.0 - vA.y; vec2 q = vA; q.x += ( sin( time * 1.3 + vP.x * 1.7 ) + 0.6 * sin( time * 2.3 + vP.x * 4.1 ) ) * sway * h * h; vec4 t = night > 0.5 ? texture2D( map2, q ) : texture2D( map, q ); gl_FragColor = keep( t.rgb * t.rgb * ( night > 0.5 ? r.y : r.x ) * vec3( 0.74, 0.76, 0.62 ), t.a * smoothstep( 0.0, 0.02, vA.x ) * ( 1.0 - smoothstep( 0.98, 1.0, vA.x ) ) ); }` });
export const ground = s => shader({ uniforms: { ...s, day: u(new THREE.Vector3(17, 16.2, 15)), eve: u(new THREE.Vector3(.05, .055, .09)) }, vertexShader: VERT.replace('attribute vec2 uv1;', '').replace('vB = uv1;', ''), fragmentShader: `uniform sampler2D map, detail; uniform vec2 size; uniform vec3 tint, day, eve; uniform vec4 mean, how; varying vec2 vA;
  void main() { vec2 q = vP.xz / size; vec3 c = texture2D( map, q ).rgb * mean.rgb, d = texture2D( detail, q ).rgb; c = mix( c, vec3( grey( c ) ) * tint / grey( tint ), 0.75 ); float w = 7.95 - ( -vP.z ); vec3 l = mix( day * mix( 1.0, 0.62, smoothstep( -0.9, 0.0, w ) ), eve + vec3( 0.75, 0.42, 0.2 ) * exp( -max( 0.0, -w ) * 0.9 ), night ); vec3 v = normalize( cameraPosition - vP ); gl_FragColor = keep( c * l * ( 0.75 + 0.5 * d.b ) , 1.0 ); }` });
export const grassFloor = (day, eve) => shader({ uniforms: { day: u(day), eve: u(eve) }, vertexShader: VERT.replace('attribute vec2 uv1;', '').replace('vB = uv1;', ''), fragmentShader: `uniform vec3 day, eve; void main() { gl_FragColor = keep( mix( day, eve, night ) * vec3( 0.62, 0.66, 0.5 ), 1.0 ); }` });
export const heaven = (view, sky, rv, rs) => shader({ side: THREE.BackSide, depthWrite: false, uniforms: { view: u(view), sky: u(sky), rr: u(new THREE.Vector2(rv, rs)) }, vertexShader: 'varying vec3 vP, vN, d; void main() { d = position; vP = position; vN = position; vec4 p = projectionMatrix * vec4( mat3( viewMatrix ) * position, 1.0 ); gl_Position = p.xyww; }',
  fragmentShader: `uniform sampler2D view, sky; uniform vec2 rr; varying vec3 d; void main() { vec3 n = normalize( d ); float az = degrees( atan( n.x, -n.z ) ), el = degrees( asin( clamp( n.y, -1.0, 1.0 ) ) ); vec3 c;
    if ( abs( az ) < 87.9 && el > -9.9 && el < 39.9 ) c = pic4( textureLod( view, vec2( ( az + 88.0 ) / 176.0, ( 40.0 - el ) / 50.0 ), 0.0 ), rr.x ); else c = pic4( textureLod( sky, vec2( ( az + 180.0 ) / 360.0, ( 90.0 - el ) / 180.0 ), 0.0 ), rr.y );
    gl_FragColor = keep( c * mix( vec3( 1.12, 1.04, 0.92 ) * 2.2, vec3( 0.42, 0.50, 0.95 ) * 0.5, night ), 1.0 ); }` });
export const glass = () => shader({ transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: VERT.replace('attribute vec2 uv1;', '').replace('vB = uv1;', ''), fragmentShader: `void main() { if ( envOn < 0.5 ) discard; vec3 v = normalize( cameraPosition - vP ), n = normalize( vN ); if ( dot( n, v ) < 0.0 ) n = -n; float f = 0.045 + 0.955 * pow( 1.0 - dot( n, v ), 5.0 ); gl_FragColor = keep( mirrored( reflect( -v, n ), 0.0 ), min( f * 1.7, 0.9 ) ); }` });
export const glow = () => shader({ vertexShader: VERT.replace('attribute vec2 uv1;', '').replace('vB = uv1;', ''), fragmentShader: `void main() { gl_FragColor = keep( mix( vec3( 0.12 ), vec3( 14.0, 9.6, 5.6 ), night ), 1.0 ); }` });

// the last step: beams in the air, a soft glow round very bright places, and the same look table as the renders
const tri = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)), eye = new THREE.Camera();
const pass = (uniforms, fragmentShader, defines = {}, at = 'at') => { const m = new THREE.Mesh(tri, new THREE.ShaderMaterial({ uniforms, defines, toneMapped: false, depthTest: false, depthWrite: false, vertexShader: `varying vec2 ${at}; void main() { ${at} = position.xy * 0.5 + 0.5; gl_Position = vec4( position.xy, 0.0, 1.0 ); }`, fragmentShader: `varying vec2 ${at};` + ' vec3 open_( vec3 c ) { return c / max( 1.0 - max( c.r, max( c.g, c.b ) ), 0.004 ); }\n' + fragmentShader })); m.frustumCulled = false; const s = new THREE.Scene(); s.add(m); return s; };
const half = (w, h, o) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, ...o });
export function finish(renderer, lutImage, sun, phone) {
  const N = 64, c = document.createElement('canvas'); c.width = N * N; c.height = N; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(lutImage, 0, 0); const a = x.getImageData(0, 0, N * N, N).data, b = new Uint8Array(N ** 3 * 4);
  for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let i = 0; i < N; i++) { const s = ((N - 1 - y) * N * N + z * N + i) * 4, d = (z * N * N + y * N + i) * 4; b[d] = a[s]; b[d + 1] = a[s + 1]; b[d + 2] = a[s + 2]; b[d + 3] = 255; }
  const lut = new THREE.Data3DTexture(b, N, N, N); Object.assign(lut, { format: THREE.RGBAFormat, type: THREE.UnsignedByteType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, needsUpdate: true });
  let main, hz, g1, g2, g3, W = 0, H = 0; const far = new THREE.WebGLRenderTarget(phone ? 1024 : 2048, phone ? 1024 : 2048, { depthTexture: new THREE.DepthTexture(phone ? 1024 : 2048, phone ? 1024 : 2048, THREE.UnsignedIntType), minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const dir = sun.clone().normalize(), cam = new THREE.OrthographicCamera(-3.6, 3.6, 3.6, -3.6, .1, 16), mid = new THREE.Vector3(7.4, 2.4, -3.5); cam.position.copy(mid).addScaledVector(dir, -8); cam.up.set(0, 0, 1); cam.lookAt(mid); cam.updateMatrixWorld();
  const B = { depth: u(null), shade: u(far.depthTexture), toSun: u(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)), toWorld: u(new THREE.Matrix4()), eye: u(new THREE.Vector3()), sunDir: u(dir), time: G.time };
  const march = pass(B, `uniform highp sampler2D depth, shade; uniform mat4 toSun, toWorld; uniform vec3 eye, sunDir; uniform float time;
    float hash( vec3 p ) { p = fract( p * 0.3183 + 0.1 ); p *= 17.0; return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) ); }
    float smoke( vec3 p ) { vec3 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( mix( hash( i ), hash( i + vec3( 1, 0, 0 ) ), f.x ), mix( hash( i + vec3( 0, 1, 0 ) ), hash( i + vec3( 1, 1, 0 ) ), f.x ), f.y ), mix( mix( hash( i + vec3( 0, 0, 1 ) ), hash( i + vec3( 1, 0, 1 ) ), f.x ), mix( hash( i + vec3( 0, 1, 1 ) ), hash( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z ); }
    void main() { vec4 q = toWorld * vec4( vec3( at, texture2D( depth, at ).r ) * 2.0 - 1.0, 1.0 ); vec3 ray = q.xyz / q.w - eye; float len = length( ray ); ray /= len; vec3 a = ( vec3( 4.4, 0.0, -5.6 ) - eye ) / ray, b = ( vec3( 10.2, 5.2, -1.6 ) - eye ) / ray, lo = min( a, b ), hi = max( a, b ); float t0 = max( 0.0, max( lo.x, max( lo.y, lo.z ) ) ), t1 = min( len, min( hi.x, min( hi.y, hi.z ) ) );
      if ( t1 <= t0 ) { gl_FragColor = vec4( 0.0 ); return; } float dt = ( t1 - t0 ) / float( STEPS ), t = t0 + dt * fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ), sum = 0.0;
      for ( int i = 0; i < STEPS; i ++ ) { vec3 p = eye + ray * t; vec3 s = ( toSun * vec4( p, 1.0 ) ).xyz * 0.5 + 0.5; sum += step( s.z - 0.0012, texture2D( shade, s.xy ).r ) * ( 0.45 + 1.1 * smoke( p * 1.6 + vec3( time * 0.05, -time * 0.03, time * 0.04 ) ) ) * smoothstep( 0.1, 1.2, t ); t += dt; }
      float c = dot( ray, -sunDir ), g = 0.4, ph = ( 1.0 - g * g ) / pow( 1.0 + g * g - 2.0 * g * c, 1.5 ); gl_FragColor = vec4( sum * dt * mix( 0.7, ph, 0.4 ) ); }`, { STEPS: phone ? 22 : 44 });
  const S = { map: u(null), px: u(new THREE.Vector2()), way: u(new THREE.Vector2()), first: u(0) };
  const soft = pass(S, `uniform sampler2D map; uniform vec2 px, way; uniform float first; vec3 take( vec2 p ) { vec3 c = texture2D( map, p ).rgb; if ( first > 0.5 ) { c = min( open_( c ), vec3( 24.0 ) ); c *= smoothstep( 2.2, 6.0, max( c.r, max( c.g, c.b ) ) ); } return c; }
    void main() { vec3 c = vec3( 0.0 ); float w = 0.0; for ( int i = -6; i <= 6; i ++ ) { float k = exp( - float( i * i ) / 14.0 ); c += take( at + way * px * float( i ) ) * k; w += k; } gl_FragColor = vec4( c / w, 1.0 ); }`);
  const E = { depth: u(null), sharp: u(new THREE.Vector4(2, 0, .05, 120)), map: u(null), haze: u(null), g2: u(null), g3: u(null), lut: u(lut), ev: u(0), beam: u(0), px: u(new THREE.Vector2()), dim: u(0), copy: u(0) };
  const end = pass(E, `precision highp sampler3D; uniform sampler2D map, haze, g2, g3; uniform sampler3D lut; uniform highp sampler2D depth; uniform vec4 sharp; uniform float ev, beam, dim, copy; uniform vec2 px;
    float far_( vec2 p ) { float z = texture2D( depth, p ).r * 2.0 - 1.0; return 2.0 * sharp.z * sharp.w / ( sharp.w + sharp.z - z * ( sharp.w - sharp.z ) ); }
    float ring_( float d ) { return clamp( abs( 1.0 / max( sharp.x, 0.2 ) - 1.0 / max( d, 0.05 ) ) - 0.05, 0.0, 0.55 ) * sharp.y * 0.0165; }
    vec3 lens( vec2 p ) { vec3 c = texture2D( map, p ).rgb; float own = far_( p ), r0 = ring_( own ), w = 1.0, asp = px.x / px.y; float turn = 6.2831853 * fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ); for ( int i = 0; i < 22; i ++ ) { float r = sqrt( ( float( i ) + 0.5 ) / 22.0 ) * 0.0091, b = turn + float( i ) * 2.399963; vec2 q = p + r * vec2( cos( b ) * asp, sin( b ) ); float d = far_( q ), k = ring_( d ); if ( d > own + 0.05 ) k = min( k, r0 ); float s = smoothstep( r - 0.0006, r + 0.0006, k ); c += texture2D( map, q ).rgb * s; w += s; } return c / w; }
    void main() { vec2 at = copy > 0.5 ? vec2( at_.x, 1.0 - at_.y ) : at_; vec3 c = open_( sharp.y > 0.01 ? lens( at ) : texture2D( map, at ).rgb ); float h = 0.0; for ( int y = -1; y <= 1; y ++ ) for ( int x = -1; x <= 1; x ++ ) h += texture2D( haze, at + vec2( x, y ) * px * 1.5 ).r; c += h / 9.0 * beam * vec3( 1.0, 0.86, 0.68 ); c += texture2D( g2, at ).rgb * 0.045 + texture2D( g3, at ).rgb * 0.04;
      vec2 e = at - 0.5; c *= exp2( ev ) * ( 1.0 - dot( e, e ) * 0.28 ); vec3 q = clamp( ( log2( max( c, 1e-6 ) ) + 15.0 ) / 18.0, 0.0, 1.0 ); vec3 o = texture( lut, q * ( 63.0 / 64.0 ) + 0.5 / 64.0 ).rgb; o += ( fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ) - 0.5 ) / 255.0; if ( copy > 0.5 ) o = mix( pow( ( max( o, 0.0 ) + 0.055 ) / 1.055, vec3( 2.4 ) ), max( o, 0.0 ) / 12.92, step( o, vec3( 0.04045 ) ) ); gl_FragColor = vec4( o * ( 1.0 - dim ), 1.0 ); }`, {}, 'at_');
  const sets = {}, K = { map: u(null), px: u(new THREE.Vector2()) }, bones = new THREE.ShaderMaterial({ side: THREE.DoubleSide, toneMapped: false, vertexShader: `varying vec3 vN; varying float vZ; void main() { mat4 m = modelMatrix;
    #ifdef USE_INSTANCING
      m = modelMatrix * instanceMatrix;
    #endif
      vN = mat3( m ) * normal; vec4 p = viewMatrix * m * vec4( position, 1.0 ); vZ = -p.z; gl_Position = projectionMatrix * p; }`, fragmentShader: 'varying vec3 vN; varying float vZ; void main() { vec3 n = normalize( vN ); gl_FragColor = vec4( n, 1.0 / max( vZ, 0.05 ) ); }' });
  const ink = pass(K, `uniform sampler2D map; uniform vec2 px; void main() { vec2 p = vec2( at.x, 1.0 - at.y ); vec4 c = texture2D( map, p ), a = texture2D( map, p + vec2( px.x, 0.0 ) ), b = texture2D( map, p - vec2( px.x, 0.0 ) ), d = texture2D( map, p + vec2( 0.0, px.y ) ), e = texture2D( map, p - vec2( 0.0, px.y ) );
    float near = max( max( c.a, a.a ), max( max( b.a, d.a ), e.a ) ), step_ = max( abs( a.a + b.a - 2.0 * c.a ), abs( d.a + e.a - 2.0 * c.a ) ) / max( near, 0.001 ), turn = 1.0 - min( min( dot( a.xyz, c.xyz ), dot( b.xyz, c.xyz ) ), min( dot( d.xyz, c.xyz ), dot( e.xyz, c.xyz ) ) );
    float line = max( smoothstep( 0.012, 0.03, step_ ), c.a > 0.0 ? smoothstep( 0.25, 0.5, turn ) : 0.0 ); vec3 o = c.a > 0.0 ? vec3( 0.93, 0.93, 0.91 ) * ( 0.70 + 0.30 * max( c.y, 0.0 ) + 0.13 * abs( c.x ) ) : vec3( 0.72, 0.80, 0.855 ); o = mix( o, vec3( 0.05 ), line ); gl_FragColor = vec4( pow( o, vec3( 2.2 ) ), 1.0 ); }`);
  function size(w, h) { if (w === W && h === H) return; W = w; H = h; [main, hz, g1, g2, g3].forEach(t => { t?.depthTexture?.dispose(); t?.dispose(); }); main = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) }); const q = d => [Math.max(1, Math.round(w / d)), Math.max(1, Math.round(h / d))]; hz = half(...q(phone ? 3 : 2)); g1 = half(...q(4)); g2 = half(...q(4)); g3 = half(...q(16)); }
  const run = (s, t) => { renderer.setRenderTarget(t); renderer.render(s, eye); };
  return { E, size, sunView(scene) { const m = scene.overrideMaterial; scene.overrideMaterial = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false }); renderer.setRenderTarget(far); renderer.clear(); renderer.render(scene, cam); scene.overrideMaterial = m; renderer.setRenderTarget(null); },
    // the same picture into a texture, top row first: the film on the wall and the photo of this studio
    shoot(scene, camera, ev, beam, to, keepSet = true) { const was = [main, hz, g1, g2, g3, W, H], k = to.width + 'x' + to.height, d = E.dim.value; [main, hz, g1, g2, g3, W, H] = sets[k] ?? [null, null, null, null, null, 0, 0]; size(to.width, to.height); if (keepSet) sets[k] = [main, hz, g1, g2, g3, W, H]; E.copy.value = 1; E.dim.value = 0; this.draw(scene, camera, { at: 2, k: 0 }, ev, beam, to); E.copy.value = 0; E.dim.value = d; if (!keepSet) [main, hz, g1, g2, g3].forEach(t => { t.depthTexture?.dispose(); t.dispose(); }); [main, hz, g1, g2, g3, W, H] = was; },
    // the same view as a plain 3D model: pale surfaces and thin black edges
    lines(scene, camera, to, hidden) { const shape = new THREE.WebGLRenderTarget(to.width, to.height, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), was = hidden.map(o => o.visible), old = scene.overrideMaterial, cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha(); hidden.forEach(o => { o.visible = false; }); scene.overrideMaterial = bones; renderer.setClearColor(0, 0); renderer.setRenderTarget(shape); renderer.clear(); renderer.render(scene, camera); scene.overrideMaterial = old; renderer.setClearColor(cc, ca); hidden.forEach((o, i) => { o.visible = was[i]; }); K.map.value = shape.texture; K.px.value.set(1 / to.width, 1 / to.height); run(ink, to); renderer.setRenderTarget(null); shape.dispose(); },
    draw(scene, camera, near, ev, beam, to = null) {
      renderer.setRenderTarget(main); renderer.clear(); renderer.render(scene, camera); B.depth.value = main.depthTexture; B.eye.value.copy(camera.position); B.toWorld.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse); if (beam > .0001) run(march, hz);
      const blur = (from, to, w, first) => { S.map.value = from.texture; S.px.value.set(1 / to.width, 1 / to.height); S.way.value.set(...w); S.first.value = first; run(soft, to); };
      blur(main, g1, [1, 0], 1); blur(g1, g2, [0, 1], 0); blur(g2, g3, [1.2, .5], 0); E.map.value = main.texture; E.haze.value = hz.texture; E.g2.value = g2.texture; E.g3.value = g3.texture; E.ev.value = ev; E.depth.value = main.depthTexture; E.sharp.value.set(near.at, near.k, camera.near, camera.far); E.beam.value = beam; E.px.value.set(1 / hz.width, 1 / hz.height); run(end, to); if (to) renderer.setRenderTarget(null); } };
}
