import * as T from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { degrees } from './dial.ts';
import { type Project } from './model.ts';

const vertexShader = `
  varying vec3 normalV, pointV, pointL;
  void main() {
    normalV=normalize(normalMatrix*normal);
    vec4 p=modelViewMatrix*vec4(position,1.);
    pointV=p.xyz;
    pointL=position;
    gl_Position=projectionMatrix*p;
  }
`;
// Analytic softboxes and a brushed reflection. No remote environment map.
const lighting = `
  varying vec3 normalV,pointV,pointL;
  uniform vec3 tint;
  uniform float polish;
  float soft(float x,float edge,float width) {
    return smoothstep(edge-width,edge+width,x);
  }
  float panel(float x,float a,float b,float blur) {
    return soft(x,a,blur)-soft(x,b,blur);
  }
  void main(){
    vec3 n=normalize(normalV);
    vec3 ray=reflect(normalize(vec3(pointV.xy*.16,-1.)),n);
    float h=ray.y+.25*ray.x;
    float u=ray.x-.38*ray.y;
    float lum=.105+.58*soft(h,.08,.54)+.35*soft(-h,.68,.32);
    lum+=panel(h,-.48,-.31,.1)*.49;
    lum+=panel(u,-.91,-.45,.09)*.9;
    lum+=panel(u,.18,.28,.036)*.46;
    lum+=panel(u,.55,.92,.11)*.68;
    lum-=panel(u,-.27,-.11,.055)*.29;
    lum+=panel(h,.72,.92,.05)*.75;
    lum+=panel(h,-.05,.02,.025)*.34;
    float diffuse=.20+.58*max(0.,dot(n,normalize(vec3(-.5,.9,.42))));
    float brush=sin(length(pointL.xz)*2180.+pointL.y*1360.)*.014;
    float grain=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5;
    float amount=mix(diffuse,max(.035,lum),polish)+brush+grain*.027;
    gl_FragColor=vec4(tint*amount+vec3(.005+.009*pow(1.-abs(n.z),2.)),1.);
    #include <colorspace_fragment>
  }`;
function metal(color: string, shine = 0.88) {
  return new T.ShaderMaterial({
    vertexShader,
    fragmentShader: lighting,
    uniforms: { tint: { value: new T.Color(color) }, polish: { value: shine } },
  });
}
const glass = () =>
  new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader,
    fragmentShader: `
  varying vec3 normalV,pointV,pointL;
  void main(){
    float u=pointV.x-.49*pointV.y+normalV.x*.61;
    float a=(1.-smoothstep(-.45,-.36,u))*.105+
      (smoothstep(.76,.80,u)-smoothstep(.86,.91,u))*.082;
    float r=length(pointL.xy)/.881;
    float shade=pow(r,18.)*(.22+.11*pointL.y-.07*pointL.x);
    gl_FragColor=vec4(mix(vec3(1.),vec3(.025,.034,.045),clamp(shade/(a+.001+shade),0.,1.)),a+shade);
    #include <colorspace_fragment>
  }`,
  });
