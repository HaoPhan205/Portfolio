import * as THREE from "three";
import { FontLoader, type Font } from "three/examples/jsm/loaders/FontLoader.js";
import { TextGeometry } from "three/examples/jsm/geometries/TextGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  FONTS,
  animAt,
  getFrame,
  getMaterial,
  type FontId,
  type Settings,
} from "./presets";

const RAD = Math.PI / 180;
const fontCache = new Map<FontId, Font>();

async function loadFont(id: FontId): Promise<Font> {
  const hit = fontCache.get(id);
  if (hit) return hit;
  const spec = FONTS.find((f) => f.id === id) ?? FONTS[0];
  const font = await new FontLoader().loadAsync(spec.url);
  fontCache.set(id, font);
  return font;
}

/**
 * Canh chu 3D. Khong biet gi ve React — chi nhan canvas va settings.
 * Nen trong suot, vi video nen nam o the <video> phia sau canvas;
 * nho vay anh xuat ra giu duoc alpha de mang vao Final Cut / Premiere.
 */
export class TextScene {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(32, 9 / 16, 0.1, 100);
  private group = new THREE.Group();
  private mesh: THREE.Mesh | null = null;
  private key: THREE.DirectionalLight;
  private rim: THREE.DirectionalLight;
  private pmrem: THREE.PMREMGenerator;
  private env: THREE.Texture;
  private settings: Settings | null = null;
  /** He so co chu cho vua khung, tinh lai moi lan build */
  private fit = 1;
  private disposed = false;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      preserveDrawingBuffer: true,
    });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1;

    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.env = this.pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.env;

    this.key = new THREE.DirectionalLight(0xffffff, 2.2);
    this.rim = new THREE.DirectionalLight(0xbfe9ff, 1.4);
    this.rim.position.set(-3, 1.5, -2.5);
    this.scene.add(this.key, this.rim, this.group);

    this.camera.position.set(0, 0, 4.2);
  }

  setFrame(frameId: Settings["frame"], cssWidth: number) {
    const f = getFrame(frameId);
    const ratio = f.w / f.h;
    const cssHeight = cssWidth / ratio;
    // Gioi han 2 de khong tao buffer qua lon tren man hinh retina lon.
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(cssWidth, cssHeight, false);
    this.camera.aspect = ratio;
    this.camera.updateProjectionMatrix();
  }

  /** Dung lai hinh hoc + chat lieu. Goi khi settings doi. */
  async build(s: Settings) {
    if (this.disposed) return;
    this.settings = s;
    const font = await loadFont(s.font);
    if (this.disposed) return;

    this.clearMesh();

    const geo = new TextGeometry(s.text || " ", {
      font,
      size: s.size,
      depth: s.depth,
      curveSegments: 10,
      bevelEnabled: s.bevel > 0,
      bevelThickness: s.bevel,
      bevelSize: s.bevel * 0.8,
      bevelSegments: 4,
    });
    geo.center();

    // Chu dai bao nhieu cung phai nam gon trong khung: do be ngang thuc te
    // cua vung nhin tai z=0 roi co chu lai cho vua, thay vi de nguoi dung
    // tu keo thanh "co chu" cho den khi het tran.
    geo.computeBoundingBox();
    const bb = geo.boundingBox;
    const f = getFrame(s.frame);
    const visH = 2 * Math.tan((this.camera.fov * RAD) / 2) * this.camera.position.z;
    const visW = visH * (f.w / f.h);
    const w = bb ? bb.max.x - bb.min.x : 1;
    const h = bb ? bb.max.y - bb.min.y : 1;
    this.fit = Math.min((visW * 0.86) / Math.max(w, 1e-6), (visH * 0.4) / Math.max(h, 1e-6));

    const m = getMaterial(s.material);
    const base = {
      metalness: m.metalness,
      roughness: m.roughness,
      clearcoat: m.clearcoat,
      clearcoatRoughness: 0.06,
      transmission: m.transmission,
      ior: m.ior,
      thickness: m.transmission > 0 ? s.depth * 2 : 0,
      envMapIntensity: m.envIntensity,
      transparent: true,
    };
    const face = new THREE.MeshPhysicalMaterial({ ...base, color: new THREE.Color(m.color) });
    const side = new THREE.MeshPhysicalMaterial({
      ...base,
      color: new THREE.Color(m.sideColor ?? m.color),
      roughness: Math.min(1, m.roughness + 0.12),
    });

    // ExtrudeGeometry tach san 2 nhom: 0 = mat truoc/sau, 1 = canh ben.
    this.mesh = new THREE.Mesh(geo, [face, side]);
    this.group.add(this.mesh);
  }

  /** p = tien do animation 0..1. Goi moi frame. */
  render(p: number) {
    const s = this.settings;
    if (!s || this.disposed) return;

    const a = animAt(s.anim, p);
    this.group.rotation.set(s.rotX * RAD, (s.rotY + a.extraRotY) * RAD, s.rotZ * RAD);
    this.group.position.set(s.posX, s.posY + a.offsetY, 0);
    this.group.scale.setScalar(this.fit * s.size * a.scale);

    if (this.mesh) {
      const mats = this.mesh.material as THREE.MeshPhysicalMaterial[];
      for (const mat of mats) mat.opacity = a.opacity;
    }

    const rad = s.lightAngle * RAD;
    this.key.position.set(Math.sin(rad) * 4, Math.cos(rad) * 3 + 1, 3.5);
    this.key.intensity = 2.2 * s.lightPower;
    this.rim.intensity = 1.4 * s.lightPower;

    this.renderer.render(this.scene, this.camera);
  }

  /** PNG trong suot o dung do phan giai khung da chon. */
  toPNG(frameId: Settings["frame"], p: number): string {
    const f = getFrame(frameId);
    const prevRatio = this.renderer.getPixelRatio();
    const size = new THREE.Vector2();
    this.renderer.getSize(size);

    this.renderer.setPixelRatio(1);
    this.renderer.setSize(f.w, f.h, false);
    this.camera.aspect = f.w / f.h;
    this.camera.updateProjectionMatrix();
    this.render(p);
    const url = this.renderer.domElement.toDataURL("image/png");

    this.renderer.setPixelRatio(prevRatio);
    this.renderer.setSize(size.x, size.y, false);
    this.camera.updateProjectionMatrix();
    this.render(p);
    return url;
  }

  get canvas() {
    return this.renderer.domElement;
  }

  private clearMesh() {
    if (!this.mesh) return;
    this.group.remove(this.mesh);
    this.mesh.geometry.dispose();
    for (const m of this.mesh.material as THREE.Material[]) m.dispose();
    this.mesh = null;
  }

  dispose() {
    this.disposed = true;
    this.clearMesh();
    this.env.dispose();
    this.pmrem.dispose();
    this.renderer.dispose();
  }
}
