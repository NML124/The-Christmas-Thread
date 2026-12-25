"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { MotionPoint } from "./stage-effects";

interface Props {
  kind: "gift" | "tree";
  opened: boolean;
  ornaments: { color: string }[];
  placed: number[];
  crowned: boolean;
  reduced: boolean;
  low: boolean;
  pointer: { current: MotionPoint };
  tone: { gold: string; burgundy: string; fir: string };
}

function makeGift(tone: Props["tone"]) {
  const model = new THREE.Group();
  const fabric = new THREE.MeshStandardMaterial({ color: tone.burgundy, roughness: 0.56 });
  const lidFabric = new THREE.MeshStandardMaterial({ color: "#8b293c", roughness: 0.5 });
  const gold = new THREE.MeshStandardMaterial({ color: tone.gold, metalness: 0.45, roughness: 0.31, emissive: "#72360b", emissiveIntensity: 0.24 });
  const seam = new THREE.MeshStandardMaterial({ color: "#481323", roughness: 0.72 });
  const addBox = (parent: THREE.Group, size: number[], position: number[], material: THREE.Material) => {
    const radius = Math.min(0.025, Math.min(...size) / 3);
    const mesh = new THREE.Mesh(new RoundedBoxGeometry(size[0], size[1], size[2], 2, radius), material);
    mesh.position.set(position[0], position[1], position[2]);
    parent.add(mesh);
  };
  addBox(model, [1.92, 1.24, 1.62], [0, -0.14, 0], fabric);
  addBox(model, [1.8, 0.05, 1.5], [0, 0.475, 0], seam);
  addBox(model, [0.23, 1.25, 1.638], [0, -0.14, 0], gold);
  addBox(model, [1.938, 1.25, 0.23], [0, -0.14, 0], gold);

  const lid = new THREE.Group();
  lid.position.y = 0.57;
  model.add(lid);
  addBox(lid, [2.03, 0.24, 1.73], [0, 0, 0], lidFabric);
  addBox(lid, [0.24, 0.246, 1.743], [0, 0.004, 0], gold);
  addBox(lid, [2.042, 0.246, 0.24], [0, 0.004, 0], gold);

  for (const sign of [-1, 1]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.17, 0), new THREE.Vector3(sign * 0.45, 0.66, -0.07),
      new THREE.Vector3(sign * 0.82, 0.56, 0.02), new THREE.Vector3(sign * 0.64, 0.31, 0.19),
      new THREE.Vector3(0, 0.17, 0),
    ]);
    const bow = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.065, 8, true), gold);
    bow.scale.z = 0.76;
    lid.add(bow);
  }
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.14, 20, 12), gold);
  knot.scale.set(1.15, 0.7, 0.8);
  knot.position.y = 0.18;
  lid.add(knot);

  const light = new THREE.PointLight("#ffb455", 0, 7, 1.3);
  light.position.set(0, 0.56, 0);
  model.add(light);
  return { model, lid, light };
}

