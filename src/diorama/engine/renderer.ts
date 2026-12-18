import type { DisasterRenderState, RenderViewParams } from '../types';
import { M, V } from './math';
import { BASE, VOLC } from './terrain';
import type { WorldData } from './world';

const ANIM = `
  layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNrm; layout(location=2) in vec3 aCol;
  layout(location=3) in vec3 aPivot; layout(location=4) in vec4 aAnim;
  uniform float uTime;
  void animate(inout vec3 p, inout vec3 n) {
    if (aAnim.x == 0.0) return;
    float s = sin(uTime*aAnim.y + aAnim.z);
    if (aAnim.x > 0.0) {
      float a = s*aAnim.x, c = cos(a), k = sin(a);
      vec3 ax = vec3(cos(aAnim.w), 0.0, -sin(aAnim.w)), r = p - aPivot;
      p = aPivot + r*c + cross(ax,r)*k + ax*dot(ax,r)*(1.0-c);
      n = n*c + cross(ax,n)*k + ax*dot(ax,n)*(1.0-c);
    } else p.y += s * -aAnim.x;
  }`;

const LIT_VS = `#version 300 es
  ${ANIM}
  uniform mat4 uVP, uRoot, uObj, uShadow;
  out vec3 vP, vN, vC; out vec4 vS;
  void main() {
    vec3 p = aPos, n = aNrm; animate(p, n);
    vec4 d = uObj * vec4(p,1.0);
    vP = d.xyz; vN = mat3(uObj) * n; vC = aCol;
    vS = uShadow * vec4(d.xyz + normalize(vN)*0.025, 1.0);
    gl_Position = uVP * uRoot * d;
  }`;

const LIT_FS = `#version 300 es
  precision highp float; precision highp sampler2DShadow;
  in vec3 vP, vN, vC; in vec4 vS;
  uniform vec3 uSun, uCam; uniform sampler2DShadow uMap;
  uniform float uContour, uElev, uShadowOn, uTexel, uTime;
  uniform float uErupt, uFlood, uTsunami;
  out vec4 o;
  vec3 ramp(float h) {
    if (h < 0.0) return mix(vec3(0.62,0.83,0.85), vec3(0.08,0.25,0.45), clamp(-h/1.4,0.0,1.0));
    if (h < 0.7) return mix(vec3(0.36,0.66,0.30), vec3(0.62,0.80,0.36), h/0.7);
    if (h < 1.5) return mix(vec3(0.62,0.80,0.36), vec3(0.96,0.86,0.45), (h-0.7)/0.8);
    if (h < 2.5) return mix(vec3(0.96,0.86,0.45), vec3(0.85,0.57,0.28), (h-1.5));
    if (h < 3.8) return mix(vec3(0.85,0.57,0.28), vec3(0.55,0.34,0.22), (h-2.5)/1.3);
    return mix(vec3(0.55,0.34,0.22), vec3(0.95,0.93,0.90), clamp((h-3.8)/1.2,0.0,1.0));
  }
  void main() {
    vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
    vec3 c = vC;
    if (uElev > 0.5) c = ramp(vP.y);
    float sh = 1.0;
    if (uShadowOn > 0.5) {
      vec3 s = vS.xyz/vS.w*0.5+0.5;
      if (s.x > 0.0 && s.x < 1.0 && s.y > 0.0 && s.y < 1.0 && s.z < 1.0) {
        sh = 0.0;
        for (int i=-1;i<=1;i++) for (int j=-1;j<=1;j++)
          sh += texture(uMap, vec3(s.xy + vec2(i,j)*uTexel*1.4, s.z - 0.0015));
        sh /= 9.0;
      }
    }
    float dif = max(dot(n,uSun),0.0);
    vec3 amb = mix(vec3(0.43,0.37,0.33), vec3(0.58,0.64,0.74), n.y*0.5+0.5);
    float sunScale = 1.0 - 0.38 * max(uErupt, uFlood * 0.85);
    amb = mix(amb, vec3(0.28,0.25,0.26), uErupt * 0.42);
    amb = mix(amb, vec3(0.32,0.36,0.42), uFlood * 0.36);

    // Wetness darkening during flood or coastal tsunami run-up
    if (uFlood > 0.01 && vP.y < 0.85) {
      float wet = (1.0 - smoothstep(0.25, 0.85, vP.y)) * uFlood * 0.35;
      c *= (1.0 - wet);
    }
    if (uTsunami > 0.01 && vP.z > 1.8 && vP.y < 1.05) {
      float wet = smoothstep(1.8, 4.8, vP.z) * (1.0 - smoothstep(0.0, 1.05, vP.y)) * uTsunami * 0.35;
      c *= (1.0 - wet);
    }

    vec3 col = c * (amb + vec3(1.0,0.93,0.79)*dif*0.72*sunScale*mix(0.28,1.0,sh));

    // Dynamic fiery volcano crater & lava glow lighting on surrounding mountain slopes
    if (uErupt > 0.01) {
      vec3 crater = vec3(${VOLC.x.toFixed(2)}, 4.85, ${VOLC.z.toFixed(2)});
      vec3 toLight = crater - vP;
      float dist = length(toLight);
      float att = exp(-dist * 0.34);
      float flicker = 0.85 + 0.15 * sin(uTime * 11.0 + sin(uTime * 17.0));
      float glowDot = max(dot(n, normalize(toLight)), 0.15);
      col += c * vec3(1.0, 0.34, 0.05) * (2.6 * att * glowDot * uErupt * flicker);
    }

    if (uContour > 0.0) {
      float f = vP.y/0.25, w = max(fwidth(f),1e-4);
      float line = 1.0 - smoothstep(0.55, 1.45, abs(fract(f-0.5)-0.5)/w);
      float F = f/4.0, W = max(fwidth(F),1e-4);
      float major = 1.0 - smoothstep(1.0, 2.0, abs(fract(F-0.5)-0.5)/W);
      float slope = smoothstep(0.015, 0.12, 1.0-abs(n.y));
      float above = step(0.2, vP.y);
      float below = step(vP.y, -0.12);
      float a = max(line*0.42, major*0.68) * max(slope*above, slope*below*0.6) * uContour;
      col = mix(col, vec3(0.24,0.15,0.08), a);
      col *= 1.0 - 0.07*uContour*mod(floor(f),2.0)*slope*above;
    }
    o = vec4(col, 1.0);
  }`;

const SHADOW_VS = `#version 300 es
  ${ANIM}
  uniform mat4 uVP, uObj;
  void main() { vec3 p = aPos, n = aNrm; animate(p,n); gl_Position = uVP * uObj * vec4(p,1.0); }`;
const SHADOW_FS = `#version 300 es
  precision mediump float; out vec4 o; void main() { o = vec4(1.0); }`;

