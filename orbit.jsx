import React, { useRef, useEffect, useState } from "react";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import views from "./cameras.json";

let pending;
function getHouse() {
  if (!pending) {
    const decoder = new DRACOLoader()
      .setDecoderPath(window.houseFiles?.decoder || "./")
      .setWorkerLimit(2);
    const loader = new GLTFLoader().setDRACOLoader(decoder);
    pending = loader
      .loadAsync(window.houseFiles?.model || "house.glb")
      .then((asset) => asset.scene)
      .catch((error) => {
        pending = null;
        throw error;
      })
      .finally(() => decoder.dispose());
  }
  return pending;
}
export function preload() {
  getHouse().catch(() => {});
}
const sides = {
  front: [0, 0, 1],
  rear: [0, 0, -1],
  west: [-1, 0, 0],
  east: [1, 0, 0],
};
function viewer(canvas, house, id, motion, settings, still = false) {
  const scene = new T.Scene();
  const renderer = new T.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const camera = new T.PerspectiveCamera(40, 1, 0.035, 150);
  let view = views[id];
  const start = new T.Vector3(...view.eye);
  const focus = new T.Vector3(...view.target);
  const center = new T.Vector3(0, [14, 19].includes(id) ? 1.5 : 4.9, 0);
  const end = start.clone().sub(center);
  if (!view.fov) end.set(0.01, 23, 0.05);
  else if (id >= 3 && id <= 13)
    end.set(start.x > 0 ? 11 : -11, 6, start.z > 0 ? 15 : -15);
  else end.y = Math.max(4, end.y);
  end
    .setLength(Math.min(39, Math.max(end.length(), innerWidth < 650 ? 38 : 30)))
    .add(center);
  const controls = new OrbitControls(camera, canvas);
  controls.enabled = false;
  controls.minDistance = 2;
  controls.maxDistance = 40;
  controls.maxPolarAngle = Math.PI * 0.5;
  controls.enableDamping = true;
  controls.screenSpacePanning = true;
  controls.target.copy(center);
  const sun = new T.DirectionalLight(0xffebc7, 2.4);
  sun.position.set(-9, 17, 12);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -13,
    right: 13,
    top: 14,
    bottom: -12,
    near: 0.1,
    far: 55,
  });
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = 0.018;
  const sky = new T.HemisphereLight(0xfff6ea, 0xb5a493, 1.7);
  scene.add(sun, sky);
  scene.background = new T.Color(0xefe9dd);
  const ground = new T.Mesh(
    new T.PlaneGeometry(180, 180),
    new T.MeshStandardMaterial({ color: 0xe6ddcc }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.72;
  ground.receiveShadow = true;
  scene.add(ground);
  const parts = [];
  const model = house.clone();
  scene.add(model);
  model.traverse((mesh) => {
    if (!mesh.isMesh) return;
    const [level, side] = mesh.name.split("_");
    const mat = new T.MeshStandardMaterial({
      vertexColors: true,
      flatShading: true,
      side: T.DoubleSide,
      roughness: 0.9,
    });
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.clay = { value: 0 };
      shader.uniforms.clay.value = Math.max(0, 1 - settings.current.grade);
      mat.userData.shader = shader;
      shader.fragmentShader =
        "uniform float clay;\n" +
        shader.fragmentShader.replace(
          "#include <color_fragment>",
          "#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.91,.89,.83),clay);",
        );
    };
    mesh.material = mat;
    mesh.castShadow = mesh.receiveShadow = true;
    const outline = new T.LineSegments(
      new T.EdgesGeometry(mesh.geometry, 32),
      new T.LineBasicMaterial({
        color: 0x4a2e1f,
        transparent: true,
        depthWrite: false,
      }),
    );
    mesh.add(outline);
    parts.push({
      mesh,
      mat,
      level,
      normal: sides[side] ? new T.Vector3(...sides[side]) : null,
      outline,
      fade: 1,
    });
  });
  let frame,
    dirty = true,
    previous = performance.now(),
    started = previous,
    finished = false;
  function resize() {
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    dirty = true;
  }
  resize();
  window.addEventListener("resize", resize);
  controls.addEventListener("change", () => {
    dirty = true;
  });
  const direction = new T.Vector3();
  const previousPosition = new T.Vector3();
  const minTarget = new T.Vector3(-4, 0.2, -6);
  const maxTarget = new T.Vector3(4, 5.6, 6);
  let lastSettings = "";
  function render(now) {
    frame = requestAnimationFrame(render);
    const { grade, level, ev, heat, sceneId } = settings.current;
    const key = [grade, level, ev, heat, sceneId].join(",");
    if (key !== lastSettings) {
      dirty = true;
      renderer.shadowMap.needsUpdate = true;
      lastSettings = key;
    }
    const delta = Math.min(0.08, (now - previous) / 1000);
    previous = now;
    const progress = motion ? 1 : Math.min(1, (now - started) / 1500);
    const t = progress * progress * (3 - 2 * progress);
    if (still) {
      if (!dirty) return;
      view = views[sceneId];
      camera.position.set(...view.eye);
      camera.up.set(...view.up);
      camera.lookAt(...view.target);
      camera.fov = view.fov || 31.64;
      camera.updateProjectionMatrix();
      if (!view.fov) {
        const h = view.height / 2,
          w = h * camera.aspect;
        camera.projectionMatrix.makeOrthographic(-w, w, h, -h, 0.035, 150);
        camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      }
      renderer.clippingPlanes =
        sceneId === 16 ? [new T.Plane(new T.Vector3(1, 0, 0), 0)] : [];
    } else if (!finished) {
      camera.position.lerpVectors(start, end, t);
      camera.up
        .set(...view.up)
        .lerp(new T.Vector3(0, 1, 0), t)
        .normalize();
      camera.lookAt(direction.lerpVectors(focus, center, t));
      camera.fov = T.MathUtils.lerp(
        view.fov || (2 * Math.atan(view.height / 60) * 180) / Math.PI,
        Math.max(42, 2 * Math.atan(0.31 / camera.aspect) * 180 / Math.PI),
        t,
      );
      camera.updateProjectionMatrix();
      canvas.style.opacity = Math.min(1, progress * 3);
      dirty = true;
      if (progress === 1) {
        finished = true;
        controls.enabled = true;
        camera.up.set(0, 1, 0);
      }
    } else {
      controls.target.clamp(minTarget, maxTarget);
      controls.update();
      camera.position.y = Math.max(0.15, camera.position.y);
      // Keep orbit outside the roof volume, even during a rapid wheel gesture.
      if (level === "both") {
        const hit = (position) =>
          Math.abs(position.x) < 5 &&
          Math.abs(position.z) < 8 &&
          position.y > 6.15 &&
          position.y < 11.25;
        const probe = direction;
        for (let step = 1; step <= 12; step++) {
          probe.lerpVectors(previousPosition, camera.position, step / 12);
          if (hit(probe)) {
            camera.position.copy(previousPosition);
            camera.lookAt(controls.target);
            break;
          }
        }
      }
    }
    previousPosition.copy(camera.position);
    if (!dirty) return;
    dirty = false;
    direction.subVectors(camera.position, controls.target).normalize();
    const above = direction.y > 0.55;
    const insideRoof =
      Math.abs(camera.position.x) < 5.1 &&
      Math.abs(camera.position.z) < 8.1 &&
      camera.position.y < 11.4;
    const roofOpen = still
      ? level !== "both"
      : level !== "both" || above || insideRoof;
    const strength = Math.max(0, Math.min(1, (grade - 1) / 2));
    sun.intensity = (0.25 + 2 * strength) * 2 ** ev;
    sun.color.setRGB(1 + 0.14 * heat, 0.89, 0.72 - 0.3 * heat);
    sky.intensity = (2.75 - strength) * 2 ** ev;
    scene.fog = grade > 3 ? new T.FogExp2(0xefe9dd, (grade - 3) * 0.015) : null;
    for (const part of parts) {
      const { level: floor, normal, mesh, mat, outline } = part;
      const hide =
        floor === "roof"
          ? roofOpen
          : level === "GF"
            ? floor === "upper"
            : level === "2F" && floor === "ground";
      const facing =
        !still && normal && normal.dot(direction) > 0.37 && progress > 0.15;
      const target = hide ? 0 : facing ? 0.16 : 1;
      const old = part.fade;
      const amount = motion || progress < 0.03 ? 1 : delta / 0.4;
      part.fade = T.MathUtils.clamp(target, old - amount, old + amount);
      if (part.fade !== target) dirty = true;
      mesh.visible = part.fade > 0;
      mat.opacity = part.fade;
      mat.transparent = part.fade < 1;
      mat.depthWrite = part.fade === 1;
      if (mesh.castShadow !== (target === 1)) {
        mesh.castShadow = target === 1;
        renderer.shadowMap.needsUpdate = true;
      }
      if (mat.userData.shader)
        mat.userData.shader.uniforms.clay.value = Math.max(0, 1 - grade);
      outline.visible = grade < 1;
      outline.material.opacity = 0.46 * (1 - grade) * part.fade;
      mesh.receiveShadow = grade > 1;
      mat.roughness = 1 - 0.25 * strength;
    }
    renderer.render(scene, camera);
  }
  frame = requestAnimationFrame(render);
  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener("resize", resize);
    controls.dispose();
    for (const { mat, outline } of parts) {
      mat.dispose();
      outline.material.dispose();
      outline.geometry.dispose();
    }
    ground.geometry.dispose();
    ground.material.dispose();
    sun.shadow.dispose();
    renderer.dispose();
  };
}
export function ModelLayer({ id, grade, ev, heat, blend, clipPath }) {
  const canvas = useRef(),
    settings = useRef();
  const [ready, setReady] = useState(false);
  const sceneId = id;
  settings.current = {
    sceneId,
    grade,
    ev,
    heat,
    level: [14, 19].includes(sceneId)
      ? "GF"
      : [15, 20].includes(sceneId)
        ? "2F"
        : "both",
  };
  useEffect(() => {
    let active = true,
      dispose;
    getHouse()
      .then((house) => {
        if (!active) return;
        dispose = viewer(canvas.current, house, id, true, settings, true);
        setReady(true);
      })
      .catch(() => setReady(false));
    return () => {
      active = false;
      dispose?.();
    };
  }, []);
  const opacity = ready ? Math.min(1, 3 - grade) * (1 - blend) : 0;
  return (
    <canvas
      className="modelLayer"
      ref={canvas}
      style={{ opacity, clipPath }}
      aria-hidden="true"
    />
  );
}
export function Orbit({ id, motion, grade, ev, heat, t, close }) {
  const canvas = useRef(),
    settings = useRef(),
    back = useRef();
  const [level, select] = useState(
    [14, 19].includes(id) ? "GF" : [15, 20].includes(id) ? "2F" : "both",
  );
  const [state, status] = useState("loading");
  settings.current = { grade, ev, heat, level };
  useEffect(() => {
    let active = true,
      dispose;
    back.current.focus({ preventScroll: true });
    function escape(event) {
      if (event.key === "Escape" && !document.querySelector("dialog[open]"))
        close();
    }
    window.addEventListener("keydown", escape);
    getHouse()
      .then((house) => {
        if (!active) return;
        dispose = viewer(canvas.current, house, id, motion, settings);
        status("ready");
      })
      .catch((error) => {
        console.error(error);
        if (active) status("failed");
      });
    return () => {
      active = false;
      dispose?.();
      window.removeEventListener("keydown", escape);
    };
  }, []);
  return (
    <div className="orbit" data-lenis-prevent="">
      <canvas
        ref={canvas}
        aria-label={t("Orbit the Ban Aphay house", "ໝຸນເບິ່ງເຮືອນບ້ານອາໄພ")}
      />
      <div className="orbitBar">
        <button ref={back} onClick={close}>
          ← {t("Back", "ກັບ")}
        </button>
        {["GF", "2F", "both"].map((n) => (
          <button key={n} aria-pressed={level === n} onClick={() => select(n)}>
            {n === "both" ? t("Both", "ທັງສອງ") : n}
          </button>
        ))}
      </div>
      <div className="hint" role="status">
        {state === "failed"
          ? t("3D unavailable", "ເປີດ 3D ບໍ່ໄດ້")
          : state === "loading"
            ? t("Loading house…", "ກຳລັງໂຫຼດ…")
            : t(
                innerWidth < 650 ? "Drag to rotate · Pinch to zoom" : "Drag to rotate · Scroll or pinch to zoom · Right-drag to pan",
                "ລາກເພື່ອໝຸນ · ເລື່ອນເພື່ອຊູມ · ລາກປຸ່ມຂວາເພື່ອຍ້າຍ",
              )}
      </div>
    </div>
  );
}
