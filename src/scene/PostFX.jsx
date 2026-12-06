import { useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { HorizontalTiltShiftShader } from 'three/examples/jsm/shaders/HorizontalTiltShiftShader.js';
import { VerticalTiltShiftShader } from 'three/examples/jsm/shaders/VerticalTiltShiftShader.js';

/**
 * 移軸鏡頭：畫面上下緣微微模糊，讓浮島看起來像桌上的微縮模型。
 * 只在效能足夠的裝置開啟（手機與平板關閉）。
 */
export function PostFX({ focus = 0.54, amount = 2.2 }) {
  const { gl, scene, camera, size } = useThree();
  const fx = useMemo(() => {
    const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
    const composer = new EffectComposer(gl, rt);
    composer.addPass(new RenderPass(scene, camera));
    const h = new ShaderPass(HorizontalTiltShiftShader);
    const v = new ShaderPass(VerticalTiltShiftShader);
    composer.addPass(h);
    composer.addPass(v);
    composer.addPass(new OutputPass());
    return { composer, h, v, rt };
  }, [gl, scene, camera]);

  useEffect(() => () => {
    fx.composer.dispose();
    fx.rt.dispose();
  }, [fx]);

  useEffect(() => {
    const dpr = gl.getPixelRatio();
    fx.composer.setPixelRatio(dpr);
    fx.composer.setSize(size.width, size.height);
    fx.h.uniforms.h.value = amount / (size.width * dpr);
    fx.v.uniforms.v.value = amount / (size.height * dpr);
    fx.h.uniforms.r.value = focus;
    fx.v.uniforms.r.value = focus;
  }, [fx, size, gl, focus, amount]);

  // 優先序 1：接手畫面輸出，React Three Fiber 不再自動繪製
  useFrame(() => fx.composer.render(), 1);
  return null;
}