const WATER_VS = `#version 300 es
  layout(location=0) in vec3 aPos; layout(location=1) in vec4 aData;
  uniform mat4 uVP, uRoot; uniform float uTime, uFlood;
  out vec3 vP; out vec4 vD;
  void main() {
    vec3 p = aPos; float k = aData.w;
    if (k < 0.5 && aData.x > 0.02) {
      p.y += (sin(p.x*2.1+uTime*1.5) + sin(p.z*2.7-uTime*1.9+p.x))*0.011;
    }
    if ((k == 1.0 || k > 1.5 && k < 2.5 || k > 3.5) && uFlood > 0.001) {
      p.y += uFlood * 0.16;
    }
    vP = p; vD = aData; gl_Position = uVP * uRoot * vec4(p,1.0);
  }`;
const WATER_FS = `#version 300 es
  precision highp float;
  in vec3 vP; in vec4 vD; uniform vec3 uSun, uCam; uniform float uTime, uElev, uFlood, uTsunamiActive; out vec4 o;
  float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
  float ns(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
    return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
  void main() {
    float dep = vD.x, k = vD.w;
    // When tsunami grid is active over the ocean, hide static ocean & wall to avoid z-fighting
    if (uTsunamiActive > 0.5 && (k < 0.5 || (k > 2.5 && k < 3.5))) discard;
    if (k > 2.5 && k < 3.5) {
      float t = clamp(dep/1.4,0.0,1.0);
      o = vec4(mix(vec3(0.25,0.72,0.78), vec3(0.03,0.2,0.42), t), 0.5+0.28*t); return;
    }
    vec2 q = vP.xz;
    float flowSpd = (k > 3.5 ? 1.6 : 0.35) + uFlood * 1.1;
    if (k == 1.0 || k > 3.5) q = vec2(vD.y*0.35, vD.z - uTime*flowSpd);
    float e = 0.06;
    #define WV(p) (ns((p)*3.2+vec2(uTime*0.35,uTime*0.22)) + 0.5*ns((p)*7.0-vec2(uTime*0.4,-uTime*0.3)))
    float a = WV(q), bx = WV(q+vec2(e,0)), bz = WV(q+vec2(0,e));
    vec3 n = normalize(vec3((a-bx)*0.55, 1.0, (a-bz)*0.55));
    vec3 v = normalize(uCam - vP);
    float fres = pow(1.0 - max(dot(n,v),0.0), 3.0);
    float t = k < 0.5 ? smoothstep(0.0,1.25,dep) : k > 1.5 ? smoothstep(0.0,0.5,dep) : 0.25;
    vec3 shallow = k < 0.5 ? vec3(0.30,0.82,0.80) : k > 1.5 ? vec3(0.28,0.70,0.76) : vec3(0.30,0.66,0.86);
    vec3 deep = k < 0.5 ? vec3(0.04,0.27,0.55) : k > 1.5 ? vec3(0.07,0.38,0.60) : vec3(0.07,0.38,0.60);
    vec3 col = mix(shallow, deep, t);
    if (uFlood > 0.01 && (k == 1.0 || (k > 1.5 && k < 2.5) || k > 3.5)) {
      col = mix(col, vec3(0.40, 0.28, 0.16), uFlood * 0.88);
    }
    vec3 r = reflect(-v,n);
    vec3 sky = mix(vec3(0.86,0.93,0.98), vec3(0.42,0.66,0.93), clamp(r.y,0.0,1.0));
    col = mix(col, sky, 0.12 + 0.6*fres);
    col += vec3(1.0,0.95,0.8) * pow(max(dot(r,uSun),0.0), 90.0) * 0.9;
    float alpha = (k < 0.5 ? mix(0.40,0.88,t) : 0.80) + fres*0.15;
    if (k < 0.5) {
      float foam = (1.0-smoothstep(0.015,0.15,dep)) * (0.45+0.55*sin(dep*95.0 - uTime*2.6 + ns(q*3.0)*4.0));
      foam = max(foam,0.0); col = mix(col, vec3(1.0), foam); alpha = max(alpha, foam*0.9);
      col += step(0.93, ns(q*vec2(2.0,5.0)+uTime*0.2))*0.07;
    }
    if (k == 1.0) col += smoothstep(0.68,0.9,ns(q*vec2(9.0,3.0)))*0.13;
    if (k > 3.5) { float s = ns(q*vec2(11.0,4.0)); col = mix(col, vec3(0.97), smoothstep(0.35,0.75,s)); alpha = 0.95; }
    if (uElev > 0.5) alpha = max(alpha,0.75);
    o = vec4(col, clamp(alpha,0.0,1.0));
  }`;

const LAVA_VS = `#version 300 es
  layout(location=0) in vec3 aPos; layout(location=1) in vec3 aData;
  uniform mat4 uVP, uRoot; uniform float uTime, uErupt, uMode;
  out vec3 vP, vD;
  void main() {
    vec3 p = aPos;
    if (uMode < 0.5) {
      // Crater lava pool rises from pit floor (3.76) up to crater rim (4.48)
      float fillH = mix(3.78, 4.49, smoothstep(0.0, 0.35, uErupt));
      float bubble = sin(aData.x * 11.0 - uTime * 3.8) * 0.045 * (1.0 - aData.x * 0.6);
      p.y = max(p.y + 0.02, fillH + bubble);
    } else {
      p.y += 0.015 * sin(aData.x * 16.0 - uTime * 2.5) * smoothstep(0.05, 0.4, uErupt);
    }
    vP = p; vD = aData;
    gl_Position = uVP * uRoot * vec4(p, 1.0);
  }`;

const LAVA_FS = `#version 300 es
  precision highp float;
  in vec3 vP, vD;
  uniform float uTime, uErupt, uMode;
  out vec4 o;
  float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
  float ns(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
    return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
  float fbm(vec2 p){ return ns(p)*0.55 + ns(p*2.1)*0.3 + ns(p*4.4)*0.15; }
  void main() {
    if (uErupt <= 0.01) discard;
    if (uMode < 0.5) {
      // Crater lava surface
      float r = vD.x;
      vec2 uv = vP.xz * 2.2;
      float n = fbm(uv + vec2(uTime * 0.18, -uTime * 0.22));
      float cracks = smoothstep(0.38, 0.72, n) * (1.0 - r * 0.45);
      vec3 crust = vec3(0.18, 0.05, 0.03);
      vec3 magma = mix(vec3(0.98, 0.26, 0.02), vec3(1.0, 0.88, 0.32), smoothstep(0.55, 0.85, n));
      vec3 col = mix(crust, magma, clamp(cracks * 1.4, 0.0, 1.0));
      float rimFade = 1.0 - smoothstep(0.82, 1.0, r);
      o = vec4(col, rimFade * smoothstep(0.0, 0.15, uErupt));
    } else {
      // Flowing lava rivers down volcano gullies
      float tDown = vD.x;
      float edge = abs(vD.y);
      float advance = smoothstep(0.10, 0.98, uErupt);
      if (tDown > advance) discard;
      float frontGlow = 1.0 - smoothstep(max(0.0, advance - 0.08), advance + 0.0001, tDown);
      vec2 flowUv = vec2(vD.y * 2.6, tDown * 11.0 - uTime * 0.85 + vD.z * 3.1);
      float n = fbm(flowUv);
      float heat = (1.0 - edge * 0.85) * (0.45 + 0.75 * n) * (1.0 - tDown * 0.22);
      heat = mix(1.0, heat, frontGlow);
      vec3 crust = vec3(0.14, 0.04, 0.03);
      vec3 orange = vec3(0.98, 0.25, 0.02);
      vec3 yellow = vec3(1.0, 0.86, 0.28);
      vec3 col = mix(crust, orange, smoothstep(0.18, 0.52, heat));
      col = mix(col, yellow, smoothstep(0.62, 0.95, heat));
      float alpha = (1.0 - smoothstep(0.75, 1.0, edge)) * smoothstep(0.08, 0.18, uErupt);
      o = vec4(col, clamp(alpha, 0.0, 1.0));
    }
  }`;