function makeTree(options: Props) {
  const model = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.075, 3.3, 10),
    new THREE.MeshStandardMaterial({ color: "#45312d", roughness: 0.88 }),
  );
  trunk.position.y = 0.64;
  model.add(trunk);

  // Whorled spruce branches with fine needle sprays instead of solid cones.
  let seed = 7391;
  const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const tiers = 18;
  const perTier = 9;
  const sprays = options.low ? 18 : 28;
  const needlesPerSpray = options.low ? 10 : 18;
  const wood = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(.006, .012, 1, 5),
    new THREE.MeshStandardMaterial({ color: "#4c4432", roughness: .95 }),
    tiers * perTier,
  );
  const needles = new THREE.InstancedMesh(
    new THREE.ConeGeometry(.011, .20, 3),
    new THREE.MeshStandardMaterial({ roughness: .86 }),
    tiers * perTier * sprays * needlesPerSpray,
  );
  const dummy = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);
  const palette = [options.tone.fir, "#22513a", "#133e2e", "#396348", "#496f50"];
  let needleIndex = 0;
  for (let tier = 0; tier < tiers; tier++) {
    const height = tier / (tiers - 1);
    for (let branch = 0; branch < perTier; branch++) {
      const theta = branch / perTier * Math.PI * 2 + tier * 2.39996 + random() * .25;
      const length = (1 - height) * (1.08 + random() * .25) + .035;
      const base = new THREE.Vector3(0, -.91 + height * 3.22 + (random() - .5) * .09, 0);
      const tip = new THREE.Vector3(Math.cos(theta) * length, base.y - .13 * (1 - height) + height * .07, Math.sin(theta) * length);
      const direction = tip.clone().sub(base);
      dummy.position.copy(base).addScaledVector(direction, .5);
      dummy.quaternion.setFromUnitVectors(up, direction.clone().normalize());
      dummy.scale.set(1 - height * .7, direction.length(), 1 - height * .7);
      dummy.updateMatrix();
      wood.setMatrixAt(tier * perTier + branch, dummy.matrix);
      for (let spray = 0; spray < sprays; spray++) {
        const along = (spray + .5) / sprays;
        const side = new THREE.Vector3(-Math.sin(theta), 0, Math.cos(theta));
        const center = base.clone().addScaledVector(direction, along);
        center.y += Math.sin(along * Math.PI) * .10;
        center.addScaledVector(side, (random() - .5) * length * .4 * (1 - along));
        for (let needle = 0; needle < needlesPerSpray; needle++) {
          const angle = needle / needlesPerSpray * Math.PI * 2;
          const axis = new THREE.Vector3(Math.cos(theta) * .45 + Math.cos(angle) * .75, .2 + random() * .7, Math.sin(theta) * .45 + Math.sin(angle) * .75).normalize();
          dummy.position.copy(center).addScaledVector(axis, .035 + random() * .055);
          dummy.quaternion.setFromUnitVectors(up, axis);
          const scale = .6 + random() * .65;
          dummy.scale.set(scale, scale * (1 - height * .35), scale);
          dummy.updateMatrix();
          needles.setMatrixAt(needleIndex, dummy.matrix);
          needles.setColorAt(needleIndex++, new THREE.Color(palette[Math.floor(random() * palette.length)]));
        }
      }
    }
  }
  model.add(wood, needles);

  const lights = new THREE.Group();
  const dot = new THREE.SphereGeometry(0.027, 7, 5);
  const groups = options.ornaments.map((item) => {
    const color = new THREE.Color(item.color);
    return new THREE.MeshBasicMaterial({ color: color.lerp(new THREE.Color("#fff2b3"), 0.52) });
  });
  for (let i = 0; i < 90 && groups.length; i++) {
    const u = i / 90;
    const theta = u * Math.PI * 13;
    const radius = 1.05 * (1 - u * 0.88);
    const mesh = new THREE.Mesh(dot, groups[i % groups.length]);
    mesh.position.set(Math.cos(theta) * radius, -0.8 + u * 2.91, Math.sin(theta) * radius);
    mesh.userData.group = i % groups.length;
    lights.add(mesh);
  }
  model.add(lights);

  const ornaments = options.ornaments.map((ornament, i) => {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.105, 16, 12),
      new THREE.MeshStandardMaterial({ color: ornament.color, metalness: 0.18, roughness: 0.19, emissive: ornament.color, emissiveIntensity: 0.11 }),
    );
    const ratio = (i + 0.5) / options.ornaments.length;
    const row = -0.66 + ratio * 2.4;
    const theta = Math.PI * (0.27 + (i % 2) * 0.45);
    const ring = 1.22 - ratio * 0.89;
    mesh.position.set(Math.cos(theta) * ring, row, Math.sin(theta) * ring);
    model.add(mesh);
    return mesh;
  });

  const silhouette = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const radius = i % 2 ? 0.105 : 0.25;
    const angle = Math.PI / 2 + i / 10 * Math.PI * 2;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (i === 0) silhouette.moveTo(x, y);
    else silhouette.lineTo(x, y);
  }
  silhouette.closePath();
  const star = new THREE.Mesh(
    new THREE.ExtrudeGeometry(silhouette, { depth: 0.05, bevelEnabled: true, bevelSize: 0.014, bevelThickness: 0.014, bevelSegments: 1 }),
    new THREE.MeshStandardMaterial({ color: "#ffe9ac", emissive: "#ffba4e", emissiveIntensity: 1.55, roughness: 0.28 }),
  );
  star.position.y = 2.48;
  model.add(star);
  return { model, lights, ornaments, star };
}

