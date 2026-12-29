const bannerDistort = {
  running: false,
  frame: 0,
  video: null,
  canvas: null,
  gl: null,
  program: null,
  flowProgram: null,
  videoTexture: null,
  flow: null,
  flowFloat: false,
  flowFilter: 0,
  quad: null,
  rect: null,
  videoReady: false,
  uniforms: null,
  mouse: { x: -1, y: -1, lastX: 0, lastY: 0, vx: 0, vy: 0, moved: false, lastTime: 0 },
};

const BANNER_REVEAL_TIME = 0.2;

function bannerVideoHasPicture(video) {
  return Boolean(video)
    && video.readyState >= 2
    && !video.paused
    && video.currentTime >= BANNER_REVEAL_TIME;
}

function setBannerVideoReady(video) {
  if (!video) return;
  const reveal = () => {
    if (!bannerVideoHasPicture(video)) return false;
    document.body.classList.add("is-banner-ready");
    return true;
  };
  if (reveal() || video.dataset.bannerWatch === "1") return;
  video.dataset.bannerWatch = "1";
  const watch = () => {
    if (reveal()) return;
    if (typeof video.requestVideoFrameCallback === "function") video.requestVideoFrameCallback(watch);
    else window.requestAnimationFrame(watch);
  };
  video.addEventListener("playing", watch);
  video.addEventListener("timeupdate", reveal);
  watch();
}

function resetBannerVideoReady() {
  document.body.classList.remove("is-banner-ready");
}

function bannerDistortAllowed() {
  return !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    && window.matchMedia("(hover: hover) and (pointer: fine) and (min-width: 981px)").matches;
}

function compileBannerShader(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function createBannerProgram(gl, vertex, fragment) {
  const vs = compileBannerShader(gl, gl.VERTEX_SHADER, vertex);
  const fs = compileBannerShader(gl, gl.FRAGMENT_SHADER, fragment);
  if (!vs || !fs) return null;
  const program = gl.createProgram();
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  return program;
}

function createBannerTexture(gl) {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return texture;
}

function flowTextureType(gl) {
  const half = gl.getExtension("OES_texture_half_float");
  const halfBuffer = gl.getExtension("EXT_color_buffer_half_float");
  if (half && halfBuffer) return half.HALF_FLOAT_OES;
  const floatTex = gl.getExtension("OES_texture_float");
  const floatBuffer = gl.getExtension("WEBGL_color_buffer_float");
  if (floatTex && floatBuffer) return gl.FLOAT;
  return 0;
}

function flowFilterMode(gl) {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  if (bannerDistort.flowFloat) {
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 2, 2, 0, gl.RGBA, bannerDistort.flowType, null);
  } else {
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 2, 2, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([
      200, 0, 0, 255, 200, 0, 0, 255, 200, 0, 0, 255, 200, 0, 0, 255,
    ]));
  }
  const framebuffer = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  if (bannerDistort.flowFloat) {
    gl.clearColor(0.8, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
  }
  const vertex = "attribute vec2 aPos; varying vec2 vUv; void main(){ vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }";
  const fragment = "precision highp float; uniform sampler2D tProbe; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(tProbe, vUv).r, 0.0, 0.0, 1.0); }";
  const program = createBannerProgram(gl, vertex, fragment);
  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.viewport(0, 0, 1, 1);
  gl.useProgram(program);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.uniform1i(gl.getUniformLocation(program, "tProbe"), 0);
  const pos = gl.getAttribLocation(program, "aPos");
  gl.enableVertexAttribArray(pos);
  gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);
  gl.drawArrays(gl.TRIANGLES, 0, 6);
  const pixel = new Uint8Array(4);
  gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
  gl.deleteProgram(program);
  gl.deleteBuffer(quad);
  gl.deleteFramebuffer(framebuffer);
  gl.deleteTexture(texture);
  return pixel[0] > 40 ? gl.LINEAR : gl.NEAREST;
}

function createFlowTarget(gl, width, height) {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  const filter = bannerDistort.flowFilter || gl.LINEAR;
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  if (bannerDistort.flowFloat) {
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, bannerDistort.flowType, null);
  } else {
    const neutral = new Uint8Array(width * height * 4);
    for (let i = 0; i < neutral.length; i += 4) {
      neutral[i] = 128;
      neutral[i + 1] = 128;
      neutral[i + 2] = 128;
      neutral[i + 3] = 255;
    }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, neutral);
  }
  const framebuffer = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  const complete = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
  if (complete && bannerDistort.flowFloat) {
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  if (!complete && bannerDistort.flowFloat) {
    bannerDistort.flowFloat = false;
    return createFlowTarget(gl, width, height);
  }
  return { texture, framebuffer, width, height };
}

