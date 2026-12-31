// Two house models on the shelf under the pictures: a white villa and a pair of timber houses. The file holds the walls (light in one picture, day and evening),
// then trees and people (light at each point), then the glass.
import * as THREE from 'three';
import { shader } from './look.js?v=11';
const HEADV = 'attribute vec3 tone; attribute float kind; varying vec3 vP, vN, vT; varying vec2 vA; varying float vK;';
const SURFACE = `varying vec3 vT; varying vec2 vA; varying float vK;
float hash( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
float soft2( vec2 p ) { vec2 i = floor( p ), f = p - i; f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( hash( i ), hash( i + vec2( 1.0, 0.0 ) ), f.x ), mix( hash( i + vec2( 0.0, 1.0 ) ), hash( i + 1.0 ), f.x ), f.y ); }
vec3 surface( vec3 light, vec3 glow ) { vec3 v = normalize( cameraPosition - vP ), n = normalize( vN ); if ( dot( n, v ) < 0.0 ) n = -n; float k = floor( vK + 0.001 ), rough = ( vK - k ) * 2.0; vec3 col = vT; float fine = 1.0 / ( 1.0 + 900.0 * length( fwidth( vP ) ) );
  if ( k > 0.5 && k < 1.5 ) { vec2 q = vA * vec2( 1.4, 26.0 ); col *= mix( 1.0, 0.74 + 0.36 * soft2( q ) + 0.16 * soft2( q * vec2( 3.0, 3.7 ) ), fine ); }
  else if ( k > 1.5 && k < 2.5 ) { vec3 g = floor( vP * 1100.0 ); float h = fract( sin( dot( g, vec3( 12.99, 78.23, 37.7 ) ) ) * 4375.5 ); col *= mix( 1.0, 0.55 + 0.9 * h, fine ); }
  if ( k > 3.5 ) return mix( col * light, glow, night );
  if ( k > 2.5 ) n = normalize( n + 0.012 * vec3( soft2( vP.xz * 260.0 ) - 0.5, 0.0, soft2( vP.zx * 230.0 + 7.0 ) - 0.5 ) );
  return col * light + shine( n, v, rough, vec3( 0.04 ), light ); }`;
export function houses(buf, day, eve) {
  const [n, m, a, b, g] = new Uint32Array(buf, 0, 5), R = new Float32Array(buf, 24, 4), group = new THREE.Group(); let at = 40; const pad = x => x + 3 & ~3;
  const take = (count, size, parts) => { const all = new THREE.InterleavedBuffer(new Float32Array(buf, at, count * size), size), q = new THREE.BufferGeometry(); at += count * size * 4; for (const [k, s, o] of parts) q.setAttribute(k, new THREE.InterleavedBufferAttribute(all, s, o)); return q; }, index = (q, count) => { q.setIndex(new THREE.BufferAttribute(new Uint16Array(buf, at, count), 1)); at = pad(at + count * 2); return q; };
  const small = count => { const q = new THREE.BufferGeometry(); for (const [k, T, s, norm] of [['position', Float32Array, 3], ['normal', Int8Array, 4, true], ['day', Uint8Array, 4, true], ['eve', Uint8Array, 4, true], ['tone4', Uint8Array, 4, true]]) { const l = new T(buf, at, count * s); q.setAttribute(k, new THREE.BufferAttribute(l, s, !!norm)); at += l.byteLength; } return q; };
  const walls = index(take(n, 14, [['position', 3, 0], ['normal', 3, 3], ['uv', 2, 6], ['uv1', 2, 8], ['tone', 3, 10], ['kind', 1, 13]]), m), round = index(small(a), b), panes = take(g, 6, [['position', 3, 0], ['normal', 3, 3]]);
  const end = 'vec4 p = modelMatrix * vec4( position, 1.0 ); vP = p.xyz; vN = normalize( mat3( modelMatrix ) * normal ); gl_Position = projectionMatrix * viewMatrix * p; }';
  const add = (q, mat) => { const o = new THREE.Mesh(q, mat); group.add(o); return o; };
  add(walls, shader({ side: THREE.DoubleSide, uniforms: { day: { value: day }, eve: { value: eve }, range: { value: new THREE.Vector2(R[0], R[1]) } }, vertexShader: `attribute vec2 uv1; varying vec2 vB; ${HEADV} void main() { vA = uv; vB = uv1; vT = tone; vK = kind; ${end}`,
    fragmentShader: `uniform sampler2D day, eve; uniform vec2 range; varying vec2 vB; ${SURFACE} void main() { vec4 d = texture2D( day, vB ), e = texture2D( eve, vB ); gl_FragColor = keep( surface( mix( pic4( d, range.x ), pic4( e, range.y ), night ), vec3( 1.0, 0.66, 0.36 ) * 1.6 ), 1.0 ); }` }));
  add(round, shader({ side: THREE.DoubleSide, uniforms: { range: { value: new THREE.Vector2(R[2], R[3]) } }, vertexShader: `uniform float night; uniform vec2 range; attribute vec4 day, eve, tone4; varying vec3 vP, vN, vT, vL; varying vec2 vA; varying float vK; vec3 up4( vec3 c ) { c *= c; return c * c; } void main() { vA = vec2( 0.0 ); vT = tone4.rgb; vK = tone4.a * 5.0; vL = mix( up4( day.rgb ) * range.x, up4( eve.rgb ) * range.y, night ); ${end}`,
    fragmentShader: `varying vec3 vL; ${SURFACE} void main() { gl_FragColor = keep( surface( vL, vec3( 0.0 ) ), 1.0 ); }` }));
  const glass = add(panes, shader({ side: THREE.DoubleSide, transparent: true, depthWrite: false, vertexShader: `varying vec3 vP, vN; void main() { ${end}`,
    fragmentShader: 'void main() { vec3 v = normalize( cameraPosition - vP ), n = normalize( vN ); if ( dot( n, v ) < 0.0 ) n = -n; float f = 0.05 + 0.95 * pow( 1.0 - max( dot( n, v ), 0.0 ), 5.0 ); vec3 c = shine( n, v, 0.03, vec3( 1.0 ), vec3( 0.4 ) ); gl_FragColor = vec4( keep( c, 1.0 ).rgb, min( f + 0.05, 1.0 ) ); }' })); glass.renderOrder = 5;
  return group; }
