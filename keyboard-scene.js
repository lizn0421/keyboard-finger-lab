import {
  BufferGeometry, CanvasTexture, Color, CylinderGeometry, DirectionalLight, GLTFLoader, Group, HemisphereLight,
  LineBasicMaterial, LineSegments, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  OrthographicCamera, PCFShadowMap, PlaneGeometry, Quaternion, RingGeometry, RoundedBoxGeometry,
  Scene, ShadowMaterial, SRGBColorSpace, Vector3, WebGLRenderer
} from "./vendor/three.js";

const KEY_TOP = .59;
const ROW_START = -2.22;
const KEY_PITCH = .98;
const UP = new Vector3(0, 1, 0);
const SKIN = "#d19a86";
const SIDE = {
  left: { sign: -1, home: { pinky: "KeyA", ring: "KeyS", middle: "KeyD", index: "KeyF" } },
  right: { sign: 1, home: { pinky: "Semicolon", ring: "KeyL", middle: "KeyK", index: "KeyJ" } }
};

const PALETTE = {
  cream: new Color("#eee9e5"),
  modifier: new Color("#bcb3de"),
  home: new Color("#dbceff"),
  target: new Color("#ffcc72"),
  correct: new Color("#9ae4bb"),
  wrong: new Color("#ef8b9b"),
  dark: new Color("#34304f")
};

function standard(color, roughness = .62) {
  return new MeshStandardMaterial({ color, roughness, metalness: .04 });
}

function block(x, y, z, w, h, d, radius, material) {
  const mesh = new Mesh(new RoundedBoxGeometry(w, h, d, 2, radius), material);
  mesh.position.set(x, y, z);
  mesh.receiveShadow = true;
  return mesh;
}

function sleeve() {
  const cuff = new Group();
  const layers = [
    { back: .85, front: .75, length: .94, z: .48, color: "#40375d" },
    { back: .78, front: .77, length: .17, z: .10, color: "#665786" },
    { back: .79, front: .79, length: .045, z: .22, color: "#a18cc4" }
  ];
  layers.forEach(({ back, front, length, z, color }) => {
    const geometry = new CylinderGeometry(back, front, length, 28);
    geometry.scale(1, 1, .71);
    const mesh = new Mesh(geometry, standard(color, .91));
    mesh.rotation.x = Math.PI / 2;
    mesh.position.z = z;
    mesh.castShadow = true;
    cuff.add(mesh);
  });
  cuff.rotation.x = -.20;
  return cuff;
}

function keyWidth(size) {
  if (size === "space-key") return 6.45;
  if (!size) return 1;
  return Number(size.slice(5).replace("-", "."));
}

function buildLabelAtlas(rows) {
  const sheet = document.createElement("canvas");
  const columns = 16;
  const cell = 96;
  sheet.width = columns * cell;
  sheet.height = Math.ceil(rows.flat().length / columns) * cell;
  const pen = sheet.getContext("2d");
  pen.fillStyle = "#282139";
  pen.textBaseline = "middle";
  const labels = new Map();
  rows.flat().forEach(([code, label, , shifted], index) => {
    const x = (index % columns) * cell;
    const y = Math.floor(index / columns) * cell;
    pen.textAlign = "center";
    pen.font = label.length > 1 ? "700 29px system-ui" : "750 42px system-ui";
    pen.fillText(label, x + cell / 2, y + (shifted ? 60 : 48));
    if (shifted) {
      pen.textAlign = "left";
      pen.font = "700 25px system-ui";
      pen.fillText(shifted, x + 17, y + 26);
    }
    const geometry = new PlaneGeometry(label.length > 1 ? 1.24 : .82, .78);
    const uv = geometry.attributes.uv;
    for (let point = 0; point < uv.count; point += 1) {
      uv.setXY(point, (x + uv.getX(point) * cell) / sheet.width, 1 - (y + (1 - uv.getY(point)) * cell) / sheet.height);
    }
    geometry.rotateX(-Math.PI / 2);
    labels.set(code, geometry);
  });
  const texture = new CanvasTexture(sheet);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return { labels, material: new MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }) };
}

