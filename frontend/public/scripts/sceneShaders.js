Viajar.sceneShaders = {
  vertex: `#version 300 es
    in vec2 corner;
    uniform vec2 stageSize;
    uniform vec4 rect;
    uniform vec2 pivot;
    uniform vec2 scale;
    uniform vec2 offset;
    uniform float rotation;
    uniform float bend;
    out vec2 uv;
    void main() {
      uv = corner;
      vec2 point = rect.xy + corner * rect.zw;
      float rise = clamp((pivot.y - point.y) / rect.w, 0., 1.2);
      vec2 local = (point - pivot) * scale;
      float s = sin(rotation);
      float c = cos(rotation);
      local = vec2(local.x * c - local.y * s, local.x * s + local.y * c);
      local.x += bend * pow(rise, 1.7);
      local.y += abs(bend) * pow(rise, 2.) * .12;
      point = pivot + local + offset;
      vec2 clip = point / stageSize * 2. - 1.;
      gl_Position = vec4(clip.x, -clip.y, 0., 1.);
    }
  `,
  fragment: `#version 300 es
    precision highp float;
    in vec2 uv;
    uniform sampler2D colorMap;
    uniform sampler2D dataMap;
    uniform vec2 light;
    uniform vec2 texel;
    uniform float time;
    uniform float opacity;
    uniform float shadow;
    uniform float relief;
    uniform float hasData;
    out vec4 outColor;

    float luminance(vec4 color) {
      return dot(color.rgb, vec3(.299, .587, .114));
    }

    vec4 flowingWater(vec2 point, float reach, vec2 gradX, vec2 gradY) {
      float first = fract(time * .42);
      float second = fract(time * .42 + .5);
      vec4 firstSample = textureGrad(colorMap, point - vec2(0., first * reach), gradX, gradY);
      vec4 secondSample = textureGrad(colorMap, point - vec2(0., second * reach), gradX, gradY);
      return mix(firstSample, secondSample, abs(1. - 2. * first));
    }

    void main() {
      if (shadow > 0.) {
        float alpha = texture(colorMap, uv, 3.4).a;
        outColor = vec4(.16, .1, .03, 1.) * alpha * shadow * opacity;
        return;
      }

      vec2 point = uv;
      vec4 color;
      if (hasData > .5) {
        vec3 data = texture(dataMap, uv).rgb;
        vec2 drift = vec2(sin(time * .6 + uv.y * 26.), cos(time * .5 + uv.x * 20.)) * vec2(.0018, .0034) * data.b;
        point += drift;
        vec4 still = textureGrad(colorMap, point, dFdx(uv), dFdy(uv));
        vec4 moving = flowingWater(point, data.g * .06, dFdx(uv), dFdy(uv));
        color = mix(still, moving, smoothstep(.9, 1., moving.a) * smoothstep(0., .12, data.g));
      } else {
        color = texture(colorMap, point);
      }

      float right = luminance(texture(colorMap, point + vec2(texel.x, 0.)));
      float left = luminance(texture(colorMap, point - vec2(texel.x, 0.)));
      float below = luminance(texture(colorMap, point + vec2(0., texel.y)));
      float above = luminance(texture(colorMap, point - vec2(0., texel.y)));
      float shade = dot(vec2(right - left, below - above), light) * relief;
      color.rgb *= 1. + clamp(shade, -.16, .16);
      outColor = color * opacity;
    }
  `
};
