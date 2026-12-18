import { materialFor, illuminate, surroundings } from "./finishes";
import React, { useRef, useEffect, useState } from "react";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { url } from "./stage";
import views from "./cameras.json";

let pending;
function getHouse() {
  if (!pending) {
    const decoder = new DRACOLoader()
      .setDecoderPath(window.houseFiles?.decoder || "./")
      .setWorkerLimit(2);
    const loader = new GLTFLoader().setDRACOLoader(decoder);
    pending = loader
      .loadAsync(window.houseFiles?.model || "house.glb?v=light2")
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
  const camera = new T.PerspectiveCamera(40, 1, 0.078, 220);
  let view = views[id];
  const start = new T.Vector3(...view.eye);
  const focus = new T.Vector3(...view.target);
  const interior = id >= 3 && id <= 13;
  const gaze = focus.clone().sub(start).normalize();
  const radius = interior ? 2.6 : Math.min(36, start.distanceTo(focus));
  const center = start.clone().addScaledVector(gaze, radius);
  const end = start.clone().addScaledVector(gaze, interior ? 0.035 : -0.06);
  const controls = new OrbitControls(camera, canvas);
  controls.enabled = false;
  controls.minDistance = 2;
  controls.maxDistance = 40;
  controls.maxPolarAngle = Math.PI * 0.77;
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
  sun.shadow.normalBias = 0.028;
  sun.shadow.bias = -0.00026;
  sun.shadow.radius = 2.3;
  const sky = new T.HemisphereLight(0xfff6ea, 0xb5a493, 1.7);
  scene.add(sun, sky);
  const site = {
    reference: { value: null },
    projectionAtEntry: { value: new T.Matrix4() },
    fidelity: { value: 0 },
  };
  const useSite = !still && [1, 2, 13, 14, 15, 16, 17, 18, 19, 20].includes(id);
  let siteReady = false;
  if (useSite) {
    const photo = new T.TextureLoader().load(url(id), () => {
      siteReady = true;
      dirty = true;
    });
    photo.colorSpace = T.SRGBColorSpace;
    site.reference.value = photo;

    const anchor = new T.PerspectiveCamera(
      view.fov || 31.64,
      16 / 9,
      0.035,
      200,
    );
    anchor.position.copy(start);
    anchor.up.set(...view.up);
    anchor.lookAt(focus);
    anchor.updateMatrixWorld();
    site.projectionAtEntry.value.multiplyMatrices(
      anchor.projectionMatrix,
      anchor.matrixWorldInverse,
    );
  }
  const disposeSurroundings = surroundings(scene, site);
  const lighting = {
    clay: { value: 0 },
    detail: { value: 1 },
    lampPower: { value: 1 },
  };
  const parts = [];
  const model = house.clone();
  scene.add(model);
  model.traverse((mesh) => {
    if (!mesh.isMesh) return;
    const [level, side, kind] = mesh.name.split("_");
    const mat = materialFor(kind, lighting);
    mesh.material = mat;
    mesh.castShadow = mesh.receiveShadow = true;
    const outline = new T.LineSegments(
      undefined,
      new T.LineBasicMaterial({
        color: 0x4a2e1f,
        transparent: true,
        depthWrite: false,
      }),
    );
    outline.visible = false;
    mesh.add(outline);
    parts.push({
      mesh,
      mat,
      level,
      normal: sides[side] ? new T.Vector3(...sides[side]) : null,
      outline,
      transmission: kind === "glass" ? 0.28 : kind === "veil" ? 0.23 : 1,
      fade: 1,
    });
  });
  let frame,
    dirty = true,
    previous = performance.now(),
    started = null,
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
    const progress = motion
      ? 1
      : started === null
        ? 0
        : T.MathUtils.clamp((now - started) / 1500, 0, 1);
    const active = sceneId ?? id;
    const saved = views[active];
    const crop = Math.max(1, camera.aspect / (16 / 9));
    const angle = saved.fov
      ? Math.tan((saved.fov * Math.PI) / 360)
      : saved.height / 60;
    const entryFov =
      (Math.atan(angle / (crop * (settings.current.zoom || 1))) * 360) /
      Math.PI;

    if (still) {
      if (!dirty) return;
      view = views[sceneId];
      camera.position.set(...view.eye);
      camera.up.set(...view.up);
      camera.lookAt(...view.target);
      camera.fov = entryFov;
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
      // Resolve the photograph at its own pose before allowing any parallax.
      const glide = T.MathUtils.smootherstep(progress, 0.42, 1);
      camera.position.lerpVectors(start, end, glide);
      camera.up
        .set(...view.up)
        .lerp(new T.Vector3(0, 1, 0), glide)
        .normalize();
      camera.lookAt(center);
      camera.fov = entryFov;
      camera.updateProjectionMatrix();
      if (id === 16 && !renderer.localClippingEnabled) {
        const plane = new T.Plane(new T.Vector3(1, 0, 0), 0);
        for (const part of parts) part.mat.clippingPlanes = [plane];
        renderer.localClippingEnabled = true;
      }
      if (started === null) canvas.style.opacity = 0;
      dirty = true;
      if (progress === 1) {
        finished = true;
        controls.enabled = true;
        camera.up.set(0, 1, 0);
      }
    } else {
      if (controls.target.distanceTo(center) > 0.01)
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
    const above = direction.y > 0.68 && camera.position.y > 10;
    const insideRoof =
      Math.abs(camera.position.x) < 5.1 &&
      Math.abs(camera.position.z) < 8.1 &&
      camera.position.y < 11.4;
    const roofOpen = still
      ? level !== "both"
      : level !== "both" ||
        (above && id !== 17) ||
        (insideRoof && camera.position.y > 6.15);
    const strength = Math.max(0, Math.min(1, (grade - 1) / 2));
    lighting.clay.value = Math.max(0, 1 - grade);
    lighting.detail.value = Math.min(1, Math.max(0, grade - 1));
    lighting.lampPower.value = illuminate(active, sun, sky, ev, heat, strength);
    scene.fog = new T.FogExp2(0xf0debe, 0.004 + Math.max(0, grade - 3) * 0.009);
    for (const part of parts) {
      const { level: floor, normal, mesh, mat, outline } = part;
      const hide =
        floor === "roof"
          ? roofOpen
          : level === "GF"
            ? floor === "upper"
            : level === "2F" && floor === "ground" && active !== 20;
      const facing =
        !still &&
        normal &&
        normal.dot(direction) > 0.54 &&
        finished &&
        (level !== "both" ||
          (camera.position.distanceTo(controls.target) < 10 && !insideRoof));
      const target = hide ? 0 : facing ? 0.16 : 1;
      const old = part.fade;
      const amount = motion || progress < 0.03 ? 1 : delta / 0.4;
      part.fade = T.MathUtils.clamp(target, old - amount, old + amount);
      if (part.fade !== target) dirty = true;
      mesh.visible = part.fade > 0;
      mat.opacity =
        part.fade * T.MathUtils.lerp(1, part.transmission, Math.min(1, grade));
      mat.transparent = mat.opacity < 1;
      mat.depthWrite = !mat.transparent;
      const casts = target === 1 && part.transmission === 1;
      if (mesh.castShadow !== casts) {
        mesh.castShadow = casts;
        renderer.shadowMap.needsUpdate = true;
      }
      if (grade < 1 && !outline.geometry.attributes.position) {
        outline.geometry.dispose();
        outline.geometry = new T.EdgesGeometry(mesh.geometry, 32);
      }
      outline.visible = grade < 1;
      outline.material.opacity = 0.46 * (1 - grade) * part.fade;
      mesh.receiveShadow = grade > 1;
    }
    if (useSite && siteReady) {
      const alignment = camera.getWorldDirection(direction).dot(gaze);
      site.fidelity.value =
        T.MathUtils.smoothstep(alignment, 0.977, 0.99998) *
        (1 -
          T.MathUtils.smoothstep(
            camera.position.distanceTo(start),
            0.11,
            1.8,
          )) *
        Math.min(1, Math.max(0, grade - 2));
    }
    renderer.render(scene, camera);
    if (started === null) {
      started = performance.now();
      if (!still) {
        canvas.style.opacity = 1;
        canvas.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: motion ? 180 : 1250,
          easing: "cubic-bezier(.35,0,.35,1)",
        });
      }
    }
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
    site.reference.value?.dispose();
    disposeSurroundings();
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
export function Orbit({ id, zoom, motion, grade, ev, heat, t, close }) {
  const canvas = useRef(),
    settings = useRef(),
    back = useRef();
  const [level, select] = useState(
    [14, 19].includes(id) ? "GF" : [15, 20].includes(id) ? "2F" : "both",
  );
  const [state, status] = useState("loading");
  const leaving = useRef(false);
  function goBack() {
    if (leaving.current) return;
    leaving.current = true;
    const animation = canvas.current.parentElement.animate(
      [{ opacity: 1 }, { opacity: 0 }],
      { duration: motion ? 120 : 420, easing: "ease-in-out", fill: "forwards" },
    );
    animation.onfinish = close;
  }
  settings.current = { grade, ev, heat, level, zoom };
  useEffect(() => {
    let active = true,
      dispose;
    back.current.focus({ preventScroll: true });
    function escape(event) {
      if (event.key === "Escape" && !document.querySelector("dialog[open]"))
        goBack();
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
        <button ref={back} onClick={goBack}>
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
                innerWidth < 650
                  ? "Drag to rotate · Pinch to zoom"
                  : "Drag to rotate · Scroll or pinch to zoom · Right-drag to pan",
                "ລາກເພື່ອໝຸນ · ເລື່ອນເພື່ອຊູມ · ລາກປຸ່ມຂວາເພື່ອຍ້າຍ",
              )}
      </div>
    </div>
  );
}
