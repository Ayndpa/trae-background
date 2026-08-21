export const fluidVertexShader = /* glsl */ `
varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`

export const fluidFragmentShader = /* glsl */ `
uniform float uTime;
uniform vec2 uResolution;
uniform float uSpeed;
uniform float uDensity;
uniform float uStrength;
uniform float uFrequency;
uniform vec3 uColor1;
uniform vec3 uColor2;
uniform vec2 uMouse;
uniform float uMouseRadius;
uniform float uMouseStrength;
varying vec2 vUv;

vec2 hash(vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return -1.0 + 2.0 * fract(sin(p) * 43758.5453123);
}

float noise(vec2 p) {
  const float K1 = 0.366025404; // (sqrt(3)-1)/2
  const float K2 = 0.211324865; // (3-sqrt(3))/6

  vec2 i = floor(p + (p.x + p.y) * K1);
  vec2 a = p - i + (i.x + i.y) * K2;
  vec2 o = (a.x > a.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec2 b = a - o + K2;
  vec2 c = a - 1.0 + 2.0 * K2;

  vec3 h = max(0.5 - vec3(dot(a, a), dot(b, b), dot(c, c)), 0.0);
  vec3 n = h * h * h * h * vec3(dot(a, hash(i + 0.0)), dot(b, hash(i + o)), dot(c, hash(i + 1.0)));

  return dot(n, vec3(70.0));
}

float fbm(vec2 p) {
  float value = 0.0;
  float amplitude = 0.5;
  float frequency = 1.0;

  for (int i = 0; i < 3; i++) {
    value += amplitude * noise(p * frequency);
    frequency *= 2.0;
    amplitude *= 0.5;
  }

  return value * 0.5 + 0.5;
}

void main() {
  vec2 st = vUv;
  vec3 color = vec3(0.0);

  float t = uTime * uSpeed;
  vec2 q = vec2(
    fbm(st * uDensity + vec2(0.0, 0.2 * t)),
    fbm(st * uDensity + vec2(1.2, -0.3 * t))
  );

  float noise = fbm(st * uDensity + q * uFrequency);

  color = mix(uColor1, uColor2, noise);

  gl_FragColor = vec4(color, 1.0);
}
`

export const pixelationFragmentShader = /* glsl */ `
uniform sampler2D inputTexture;
uniform vec2 resolution;
uniform float pixelSize;
uniform float pixelGap;
uniform float threshold;
uniform float greenRatio;
uniform float colorNoise;
uniform vec3 bgColor;
uniform vec3 greenColor;
uniform float uTime;
uniform vec2 uMouse;
uniform float uMouseRadius;
uniform float uMouseStrength;
uniform vec3 uColor1;
uniform vec3 uColor2;

float random(vec2 st) {
  return fract(sin(dot(st.xy, vec2(12.9898, 78.233))) * 43758.5453123);
}

vec2 hash(vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return -1.0 + 2.0 * fract(sin(p) * 43758.5453123);
}

float noise(vec2 p) {
  const float K1 = 0.366025404; // (sqrt(3)-1)/2
  const float K2 = 0.211324865; // (3-sqrt(3))/6

  vec2 i = floor(p + (p.x + p.y) * K1);
  vec2 a = p - i + (i.x + i.y) * K2;
  vec2 o = (a.x > a.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec2 b = a - o + K2;
  vec2 c = a - 1.0 + 2.0 * K2;

  vec3 h = max(0.5 - vec3(dot(a, a), dot(b, b), dot(c, c)), 0.0);
  vec3 n = h * h * h * h * vec3(dot(a, hash(i + 0.0)), dot(b, hash(i + o)), dot(c, hash(i + 1.0)));

  return dot(n, vec3(70.0));
}

float fbm(vec2 p) {
  float value = 0.0;
  float amplitude = 0.5;
  float frequency = 1.0;

  for (int i = 0; i < 3; i++) {
    value += amplitude * noise(p * frequency);
    frequency *= 2.0;
    amplitude *= 0.5;
  }

  return value * 0.5 + 0.5;
}

vec2 computeFluidFlow(vec2 uv, float time, float speed, float density, float frequency) {
  vec2 q = vec2(
    fbm(uv * density + vec2(0.0, 0.2 * time * speed)),
    fbm(uv * density + vec2(1.2, -0.3 * time * speed))
  );

  float noise1 = fbm(uv * density + q * frequency);

  vec2 flowVector = vec2(q.x * 0.3, q.y * 0.7) * 2.0;

  flowVector.x *= 0.5;
  flowVector.y *= 1.5;

  return flowVector;
}

void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  float time = uTime;
  float speed = 0.15;
  float density = 1.5;
  float frequency = 2.5;

  vec2 pixelCoord = uv * resolution;
  float totalSize = pixelSize + pixelGap;

  vec2 blockId = floor(pixelCoord / totalSize);

  vec2 blockCenterUV = (blockId * totalSize + vec2(pixelSize / 2.0)) / resolution;

  vec2 flow = computeFluidFlow(blockCenterUV, time, speed, density, frequency) * 35.0;

  vec2 blockPos = blockId * totalSize;

  vec2 posInBlock = pixelCoord - blockPos;

  vec2 offsetBlockPos = blockPos - flow;

  if (posInBlock.x > pixelSize || posInBlock.y > pixelSize) {
    outputColor = vec4(bgColor, 1.0);
    return;
  }

  vec2 offsetBlockCenter = offsetBlockPos + vec2(pixelSize / 2.0);

  vec2 blockUv = offsetBlockCenter / resolution;
  vec4 color = texture2D(inputTexture, blockUv);

  float brightness = (color.r + color.g + color.b) / 3.0;

  float rand = random(blockId);

  float dynamicThreshold = threshold - 0.08 * rand;

  float dist = distance(blockCenterUV, uMouse);

  float mouseFactor = 1.0 - smoothstep(0.0, uMouseRadius, dist);
  mouseFactor = mouseFactor * uMouseStrength;

  if (brightness > dynamicThreshold) {
    if (rand < greenRatio) {
      vec3 exactGreen = vec3(50.0 / 255.0, 240.0 / 255.0, 140.0 / 255.0);

      if (mouseFactor > 0.0) {
        exactGreen = mix(exactGreen, uColor2, mouseFactor);
      }

      outputColor = vec4(exactGreen, 1.0);
    } else {
      if (mouseFactor > 0.0) {
        vec3 mixedColor = mix(vec3(1.0, 1.0, 1.0), uColor1, mouseFactor);
        outputColor = vec4(mixedColor, 1.0);
      } else {
        outputColor = vec4(1.0, 1.0, 1.0, 1.0);
      }
    }
  } else {
    outputColor = vec4(bgColor, 1.0);
  }
}
`