function add(group: T.Object3D, geom: T.BufferGeometry, material: T.Material, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(geom, material);
  m.position.set(x, y, z);
  group.add(m);
  return m;
}
function turned(group: T.Object3D, profile: number[][], material: T.Material) {
  const geo = new T.LatheGeometry(
    profile.map(([r, y]) => new T.Vector2(r, y)),
    192,
  );
  const m = add(group, geo, material);
  m.rotation.x = Math.PI / 2;
  return m;
}
function release(group: T.Object3D) {
  group.traverse((o) => {
    if (o instanceof T.Mesh) {
      o.geometry.dispose();
      o.material.dispose();
    }
  });
  group.clear();
}
function nipple(base: T.Group, p: Project, depth: number) {
  const port = new T.Group();
  base.add(port);
  const bottom = p.port === 'bottom';
  if (bottom) port.position.set(0, -0.936, -depth * 0.55);
  else {
    port.rotation.x = Math.PI / 2;
    port.position.z = -depth + 0.025;
  }
  const brass = metal('#f4b65f', 0.94),
    dark = metal('#875326'),
    inside = metal('#412611');
  const radius =
    ({ 'М20×1,5': 0.19, 'G 1/2': 0.2, 'G 1/4': 0.135, '1/2 NPT': 0.2 }[p.thread] ?? 0.19) *
    Math.pow(100 / p.diameter, 0.28);
  const cylinder = (r: number, start: number, end: number, m: T.Material, n = 80) => {
    const part = add(port, new T.CylinderGeometry(r, r, end - start, n), m, 0, -(start + end) / 2);
    if (n === 6) part.rotation.y = 0.23;
    return part;
  };
  cylinder(radius * 1.14, 0, 0.115, brass);
  cylinder(radius * 1.32, 0.11, 0.305, brass, 6);
  cylinder(radius * 1.25, 0.305, 0.317, brass, 6);
  cylinder(radius * 0.9, 0.317, 0.38, dark);
  cylinder(radius * 0.89, 0.35, 0.594, brass);
  const points: T.Vector3[] = [];
  const turns = p.thread === 'М20×1,5' ? 8 : 7;
  for (let i = 0; i <= turns * 48; i++) {
    const a = (2 * Math.PI * i) / 48;
    points.push(
      new T.Vector3(
        radius * 0.916 * Math.cos(a),
        -0.365 - (0.216 * i) / (turns * 48),
        radius * 0.916 * Math.sin(a),
      ),
    );
  }
  add(port, new T.TubeGeometry(new T.CatmullRomCurve3(points), turns * 48, 0.012, 6, false), brass);
  cylinder(radius * 0.72, 0.593, 0.625, brass);
  cylinder(radius * 0.36, 0.625, 0.628, inside);
}
function buildBody(base: T.Group, p: Project) {
  const depth = 0.56 * Math.pow(100 / p.diameter, 0.27);
  const steel = metal('#dae0e5'),
    satin = metal('#b1bbc4', 0.55),
    black = metal('#29303a', 0.6);
  const paint =
    p.finish === 'black' ? metal('#262b32', 0.36) : p.finish === 'blue' ? metal('#14479a', 0.42) : satin;
  turned(
    base,
    [
      [0.001, -depth],
      [0.86, -depth],
      [0.921, -depth + 0.006],
      [0.954, -depth + 0.022],
      [0.969, -depth + 0.046],
      [0.974, -depth + 0.08],
      [0.974, -0.085],
      [0.968, -0.072],
      [0.935, -0.052],
    ],
    paint,
  );
  turned(
    base,
    [
      [0.968, -0.107],
      [0.98, -0.103],
      [0.98, -0.078],
      [0.971, -0.072],
    ],
    black,
  );
  turned(
    base,
    [
      [0.936, -0.084],
      [0.976, -0.083],
      [0.991, -0.074],
      [1, -0.052],
      [1, 0.104],
      [0.998, 0.122],
      [0.991, 0.139],
      [0.98, 0.151],
      [0.96, 0.159],
      [0.939, 0.158],
      [0.925, 0.153],
      [0.913, 0.143],
      [0.906, 0.129],
      [0.905, 0.118],
      [0.905, 0.102],
    ],
    p.finish === 'steel' ? steel : paint,
  );
  turned(
    base,
    [
      [0.907, 0.116],
      [0.892, 0.11],
      [0.887, 0.097],
      [0.887, 0.02],
      [0.879, 0.011],
    ],
    black,
  );
  turned(
    base,
    [
      [0.89, 0.093],
      [0.88, 0.085],
      [0.873, 0.042],
      [0.864, 0.011],
      [0.86, 0.006],
    ],
    steel,
  );
  turned(
    base,
    [
      [0.999, -0.056],
      [1.002, -0.047],
      [1.002, -0.039],
      [0.999, -0.037],
    ],
    satin,
  );
  // Recessed rear cover, screws and pressure port.
  turned(
    base,
    [
      [0.7, -depth + 0.01],
      [0.711, -depth - 0.014],
      [0.725, -depth - 0.024],
      [0.745, -depth - 0.019],
      [0.767, -depth],
    ],
    paint,
  );
  for (const t of [0, 2.094, 4.189]) {
    const x = 0.815 * Math.sin(t),
      y = 0.815 * Math.cos(t);
    const screw = add(base, new T.CylinderGeometry(0.047, 0.048, 0.028, 32), steel, x, y, -depth - 0.01);
    screw.rotation.x = Math.PI / 2;
    add(base, new T.BoxGeometry(0.074, 0.009, 0.006), black, x, y, -depth - 0.025).rotation.z = t + 0.3;
  }
  nipple(base, p, depth);
  const cover = add(base, new T.CircleGeometry(0.889, 192), glass(), 0, 0, 0.102);
  cover.renderOrder = 10;
}
function buildHand(pivot: T.Group, p: Project) {
  const needle = new T.Shape();
  needle.moveTo(-0.006, 0.747);
  needle.lineTo(0.006, 0.747);
  needle.lineTo(0.029, 0);
  needle.lineTo(-0.029, 0);
  needle.closePath();
  const tail = new T.Shape();
  tail.moveTo(-0.027, 0);
  tail.lineTo(0.027, 0);
  tail.lineTo(0.054, -0.171);
  tail.quadraticCurveTo(0, -0.185, -0.054, -0.171);
  tail.closePath();
  for (const [shape, color] of [
    [needle, p.hand],
    [tail, '#22272c'],
  ] as const) {
    const g = new T.ExtrudeGeometry(shape, { depth: 0.006, bevelEnabled: false });
    add(pivot, g, new T.MeshBasicMaterial({ color }), 0, 0, 0.046);
    add(
      pivot,
      new T.ShapeGeometry(shape),
      new T.MeshBasicMaterial({ color: '#16202d', transparent: true, opacity: 0.18 }),
      0.01,
      -0.012,
      0.013,
    );
  }
  turned(
    pivot,
    [
      [0.001, 0.03],
      [0.064, 0.03],
      [0.073, 0.043],
      [0.073, 0.074],
      [0.065, 0.086],
      [0.001, 0.086],
    ],
    metal('#23272b', 0.48),
  );
  turned(
    pivot,
    [
      [0.017, 0.086],
      [0.017, 0.09],
      [0.013, 0.095],
      [0.001, 0.095],
    ],
    metal('#c7d0d5'),
  );
}
export class Viewer {
  renderer: T.WebGLRenderer;
  scene = new T.Scene();
  camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 50);
  group = new T.Group();
  body = new T.Group();
  pivot = new T.Group();
  plate = new T.MeshBasicMaterial({ color: 0xffffff });
  angle = -0.31;
  tilt = 0.115;
  zoom = 1;
  side = true;
  lastBody = '';
  lastColor = '';
  svg = '';
  ready: Promise<void> = Promise.resolve();
  async exportGLB(p: Project) {
    await this.ready;
    const root = this.group.clone();
    root.rotation.set(0, 0, 0);
    root.position.set(0, 0, 0);
    root.scale.setScalar(p.diameter / 2000);
    root.name = 'Gauge Studio | concept';
    root.userData = {
      draft: true,
      application: 'Gauge Studio',
      softwareDeveloper: 'ООО ТПК «ТомПрибор» (TomPribor)',
      developerUrl: 'https://tompribor.ru/',
      sourceCode: 'https://github.com/dnevnikrusacha-tech/GaugeStudio',
      nominalDiameterMm: p.diameter,
      port: p.port,
      threadLabel: p.thread,
      note: 'Visual mock-up only. Not a manufacturing drawing.',
    };
    root.traverse((obj) => {
      if (!(obj instanceof T.Mesh)) return;
      const m = obj.material;
      if (m instanceof T.ShaderMaterial) {
        if (m.transparent) {
          obj.material = new T.MeshStandardMaterial({
            color: 0xdaecff,
            opacity: 0.08,
            transparent: true,
            roughness: 0.08,
            depthWrite: false,
          });
        } else {
          obj.material = new T.MeshStandardMaterial({
            color: m.uniforms.tint.value,
            roughness: 0.32,
            metalness: 0.65,
          });
        }
      } else if (m.transparent) obj.visible = false;
    });
    const data = await new GLTFExporter().parseAsync(root, { binary: true });
    if (!(data instanceof ArrayBuffer)) throw Error('GLB');
    return new Blob([data], { type: 'model/gltf-binary' });
  }
  constructor(canvas: HTMLCanvasElement, context: WebGL2RenderingContext) {
    this.renderer = new T.WebGLRenderer({
      canvas,
      context,
      alpha: true,
      antialias: true,
      preserveDrawingBuffer: true,
    });
    this.scene.add(this.group);
    this.group.add(this.body, this.pivot);
    add(this.group, new T.CircleGeometry(0.884, 192), this.plate, 0, 0, 0.005);
    this.camera.position.z = 6;
  }
  update(p: Project, svg: string) {
    const key = [p.finish, p.port, p.diameter, p.thread].join();
    if (key !== this.lastBody) {
      this.side = p.port === 'bottom';
      release(this.body);
      buildBody(this.body, p);
      this.lastBody = key;
    }
    if (this.lastColor !== p.hand) {
      release(this.pivot);
      buildHand(this.pivot, p);
      this.lastColor = p.hand;
    }
    this.pivot.rotation.z = (-degrees(p.position) * Math.PI) / 180;
    if (svg !== this.svg) {
      this.svg = svg;
      const image = new Image();
      image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
      this.ready = image.decode().then(() => {
        if (this.svg !== svg) return;
        const map = new T.Texture(image);
        map.colorSpace = T.SRGBColorSpace;
        map.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
        map.needsUpdate = true;
        this.plate.map?.dispose();
        this.plate.map = map;
        this.plate.needsUpdate = true;
        this.render();
      });
    }
    this.render();
  }
  render() {
    const canvas = this.renderer.domElement;
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const ratio = Math.min(2, Math.max(1.4, devicePixelRatio), 2700 / Math.max(w, h));
    const W = Math.round(w * ratio),
      H = Math.round(h * ratio);
    if (canvas.width !== W || canvas.height !== H) this.renderer.setSize(W, H, false);
    const factor = Math.min(w / 2.49, h / (this.side ? 2.93 : 2.55)) * this.zoom;
    const camera = this.camera;
    camera.left = -w / (2 * factor);
    camera.right = -camera.left;
    camera.top = h / (2 * factor);
    camera.bottom = -camera.top;
    camera.updateProjectionMatrix();
    this.group.rotation.set(this.tilt, this.angle, 0, 'YXZ');
    const mid = new T.Vector3(0, this.side ? -0.284 : 0, this.side ? -0.19 : -0.34).applyEuler(
      this.group.rotation,
    );
    this.group.position.copy(mid).multiplyScalar(-1);
    this.renderer.render(this.scene, camera);
  }
}