function coverScale(viewW, viewH, mediaW, mediaH) {
  if (!mediaW || !mediaH) return [1, 1];
  const viewAspect = viewW / viewH;
  const mediaAspect = mediaW / mediaH;
  if (viewAspect > mediaAspect) return [1, mediaAspect / viewAspect];
  return [viewAspect / mediaAspect, 1];
}

function cacheBannerRect() {
  const canvas = bannerDistort.canvas;
  bannerDistort.rect = canvas ? canvas.getBoundingClientRect() : null;
}

function resizeBannerDistort() {
  const canvas = bannerDistort.canvas;
  const gl = bannerDistort.gl;
  if (!canvas || !gl) return;
  cacheBannerRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const width = Math.max(1, Math.round((bannerDistort.rect.width || canvas.clientWidth) * dpr));
  const height = Math.max(1, Math.round((bannerDistort.rect.height || canvas.clientHeight) * dpr));
  if (canvas.width === width && canvas.height === height && bannerDistort.flow) return;
  canvas.width = width;
  canvas.height = height;
  const flowW = Math.max(2, Math.round(width * 0.5));
  const flowH = Math.max(2, Math.round(height * 0.5));
  bannerDistort.flow = {
    read: createFlowTarget(gl, flowW, flowH),
    write: createFlowTarget(gl, flowW, flowH),
  };
}

function updateBannerMouse(event) {
  const point = event.changedTouches && event.changedTouches[0] ? event.changedTouches[0] : event;
  const canvas = bannerDistort.canvas;
  if (!canvas) return;
  const rect = bannerDistort.rect || canvas.getBoundingClientRect();
  const x = point.clientX - rect.left;
  const y = point.clientY - rect.top;
  const now = performance.now();
  if (!bannerDistort.mouse.lastTime) {
    bannerDistort.mouse.lastX = x;
    bannerDistort.mouse.lastY = y;
    bannerDistort.mouse.lastTime = now;
  }
  const dt = Math.max(10.4, now - bannerDistort.mouse.lastTime);
  bannerDistort.mouse.vx = (x - bannerDistort.mouse.lastX) / dt;
  bannerDistort.mouse.vy = (y - bannerDistort.mouse.lastY) / dt;
  bannerDistort.mouse.lastX = x;
  bannerDistort.mouse.lastY = y;
  bannerDistort.mouse.lastTime = now;
  bannerDistort.mouse.x = rect.width ? x / rect.width : -1;
  bannerDistort.mouse.y = rect.height ? 1 - y / rect.height : -1;
  bannerDistort.mouse.moved = true;
}

