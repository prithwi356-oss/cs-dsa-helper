import React, { useRef, useEffect } from 'react';
import * as THREE from 'three';
import { Play } from 'lucide-react';
import { PRACTICE_ARRAY, PRACTICE_TARGET } from '../../config/sections.js';

function createRoundedLockerGeometry(width, height, depth, radius = 0.045) {
  const shape = new THREE.Shape();
  const x = -width / 2;
  const y = -height / 2;
  shape.moveTo(x + radius, y);
  shape.lineTo(x + width - radius, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + radius);
  shape.lineTo(x + width, y + height - radius);
  shape.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  shape.lineTo(x + radius, y + height);
  shape.quadraticCurveTo(x, y + height, x, y + height - radius);
  shape.lineTo(x, y + radius);
  shape.quadraticCurveTo(x, y, x + radius, y);

  const extrudeSettings = {
    steps: 1,
    depth,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.022,
    bevelSegments: 3
  };
  const geo = new THREE.ExtrudeGeometry(shape, extrudeSettings);
  geo.center();
  return geo;
}

function createSubtleMetalGrainTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ede4d2';
  ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 2) {
    ctx.fillStyle = y % 4 === 0 ? 'rgba(38,34,32,0.025)' : 'rgba(255,255,255,0.04)';
    ctx.fillRect(0, y, 128, 1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

export function SchoolLocker3DStage({
  revealedTrace,
  status,
  replayStep,
  setReplayStep,
  selectedIndex,
  setSelectedIndex,
  reducedMotion
}) {
  const mountRef = useRef(null);
  const labelRefs = useRef([]);
  const markerLabelRefs = useRef({ low: null, mid: null, high: null });
  const stateRef = useRef({
    status,
    replayStep,
    selectedIndex,
    revealedTrace,
    reducedMotion
  });

  useEffect(() => {
    stateRef.current = {
      status,
      replayStep,
      selectedIndex,
      revealedTrace,
      reducedMotion
    };
  }, [status, replayStep, selectedIndex, revealedTrace, reducedMotion]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 760;
    const height = container.clientHeight || 430;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 100);
    camera.position.set(0, 0.95, 11.8);
    camera.lookAt(0, 0.02, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const disposables = [];
    const registerGeo = (g) => {
      disposables.push(g);
      return g;
    };
    const registerMat = (m) => {
      disposables.push(m);
      return m;
    };

    const grainTex = createSubtleMetalGrainTexture();
    disposables.push(grainTex);

    const hemiLight = new THREE.HemisphereLight(0xfffaf0, 0xd8ccb8, 0.85);
    scene.add(hemiLight);

    const overheadLight = new THREE.DirectionalLight(0xfff4e0, 0.9);
    overheadLight.position.set(3.5, 9.5, 8.5);
    overheadLight.castShadow = true;
    overheadLight.shadow.mapSize.width = 1024;
    overheadLight.shadow.mapSize.height = 1024;
    overheadLight.shadow.camera.near = 1;
    overheadLight.shadow.camera.far = 28;
    overheadLight.shadow.camera.left = -7;
    overheadLight.shadow.camera.right = 7;
    overheadLight.shadow.camera.top = 5;
    overheadLight.shadow.camera.bottom = -5;
    overheadLight.shadow.bias = -0.0006;
    scene.add(overheadLight);

    const cameraLight = new THREE.PointLight(0xfff8eb, 0.55, 22);
    cameraLight.position.copy(camera.position);
    scene.add(cameraLight);

    const hallwayGroup = new THREE.Group();
    scene.add(hallwayGroup);

    const spacing = 1.15;
    const bankWidth = PRACTICE_ARRAY.length * spacing + 0.65;

    const floorGeo = registerGeo(new THREE.PlaneGeometry(30, 12));
    const floorMat = registerMat(
      new THREE.MeshStandardMaterial({
        color: 0xe7decb,
        roughness: 0.88,
        metalness: 0.04
      })
    );
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.32;
    floor.receiveShadow = true;
    hallwayGroup.add(floor);

    const aoGeo = registerGeo(new THREE.PlaneGeometry(bankWidth + 0.5, 1.45));
    const aoMat = registerMat(
      new THREE.MeshBasicMaterial({
        color: 0x262220,
        transparent: true,
        opacity: 0.16,
        depthWrite: false
      })
    );
    const aoStrip = new THREE.Mesh(aoGeo, aoMat);
    aoStrip.rotation.x = -Math.PI / 2;
    aoStrip.position.set(0, -1.315, 0.05);
    hallwayGroup.add(aoStrip);

    const plinthGeo = registerGeo(new THREE.BoxGeometry(bankWidth, 0.24, 0.92));
    const plinthMat = registerMat(
      new THREE.MeshStandardMaterial({
        color: 0x2f2a27,
        roughness: 0.72
      })
    );
    const plinth = new THREE.Mesh(plinthGeo, plinthMat);
    plinth.position.set(0, -1.19, -0.04);
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    hallwayGroup.add(plinth);

    const cabinetGeo = registerGeo(createRoundedLockerGeometry(1.02, 2.04, 0.72, 0.04));
    const cavityGeo = registerGeo(new THREE.BoxGeometry(0.84, 1.84, 0.54));
    const doorGeo = registerGeo(createRoundedLockerGeometry(0.94, 1.94, 0.055, 0.035));
    const plateGeo = registerGeo(new THREE.BoxGeometry(0.36, 0.16, 0.025));
    const louverGeo = registerGeo(new THREE.BoxGeometry(0.54, 0.028, 0.02));
    const handleGeo = registerGeo(new THREE.BoxGeometry(0.055, 0.28, 0.045));

    const cavityMat = registerMat(
      new THREE.MeshStandardMaterial({
        color: 0x262220,
        roughness: 0.9
      })
    );
    const plateMat = registerMat(
      new THREE.MeshStandardMaterial({
        color: 0x262220,
        roughness: 0.45,
        metalness: 0.25
      })
    );
    const louverMat = registerMat(
      new THREE.MeshStandardMaterial({
        color: 0x8f8472,
        roughness: 0.55
      })
    );
    const handleMat = registerMat(
      new THREE.MeshStandardMaterial({
        color: 0x5c544d,
        roughness: 0.3,
        metalness: 0.65
      })
    );

    const startX = -((PRACTICE_ARRAY.length - 1) * spacing) / 2;
    const lockers = [];
    const hitTargets = [];

    PRACTICE_ARRAY.forEach((val, idx) => {
      const unitGroup = new THREE.Group();
      unitGroup.position.set(startX + idx * spacing, -0.05, 0);
      hallwayGroup.add(unitGroup);

      const cabinetMat = registerMat(
        new THREE.MeshStandardMaterial({
          color: 0xd9ceba,
          map: grainTex,
          roughness: 0.52,
          metalness: 0.14
        })
      );
      const cabinet = new THREE.Mesh(cabinetGeo, cabinetMat);
      cabinet.castShadow = true;
      cabinet.receiveShadow = true;
      unitGroup.add(cabinet);

      const cavity = new THREE.Mesh(cavityGeo, cavityMat);
      cavity.position.set(0, 0, 0.12);
      unitGroup.add(cavity);

      const hingePivot = new THREE.Group();
      hingePivot.position.set(-0.46, 0, 0.37);
      unitGroup.add(hingePivot);

      const doorMat = registerMat(
        new THREE.MeshStandardMaterial({
          color: 0xefe7d6,
          map: grainTex,
          roughness: 0.38,
          metalness: 0.16
        })
      );
      const doorMesh = new THREE.Mesh(doorGeo, doorMat);
      doorMesh.position.set(0.46, 0, 0);
      doorMesh.castShadow = true;
      doorMesh.receiveShadow = true;
      doorMesh.userData = { index: idx, value: val };
      hingePivot.add(doorMesh);
      hitTargets.push(doorMesh);

      const plate = new THREE.Mesh(plateGeo, plateMat);
      plate.position.set(0.46, 0.72, 0.04);
      hingePivot.add(plate);

      for (let v = 0; v < 4; v++) {
        const topV = new THREE.Mesh(louverGeo, louverMat);
        topV.position.set(0.46, 0.52 - v * 0.065, 0.038);
        hingePivot.add(topV);
      }
      for (let v = 0; v < 3; v++) {
        const botV = new THREE.Mesh(louverGeo, louverMat);
        botV.position.set(0.46, -0.56 - v * 0.065, 0.038);
        hingePivot.add(botV);
      }

      const handle = new THREE.Mesh(handleGeo, handleMat);
      handle.position.set(0.84, 0.02, 0.05);
      hingePivot.add(handle);

      lockers.push({
        index: idx,
        value: val,
        unitGroup,
        hingePivot,
        doorMesh,
        doorMat,
        cabinetMat,
        currentDoorAngle: 0
      });
    });

    const createMarkerCone = (colorHex) => {
      const geo = registerGeo(new THREE.ConeGeometry(0.15, 0.3, 20));
      const mat = registerMat(
        new THREE.MeshStandardMaterial({
          color: colorHex,
          roughness: 0.32,
          metalness: 0.15
        })
      );
      const cone = new THREE.Mesh(geo, mat);
      cone.rotation.x = Math.PI;
      cone.castShadow = true;
      cone.visible = false;
      hallwayGroup.add(cone);
      return cone;
    };

    const lowCone = createMarkerCone(0x262220);
    const midCone = createMarkerCone(0xd94e3f);
    const highCone = createMarkerCone(0x4b6858);

    let isDragging = false;
    let dragMoved = false;
    let prevPointer = { x: 0, y: 0 };
    let targetYaw = 0;
    let targetPitch = 0.02;
    let currentYaw = 0;
    let currentPitch = 0.02;
    let targetCamX = 0;
    let targetCamZ = 11.8;

    const raycaster = new THREE.Raycaster();
    const pointerNDC = new THREE.Vector2();

    const onPointerDown = (e) => {
      isDragging = true;
      dragMoved = false;
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      prevPointer = { x: clientX, y: clientY };
    };

    const onPointerMove = (e) => {
      if (!isDragging) return;
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      const dx = clientX - prevPointer.x;
      const dy = clientY - prevPointer.y;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) dragMoved = true;
      targetYaw = THREE.MathUtils.clamp(targetYaw + dx * 0.0055, -0.42, 0.42);
      targetPitch = THREE.MathUtils.clamp(targetPitch + dy * 0.0038, -0.14, 0.22);
      prevPointer = { x: clientX, y: clientY };
    };

    const onPointerUp = (e) => {
      if (!dragMoved) {
        const rect = renderer.domElement.getBoundingClientRect();
        const clientX = e.changedTouches ? e.changedTouches[0].clientX : e.clientX;
        const clientY = e.changedTouches ? e.changedTouches[0].clientY : e.clientY;
        pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
        pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;

        raycaster.setFromCamera(pointerNDC, camera);
        const hits = raycaster.intersectObjects(hitTargets);
        if (hits.length > 0) {
          const clickedIdx = hits[0].object.userData.index;
          setSelectedIndex((prev) => (prev === clickedIdx ? null : clickedIdx));
        }
      }
      isDragging = false;
    };

    const domElem = renderer.domElement;
    domElem.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const handleResize = () => {
      if (!container) return;
      const newW = container.clientWidth || 760;
      const newH = container.clientHeight || 430;
      camera.aspect = newW / newH;
      camera.updateProjectionMatrix();
      renderer.setSize(newW, newH);
    };
    window.addEventListener('resize', handleResize);

    let isTabHidden = typeof document !== 'undefined' ? document.hidden : false;
    const handleVisibility = () => {
      isTabHidden = document.hidden;
    };
    document.addEventListener('visibilitychange', handleVisibility);

    let frameId;
    const clock = new THREE.Clock();
    const projVec = new THREE.Vector3();

    const projectToScreen = (worldPos, curW, curH) => {
      projVec.copy(worldPos).project(camera);
      return {
        x: (projVec.x * 0.5 + 0.5) * curW,
        y: (-projVec.y * 0.5 + 0.5) * curH,
        visible: projVec.z < 1
      };
    };

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      if (isTabHidden) return;

      const elapsed = clock.getElapsedTime();
      const curW = container.clientWidth || 760;
      const curH = container.clientHeight || 430;

      const {
        status: curStatus,
        replayStep: curStep,
        selectedIndex: curSelected,
        revealedTrace: trace,
        reducedMotion: isReduced
      } = stateRef.current;

      const isRevealed =
        curStatus === 'completed' && Array.isArray(trace) && trace.length > 0;
      const safeStep = isRevealed ? Math.min(curStep, trace.length - 1) : 0;
      const iterData = isRevealed ? trace[safeStep] : null;

      const focusIndex = isRevealed
        ? iterData.mid
        : curSelected !== null
        ? curSelected
        : null;

      if (focusIndex !== null && !isDragging) {
        const focusWorldX = startX + focusIndex * spacing;
        targetCamX = focusWorldX * 0.22;
        targetCamZ = isReduced ? 11.8 : 11.15;
      } else if (!isDragging) {
        targetCamX = 0;
        targetCamZ = 11.8;
        if (!isReduced) {
          targetYaw = Math.sin(elapsed * 0.35) * 0.03;
        }
      }

      const easeFactor = isReduced ? 1 : 0.085;
      currentYaw += (targetYaw - currentYaw) * easeFactor;
      currentPitch += (targetPitch - currentPitch) * easeFactor;
      hallwayGroup.rotation.y = currentYaw;
      hallwayGroup.rotation.x = currentPitch;

      camera.position.x += (targetCamX - camera.position.x) * easeFactor;
      camera.position.z += (targetCamZ - camera.position.z) * easeFactor;
      camera.lookAt(camera.position.x * 0.35, 0.02, 0);
      cameraLight.position.copy(camera.position);

      lockers.forEach((locker, idx) => {
        const inRange = isRevealed
          ? idx >= iterData.low && idx <= iterData.high
          : true;
        const isMid = isRevealed && idx === iterData.mid;
        const isFound = isRevealed && iterData?.found && idx === iterData.mid;
        const isClickedOpen = !isRevealed && curSelected === idx;
        const shouldOpenDoor = isClickedOpen || isMid || isFound;

        let doorHex = 0xefe7d6;
        let cabHex = 0xd9ceba;
        if (isFound) {
          doorHex = 0xd94e3f;
          cabHex = 0xb5382a;
        } else if (isMid) {
          doorHex = 0xebb157;
          cabHex = 0xc98f36;
        } else if (isClickedOpen) {
          doorHex = 0x6f8d7c;
          cabHex = 0x526d5e;
        } else if (!inRange) {
          doorHex = 0xd3cab9;
          cabHex = 0xc2b8a6;
        }

        locker.doorMat.color.setHex(doorHex);
        locker.cabinetMat.color.setHex(cabHex);

        const targetAngle = shouldOpenDoor ? -1.42 : 0;
        locker.currentDoorAngle +=
          (targetAngle - locker.currentDoorAngle) * (isReduced ? 1 : 0.14);
        locker.hingePivot.rotation.y = locker.currentDoorAngle;

        const targetZ = !inRange ? -0.14 : shouldOpenDoor ? 0.1 : 0;
        locker.unitGroup.position.z +=
          (targetZ - locker.unitGroup.position.z) * easeFactor;

        const labelEl = labelRefs.current[idx];
        if (labelEl) {
          const anchorWorld = new THREE.Vector3(0, 0.02, 0.44);
          locker.unitGroup.localToWorld(anchorWorld);
          const screenPt = projectToScreen(anchorWorld, curW, curH);
          if (screenPt.visible) {
            labelEl.style.transform = `translate3d(${screenPt.x}px, ${screenPt.y}px, 0) translate(-50%, -50%)`;
            labelEl.style.opacity = inRange ? '1' : '0.45';
          }
        }
      });

      if (isRevealed && iterData) {
        lowCone.visible = true;
        midCone.visible = true;
        highCone.visible = true;

        const bob = isReduced ? 0 : Math.sin(elapsed * 3.5) * 0.04;
        const lowX = startX + iterData.low * spacing;
        const midX = startX + iterData.mid * spacing;
        const highX = startX + iterData.high * spacing;

        lowCone.position.x += (lowX - lowCone.position.x) * easeFactor;
        lowCone.position.y = 1.28 + bob;
        lowCone.position.z = 0.18;

        midCone.position.x += (midX - midCone.position.x) * easeFactor;
        midCone.position.y = 1.56 + bob;
        midCone.position.z = 0.34;
        if (!isReduced) midCone.rotation.y += 0.035;

        highCone.position.x += (highX - highCone.position.x) * easeFactor;
        highCone.position.y = 1.28 + bob;
        highCone.position.z = 0.18;

        const updateBadge = (el, coneObj, offsetY = -18) => {
          if (!el) return;
          const worldPt = coneObj.position.clone().add(new THREE.Vector3(0, 0.24, 0));
          hallwayGroup.localToWorld(worldPt);
          const pt = projectToScreen(worldPt, curW, curH);
          el.style.opacity = pt.visible ? '1' : '0';
          el.style.transform = `translate3d(${pt.x}px, ${pt.y + offsetY}px, 0) translate(-50%, -50%)`;
        };

        updateBadge(markerLabelRefs.current.low, lowCone, -8);
        updateBadge(markerLabelRefs.current.mid, midCone, -10);
        updateBadge(markerLabelRefs.current.high, highCone, -8);
      } else {
        lowCone.visible = false;
        midCone.visible = false;
        highCone.visible = false;
        if (markerLabelRefs.current.low) markerLabelRefs.current.low.style.opacity = '0';
        if (markerLabelRefs.current.mid) markerLabelRefs.current.mid.style.opacity = '0';
        if (markerLabelRefs.current.high) markerLabelRefs.current.high.style.opacity = '0';
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(frameId);
      domElem.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', handleVisibility);
      disposables.forEach((d) => {
        if (d && typeof d.dispose === 'function') d.dispose();
      });
      renderer.dispose();
    };
  }, [setSelectedIndex]);

  const hasTrace = Array.isArray(revealedTrace) && revealedTrace.length > 0;
  const safeStep = hasTrace ? Math.min(replayStep, revealedTrace.length - 1) : 0;
  const activeIter = status === 'completed' && hasTrace ? revealedTrace[safeStep] : null;

  return (
    <div className="paper-plate overflow-hidden">
      <div className="px-5 py-3.5 bg-[#ebe1ce] border-b border-[#d4c8b2] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-baseline gap-2.5">
          <h2 className="font-fraunces text-base sm:text-lg font-bold text-[#262220]">
            Hallway Locker Bank (#0 – #8)
          </h2>
          <span className="text-xs text-[#696057]">
            Drag to orbit · Click any locker to swing its door open
          </span>
        </div>

        <div className="flex items-center gap-4 text-xs font-medium text-[#3b3531]">
          {activeIter ? (
            <>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#262220] inline-block" />
                Low: #{activeIter.low}
              </span>
              <span className="flex items-center gap-1.5 text-[#d94e3f] font-semibold">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#d94e3f] inline-block" />
                Mid: #{activeIter.mid}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#4b6858] inline-block" />
                High: #{activeIter.high}
              </span>
            </>
          ) : (
            <span className="text-[#5a5148]">
              Bounds: #0 to #8 · Target value:{' '}
              <strong className="font-mono text-[#d94e3f]">{PRACTICE_TARGET}</strong>
            </span>
          )}
        </div>
      </div>

      <div className="relative bg-gradient-to-b from-[#f8f2e7] via-[#efe6d6] to-[#e5dbc8]">
        <div
          ref={mountRef}
          className="w-full h-[360px] sm:h-[440px] cursor-grab active:cursor-grabbing select-none"
        />

        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {PRACTICE_ARRAY.map((val, idx) => {
            const isRevealed = status === 'completed' && activeIter;
            const isMid = isRevealed && activeIter.mid === idx;
            const isFound = isRevealed && activeIter.found && activeIter.mid === idx;
            const isClickedOpen = !isRevealed && selectedIndex === idx;
            const isDoorOpen = isClickedOpen || isMid || isFound;

            return (
              <div
                key={idx}
                ref={(el) => {
                  labelRefs.current[idx] = el;
                }}
                style={{ left: 0, top: 0 }}
                className="absolute flex flex-col items-center justify-center transition-opacity duration-200"
              >
                <span className="px-1.5 py-0.5 rounded-xs bg-[#262220] text-[#faf5eb] font-mono text-[10px] sm:text-xs font-bold shadow-xs mb-1">
                  #{idx}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-sm font-fraunces text-base sm:text-xl font-bold transition-all ${
                    isFound
                      ? 'bg-[#d94e3f] text-white shadow-sm scale-110'
                      : isDoorOpen
                      ? 'bg-[#262220] text-[#faf5eb] shadow-sm'
                      : 'bg-[#faf5eb]/95 text-[#262220] border border-[#cfc3ae]'
                  }`}
                >
                  {val}
                </span>
              </div>
            );
          })}

          <div
            ref={(el) => {
              markerLabelRefs.current.low = el;
            }}
            style={{ opacity: 0, left: 0, top: 0 }}
            className="absolute px-2 py-0.5 rounded-sm bg-[#262220] text-[#faf5eb] font-mono text-[11px] font-bold shadow-sm"
          >
            low
          </div>
          <div
            ref={(el) => {
              markerLabelRefs.current.mid = el;
            }}
            style={{ opacity: 0, left: 0, top: 0 }}
            className="absolute px-2 py-0.5 rounded-sm bg-[#d94e3f] text-white font-mono text-[11px] font-bold shadow-sm"
          >
            mid
          </div>
          <div
            ref={(el) => {
              markerLabelRefs.current.high = el;
            }}
            style={{ opacity: 0, left: 0, top: 0 }}
            className="absolute px-2 py-0.5 rounded-sm bg-[#4b6858] text-[#faf5eb] font-mono text-[11px] font-bold shadow-sm"
          >
            high
          </div>
        </div>

        {status === 'active' || !hasTrace ? (
          <div className="px-5 py-3 bg-[#ebe1ce]/95 border-t border-[#d4c8b2] flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
            <span className="text-[#4d463f]">
              {selectedIndex !== null ? (
                <>
                  Locker <strong className="font-mono text-[#262220]">#{selectedIndex}</strong> swung open — value inside is{' '}
                  <strong className="font-mono text-[#d94e3f]">
                    {PRACTICE_ARRAY[selectedIndex]}
                  </strong>
                </>
              ) : (
                'Click any locker door to swing it open and inspect its value.'
              )}
            </span>
            <span className="font-medium text-[#262220]">
              Target locker value:{' '}
              <strong className="font-mono text-[#d94e3f] text-base">
                {PRACTICE_TARGET}
              </strong>
            </span>
          </div>
        ) : (
          <div className="px-5 py-3 bg-[#262220] text-[#faf5eb] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-medium">
              <Play className="w-3.5 h-3.5 text-[#d94e3f] fill-current" />
              <span>Step through the revealed locker checks:</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {revealedTrace.map((step, idx) => (
                <button
                  key={step.iteration}
                  type="button"
                  onClick={() => setReplayStep(idx)}
                  className={`tactile-btn px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    safeStep === idx
                      ? 'bg-[#d94e3f] text-white'
                      : 'bg-[#3b3531] text-[#e6dcc8] hover:bg-[#4d453f]'
                  }`}
                >
                  Iteration {step.iteration} (mid #{step.mid})
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