function buildKeyboard(scene, rows) {
  const keyboard = new Group();
  const base = standard("#46426b", .38);
  const plate = standard("#655c88", .7);
  const lower = standard("#211d36", .55);
  const trim = new MeshBasicMaterial({ color: "#b592ff" });
  keyboard.add(
    block(0, -.12, -.23, 15.58, .34, 5.26, .17, lower),
    block(0, .14, -.23, 15.53, .42, 5.25, .20, base),
    block(0, .30, -.23, 15.18, .16, 5.02, .08, plate),
    block(0, .08, 2.385, 13.9, .046, .022, .01, trim)
  );
  const { labels, material: labelMaterial } = buildLabelAtlas(rows);
  const keys = new Map();
  const shapes = new Map();
  rows.forEach((row, rowIndex) => {
    const rowWidth = row.reduce((sum, entry) => sum + keyWidth(entry[2]), 0);
    let offset = -rowWidth / 2;
    row.forEach(([code, , size]) => {
      const width = keyWidth(size);
      const x = offset + width / 2;
      const z = ROW_START + rowIndex * KEY_PITCH;
      const color = code === "KeyF" || code === "KeyJ" ? PALETTE.home : size ? PALETTE.modifier : PALETTE.cream;
      if (!shapes.has(width)) {
        shapes.set(width, new RoundedBoxGeometry(width - .075, .32, .91, 2, .085));
      }
      const top = new Group();
      top.position.set(x, KEY_TOP - .16, z);
      const material = standard(color);
      const cap = new Mesh(shapes.get(width), material);
      cap.receiveShadow = true;
      const label = new Mesh(labels.get(code), labelMaterial);
      label.position.y = .163;
      top.add(cap, label);
      if (code === "KeyF" || code === "KeyJ") {
        top.add(block(0, .164, .22, .18, .018, .035, .006, standard("#716890")));
      }
      const well = block(x, .376, z, width - .020, .071, .954, .025, standard(PALETTE.dark, .8));
      keyboard.add(well, top);
      keys.set(code, { x, z, top, material, well, color, flash: null });
      offset += width;
    });
  });
  scene.add(keyboard);
  return keys;
}

function buildFloor(scene) {
  const grid = [];
  for (let offset = -16; offset <= 16; offset += 1) {
    grid.push(-16, -.355, offset, 16, -.355, offset, offset, -.355, -16, offset, -.355, 16);
  }
  const lines = new BufferGeometry().setFromPoints(
    Array.from({ length: grid.length / 3 }, (_, i) => new Vector3(...grid.slice(i * 3, i * 3 + 3)))
  );
  scene.add(new LineSegments(lines, new LineBasicMaterial({ color: "#b5a2ff", transparent: true, opacity: .115 })));
  const floor = new Mesh(new PlaneGeometry(38, 38), new ShadowMaterial({ opacity: .27 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -.36;
  floor.receiveShadow = true;
  scene.add(floor);
}

function boneNames(digit) {
  const prefix = digit === "thumb" ? "thumb" : digit + "-finger";
  return ["metacarpal", "phalanx-proximal", ...(digit === "thumb" ? [] : ["phalanx-intermediate"]), "phalanx-distal", "tip"]
    .map((joint) => prefix + "-" + joint);
}

function buildHand(asset, side, keys) {
  const { sign, home } = SIDE[side];
  const root = new Group();
  const orient = new Matrix4().set(
    0, 0, sign, 0,
    sign, 0, 0, 0,
    0, 1, 0, 0,
    0, 0, 0, 1
  );
  root.quaternion.setFromRotationMatrix(orient);
  root.quaternion.premultiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), .25));
  root.scale.setScalar(28.5);
  root.add(asset.scene);
  const skin = standard(SKIN, .53);
  skin.metalness = 0;
  asset.scene.traverse((node) => {
    if (!node.isSkinnedMesh) return;
    node.material = skin;
    node.frustumCulled = false;
    node.castShadow = true;
  });
  const wrist = asset.scene.getObjectByName("wrist");
  const wristOffset = wrist.position.clone().multiplyScalar(root.scale.x).applyQuaternion(root.quaternion);
  const palmX = Object.values(home).reduce((sum, code) => sum + keys.get(code).x, 0) / 4 + sign * .09;
  const restingWrist = new Vector3(palmX, 1.01, 3.46);
  root.position.copy(restingWrist).sub(wristOffset);
  const digits = Object.entries({ ...home, thumb: "Space" }).map(([name, code]) => {
    const nodes = boneNames(name).map((joint) => asset.scene.getObjectByName(joint));
    const binds = nodes.map((bone) => ({ position: bone.position.clone(), rotation: bone.quaternion.clone() }));
    const cap = keys.get(code);
    const rest = new Vector3(name === "thumb" ? keys.get(home.index).x - sign * .85 : cap.x, name === "thumb" ? .98 : .83, cap.z + .26);
    return { id: side + "-" + name, nodes, binds, rest, position: rest.clone(), target: rest.clone() };
  });
  const marker = new Mesh(new RingGeometry(.085, .141, 24), new MeshBasicMaterial({ color: "#ffda91" }));
  marker.rotation.x = -Math.PI / 2;
  return { sign, root, cuff: sleeve(), marker, wristOffset, restingWrist, digits, movement: new Vector3(), reach: new Vector3() };
}