const MAGMA_VS = `#version 300 es
  layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNrm;
  uniform mat4 uVP, uRoot, uObj;
  out vec3 vN, vLocal;
  void main() {
    vLocal = aPos;
    vN = mat3(uObj) * aNrm;
    gl_Position = uVP * uRoot * uObj * vec4(aPos, 1.0);
  }`;
const MAGMA_FS = `#version 300 es
  precision highp float;
  in vec3 vN, vLocal;
  uniform float uHeat;
  out vec4 o;
  void main() {
    vec3 n = normalize(vN);
    float core = clamp(uHeat * (0.7 + 0.3 * sin(vLocal.x * 7.0 + vLocal.y * 9.0)), 0.0, 1.0);
    vec3 col = mix(vec3(0.22, 0.06, 0.04), vec3(1.0, 0.32, 0.03), smoothstep(0.15, 0.55, core));
    col = mix(col, vec3(1.0, 0.92, 0.45), smoothstep(0.6, 0.98, core));
    col += vec3(0.15, 0.05, 0.02) * max(n.y, 0.0);
    o = vec4(col, 1.0);
  }`;

const PLUME_VS = `#version 300 es
  layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNrm;
  uniform mat4 uVP, uRoot, uObj; uniform float uTime, uSeed;
  out vec3 vN, vP;
  void main() {
    float w = sin(aPos.x * 4.0 + uTime * 2.1 + uSeed) * cos(aPos.z * 4.0 - uTime * 1.7) * 0.12;
    vec3 p = aPos * (1.0 + w);
    vec4 wp = uObj * vec4(p, 1.0);
    vP = wp.xyz;
    vN = normalize(mat3(uObj) * aNrm);
    gl_Position = uVP * uRoot * wp;
  }`;
const PLUME_FS = `#version 300 es
  precision highp float;
  in vec3 vN, vP;
  uniform vec3 uSun, uCam; uniform float uAlpha, uFireGlow, uIsSpray;
  out vec4 o;
  void main() {
    vec3 n = normalize(vN);
    vec3 v = normalize(uCam - vP);
    float rim = clamp(abs(dot(n, v)), 0.0, 1.0);
    float soft = pow(rim, 0.65);
    if (uIsSpray > 0.5) {
      vec3 col = mix(vec3(0.75, 0.92, 0.98), vec3(0.98, 0.99, 1.0), max(dot(n, uSun), 0.0) * 0.5 + 0.5);
      o = vec4(col, uAlpha * soft);
    } else {
      float sunLit = max(dot(n, uSun), 0.0) * 0.5 + 0.5;
      vec3 ash = mix(vec3(0.16, 0.14, 0.15), vec3(0.36, 0.33, 0.32), sunLit);
      float under = pow(clamp(-n.y * 0.7 + 0.3, 0.0, 1.0), 1.4);
      ash += vec3(1.0, 0.36, 0.05) * under * uFireGlow * 1.35;
      o = vec4(ash, uAlpha * soft);
    }
  }`;

const FLOOD_VS = `#version 300 es
  layout(location=0) in vec3 aPos; layout(location=1) in vec4 aData;
  uniform mat4 uVP, uRoot; uniform float uTime, uFlood;
  out vec3 vP; out float vDepth, vFlowMag;
  void main() {
    float groundY = aPos.y;
    float refY = aData.x;
    float maxRise = aData.y;
    float delay = aData.z;
    float localProg = clamp((uFlood - delay * 0.52) / (1.0 - delay * 0.52 + 0.01), 0.0, 1.0);
    localProg = localProg * localProg * (3.0 - 2.0 * localProg);
    float ripple = (sin(aPos.x * 3.4 + uTime * 3.2) + cos(aPos.z * 3.1 - uTime * 2.8)) * 0.012 * localProg;
    float surfaceY = refY + maxRise * localProg + ripple;
    vDepth = surfaceY - groundY;
    vFlowMag = aData.w;
    vec3 p = vec3(aPos.x, surfaceY, aPos.z);
    vP = p;
    gl_Position = uVP * uRoot * vec4(p, 1.0);
  }`;
const FLOOD_FS = `#version 300 es
  precision highp float;
  in vec3 vP; in float vDepth, vFlowMag;
  uniform vec3 uSun, uCam; uniform float uTime, uFlood;
  out vec4 o;
  float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
  float ns(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
    return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
  void main() {
    if (vDepth <= 0.005 || uFlood <= 0.002) discard;
    vec2 q = vP.xz - vec2(0.0, uTime * (0.4 + 0.7 * vFlowMag));
    float e = 0.05;
    float a = ns(q * 3.5) + 0.5 * ns(q * 7.2 + uTime * 0.3);
    float bx = ns((q + vec2(e, 0.0)) * 3.5);
    float bz = ns((q + vec2(0.0, e)) * 3.5);
    vec3 n = normalize(vec3((a - bx) * 0.65, 1.0, (a - bz) * 0.65));
    vec3 v = normalize(uCam - vP);
    float fres = pow(1.0 - max(dot(n, v), 0.0), 3.0);
    float depT = smoothstep(0.0, 0.32, vDepth);
    vec3 shallowMud = vec3(0.52, 0.39, 0.24);
    vec3 deepMud = vec3(0.26, 0.18, 0.10);
    vec3 col = mix(shallowMud, deepMud, depT);
    float swirl = ns(q * 2.2);
    col = mix(col, vec3(0.45, 0.33, 0.19), swirl * 0.25);
    vec3 sky = vec3(0.54, 0.62, 0.70);
    col = mix(col, sky, 0.1 + 0.45 * fres);
    col += vec3(0.9, 0.88, 0.8) * pow(max(dot(reflect(-v, n), uSun), 0.0), 48.0) * 0.35;
    float edgeFoam = (1.0 - smoothstep(0.005, 0.07, vDepth)) * (0.5 + 0.5 * ns(vP.xz * 8.0 + uTime));
    col = mix(col, vec3(0.86, 0.80, 0.70), edgeFoam * 0.65);
    float alpha = mix(0.45, 0.90, depT) + fres * 0.1;
    o = vec4(col, clamp(alpha * smoothstep(0.0, 0.03, vDepth), 0.0, 0.95));
  }`;

