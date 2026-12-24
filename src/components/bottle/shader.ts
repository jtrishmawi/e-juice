/** The most layers the shader can draw. */
export const MAX_LAYERS = 24;

/** One triangle over the whole drawing. */
export const VERTEX_SHADER = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2. - 1., 0, 1);
}`;

/**
 * The bottle, seen from slightly above. Each pixel follows its line of sight
 * through the liquid, then adds the glass, the falling liquid and the cap.
 * Units are the ones of `geometry.ts`.
 */
export const FRAGMENT_SHADER = `#version 300 es
precision highp float;
precision highp int;

uniform vec2 resolution;
uniform float time, level, slope, waves, bubbles, cap, impact, dark;
// The falling liquid: shown or not, seconds since it left, when it stops.
uniform float streamOn, streamElapsed, streamDuration;
uniform vec3 streamColor;
uniform int layerCount;
uniform float layerTops[${MAX_LAYERS}];
uniform vec3 layerColors[${MAX_LAYERS}];
out vec4 outColor;

const float BODY = 3., RADIUS = .66, TILT = .1;
const float NOZZLE = 4.5, SPEED = 2.5, GRAVITY = 30.;

float hash1(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float hash2(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(
    mix(hash2(i), hash2(i + vec2(1, 0)), f.x),
    mix(hash2(i + vec2(0, 1)), hash2(i + 1.), f.x),
    f.y
  );
}

// Radius of the bottle at a height: rounded bottom, shoulders, neck and lip.
float profile(float y) {
  float r = mix(RADIUS, .25, smoothstep(BODY + .02, BODY + .42, y));
  float b = clamp(y / .12, 0., 1.);
  r -= .1 * (1. - sqrt(1. - (1. - b) * (1. - b)));
  r += .035 * (1. - smoothstep(.0, .02, abs(y - 3.5) - .025));
  return r;
}

float wave(vec2 q) {
  return waves * (
    .5 * sin(q.x * 5.5 + time * 8.) +
    .3 * sin(q.y * 7. - time * 6.3 + q.x * 2.) +
    .25 * sin(q.x * 11. - time * 11. + q.y * 4.)
  );
}

// 1 below a, 0 above b.
float below(float a, float b, float x) { return 1. - smoothstep(a, b, x); }

// What is at height y left the nozzle tau seconds ago.
vec4 stream(float x, float y, float px) {
  float s = max(NOZZLE - y, 0.);
  float v = sqrt(SPEED * SPEED + 2. * GRAVITY * s);
  float tau = (v - SPEED) / GRAVITY;
  float left = streamElapsed - tau;
  // Its features travel down with the liquid.
  float far = s / 4.5, mat = time - tau;
  x -= (.03 * sin(mat * 4.3) + .016 * sin(mat * 9.7 + 1.)) * far * far;
  float w = .088 * sqrt(SPEED / v) *
    (1. + far * far * (.17 * sin(mat * 31.) + .10 * sin(mat * 53. + 2.)));
  float head = left * v, tail = (streamDuration - left) * v;
  w *= .3 + .7 * smoothstep(-.1, 1.5, tail);
  w *= smoothstep(.02, .1, head);
  // A round drop first, with a drawn-out neck.
  float hr = .074, hd = (head - hr) / (head > hr ? 1.7 : 1.);
  float ball = sqrt(max(hr * hr - hd * hd, 0.));
  w = pow(pow(w, 3.) + pow(ball, 3.), 1. / 3.) * step(0., head);
  w *= sqrt(clamp(tail / .08, 0., 1.));
  float n = x / max(w, 1e-4);
  float a = below(w - px * .7, w + px * .7, abs(x)) * step(.002, w);
  // It ends with three drops.
  for (int k = 0; k < 3; k++) {
    float f = float(k), ra = .034 - .007 * f;
    float d = (left - streamDuration - .022 - .026 * f * (1. + .3 * f)) * v;
    float b = below(ra - px * .7, ra + px * .7, length(vec2(x, d * .8)));
    if (b > a) { a = b; n = x / ra; }
  }
  n = clamp(n, -1., 1.);
  float nz = sqrt(1. - n * n);
  vec3 c = streamColor * (.4 + .75 * nz) * mix(.5, 1., smoothstep(0., .55, nz));
  c += (streamColor * .9 + .1) * below(0., .45, abs(n - .3)) * .75;
  c += .85 * below(.02, .2, abs(n + .46));
  return vec4(c, a * streamOn);
}

// Color of the liquid at a height, blended around the limit of two layers.
vec3 liquid(float y, vec2 xz) {
  float w = .014 + waves * .35;
  // Seen from above, the limits at the back look higher than at the front:
  // .03 puts what is seen back on the marks.
  float shift = .03 +
    (noise(xz * 4. + time * .7) - .5) * (.012 + waves * .9);
  vec3 c = layerColors[0];
  for (int i = 0; i < layerCount - 1; i++) {
    c = mix(c, layerColors[i + 1], smoothstep(-w, w, y + shift - layerTops[i]));
  }
  return c;
}

void main() {
  vec2 uv = gl_FragCoord.xy / resolution;
  float x = uv.x * 2. - 1., y = uv.y * 4.8 - .42;
  float px = 2. / resolution.x;
  vec3 col = vec3(0);
  // Part of the background still seen.
  float T = 1.;
  float shadow = exp(-pow(length(vec2(x * 1.25, (y + .02) * 5.)), 4.) * 3.);
  float r = profile(y);
  float inside = y > 0. && y < 3.66 ? below(-px, px, abs(x) - r) : 0.;

  if (inside > 0.) {
    float nx = clamp(x / r, -1., 1.), nz = sqrt(max(0., 1. - nx * nx));
    float ri = r - .05;
    float fresnel = pow(1. - nz, 2.6);

    if (abs(x) < ri) {
      float zi = sqrt(ri * ri - x * x);
      const int STEPS = 44;
      float dz = 2. * zi / float(STEPS);
      bool wasOut = true;
      float front = 0.;
      for (int i = 0; i < STEPS; i++) {
        float z = zi - dz * (float(i) + .5 + .25 * (hash2(gl_FragCoord.xy) - .5));
        float yy = y + (z - ri) * TILT;
        float ro = length(vec2(x, z)), edge = ri - ro;
        // Slope (an empty bottle has none), waves, hollow and rings of the
        // impact, and the raised edge.
        float d = slope * x * smoothstep(0., .1, level) + wave(vec2(x, z)) +
          impact * (.075 * exp(-ro * ro * 150.) - .045 * exp(-ro * ro * 28.) +
            .013 * sin(ro * 34. - time * 24.) * exp(-ro * 3.2)) +
          .045 * (exp(-edge * 22.) - 1.) * step(.02, level);
        float surface = level + d;
        if (i == 0) front = surface;
        if (layerCount > 0 && yy < surface && yy > .05) {
          // Stretched from the bottom to the surface, so that the layers stay
          // in order however it moves.
          float q = yy * level / max(surface, .05);
          vec3 c = liquid(q, vec2(x, z));
          if (impact > .01) {
            float depth = max(level - yy, 0.);
            float wd = .07 + .30 * depth +
              .05 * (noise(vec2(x * 9., yy * 7. + time * 5.)) - .5);
            c = mix(c, streamColor * 1.25 + .04,
              impact * .75 * exp(-ro * ro / (wd * wd)) * exp(-depth * 1.7));
          }
          if (wasOut && i > 0) {
            float g = wave(vec2(x + .03, z)) - wave(vec2(x - .03, z));
            float sp = pow(clamp(1. - abs(x * .9 + .18 + g * 4. + slope * .6), 0., 1.), 7.);
            col += T * (c * .55 + vec3(.16) + sp * .75);
            T *= .52;
          }
          wasOut = false;
          float lit = .62 + .55 * smoothstep(-.7, .6, -x / r) +
            .35 * pow(abs(nx), 3.);
          lit += .4 * below(-max(zi, .11), -.1, z) * pow(nz, 2.);
          lit *= .82 + .36 * smoothstep(0., level + .01, yy);
          float cloud = noise(vec2(x * 5. + time * .8, yy * 2.6 - time * .5) + z * 2.);
          lit += (cloud - .5) * (.12 + waves * 2.);
          float a = 1. - exp(-dz * 2.6);
          col += T * a * c * lit * 1.25;
          T *= 1. - a;
        }
      }
      // Bright line of the surface against the front glass.
      col += exp(-abs(y - front) * 110.) * .6 * step(.03, level);

      if (y < front - .03 && y > .06) {
        for (int k = 0; k < 3; k++) {
          float sc = 5. + float(k) * 3.5;
          float cx = floor(x * sc), s = hash1(cx + float(k) * 17.);
          float sp = .5 + .5 * s;
          vec2 g = vec2(
            fract(x * sc),
            y * sc * .5 - time * sp * (1.3 + float(k) * .4) + s * 9.
          );
          float e = hash2(vec2(cx, floor(g.y) + float(k) * 31.));
          float chance = bubbles * .62 +
            impact * .55 * exp(-x * x * 22.) * below(0., 1.1, front - y);
          if (e < chance) {
            vec2 center = vec2(.5 + .22 * sin(time * 3. + e * 40.), .5);
            vec2 dd = vec2(g.x - center.x, (fract(g.y) - center.y) * 2.);
            float rad = .09 + .17 * hash1(e * 91.), dl = length(dd);
            float aa = sc * px * 1.2;
            float disk = below(rad - aa, rad + aa, dl);
            float ring = disk * smoothstep(rad * .45, rad, dl);
            float glint = below(0., rad * .4, length(dd - vec2(-.35, .35) * rad));
            col = mix(col, col * 1.35 + .08, disk * .6);
            col += (ring * .3 + glint * disk * .9) * nz;
          }
        }
      }

      // The falling liquid, down to the surface in the middle of the bottle.
      float middle = level + ri * TILT - .02;
      if (streamOn > 0. && y > middle - .05) {
        vec4 f = stream(x, y, px);
        f.a *= smoothstep(middle - .05, middle + .01, y);
        col = mix(col, f.rgb, f.a * .95);
        T *= 1. - f.a * .95;
      }
      // Droplets thrown by the impact.
      if (impact > .05) {
        for (int k = 0; k < 6; k++) {
          float f = float(k), c0 = time * 2.3 + f * .37;
          float id = floor(c0) + f * 13., u = fract(c0) * .44;
          float side = hash1(id) * 2. - 1.;
          vec2 p = vec2(
            side * (.25 + 1.5 * u),
            middle + (.9 + 1.1 * hash1(id + 3.)) * u - 4.6 * u * u
          );
          float ra = .010 + .012 * hash1(id + 7.);
          float a = below(ra - px * .7, ra + px * .7, length(vec2(x, y) - p)) *
            step(middle, p.y) * step(hash1(id + 5.), impact * .7);
          float glint = below(0., ra, length(vec2(x, y) - p + vec2(.3, -.3) * ra));
          col = mix(col, streamColor * 1.1 + .35 * glint, a * .9);
          T *= 1. - a * .9;
        }
      }
    }

    // Glass: tint, walls, thick bottom, then reflections.
    vec3 tint = mix(vec3(.38, .42, .44), vec3(.72, .8, .86), dark);
    float ga = .05 + .55 * fresnel;
    col = mix(col, tint * (dark > .5 ? .55 : .5), ga * mix(.55, .8, 1. - dark));
    T *= 1. - ga * .75;
    float wall = below(0., .012, abs(abs(x) - ri)) * .3;
    col += wall * tint;
    T *= 1. - wall * .5;
    float base = below(0., .09, abs(y - .05)) * (.25 + .5 * pow(nz, 2.));
    col += base * .22 * tint;
    T *= 1. - base * .25;
    float along = smoothstep(.16, .5, y) * below(BODY - .25, BODY + .12, y);
    float window = smoothstep(-.80, -.74, nx) * below(-.56, -.50, nx) * along;
    float pane = 1. - .8 * below(.008, .02, abs(y - 1.95));
    col += window * .42 * pane;
    T *= 1. - window * .3;
    float thin = below(0., .05, abs(nx - .84)) * along;
    col += thin * .5;
    T *= 1. - thin * .35;
    col += below(0., .25, abs(nx - .62)) * along * .05;
    float shoulder = smoothstep(BODY, BODY + .2, y) *
      below(BODY + .25, BODY + .42, y);
    col += shoulder * (.5 * below(0., .2, abs(nx + .45)) +
      .25 * below(0., .1, abs(nx - .6)));
    float lip = below(0., .03, abs(y - 3.64)) * .3;
    col += lip;
    T *= 1. - lip;
    col *= inside;
    T = mix(1., T, inside);
  }

  // Above the neck, the falling liquid is outside the bottle.
  if (streamOn > 0. && y >= 3.6) {
    vec4 f = stream(x, y, px);
    f.a *= smoothstep(3.6, 3.66, y);
    col = mix(col, f.rgb, f.a * .95);
    T *= 1. - f.a * .95;
  }

  // Cap, which goes up and fades away.
  float cy = y - cap * .62;
  float round_ = smoothstep(3.98, 4.06, cy);
  float cr = .31 - .05 * smoothstep(3.55, 4.02, cy) - .12 * round_ * round_;
  float cm = below(-px, px, abs(x) - cr) * smoothstep(3.46, 3.47, cy) *
    below(4.05, 4.06, cy) * below(.35, 1., cap);
  if (cm > 0.) {
    float nx = x / cr, nz = sqrt(max(0., 1. - nx * nx));
    float rib = .5 + .5 * sin(asin(clamp(nx, -1., 1.)) * 34.);
    vec3 c = vec3(.045, .045, .05) * (.6 + .8 * nz) +
      rib * .035 * nz * below(3.9, 3.95, cy);
    c += .42 * below(0., .16, abs(nx + .52)) * (.55 + .45 * rib) +
      .14 * below(0., .08, abs(nx - .76));
    c += .12 * below(0., .02, abs(cy - 3.95));
    col = mix(col, c, cm);
    T *= 1. - cm;
  }

  T -= shadow * mix(.28, .5, dark) * T;
  col = pow(clamp(col, 0., 1.), vec3(1. / 2.2));
  float A = 1. - T;
  // Premultiplied: a reflection may exceed the coverage, which adds light.
  outColor = vec4(col * A + col * (1. - A) * .55 * inside, clamp(A, 0., 1.));
}`;
