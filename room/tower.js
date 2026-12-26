// The parametric tower: the same formula as in our Blender model, worked out again each time a slider moves. Every floor is one rounded square, turned and drawn in a little.
import * as THREE from 'three';
import { shader } from './look.js';
export const START = { twist: 135, floors: 36, slim: 30 }, STEP = .018, AT = [7.56, 3.5, .9045], YAW = 12 * Math.PI / 180;
const M = 96, FINS = 40, A = .098, BELLY = .1, N_ = 3.2;
const ring = (t, n = N_) => 1 / (Math.abs(Math.cos(t)) ** n + Math.abs(Math.sin(t)) ** n) ** (1 / n);
const floorAt = (t, p) => [A * (1 - p.slim / 100 * t + BELLY * Math.sin(Math.PI * t)), p.twist * Math.PI / 180 * (t * t * (3 - 2 * t) * .55 + .45 * t)];
export function tower(light) {      // light = [day, evening], each 48 x 14 values round the tower
  const tex = light.map(a => { const d = new Float32Array(48 * 14 * 4); for (let i = 0; i < 48 * 14; i++) { d.set(a.slice(i * 3, i * 3 + 3), i * 4); d[i * 4 + 3] = 1; } const h = new Uint16Array(d.length); d.forEach((v, i) => h[i] = THREE.DataUtils.toHalfFloat(v)); const t = new THREE.DataTexture(h, 48, 14, THREE.RGBAFormat, THREE.HalfFloatType); t.wrapS = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; });
  const mat = glass => shader({ side: THREE.DoubleSide, defines: glass ? { GLASS: 1 } : {}, uniforms: { day: { value: tex[0] }, eve: { value: tex[1] } }, vertexShader: `varying vec3 vP, vN; varying float vR; void main() { vec4 q = vec4( position, 1.0 ); vR = 1.0;
      #ifdef USE_INSTANCING
        vR = length( position.xz ); q = instanceMatrix * q;
      #endif
      q = modelMatrix * q; vP = q.xyz; vN = vec3( 0.0, 1.0, 0.0 ); gl_Position = projectionMatrix * viewMatrix * q; }`,
    fragmentShader: `uniform sampler2D day, eve; varying float vR; vec3 L( vec3 n, float h ) { vec2 q = vec2( atan( -n.z, n.x ) / 6.2831853 + 0.5 / 48.0, clamp( ( h - 0.92 ) / 0.66, 0.0, 1.0 ) * 13.0 / 14.0 + 0.5 / 14.0 ); return mix( texture2D( day, q ).rgb, texture2D( eve, q ).rgb, night ); }
    void main() { vec3 v = normalize( cameraPosition - vP ), n = normalize( cross( dFdx( vP ), dFdy( vP ) ) ); if ( dot( n, v ) < 0.0 ) n = -n; float up = n.y; vec3 out_ = normalize( vec3( vP.x - 7.56, 0.0, vP.z + 3.5 ) ), side = normalize( vec3( n.x, 0.0, n.z ) + out_ * 0.05 ), l = L( side, vP.y );
      vec3 all = ( L( vec3( 1, 0, 0 ), vP.y ) + L( vec3( -1, 0, 0 ), vP.y ) + L( vec3( 0, 0, 1 ), vP.y ) + L( vec3( 0, 0, -1 ), vP.y ) ) * 0.25; if ( abs( up ) > 0.6 ) l = L( out_, vP.y ) * ( up > 0.0 ? 0.8 : 0.45 ) * smoothstep( 0.72, 1.0, vR ) + all * 0.12;
      #ifdef GLASS
        vec3 c = vec3( 0.03, 0.04, 0.042 ) * l * 0.6 + shine( normalize( mix( n, out_, 0.4 ) ), v, 0.06, vec3( 0.05 ), l ) * 0.6;
      #else
        l *= mix( 0.62, 1.0, clamp( dot( side, out_ ) * 0.5 + 0.5, 0.0, 1.0 ) ); vec3 c = vec3( 0.81, 0.79, 0.74 ) * l;
      #endif
      gl_FragColor = keep( c, 1.0 ); }` });
  const g = new THREE.Group(); g.position.set(AT[0], AT[2], -AT[1]); g.rotation.y = YAW;
  const s = new THREE.Shape(Array.from({ length: M }, (_, i) => { const t = i * 2 * Math.PI / M, r = ring(t); return new THREE.Vector2(r * Math.cos(t), r * Math.sin(t)); })), plate = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); plate.rotateX(-Math.PI / 2);
  const slabs = new THREE.InstancedMesh(plate, mat(), 80), fins = new THREE.Mesh(new THREE.BufferGeometry(), mat()), glass = new THREE.Mesh(new THREE.BufferGeometry(), mat(true)); g.add(slabs, fins, glass); for (const o of [slabs, fins, glass]) o.frustumCulled = false;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), Z = new THREE.Vector3();
  function set(p) {
    const n = p.floors, H = n * STEP; let c = 0; for (let i = 0; i <= n; i++) { const [r, a] = floorAt(i / n, p), z = i * STEP - (i ? .0014 : 0); slabs.setMatrixAt(c++, m.compose(V.set(0, z, 0), q.setFromAxisAngle(Y, a), Z.set(r, .0036, r))); }
    { const [r, a] = floorAt(1, p); slabs.setMatrixAt(c++, m.compose(V.set(0, H + .002, 0), q.setFromAxisAngle(Y, a), Z.set(r * .5, .01, r * .5))); } slabs.count = c; slabs.instanceMatrix.needsUpdate = true;
    const R = 2 * n + 1, P = new Float32Array(FINS * R * 4 * 3), I = []; let o = 0;
    for (let k = 0; k < FINS; k++) { const t = k * 2 * Math.PI / FINS, e = ring(t); for (let j = 0; j < R; j++) { const [r, a] = floorAt(j / n / 2, p), b = t + a, x = r * e * Math.cos(b), y = r * e * Math.sin(b), l = Math.hypot(x, y), nx = x / l, ny = y / l, z = H * j / n / 2; for (const [d, w] of [[-.0015, .00085], [.0044, .00085], [.0044, -.00085], [-.0015, -.00085]]) { P[o++] = x + nx * d - ny * w; P[o++] = z; P[o++] = -(y + ny * d + nx * w); } if (j) { const c0 = (k * R + j - 1) * 4, c1 = c0 + 4; for (let i = 0; i < 4; i++) { const i2 = (i + 1) % 4; I.push(c0 + i, c0 + i2, c1 + i2, c0 + i, c1 + i2, c1 + i); } } } }
    const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.BufferAttribute(P, 3)); f.setIndex(I); fins.geometry.dispose(); fins.geometry = f;
    const GP = new Float32Array(R * M * 3), GI = []; o = 0; for (let j = 0; j < R; j++) { const [r, a] = floorAt(j / n / 2, p); for (let i = 0; i < M; i++) { const t = i * 2 * Math.PI / M, e = ring(t) * r * .86; GP[o++] = e * Math.cos(t + a); GP[o++] = H * j / n / 2; GP[o++] = -e * Math.sin(t + a); if (j) { const a0 = (j - 1) * M + i, a1 = (j - 1) * M + (i + 1) % M; GI.push(a0, a1, a1 + M, a0, a1 + M, a0 + M); } } }
    const w = new THREE.BufferGeometry(); w.setAttribute('position', new THREE.BufferAttribute(GP, 3)); w.setIndex(GI); glass.geometry.dispose(); glass.geometry = w;
  }
  set(START); return { group: g, set };
}