function drawBannerDistort() {
  if (!bannerDistort.running) return;
  if (document.hidden) {
    bannerDistort.frame = 0;
    return;
  }
  const gl = bannerDistort.gl;
  const video = bannerDistort.video;
  if (!gl || !video || !bannerVideoHasPicture(video) || !bannerDistort.flow) {
    bannerDistort.frame = requestAnimationFrame(drawBannerDistort);
    return;
  }

  const mouse = bannerDistort.mouse;
  if (!mouse.moved) {
    mouse.x = -1;
    mouse.y = -1;
    mouse.vx = 0;
    mouse.vy = 0;
  }
  mouse.moved = false;

  const flow = bannerDistort.flow;
  gl.bindFramebuffer(gl.FRAMEBUFFER, flow.write.framebuffer);
  gl.viewport(0, 0, flow.write.width, flow.write.height);
  gl.useProgram(bannerDistort.flowProgram);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, flow.read.texture);
  const flowUniforms = bannerDistort.uniforms.flow;
  gl.uniform1i(flowUniforms.tPrev, 0);
  gl.uniform2f(flowUniforms.uMouse, mouse.x, mouse.y);
  gl.uniform2f(flowUniforms.uVelocity, mouse.vx, -mouse.vy);
  gl.uniform1f(flowUniforms.uAspect, flow.write.width / flow.write.height);
  gl.uniform1f(flowUniforms.uFalloff, 0.12);
  gl.uniform1f(flowUniforms.uAlpha, 0.2);
  gl.uniform1f(flowUniforms.uDissipation, bannerDistort.flowFloat ? 0.95 : 0.78);
  gl.bindBuffer(gl.ARRAY_BUFFER, bannerDistort.quad);
  const flowPos = gl.getAttribLocation(bannerDistort.flowProgram, "aPos");
  gl.enableVertexAttribArray(flowPos);
  gl.vertexAttribPointer(flowPos, 2, gl.FLOAT, false, 0, 0);
  gl.drawArrays(gl.TRIANGLES, 0, 6);
  bannerDistort.flow = { read: flow.write, write: flow.read };

  gl.bindTexture(gl.TEXTURE_2D, bannerDistort.videoTexture);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  if (bannerDistort.videoReady) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, video);
  else {
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video);
    bannerDistort.videoReady = true;
  }

  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.viewport(0, 0, bannerDistort.canvas.width, bannerDistort.canvas.height);
  gl.useProgram(bannerDistort.program);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, bannerDistort.videoTexture);
  gl.uniform1i(bannerDistort.uniforms.display.tVideo, 0);
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, bannerDistort.flow.read.texture);
  gl.uniform1i(bannerDistort.uniforms.display.tFlow, 1);
  const cover = coverScale(bannerDistort.canvas.width, bannerDistort.canvas.height, video.videoWidth, video.videoHeight);
  gl.uniform2f(bannerDistort.uniforms.display.uCover, cover[0], cover[1]);
  const pos = gl.getAttribLocation(bannerDistort.program, "aPos");
  gl.enableVertexAttribArray(pos);
  gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);
  gl.drawArrays(gl.TRIANGLES, 0, 6);

  if (!document.body.classList.contains("is-banner-distort")) {
    document.body.classList.add("is-banner-distort");
  }
  bannerDistort.frame = requestAnimationFrame(drawBannerDistort);
}

function startBannerDistort(video) {
  const canvas = document.getElementById("banner-distort");
  if (!video || !canvas || !bannerDistortAllowed()) {
    stopBannerDistort();
    return;
  }
  if (bannerDistort.running && bannerDistort.video === video) return;
  if (bannerDistort.pending === video) return;
  bannerDistort.pending = video;
  const boot = () => {
    if (bannerDistort.pending !== video) return;
    bannerDistort.pending = null;
    bootBannerDistort(video, canvas);
  };
  if (window.requestIdleCallback) window.requestIdleCallback(boot, { timeout: 500 });
  else window.requestAnimationFrame(boot);
}