function aimHand(hand, keys, targets, contacts) {
  hand.reach.set(0, 0, 0);
  hand.cuedDigit = hand.digits.find(({ id }) => contacts[id] || targets[id]);
  for (const digit of hand.digits) {
    const code = contacts[digit.id] || targets[digit.id];
    const cap = keys.get(code);
    if (!cap || code === "Space") continue;
    const x = cap.x - (code.startsWith("Shift") ? hand.sign * .62 : 0);
    const dz = cap.z - digit.rest.z;
    hand.reach.x = Math.max(-1.47, Math.min(1.47, (x - digit.rest.x) * .46));
    hand.reach.z = dz < 0 ? Math.max(-1.44, dz * .64) : dz * .36;
    hand.reach.y = dz < -.55 ? .12 : 0;
    break;
  }
  hand.digits.forEach((digit) => {
    const code = contacts[digit.id] || targets[digit.id];
    const cap = keys.get(code);
    if (!cap) {
      digit.target.copy(digit.rest).addScaledVector(hand.reach, .72);
      return;
    }
    const x = code === "Space"
      ? digit.rest.x
      : cap.x - (code.startsWith("Shift") ? hand.sign * .62 : 0);
    digit.target.set(x, contacts[digit.id] ? KEY_TOP + .08 : KEY_TOP + .42, cap.z + .12);
  });
}

function worldBind(hand, position) {
  return position.clone().multiplyScalar(hand.root.scale.x).applyQuaternion(hand.root.quaternion).add(hand.root.position);
}

function poseDigit(hand, digit) {
  const { nodes, binds, position } = digit;
  const base = worldBind(hand, binds[1].position);
  const last = binds.length - 1;
  const scale = hand.root.scale.x;
  const direction = position.clone().sub(base);
  const distance = Math.max(.001, direction.length());
  direction.divideScalar(distance);
  const bend = UP.clone().addScaledVector(direction, -UP.dot(direction)).normalize();
  const points = [worldBind(hand, binds[0].position), base];
  if (last === 4) {
    let a = binds[2].position.distanceTo(binds[1].position) * scale;
    let b = (binds[3].position.distanceTo(binds[2].position) + binds[4].position.distanceTo(binds[3].position)) * scale;
    const extension = Math.max(1, (distance + .015) / (a + b));
    a *= extension;
    b *= extension;
    const along = Math.max(distance * .25, Math.min(distance * .82, (distance ** 2 + a ** 2 - b ** 2) / (2 * distance)));
    const arch = Math.min(.51, Math.sqrt(Math.max(0, a ** 2 - along ** 2)));
    const middle = base.clone().addScaledVector(direction, along).addScaledVector(bend, arch);
    points.push(middle, middle.clone().lerp(position, .69).addScaledVector(bend, .06));
  } else {
    points.push(base.clone().lerp(position, .64).addScaledVector(bend, .16));
  }
  points.push(position.clone());
  const local = points.map((point) => hand.root.worldToLocal(point));
  for (let i = 1; i < nodes.length; i += 1) {
    nodes[i].position.copy(local[i]);
    const segment = Math.min(i, last - 1);
    const restAxis = binds[segment + 1].position.clone().sub(binds[segment].position).normalize();
    const axis = local[segment + 1].clone().sub(local[segment]).normalize();
    const rotate = new Quaternion().setFromUnitVectors(restAxis, axis);
    nodes[i].quaternion.copy(binds[i].rotation).premultiply(rotate);
  }
}

function poseHand(hand, amount) {
  hand.movement.lerp(hand.reach, amount);
  hand.root.position.copy(hand.restingWrist).sub(hand.wristOffset).add(hand.movement);
  hand.cuff.position.copy(hand.restingWrist).add(hand.movement);
  hand.root.updateMatrixWorld(true);
  hand.digits.forEach((digit) => {
    digit.position.lerp(digit.target, amount);
    poseDigit(hand, digit);
  });
  hand.marker.visible = Boolean(hand.cuedDigit);
  if (hand.cuedDigit) {
    hand.marker.position.copy(hand.cuedDigit.position);
    hand.marker.position.y += .26;
    hand.marker.position.z += .14;
  }
}

