(function (global) {
  'use strict';

  function createAnimations(deps) {
    const {
      gsap,
      reducedMotion,
      camState,
      applyCameraTransform,
      overviewCam,
      handlePivot,
      doorPivot,
      roomFillLight,
      hemiLight,
      abajurLight,
      abajurShadeMat,
      moonMat,
      moonLight,
      moonHaloMat,
      pcRgbLight,
      fanRingMat,
      monScreen,
      kbMat,
      mouse,
      pcInnerStrips,
      audio
    } = deps;

    let pcLedBoost = false;

    function playDoorOpening(onEntered) {
      const tl = gsap.timeline();

      tl.to(handlePivot.rotation, {
        z: 0.45,
        duration: 0.22,
        ease: 'power2.out'
      });

      tl.to(handlePivot.rotation, {
        z: 0,
        duration: 0.25,
        ease: 'power1.inOut'
      });

      tl.add(() => {
        if (audio && audio.playDoorOpen) audio.playDoorOpen();
      }, '-=0.15');

      tl.to(doorPivot.rotation, {
        y: -1.48,
        duration: reducedMotion ? 0.3 : 1.15,
        ease: 'power2.inOut'
      }, '-=0.1');

      tl.to(roomFillLight, {
        intensity: 0.68,
        duration: 1.0
      }, '<');

      tl.to(hemiLight, {
        intensity: 0.48,
        duration: 1.0
      }, '<');

      tl.to(camState, {
        posZ: overviewCam.posZ,
        posY: overviewCam.posY,
        duration: reducedMotion ? 0.35 : 1.65,
        ease: 'power2.inOut',
        onUpdate: applyCameraTransform
      }, '-=0.6');

      tl.to(camState, {
        yaw: -0.08,
        pitch: 0.2,
        duration: reducedMotion ? 0.2 : 0.9,
        ease: 'power1.inOut',
        onUpdate: applyCameraTransform
      });

      tl.to(camState, {
        yaw: overviewCam.yaw,
        pitch: overviewCam.pitch,
        duration: reducedMotion ? 0.2 : 1.0,
        ease: 'power2.out',
        onUpdate: applyCameraTransform,
        onComplete: () => {
          if (typeof onEntered === 'function') onEntered();
        }
      });

      return tl;
    }

    function focusCameraOn(targetVec) {
      const dx = targetVec.x - camState.posX;
      const dy = targetVec.y - camState.posY;
      const dz = targetVec.z - camState.posZ;
      const targetYaw = Math.atan2(-dx, -dz);
      const horiz = Math.sqrt(dx * dx + dz * dz);
      const targetPitch = Math.max(-0.65, Math.min(0.65, Math.atan2(dy, horiz)));

      gsap.to(camState, {
        yaw: targetYaw,
        pitch: targetPitch,
        duration: reducedMotion ? 0.15 : 0.75,
        ease: 'power2.out',
        onUpdate: applyCameraTransform
      });
    }

    function resetCameraToOverview() {
      gsap.to(camState, {
        posX: overviewCam.posX,
        posY: overviewCam.posY,
        posZ: overviewCam.posZ,
        yaw: overviewCam.yaw,
        pitch: overviewCam.pitch,
        duration: reducedMotion ? 0.15 : 0.85,
        ease: 'power2.inOut',
        onUpdate: applyCameraTransform
      });
    }

    function triggerPcLedBoost() {
      pcLedBoost = true;
      if (pcRgbLight) {
        gsap.to(pcRgbLight, { intensity: 3.4, duration: 0.55, ease: 'power2.out' });
      }
      if (fanRingMat) {
        gsap.to(fanRingMat, { emissiveIntensity: 3.8, duration: 0.55, ease: 'power2.out' });
      }
      if (monScreen && monScreen.material) {
        gsap.to(monScreen.material, { emissiveIntensity: 1.35, duration: 0.55, ease: 'power2.out' });
      }
      if (kbMat) {
        gsap.to(kbMat, { emissiveIntensity: 2.2, duration: 0.55, ease: 'power2.out' });
      }
      if (mouse && mouse.material) {
        gsap.to(mouse.material, { emissiveIntensity: 1.8, duration: 0.55, ease: 'power2.out' });
      }
      if (pcInnerStrips && pcInnerStrips.length > 0) {
        pcInnerStrips.forEach((strip) => {
          if (strip && strip.material) {
            gsap.to(strip.material, { emissiveIntensity: 3.2, duration: 0.55, ease: 'power2.out' });
          }
        });
      }
    }
    function setLampState(isOn) {
      if (!isOn) {
        gsap.to(abajurLight, { intensity: 0, duration: 0.45 });
        gsap.to(abajurShadeMat, { emissiveIntensity: 0.05, duration: 0.45 });
        gsap.to(moonMat, { emissiveIntensity: 2.3, duration: 0.8 });
        gsap.to(moonLight, { intensity: 1.25, duration: 0.8 });
        gsap.to(moonHaloMat, { opacity: 0.34, duration: 0.8 });
      } else {
        gsap.to(abajurLight, { intensity: 1.55, duration: 0.45 });
        gsap.to(abajurShadeMat, { emissiveIntensity: 0.9, duration: 0.45 });
        gsap.to(moonMat, { emissiveIntensity: 1.45, duration: 0.8 });
        gsap.to(moonLight, { intensity: 0.75, duration: 0.8 });
        gsap.to(moonHaloMat, { opacity: 0.16, duration: 0.8 });
      }
    }

    function updateContinuous(t, state) {
      const motionScale = reducedMotion ? 0.15 : 1.0;

      // Cycling LED strips (red -> purple -> blue)
      const cycle = (t * 0.14) % 3;
      const idxA = Math.floor(cycle);
      const idxB = (idxA + 1) % 3;
      state.tempColor.copy(state.ledColors[idxA]).lerp(state.ledColors[idxB], cycle - idxA);
      state.ledStripMat.color.copy(state.tempColor);
      state.ledStripMat.emissive.copy(state.tempColor);

      // Door plaque gentle swing & warm flickering under door
      if (state.phase === 'outside') {
        state.plaquePivot.rotation.z = Math.sin(t * 1.4) * 0.055 * motionScale;
        const flicker = 0.8 + Math.sin(t * 11) * 0.12 + Math.sin(t * 17.3) * 0.08;
        state.doorLeakLight.intensity = 1.25 * flicker;
        state.doorCrackMat.opacity = 0.72 * flicker;
        state.handleMat.emissiveIntensity = 0.35 + (Math.sin(t * 3.2) * 0.5 + 0.5) * 0.65;
      }

      // Curtain sway & Moon pulse
      state.curtainL.rotation.z = Math.sin(t * 0.85) * 0.03 * motionScale;
      state.curtainR.rotation.z = -Math.sin(t * 0.85 + 0.5) * 0.03 * motionScale;
      const moonPulse = 1 + Math.sin(t * 1.1) * 0.025 * motionScale;
      state.moonMesh.scale.setScalar(moonPulse);
      state.moonHalo.scale.setScalar(moonPulse * 1.04);

      // Blanket gentle breathing
      state.blanketMesh.scale.y = 1 + Math.sin(t * 1.2) * 0.04 * motionScale;

      // PC spinning fans & ledzao HSL cycling
      const fanSpeed = pcLedBoost ? 0.36 : 0.14;
      state.pcFans.forEach((f, idx) => {
        f.rotation.x += (idx === 0 ? fanSpeed : -fanSpeed) * motionScale;
      });

      if (pcLedBoost && pcRgbLight && fanRingMat) {
        // Smooth HSL sweep between vibrant red (0.98), magenta (0.86), purple (0.76), electric blue (0.62)
        const wave = 0.5 + 0.5 * Math.sin(t * 1.4);
        const hue = 0.62 + wave * 0.36;
        pcRgbLight.color.setHSL(hue, 0.95, 0.56);
        fanRingMat.color.setHSL(hue, 0.95, 0.56);
        fanRingMat.emissive.setHSL(hue, 0.95, 0.56);
        if (pcInnerStrips && pcInnerStrips.length > 0) {
          pcInnerStrips.forEach((strip) => {
            if (strip && strip.material) {
              strip.material.color.setHSL(hue, 0.95, 0.58);
              strip.material.emissive.setHSL(hue, 0.95, 0.58);
            }
          });
        }
      }

      // Magnetic nail polish cat-eye light sweep
      state.nailBottles.forEach((mat, i) => {
        const sweep = Math.max(0, Math.sin(t * 1.8 - i * 0.55));
        mat.emissiveIntensity = 0.12 + sweep * 0.75;
      });

      // Speaker beat pulse & sound rings
      const beat = audio && audio.getBeatPulse ? audio.getBeatPulse() : 0;
      const wooferScale = 1 + beat * 0.16;
      state.woofer1.scale.set(1, wooferScale, wooferScale);
      state.woofer2.scale.set(1, 1 + beat * 0.12, 1 + beat * 0.12);
      state.speakerLedMat.emissiveIntensity = 0.5 + beat * 2.2;

      if (state.isPlayingSpeaker && beat > 0.01) {
        state.soundRings.forEach((sr) => {
          sr.phase = (sr.phase + 0.012) % 1;
          const s = 1 + sr.phase * 2.4;
          sr.mesh.scale.setScalar(s);
          sr.mesh.material.opacity = (1 - sr.phase) * 0.55;
        });
      } else {
        state.soundRings.forEach((sr) => {
          sr.mesh.material.opacity = 0;
        });
      }

      // Stars twinkle
      state.starMat.opacity = 0.65 + Math.sin(t * 2.1) * 0.2 * motionScale;

      // Floating dust & fireflies
      state.dustPoints.rotation.y = t * 0.015 * motionScale;
      const ffAttr = state.ffGeo.attributes.position;
      for (let i = 0; i < state.fireflyCount; i++) {
        const b = state.ffBase[i];
        ffAttr.setXYZ(
          i,
          b.x + Math.sin(t * 0.7 + b.phase) * 0.18 * motionScale,
          b.y + Math.cos(t * 0.9 + b.phase) * 0.14 * motionScale,
          b.z + Math.sin(t * 0.55 + b.phase * 1.3) * 0.16 * motionScale
        );
      }
      ffAttr.needsUpdate = true;
      state.ffMat.opacity = (0.35 + state.fireflyBoost * 0.5) + Math.sin(t * 2.4) * 0.15;
      state.ffMat.size = 0.05 + state.fireflyBoost * 0.035;
    }

    return {
      playDoorOpening,
      focusCameraOn,
      resetCameraToOverview,
      setLampState,
      triggerPcLedBoost,
      updateContinuous
    };
  }

  global.SeleneAnimations = { createAnimations };
})(window);