function bootBannerDistort(video, canvas) {
  if (bannerDistort.running && bannerDistort.video === video) return;
  stopBannerDistort();
  const gl = canvas.getContext("webgl", { premultipliedAlpha: false, alpha: false, preserveDrawingBuffer: false });
  if (!gl) return;
  bannerDistort.flowType = flowTextureType(gl);
  bannerDistort.flowFloat = Boolean(bannerDistort.flowType);
  bannerDistort.flowFilter = flowFilterMode(gl);

  const vertex = "attribute vec2 aPos; varying vec2 vUv; void main(){ vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }";
  const fragment = bannerDistort.flowFloat
    ? "precision highp float; uniform sampler2D tVideo; uniform sampler2D tFlow; uniform vec2 uCover; varying vec2 vUv; void main(){ vec2 flow = texture2D(tFlow, vUv).rg; vec2 uv = (vUv - 0.5) * uCover + 0.5; uv -= flow * 0.105; gl_FragColor = texture2D(tVideo, uv); }"
    : "precision highp float; uniform sampler2D tVideo; uniform sampler2D tFlow; uniform vec2 uCover; varying vec2 vUv; void main(){ vec2 flow = texture2D(tFlow, vUv).rg * 8.0 - 4.0; vec2 uv = (vUv - 0.5) * uCover + 0.5; uv -= flow * 0.105; gl_FragColor = texture2D(tVideo, uv); }";
  const flowFragment = bannerDistort.flowFloat
    ? "precision highp float; uniform sampler2D tPrev; uniform vec2 uMouse; uniform vec2 uVelocity; uniform float uAspect; uniform float uFalloff; uniform float uAlpha; uniform float uDissipation; varying vec2 vUv; void main(){ vec2 flow = texture2D(tPrev, vUv).rg * uDissipation; if (abs(flow.x) < 0.0007) flow.x = 0.0; if (abs(flow.y) < 0.0007) flow.y = 0.0; vec2 cursor = vUv - uMouse; cursor.x *= uAspect; float falloff = smoothstep(uFalloff, 0.0, length(cursor)) * uAlpha; flow = mix(flow, uVelocity, falloff); gl_FragColor = vec4(flow, 0.0, 1.0); }"
    : "precision highp float; uniform sampler2D tPrev; uniform vec2 uMouse; uniform vec2 uVelocity; uniform float uAspect; uniform float uFalloff; uniform float uAlpha; uniform float uDissipation; varying vec2 vUv; void main(){ vec2 flow = (texture2D(tPrev, vUv).rg * 8.0 - 4.0) * uDissipation; if (abs(flow.x) < 0.02) flow.x = 0.0; if (abs(flow.y) < 0.02) flow.y = 0.0; vec2 cursor = vUv - uMouse; cursor.x *= uAspect; float falloff = smoothstep(uFalloff, 0.0, length(cursor)) * uAlpha; flow = mix(flow, uVelocity, falloff); flow = clamp(flow, -4.0, 4.0); gl_FragColor = vec4(flow / 8.0 + 0.5, 0.0, 1.0); }";

  bannerDistort.program = createBannerProgram(gl, vertex, fragment);
  bannerDistort.flowProgram = createBannerProgram(gl, vertex, flowFragment);
  if (!bannerDistort.program || !bannerDistort.flowProgram) return;

  bannerDistort.quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, bannerDistort.quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
  bannerDistort.videoTexture = createBannerTexture(gl);
  bannerDistort.gl = gl;
  bannerDistort.canvas = canvas;
  bannerDistort.video = video;
  bannerDistort.running = true;
  bannerDistort.videoReady = false;
  bannerDistort.uniforms = {
    flow: {
      tPrev: gl.getUniformLocation(bannerDistort.flowProgram, "tPrev"),
      uMouse: gl.getUniformLocation(bannerDistort.flowProgram, "uMouse"),
      uVelocity: gl.getUniformLocation(bannerDistort.flowProgram, "uVelocity"),
      uAspect: gl.getUniformLocation(bannerDistort.flowProgram, "uAspect"),
      uFalloff: gl.getUniformLocation(bannerDistort.flowProgram, "uFalloff"),
      uAlpha: gl.getUniformLocation(bannerDistort.flowProgram, "uAlpha"),
      uDissipation: gl.getUniformLocation(bannerDistort.flowProgram, "uDissipation"),
    },
    display: {
      tVideo: gl.getUniformLocation(bannerDistort.program, "tVideo"),
      tFlow: gl.getUniformLocation(bannerDistort.program, "tFlow"),
      uCover: gl.getUniformLocation(bannerDistort.program, "uCover"),
    },
  };
  bannerDistort.mouse = { x: -1, y: -1, lastX: 0, lastY: 0, vx: 0, vy: 0, moved: false, lastTime: 0 };
  window.addEventListener("mousemove", updateBannerMouse);
  window.addEventListener("touchstart", updateBannerMouse, { passive: true });
  window.addEventListener("touchmove", updateBannerMouse, { passive: true });
  window.addEventListener("resize", resizeBannerDistort);
  window.addEventListener("scroll", cacheBannerRect, { passive: true });
  resizeBannerDistort();
  drawBannerDistort();
}

function stopBannerDistort() {
  bannerDistort.running = false;
  if (bannerDistort.frame) cancelAnimationFrame(bannerDistort.frame);
  bannerDistort.frame = 0;
  window.removeEventListener("mousemove", updateBannerMouse);
  window.removeEventListener("touchstart", updateBannerMouse);
  window.removeEventListener("touchmove", updateBannerMouse);
  window.removeEventListener("resize", resizeBannerDistort);
  window.removeEventListener("scroll", cacheBannerRect);
  bannerDistort.pending = null;
  document.body.classList.remove("is-banner-distort");
}

document.addEventListener("visibilitychange", () => {
  if (!bannerDistort.running || document.hidden || bannerDistort.frame) return;
  drawBannerDistort();
});
window.addEventListener("resize", () => {
  if (bannerDistort.running && !bannerDistortAllowed()) stopBannerDistort();
});