export async function createKeyboardScene(host, rows, { onContextLost }) {
  // Probe WebGL2 without emitting a renderer error on devices using the 2D view.
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2", { antialias: true, alpha: true });
  if (!context) throw new Error("WebGL2 unavailable");
  const loader = new GLTFLoader();
  const files = Object.keys(SIDE).map((side) => loader.loadAsync(new URL("./assets/hand-" + side + ".glb", import.meta.url).href));
  const models = await Promise.all(files);
  const renderer = new WebGLRenderer({ canvas, context });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.55));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, .1, 80);
  camera.position.set(0, 15, 11);
  camera.lookAt(0, 0, .50);
  const sky = new HemisphereLight("#fff1ee", "#b3a5e5", 1.68);
  const main = new DirectionalLight("#fff0e8", 1.85);
  main.position.set(-5.4, 10.2, 4.0);
  main.castShadow = true;
  main.shadow.mapSize.set(1024, 1024);
  Object.assign(main.shadow.camera, { left: -9, right: 9, top: 5.5, bottom: -5.5, near: .1, far: 25 });
  main.shadow.normalBias = .026;
  const rim = new DirectionalLight("#c0b0ff", 1.24);
  rim.position.set(6, 4, -5);
  scene.add(sky, main, rim);
  buildFloor(scene);
  const keys = buildKeyboard(scene, rows);
  const hands = Object.keys(SIDE).map((side, index) => buildHand(models[index], side, keys));
  hands.forEach((hand) => scene.add(hand.root, hand.cuff, hand.marker));
  const media = window.matchMedia("(prefers-reduced-motion: reduce)");
  let visible = false;
  let frame = 0;
  let animateUntil = 0;
  let renderable = false;
  let currentTargets = {};
  let currentContacts = {};

  function schedule(milliseconds = 0) {
    animateUntil = Math.max(animateUntil, performance.now() + milliseconds);
    if (!frame && visible && renderable) frame = requestAnimationFrame(draw);
  }

  function draw(now) {
    frame = 0;
    if (!visible || !renderable) return;
    const targets = new Set(Object.values(currentTargets));
    const touches = new Set(Object.values(currentContacts));
    const amount = media.matches || now >= animateUntil ? 1 : .47;
    keys.forEach((key, code) => {
      if (key.flash && key.flash.until <= now) key.flash = null;
      const tint = key.flash ? key.flash.color : targets.has(code) ? PALETTE.target : key.color;
      key.material.color.lerp(tint, amount);
      key.well.material.color.lerp(targets.has(code) ? PALETTE.target : PALETTE.dark, amount);
      const depth = KEY_TOP - .16 - (touches.has(code) || key.flash?.pressed ? .12 : 0);
      key.top.position.y += (depth - key.top.position.y) * amount;
    });
    hands.forEach((hand) => poseHand(hand, amount));
    renderer.render(scene, camera);
    if (now < animateUntil && !media.matches) schedule();
  }

  function resize() {
    const { width, height } = host.getBoundingClientRect();
    renderable = Boolean(width && height);
    if (!renderable) return;
    const aspect = width / height;
    const y = Math.max(3.63, 8.20 / aspect);
    camera.top = y;
    camera.bottom = -y;
    camera.right = y * aspect;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    schedule();
  }

  function setPose(targets, contacts) {
    currentTargets = targets;
    currentContacts = contacts;
    hands.forEach((hand) => aimHand(hand, keys, targets, contacts));
    schedule(180);
  }

  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    renderable = false;
    onContextLost();
  });
  canvas.addEventListener("webglcontextrestored", resize);
  host.appendChild(canvas);
  new ResizeObserver(resize).observe(host);
  resize();
  return {
    setPose,
    setVisible(value) {
      visible = value;
      if (visible) resize();
    },
    flash(code, correct) {
      const key = keys.get(code);
      if (!key) return;
      key.flash = { color: correct ? PALETTE.correct : PALETTE.wrong, pressed: true, until: performance.now() + 180 };
      schedule(195);
      if (media.matches) window.setTimeout(() => schedule(), 185);
    }
  };
}