const RAIN_VS = `#version 300 es
  layout(location=0) in vec3 aPos; layout(location=1) in vec3 aMeta;
  uniform mat4 uVP, uRoot; uniform float uTime, uFlood;
  out float vStreak;
  void main() {
    float seed = aMeta.x;
    vStreak = aMeta.y;
    float len = aMeta.z;
    float fallY = mod(aPos.y - uTime * 11.5 - seed * 9.0, 7.5) + 0.2;
    float y = fallY + vStreak * len;
    vec3 p = vec3(aPos.x - vStreak * 0.08 * uFlood, y, aPos.z);
    gl_Position = uVP * uRoot * vec4(p, 1.0);
  }`;
const RAIN_FS = `#version 300 es
  precision highp float;
  in float vStreak;
  uniform float uFlood;
  out vec4 o;
  void main() {
    if (uFlood <= 0.02) discard;
    o = vec4(0.76, 0.86, 0.96, 0.36 * uFlood * mix(0.3, 1.0, vStreak));
  }`;

const TSUNAMI_VS = `#version 300 es
  layout(location=0) in vec3 aPos; layout(location=1) in vec4 aData;
  uniform mat4 uVP, uRoot; uniform float uTime, uTsunami, uElapsed;
  out vec3 vP; out float vDepth, vFoam, vCoastZ, vIsSide;

  void evalWave(float x, float z, float coastZ, out float waveY, out float foam, out float curlZ) {
    // Phase 1 (0..2.2s): coastal drawback (air laut surut)
    float drawPhase = clamp(uElapsed / 2.2, 0.0, 1.0);
    float drawback = sin(drawPhase * 3.1415926) * 0.44 * (1.0 - smoothstep(coastZ - 0.1, 7.2, z));

    // Phase 2 & 3 (1.8s+): massive wave front sweeps from deep ocean (9.2) toward coastal plains (1.5)
    float surgeT = max(0.0, uElapsed - 1.75);
    float primaryDist = clamp(surgeT / 4.6, 0.0, 1.0);
    float frontZ1 = mix(9.2, 1.75, smoothstep(0.0, 1.0, primaryDist));

    // Secondary surging bore after primary wave slams shore
    float cycleT = max(0.0, surgeT - 3.6);
    float boreDist = fract(cycleT / 5.2);
    float frontZ2 = mix(9.2, 2.35, boreDist);
    float boreWeight = smoothstep(3.6, 4.6, surgeT) * (1.0 - smoothstep(0.82, 1.0, boreDist));

    // Primary wave profile
    float d1 = z - frontZ1;
    float wall1 = smoothstep(-0.42, 0.08, d1);
    float crest1 = exp(-pow((d1 - 0.28) / 0.58, 2.0)) * (1.36 + 0.18 * sin(x * 0.44 + uTime * 1.3));
    // As wave enters shallow coast (frontZ1 < 4.5), crest peaks & crashes into a frothy run-up bore
    float inlandFade = smoothstep(1.3, 4.4, z);
    float crestPeak = crest1 * mix(0.45, 1.05, inlandFade);
    float runup1 = wall1 * mix(0.28, 0.68, smoothstep(1.4, coastZ + 1.5, z)) * smoothstep(0.0, 0.35, primaryDist);
    float y1 = max(crestPeak, runup1) * step(0.01, surgeT);

    // Secondary wave crest
    float d2 = z - frontZ2;
    float wall2 = smoothstep(-0.35, 0.08, d2);
    float crest2 = exp(-pow((d2 - 0.24) / 0.52, 2.0)) * 0.85 * boreWeight * wall2;

    float baseRipple = (sin(x * 2.1 + uTime * 1.5) + sin(z * 2.7 - uTime * 1.9 + x)) * 0.014;
    float seaLevel = 0.02 - drawback + baseRipple;
    float totalSurge = max(y1, crest2);

    waveY = seaLevel + totalSurge * uTsunami;
    // Only water that has arrived or is in the ocean exists; inland dry ground before wave arrives stays below ground
    if (z < coastZ - 0.1 && wall1 < 0.02) {
      waveY = -2.0;
    }

    // Curl the top of the breaking wave crest slightly toward shore (-Z)
    float crestFactor = smoothstep(0.45, 1.25, totalSurge) * exp(-pow((d1 - 0.22) / 0.55, 2.0));
    curlZ = -0.36 * crestFactor * uTsunami;

    // Aerated breaking white foam on steep wave face and turbulent bore
    float faceFoam1 = exp(-pow(d1 / 0.42, 2.0)) * wall1 * step(0.05, surgeT);
    float faceFoam2 = exp(-pow(d2 / 0.38, 2.0)) * wall2 * boreWeight;
    float boreChurn = (1.0 - smoothstep(1.8, coastZ + 0.4, z)) * wall1 * 0.65;
    foam = clamp(max(faceFoam1, faceFoam2) * 1.15 + boreChurn * 0.7, 0.0, 1.0) * uTsunami;
  }

  void main() {
    float groundY = aPos.y;
    float coastZ = aData.x;
    float isSide = aData.y;
    float sideBaseY = aData.z;

    float wy, fm, czOff;
    evalWave(aPos.x, aPos.z, coastZ, wy, fm, czOff);

    vec3 p = aPos;
    if (isSide > 1.5) {
      // Bottom vertex of cutaway skirt stays pinned to seabed
      p.y = sideBaseY;
      vDepth = max(0.05, wy - sideBaseY);
    } else {
      p.y = wy;
      p.z += czOff;
      vDepth = wy - groundY;
    }

    vP = p;
    vFoam = fm;
    vCoastZ = coastZ;
    vIsSide = isSide;
    gl_Position = uVP * uRoot * vec4(p, 1.0);
  }`;