export default function SceneWorld(props: Props) {
  const host = useRef<HTMLDivElement>(null);
  const latest = useRef(props);
  const controls = useRef<((value: Props) => void) | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => { latest.current = props; controls.current?.(props); }, [props]);

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const settings = latest.current;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: !settings.low, powerPreference: "low-power" });
    } catch {
      setFailed(true);
      return;
    }
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.35;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, settings.low ? 1 : 1.65));
    renderer.domElement.setAttribute("aria-hidden", "true");
    element.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(33, 1, 0.1, 35);
    const tree = settings.kind === "tree" ? makeTree(settings) : null;
    const gift = tree ? null : makeGift(settings.tone);
    const model = (tree || gift)!.model;
    scene.add(model);
    scene.add(new THREE.HemisphereLight("#d6e8ff", "#534153", tree ? 1.45 : 1.32));
    const key = new THREE.DirectionalLight("#ffd895", 2.15);
    key.position.set(3, 5, 4);
    scene.add(key);
    const rim = new THREE.DirectionalLight("#8abfff", 2.9);
    rim.position.set(-4, 2.5, -3);
    scene.add(rim);

    const cameraRig = { distance: 1 };
    const animate = gsap.context(() => {
      if (!settings.reduced) gsap.from(cameraRig, { distance: 1.07, duration: 2.5, ease: "power2.out" });
    });
    let opened = false;
    controls.current = (value) => {
      if (tree) {
        tree.star.visible = value.crowned;
        tree.ornaments.forEach((mesh, index) => { mesh.visible = value.placed.includes(index); });
        tree.lights.children.forEach((mesh) => { mesh.visible = value.placed.includes(mesh.userData.group as number); });
      }
      if (gift && value.opened !== opened) {
        opened = value.opened;
        animate.add(() => {
          const duration = value.reduced ? 0 : 0.82;
          gsap.to(gift.lid.position, { y: opened ? 1.97 : 0.57, x: opened ? -0.62 : 0, duration, ease: "power3.out", overwrite: true });
          gsap.to(gift.lid.rotation, { z: opened ? 0.48 : 0, x: opened ? -0.32 : 0, duration, overwrite: true });
          gsap.to(gift.light, { intensity: opened ? 13 : 0, duration: duration * 0.6, overwrite: true });
        });
      }
    };
    controls.current(settings);

    let frame = 0;
    let framingDistance = 8;
    function resize() {
      if (!element) return;
      const width = element.clientWidth;
      const height = element.clientHeight;
      if (!width || !height) return;
      camera.aspect = width / height;
      // Reserve the complete envelope of the lifted, rotated lid and bow.
      const halfHeight = tree ? 2.16 : 2.35;
      const halfWidth = tree ? 1.65 : 2.15;
      const tangent = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      framingDistance = Math.max(halfHeight / tangent, halfWidth / (tangent * camera.aspect)) + 1.1;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    }
    const observer = new ResizeObserver(resize);
    observer.observe(element);
    resize();

    function render(ms: number) {
      if (!document.hidden) {
        const value = latest.current;
        const point = value.pointer.current;
        const t = value.reduced ? 0 : ms / 1000;
        const pX = point.active ? ((point.x / Math.max(window.innerWidth, 1)) - 0.5) * 0.28 : point.tiltX * 0.15;
        model.rotation.y = THREE.MathUtils.lerp(model.rotation.y, (tree ? -0.05 : -0.38) + Math.sin(t * 0.5) * 0.14 + (value.reduced ? 0 : pX), 0.055);
        model.position.y = tree ? -0.65 : -0.14 + Math.sin(t * 1.05) * 0.018;
        camera.position.set(0, tree ? 1.04 : 1.9, framingDistance * cameraRig.distance);
        camera.lookAt(0, tree ? 0.23 : 0.65, 0);
        if (tree) tree.star.rotation.y = Math.sin(t * 0.85) * 0.26;
        renderer.render(scene, camera);
      }
      frame = requestAnimationFrame(render);
    }
    frame = requestAnimationFrame(render);

    return () => {
      controls.current = null;
      animate.revert();
      cancelAnimationFrame(frame);
      observer.disconnect();
      scene.traverse((object) => {
        if (!(object instanceof THREE.Mesh)) return;
        object.geometry.dispose();
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        materials.forEach((material) => material.dispose());
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [props.kind, props.low]);

  return <div ref={host} className={`world world--${props.kind}${failed ? " world--fallback" : ""}`} aria-hidden="true">
    {failed && (props.kind === "gift" ? <div className="fallback-gift"><i /><b /></div> :
      <div className={`fallback-tree${props.crowned ? " is-crowned" : ""}`}>
        {props.placed.map((index) => <i key={index} style={{ color: props.ornaments[index].color, left: `${34 + index * 23 % 36}%`, top: `${29 + index * 15 % 48}%` }} />)}
      </div>)}
  </div>;
}