const TSUNAMI_FS = `#version 300 es
  precision highp float;
  in vec3 vP; in float vDepth, vFoam, vCoastZ, vIsSide;
  uniform vec3 uSun, uCam; uniform float uTime, uTsunami;
  out vec4 o;
  float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
  float ns(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
    return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
  void main() {
    if (uTsunami <= 0.005) discard;
    if (vIsSide < 0.5 && vDepth <= 0.004) discard;
    if (vIsSide > 0.5 && vP.z < vCoastZ - 0.05 && vDepth <= 0.02) discard;

    if (vIsSide > 0.5) {
      // Translucent deep ocean cutaway cross-section wall
      float t = clamp(vDepth / 1.8, 0.0, 1.0);
      vec3 wallCol = mix(vec3(0.20, 0.68, 0.76), vec3(0.03, 0.22, 0.45), t);
      wallCol = mix(wallCol, vec3(0.92, 0.97, 1.0), vFoam * 0.45);
      o = vec4(wallCol, 0.68 + 0.2 * t);
      return;
    }

    vec2 q = vP.xz + vec2(0.0, uTime * 1.4);
    float e = 0.06;
    float n0 = ns(q * 3.4) + 0.5 * ns(q * 7.5 - vec2(uTime * 0.5, 0.0));
    float nx = ns((q + vec2(e, 0.0)) * 3.4);
    float nz = ns((q + vec2(0.0, e)) * 3.4);
    vec3 n = normalize(vec3((n0 - nx) * 0.75, 1.0, (n0 - nz) * 0.75));
    vec3 v = normalize(uCam - vP);
    float fres = pow(1.0 - max(dot(n, v), 0.0), 3.0);

    float t = smoothstep(0.0, 1.35, vDepth);
    vec3 shallow = vec3(0.24, 0.78, 0.78);
    vec3 deep = vec3(0.03, 0.23, 0.52);
    vec3 col = mix(shallow, deep, t);

    // Coastal run-up picks up sandy sediment
    float onshore = 1.0 - smoothstep(vCoastZ - 1.2, vCoastZ + 0.2, vP.z);
    col = mix(col, vec3(0.32, 0.42, 0.40), onshore * 0.48);

    vec3 r = reflect(-v, n);
    vec3 sky = mix(vec3(0.84, 0.92, 0.98), vec3(0.40, 0.64, 0.90), clamp(r.y, 0.0, 1.0));
    col = mix(col, sky, 0.14 + 0.55 * fres);
    col += vec3(1.0, 0.95, 0.82) * pow(max(dot(r, uSun), 0.0), 85.0) * 0.85;

    // White aerated breaking crest & shoreline surf foam
    float shoreFoam = (1.0 - smoothstep(0.01, 0.14, vDepth)) * (0.55 + 0.45 * ns(vP.xz * 7.0 - uTime * 2.0));
    float foamNoise = 0.55 + 0.45 * ns(vP.xz * 5.2 + vec2(uTime * 0.8, uTime * 2.2));
    float totalFoam = clamp(max(shoreFoam, vFoam * foamNoise), 0.0, 1.0);
    col = mix(col, vec3(0.95, 0.98, 1.0), totalFoam);

    float alpha = mix(0.48, 0.94, max(t, totalFoam)) + fres * 0.12;
    o = vec4(col, clamp(alpha, 0.0, 0.98));
  }`;

const FLAT_VS = `#version 300 es
  layout(location=0) in vec3 aPos; uniform mat4 uVP, uRoot, uObj; out vec3 vP;
  void main(){ vP = aPos; gl_Position = uVP*uRoot*uObj*vec4(aPos,1.0); }`;
const FLAT_FS = `#version 300 es
  precision mediump float; in vec3 vP; uniform vec4 uColor; uniform float uSoft; out vec4 o;
  void main(){
    float a = uColor.a;
    if (uSoft > 0.5) { vec2 d = max(abs(vP.xz)-vec2(10.8,7.8),0.0); a *= 1.0 - smoothstep(0.0,3.2,length(d)); }
    o = vec4(uColor.rgb, a);
  }`;

interface MeshHandle {
  vao: WebGLVertexArrayObject;
  vbo: WebGLBuffer;
  ibo: WebGLBuffer | null;
  count: number;
  indexed: boolean;
}

interface EjectaSeed {
  vx: number;
  vy: number;
  vz: number;
  phase: number;
  period: number;
  scale: number;
  spinSpeed: number;
}

export class DioramaRenderer {
  gl: WebGL2RenderingContext;
  canvas: HTMLCanvasElement;
  time = 0;
  triangles = 0;

  private lit: { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> };
  private shadow: { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> };
  private water: { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> };
  private flat: { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> };
  private lava: { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> };
  private magma: { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> };
  private plume: { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> };
  private flood: { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> };
  private rain: { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> };
  private tsunami: { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> };

  private sun = V.norm([-0.45, 0.78, 0.45]);
  private I = M.identity();
  private size: number;
  private depthTex: WebGLTexture;
  private sfb: WebGLFramebuffer;
  private shadowMat: Float32Array;
  private ring: MeshHandle;
  private plane: MeshHandle;

  private scene: {
    ground: MeshHandle;
    statics: MeshHandle[];
    dynamics: Array<{ m: MeshHandle; update: (t: number) => Float32Array; mat: Float32Array }>;
    water: MeshHandle;
    disasters?: {
      craterLava: MeshHandle;
      lavaStreams: MeshHandle;
      magmaUnit: MeshHandle;
      plumeUnit: MeshHandle;
      floodGrid: MeshHandle;
      rainDrops: MeshHandle;
      tsunamiGrid: MeshHandle;
    };
  } | null = null;

  private ejectaSeeds: EjectaSeed[];

  private mini: {
    fb: WebGLFramebuffer;
    tex: WebGLTexture;
    rb: WebGLRenderbuffer;
    tmp: HTMLCanvasElement;
    px: Uint8ClampedArray;
  } | null = null;
  private allPrograms: WebGLProgram[] = [];

  constructor(canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', {
      alpha: true,
      antialias: true,
      premultipliedAlpha: true,
      powerPreference: 'high-performance',
      xrCompatible: false,
    });
    if (!gl) throw new Error('WebGL2 tidak tersedia di perangkat/browser ini.');
    this.gl = gl;
    this.canvas = canvas;

    this.lit = this.createProgram(LIT_VS, LIT_FS);
    this.shadow = this.createProgram(SHADOW_VS, SHADOW_FS);
    this.water = this.createProgram(WATER_VS, WATER_FS);
    this.flat = this.createProgram(FLAT_VS, FLAT_FS);
    this.lava = this.createProgram(LAVA_VS, LAVA_FS);
    this.magma = this.createProgram(MAGMA_VS, MAGMA_FS);
    this.plume = this.createProgram(PLUME_VS, PLUME_FS);
    this.flood = this.createProgram(FLOOD_VS, FLOOD_FS);
    this.rain = this.createProgram(RAIN_VS, RAIN_FS);
    this.tsunami = this.createProgram(TSUNAMI_VS, TSUNAMI_FS);

    this.size = Math.min(2048, gl.getParameter(gl.MAX_TEXTURE_SIZE));
    const depthTex = gl.createTexture()!;
    this.depthTex = depthTex;
    gl.bindTexture(gl.TEXTURE_2D, depthTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, this.size, this.size, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);

    const sfb = gl.createFramebuffer()!;
    this.sfb = sfb;
    gl.bindFramebuffer(gl.FRAMEBUFFER, sfb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depthTex, 0);
    gl.drawBuffers([gl.NONE]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    this.shadowMat = M.mul(
      M.ortho(-15.5, 15.5, -13, 13, 1, 60),
      M.lookAt([this.sun[0] * 28, this.sun[1] * 28, this.sun[2] * 28], [0, 0, 0], [0, 1, 0])
    );

    const ringData: number[] = [];
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * 6.28318;
      const b = ((i + 1) / 48) * 6.28318;
      const p = (t: number, r: number) => [Math.cos(t) * r, 0, Math.sin(t) * r];
      ringData.push(...p(a, 0.8), ...p(b, 0.8), ...p(b, 1), ...p(a, 0.8), ...p(b, 1), ...p(a, 1));
    }
    const quadData = [-15, 0, -12, 15, 0, -12, 15, 0, 12, -15, 0, -12, 15, 0, 12, -15, 0, 12];
    this.ring = this.createMesh(new Float32Array(ringData), [3]);
    this.plane = this.createMesh(new Float32Array(quadData), [3]);

    // Precompute deterministic ballistic trajectories for volcanic magma bombs & fountains
    this.ejectaSeeds = Array.from({ length: 28 }, (_, i) => {
      const s1 = Math.sin(i * 12.9898) * 43758.5453;
      const r1 = s1 - Math.floor(s1);
      const s2 = Math.sin(i * 78.233 + 1.5) * 43758.5453;
      const r2 = s2 - Math.floor(s2);
      const s3 = Math.sin(i * 45.164 + 3.1) * 43758.5453;
      const r3 = s3 - Math.floor(s3);
      const ang = r1 * Math.PI * 2;
      const horizSpeed = 0.45 + r2 * 1.45;
      return {
        vx: Math.cos(ang) * horizSpeed,
        vy: 3.1 + r3 * 2.5,
        vz: Math.sin(ang) * horizSpeed,
        phase: (i / 28) * 1.4,
        period: 1.05 + r2 * 0.55,
        scale: 0.055 + r3 * 0.085,
        spinSpeed: 2.0 + r1 * 5.0,
      };
    });
  }

  private createProgram(vs: string, fs: string) {
    const { gl } = this;
    const p = gl.createProgram()!;
    const shaders: WebGLShader[] = [];
    for (const [type, src] of [
      [gl.VERTEX_SHADER, vs] as const,
      [gl.FRAGMENT_SHADER, fs] as const,
    ]) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        throw new Error('Shader: ' + gl.getShaderInfoLog(s));
      }
      gl.attachShader(p, s);
      shaders.push(s);
    }
    gl.linkProgram(p);
    shaders.forEach((s) => gl.deleteShader(s));
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      throw new Error('Link: ' + gl.getProgramInfoLog(p));
    }
    const u: Record<string, WebGLUniformLocation | null> = {};
    const count = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < count; i++) {
      const info = gl.getActiveUniform(p, i);
      if (info) u[info.name] = gl.getUniformLocation(p, info.name);
    }
    this.allPrograms.push(p);
    return { p, u };
  }

  private createMesh(verts: Float32Array, layout: number[], idx?: Uint32Array): MeshHandle {
    const { gl } = this;
    const vao = gl.createVertexArray()!;
    gl.bindVertexArray(vao);
    const vbo = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);
    const stride = layout.reduce((s, n) => s + n, 0);
    let off = 0;
    layout.forEach((n, i) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride * 4, off * 4);
      off += n;
    });
    let count = verts.length / stride;
    let ibo: WebGLBuffer | null = null;
    if (idx) {
      ibo = gl.createBuffer()!;
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
      count = idx.length;
    }
    gl.bindVertexArray(null);
    return { vao, vbo, ibo, count, indexed: !!idx };
  }

  private drawMesh(m: MeshHandle) {
    const { gl } = this;
    gl.bindVertexArray(m.vao);
    if (m.indexed) gl.drawElements(gl.TRIANGLES, m.count, gl.UNSIGNED_INT, 0);
    else gl.drawArrays(gl.TRIANGLES, 0, m.count);
  }

  load(world: WorldData) {
    const { gl } = this;
    const LIT = [3, 3, 3, 3, 4];
    const d = world.disasters;
    this.scene = {
      ground: this.createMesh(world.ground.verts, LIT, world.ground.idx),
      statics: Object.values(world.statics).map((b) => this.createMesh(b.array(), LIT)),
      dynamics: world.dynamics.map((dy) => ({
        m: this.createMesh(dy.b.array(), LIT),
        update: dy.update,
        mat: dy.update(0),
      })),
      water: this.createMesh(world.water, [3, 4]),
      disasters: d
        ? {
            craterLava: this.createMesh(d.craterLava, [3, 3]),
            lavaStreams: this.createMesh(d.lavaStreams, [3, 3]),
            magmaUnit: this.createMesh(d.magmaUnit, [3, 3]),
            plumeUnit: this.createMesh(d.plumeUnit, [3, 3]),
            floodGrid: this.createMesh(d.floodGrid.verts, [3, 4], d.floodGrid.idx),
            rainDrops: this.createMesh(d.rainDrops, [3, 3]),
            tsunamiGrid: this.createMesh(d.tsunamiGrid.verts, [3, 4], d.tsunamiGrid.idx),
          }
        : undefined,
    };
    this.triangles =
      world.ground.idx.length / 3 +
      Object.values(world.statics).reduce((s, b) => s + b.count / 3, 0) +
      world.dynamics.reduce((s, dy) => s + dy.b.count / 3, 0);

    gl.bindFramebuffer(gl.FRAMEBUFFER, this.sfb);
    gl.viewport(0, 0, this.size, this.size);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(1.5, 2);
    gl.useProgram(this.shadow.p);
    gl.uniformMatrix4fv(this.shadow.u.uVP, false, this.shadowMat);
    gl.uniformMatrix4fv(this.shadow.u.uObj, false, this.I);
    gl.uniform1f(this.shadow.u.uTime, 0);
    this.drawMesh(this.scene.ground);
    this.scene.statics.forEach((m) => this.drawMesh(m));
    gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  update(t: number) {
    this.time = t;
    if (this.scene) {
      for (const d of this.scene.dynamics) d.mat = d.update(t);
    }
  }

  render(v: RenderViewParams) {
    const { gl, scene } = this;
    if (!scene) return;
    const o = v.opts || {};
    const root = v.root || this.I;
    const vp = M.mul(v.proj, v.view);
    const ds: DisasterRenderState = v.disasterState || {
      active: null,
      erupsi: 0,
      banjir: 0,
      tsunami: 0,
      elapsed: 0,
    };

    gl.bindFramebuffer(gl.FRAMEBUFFER, v.fbo || null);
    gl.viewport(...v.viewport);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.disable(gl.CULL_FACE);
    gl.disable(gl.BLEND);
    if (v.clear) {
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(...v.viewport);
      gl.clearColor(...v.clear);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.disable(gl.SCISSOR_TEST);
    }

    const blend = () => {
      gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    };
    const flatDraw = (m: MeshHandle, objm: Float32Array, rootm: Float32Array, color: number[], soft?: boolean) => {
      gl.useProgram(this.flat.p);
      gl.uniformMatrix4fv(this.flat.u.uVP, false, vp);
      gl.uniformMatrix4fv(this.flat.u.uRoot, false, rootm);
      gl.uniformMatrix4fv(this.flat.u.uObj, false, objm);
      gl.uniform4fv(this.flat.u.uColor, color);
      gl.uniform1f(this.flat.u.uSoft, soft ? 1 : 0);
      this.drawMesh(m);
    };

    if (v.reticle) {
      blend();
      gl.depthMask(false);
      flatDraw(this.ring, M.trs(0, 0, 0, 0, 0.09), v.reticle, [1, 0.85, 0.2, 0.95]);
      flatDraw(this.ring, M.trs(0, 0, 0, 0, 0.025), v.reticle, [1, 1, 1, 0.95]);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    }
    if (v.hidden) return;

    gl.useProgram(this.lit.p);
    const u = this.lit.u;
    gl.uniformMatrix4fv(u.uVP, false, vp);
    gl.uniformMatrix4fv(u.uRoot, false, root);
    gl.uniformMatrix4fv(u.uShadow, false, this.shadowMat);
    gl.uniform3fv(u.uSun, this.sun);
    gl.uniform1f(u.uTime, this.time);
    gl.uniform1f(u.uTexel, 1 / this.size);
    gl.uniform1f(u.uShadowOn, o.shadow === false ? 0 : 1);
    gl.uniform1f(u.uErupt, ds.erupsi);
    gl.uniform1f(u.uFlood, ds.banjir);
    gl.uniform1f(u.uTsunami, ds.tsunami);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.depthTex);
    gl.uniform1i(u.uMap, 0);
    gl.uniformMatrix4fv(u.uObj, false, this.I);
    gl.uniform1f(u.uContour, o.contour === false ? 0 : 1);
    gl.uniform1f(u.uElev, o.elev ? 1 : 0);
    this.drawMesh(scene.ground);
    gl.uniform1f(u.uContour, 0);
    gl.uniform1f(u.uElev, 0);
    scene.statics.forEach((m) => this.drawMesh(m));
    for (const d of scene.dynamics) {
      gl.uniformMatrix4fv(u.uObj, false, d.mat);
      this.drawMesh(d.m);
    }

    blend();
    if (v.ground !== false) {
      gl.depthMask(false);
      flatDraw(this.plane, M.trs(0.5, BASE - 0.63, -0.4, 0, 1), root, [0.06, 0.12, 0.16, 0.34], true);
      gl.depthMask(true);
    }

    // Standard river/lake/ocean water
    gl.useProgram(this.water.p);
    gl.uniformMatrix4fv(this.water.u.uVP, false, vp);
    gl.uniformMatrix4fv(this.water.u.uRoot, false, root);
    gl.uniform3fv(this.water.u.uSun, this.sun);
    gl.uniform3fv(this.water.u.uCam, v.camLocal);
    gl.uniform1f(this.water.u.uTime, this.time);
    gl.uniform1f(this.water.u.uElev, o.elev ? 1 : 0);
    gl.uniform1f(this.water.u.uFlood, ds.banjir);
    gl.uniform1f(this.water.u.uTsunamiActive, ds.tsunami > 0.005 ? 1 : 0);
    gl.depthMask(false);
    this.drawMesh(scene.water);

    // ================= REALISTIC DISASTER LAYERS =================
    const dm = scene.disasters;
    if (dm) {
      // 1. GUNUNG MELETUS (Crater Lava + Flowing Gullies + Ballistic Bombs + Ash Column)
      if (ds.erupsi > 0.005) {
        // Crater lava pool & flowing mountain lava rivers (depth-tested!)
        gl.depthMask(true);
        gl.useProgram(this.lava.p);
        gl.uniformMatrix4fv(this.lava.u.uVP, false, vp);
        gl.uniformMatrix4fv(this.lava.u.uRoot, false, root);
        gl.uniform1f(this.lava.u.uTime, this.time);
        gl.uniform1f(this.lava.u.uErupt, ds.erupsi);

        gl.uniform1f(this.lava.u.uMode, 0);
        this.drawMesh(dm.craterLava);

        gl.uniform1f(this.lava.u.uMode, 1);
        this.drawMesh(dm.lavaStreams);

        // Ballistic 3D magma projectiles & fountain jets
        const ejectIntensity = Math.max(0, (ds.erupsi - 0.12) / 0.88);
        if (ejectIntensity > 0.01) {
          gl.useProgram(this.magma.p);
          gl.uniformMatrix4fv(this.magma.u.uVP, false, vp);
          gl.uniformMatrix4fv(this.magma.u.uRoot, false, root);
          const g = 9.4;
          for (const e of this.ejectaSeeds) {
            const tau = ((this.time + e.phase) % e.period);
            const px = VOLC.x + e.vx * tau;
            const py = 4.32 + e.vy * ejectIntensity * tau - 0.5 * g * tau * tau;
            const pz = VOLC.z + e.vz * tau;
            if (py < 3.4) continue;
            const life = 1 - tau / e.period;
            const sc = e.scale * Math.min(1, ejectIntensity * 1.4) * (0.55 + 0.45 * life);
            const mat = M.trs(px, py, pz, this.time * e.spinSpeed, sc);
            gl.uniformMatrix4fv(this.magma.u.uObj, false, mat);
            gl.uniform1f(this.magma.u.uHeat, 0.3 + 0.7 * life);
            this.drawMesh(dm.magmaUnit);
          }
        }

        // 3D Volumetric billowing volcanic ash plume lit from below by fiery magma
        gl.depthMask(false);
        gl.useProgram(this.plume.p);
        gl.uniformMatrix4fv(this.plume.u.uVP, false, vp);
        gl.uniformMatrix4fv(this.plume.u.uRoot, false, root);
        gl.uniform3fv(this.plume.u.uSun, this.sun);
        gl.uniform3fv(this.plume.u.uCam, v.camLocal);
        gl.uniform1f(this.plume.u.uTime, this.time);
        gl.uniform1f(this.plume.u.uIsSpray, 0);

        const puffCount = 20;
        for (let i = 0; i < puffCount; i++) {
          const cycle = (this.time * 0.24 + i / puffCount) % 1;
          const maxRise = 4.5 * Math.min(1, ds.erupsi * 1.25);
          const h = cycle * maxRise;
          // Slight wind drift eastward and swirling turbulence
          const swirlX = Math.sin(cycle * 5.5 + i * 1.7) * (0.15 + cycle * 0.45) + cycle * 0.85;
          const swirlZ = Math.cos(cycle * 4.8 + i * 2.3) * (0.15 + cycle * 0.4) - cycle * 0.2;
          const radius = (0.34 + cycle * 1.05) * Math.min(1, ds.erupsi * 1.3);
          const fade = Math.sin(Math.min(1, cycle * 4.0) * Math.PI * 0.5) * (1 - Math.pow(cycle, 2.2));
          const mat = M.trs(VOLC.x + swirlX, 4.48 + h, VOLC.z + swirlZ, i * 0.7, radius);
          gl.uniformMatrix4fv(this.plume.u.uObj, false, mat);
          gl.uniform1f(this.plume.u.uSeed, i * 2.13);
          gl.uniform1f(this.plume.u.uAlpha, fade * 0.78 * ds.erupsi);
          gl.uniform1f(this.plume.u.uFireGlow, Math.exp(-h * 0.58) * (0.8 + 0.2 * Math.sin(this.time * 10)));
          this.drawMesh(dm.plumeUnit);
        }
      }

      // 2. BANJIR DANAU & SUNGAI (Terrain-Conforming Floodwater + Monsoon Rain)
      if (ds.banjir > 0.005) {
        gl.depthMask(false);
        gl.useProgram(this.flood.p);
        gl.uniformMatrix4fv(this.flood.u.uVP, false, vp);
        gl.uniformMatrix4fv(this.flood.u.uRoot, false, root);
        gl.uniform3fv(this.flood.u.uSun, this.sun);
        gl.uniform3fv(this.flood.u.uCam, v.camLocal);
        gl.uniform1f(this.flood.u.uTime, this.time);
        gl.uniform1f(this.flood.u.uFlood, ds.banjir);
        this.drawMesh(dm.floodGrid);

        // Monsoon rain streaks
        gl.useProgram(this.rain.p);
        gl.uniformMatrix4fv(this.rain.u.uVP, false, vp);
        gl.uniformMatrix4fv(this.rain.u.uRoot, false, root);
        gl.uniform1f(this.rain.u.uTime, this.time);
        gl.uniform1f(this.rain.u.uFlood, ds.banjir);
        this.drawMesh(dm.rainDrops);
      }

      // 3. TSUNAMI LAUTAN (Drawback -> Breaking Wall Wave -> Coastal Inundation + Sea Spray)
      if (ds.tsunami > 0.005) {
        gl.depthMask(true);
        gl.useProgram(this.tsunami.p);
        gl.uniformMatrix4fv(this.tsunami.u.uVP, false, vp);
        gl.uniformMatrix4fv(this.tsunami.u.uRoot, false, root);
        gl.uniform3fv(this.tsunami.u.uSun, this.sun);
        gl.uniform3fv(this.tsunami.u.uCam, v.camLocal);
        gl.uniform1f(this.tsunami.u.uTime, this.time);
        gl.uniform1f(this.tsunami.u.uTsunami, ds.tsunami);
        gl.uniform1f(this.tsunami.u.uElapsed, ds.elapsed);
        this.drawMesh(dm.tsunamiGrid);

        // Sea spray mist clouds along the advancing breaking wave crest
        const surgeT = Math.max(0, ds.elapsed - 1.75);
        if (surgeT > 0.1) {
          gl.depthMask(false);
          gl.useProgram(this.plume.p);
          gl.uniformMatrix4fv(this.plume.u.uVP, false, vp);
          gl.uniformMatrix4fv(this.plume.u.uRoot, false, root);
          gl.uniform3fv(this.plume.u.uSun, this.sun);
          gl.uniform3fv(this.plume.u.uCam, v.camLocal);
          gl.uniform1f(this.plume.u.uTime, this.time);
          gl.uniform1f(this.plume.u.uIsSpray, 1);
          gl.uniform1f(this.plume.u.uFireGlow, 0);

          const primaryDist = Math.min(1, surgeT / 4.6);
          const s = primaryDist * primaryDist * (3 - 2 * primaryDist);
          const frontZ = 9.2 + (1.75 - 9.2) * s;
          if (frontZ > 1.8 && frontZ < 8.9) {
            for (let i = 0; i < 14; i++) {
              const px = -10.5 + (i / 13) * 21.0 + Math.sin(this.time * 2.5 + i) * 0.3;
              const cycle = (this.time * 1.2 + i * 0.37) % 1;
              const py = 0.8 + Math.sin(cycle * Math.PI) * 0.65;
              const sc = (0.28 + 0.18 * Math.sin(i * 2.1 + this.time)) * ds.tsunami;
              const mat = M.trs(px, py, frontZ + 0.15, i, sc);
              gl.uniformMatrix4fv(this.plume.u.uObj, false, mat);
              gl.uniform1f(this.plume.u.uSeed, i * 1.9);
              gl.uniform1f(this.plume.u.uAlpha, Math.sin(cycle * Math.PI) * 0.48 * ds.tsunami);
              this.drawMesh(dm.plumeUnit);
            }
          }
        }
      }
    }

    if (v.marker) {
      const [x, y, z] = v.marker;
      const s = 0.55 + Math.sin(this.time * 4) * 0.09;
      gl.disable(gl.DEPTH_TEST);
      flatDraw(this.ring, M.trs(x, y + 0.07, z, 0, s), root, [1, 0.82, 0.12, 0.9]);
      flatDraw(this.ring, M.trs(x, y + 0.07, z, 0, s * 1.35), root, [1, 1, 1, 0.45]);
      gl.enable(gl.DEPTH_TEST);
    }
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    gl.bindVertexArray(null);
  }

  snapshot(view: RenderViewParams, w: number, h: number): HTMLCanvasElement {
    const { gl } = this;
    if (!this.mini) {
      const fb = gl.createFramebuffer()!;
      const tex = gl.createTexture()!;
      const rb = gl.createRenderbuffer()!;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindRenderbuffer(gl.RENDERBUFFER, rb);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
      const tmp = document.createElement('canvas');
      tmp.width = w;
      tmp.height = h;
      this.mini = { fb, tex, rb, tmp, px: new Uint8ClampedArray(w * h * 4) };
    }
    this.render({
      ...view,
      fbo: this.mini.fb,
      viewport: [0, 0, w, h],
      clear: [0.74, 0.88, 0.97, 1],
      ground: false,
    });
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.mini.fb);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(this.mini.px.buffer));
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    for (let i = 3; i < this.mini.px.length; i += 4) this.mini.px[i] = 255;
    const ctx = this.mini.tmp.getContext('2d');
    if (ctx) {
      ctx.putImageData(new ImageData(new Uint8ClampedArray(this.mini.px), w, h), 0, 0);
    }
    return this.mini.tmp;
  }

  destroy() {
    const { gl } = this;
    const deleteMesh = (m: MeshHandle) => {
      gl.deleteVertexArray(m.vao);
      gl.deleteBuffer(m.vbo);
      if (m.ibo) gl.deleteBuffer(m.ibo);
    };
    if (this.scene) {
      deleteMesh(this.scene.ground);
      this.scene.statics.forEach(deleteMesh);
      this.scene.dynamics.forEach((d) => deleteMesh(d.m));
      deleteMesh(this.scene.water);
      if (this.scene.disasters) {
        Object.values(this.scene.disasters).forEach(deleteMesh);
      }
      this.scene = null;
    }
    deleteMesh(this.ring);
    deleteMesh(this.plane);
    gl.deleteTexture(this.depthTex);
    gl.deleteFramebuffer(this.sfb);
    if (this.mini) {
      gl.deleteFramebuffer(this.mini.fb);
      gl.deleteTexture(this.mini.tex);
      gl.deleteRenderbuffer(this.mini.rb);
      this.mini = null;
    }
    this.allPrograms.forEach((p) => gl.deleteProgram(p));
    this.allPrograms = [];
  }
}
