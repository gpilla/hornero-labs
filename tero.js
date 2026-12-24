// The WebGL renderer is only initialized on the first visit from the tero.
function createTeroRenderer(button, reduced) {
  const canvas = button.querySelector("canvas");
  const still = button.querySelector("img");
  // Budget for a high-density display without rendering a full texture on phones.
  const side = Math.min(1254, Math.ceil(button.parentElement.clientWidth * .52 * devicePixelRatio));
  canvas.width = canvas.height = side;
  const gl = canvas.getContext("webgl", { alpha: true, antialias: true });
  let clock = 0,

    attention = -10,
    target = 0,
    gaze = 0;

  // Positions in half-resolution artwork coordinates. Feet stay fixed below the hocks.
  const vertex = `
  attribute vec2 point;
  uniform float head, breath, tail, crest, lift;
  varying vec2 uv;
  vec2 rotate(vec2 p, vec2 pivot, float a){
    float c=cos(a),s=sin(a);
    return pivot+mat2(c,s,-s,c)*(p-pivot);
  }
  void main(){
    uv=point/627.;
    vec2 p=point;
    float neck=1.-smoothstep(111.,194.,p.y);
    float plume=smoothstep(250.,355.,p.x)*(1.-smoothstep(94.,135.,p.y));
    p.x-=max(0.,p.x-258.)*.47*(1.-smoothstep(95.,146.,p.y));
    p=rotate(p,vec2(256.,45.),crest*plume);
    p=rotate(p,vec2(202.,136.),head*neck);
    p.y-=lift*neck;
    float rump=smoothstep(356.,505.,point.x)*smoothstep(210.,310.,point.y);
    p=rotate(p,vec2(381.,334.),tail*rump);
    p.y-=breath*(1.-smoothstep(260.,414.,point.y));
    p.x-=breath*.65*(1.-smoothstep(155.,305.,point.x))*(1.-smoothstep(300.,393.,point.y));
    gl_Position=vec4(p/313.5*vec2(1.,-1.)+vec2(-1.,1.),0.,1.);
  }`;
  const fragment = `
  precision highp float;
  uniform sampler2D ink;
  uniform float blink, bill;
  varying vec2 uv;
  void main(){
    vec2 p=uv*627.;
    // Hinge the mandible along the black seam, leaving open sky between halves.
    if(p.x<144. && p.y>99. && p.y<145.){
      float seam=101.+.0039*(141.-p.x)*(141.-p.x);
      float gap=bill*max(0.,141.-p.x)*.19;
      if(p.y>seam){
        if(p.y<seam+gap) discard;
        p.y-=gap;
      }
    }
    vec4 color=texture2D(ink,p/627.);
    vec2 eye=(p-vec2(174.8,81.2))/vec2(13.,10.7);
    float r=length(eye);
    if(r<1. && blink>0.){
      float edge=1.08*(1.-blink);
      float crease=abs(eye.y-.14*(1.-eye.x*eye.x)*blink);
      vec4 lid=texture2D(ink,(p+vec2(13.,21.))/627.);
      lid.rgb*=.74+.2*eye.y;
      lid.rgb*=.18+.82*smoothstep(edge+.02,edge+.20,crease);
      color=mix(color,lid,smoothstep(edge-.09,edge,crease+.001)*(1.-smoothstep(.91,1.,r)));
    }
    gl_FragColor=color;
  }`;

  function prepare() {
    const program = gl.createProgram();
    for (const [type, src] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, src);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
        throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS))
      throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const points = [];
    for (let y = 0; y < 627; y += 6)
      for (let x = 0; x < 627; x += 6)
        points.push(x, y, x + 6, y, x, y + 6, x, y + 6, x + 6, y, x + 6, y + 6);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(points), gl.STATIC_DRAW);
    const attr = gl.getAttribLocation(program, "point");
    gl.enableVertexAttribArray(attr);
    gl.vertexAttribPointer(attr, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, still);
    for (const axis of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
      gl.texParameteri(gl.TEXTURE_2D, axis, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    const uniforms = {};
    for (const key of [
      "head",
      "breath",
      "tail",
      "crest",
      "lift",
      "blink",
      "bill",
    ])
      uniforms[key] = gl.getUniformLocation(program, key);
    return (values) => {
      for (const key in values) gl.uniform1f(uniforms[key], values[key]);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, points.length / 2);
    };
  }
  // Four excerpts of the same bird. Each digit follows 20 ms of the cleaned audio.
  const recordings = [
    { src: "canto-tero.mp3", envelope: "000068888787420000000005899987410000000000479997763000000000003788876300000000000" },
    { src: "canto-tero-2.mp3", envelope: "0000898521000000000000000699876200000000000" },
    { src: "canto-tero-3.mp3", envelope: "0099998510000000038988999752008994000798877874100000000" },
    { src: "canto-tero-4.mp3", envelope: "00019965500000000000" },
  ];
  let current = 0;
  const voice = new Audio(recordings[0].src);
  voice.addEventListener("ended", () => {
    current = (current + 1) % recordings.length;
    voice.src = recordings[current].src;
  });
  function opening() {
    if (voice.paused || voice.ended || voice.muted || !voice.volume || voice.readyState < 3) return 0;
    const { envelope } = recordings[current];
    const position = voice.currentTime * 50;
    const index = Math.floor(position);
    const from = Number(envelope[index] || 0);
    const to = Number(envelope[index + 1] || 0);
    return (from + (to - from) * (position - index)) / 9;
  }

  const ease = (x) =>
    0.5 - 0.5 * Math.cos(Math.PI * Math.max(0, Math.min(1, x)));
  function pose(time, dt = 0) {
    const t = time % 7;
    const pulse = (s, a, b, c, d) =>
      ease((s - a) / (b - a)) - ease((s - c) / (d - c));
    const down = pulse(t, 0.91, 1.19, 1.82, 2.03);
    const up = pulse(t, 4.76, 5.04, 5.6, 6.18);
    const idle = -7 * down - 4 * pulse(t, 1.82, 2.03, 2.52, 2.87) + 5 * up;
    gaze += (target - gaze) * (1 - Math.exp(-dt * 12));
    const follow = 1 - ease((time - attention - 1.3) / 0.5);
    const bill = opening();
    const lift = voice.paused || !Number.isFinite(voice.duration) ? 0 : pulse(voice.currentTime, 0, .08, voice.duration - .18, voice.duration);
    return {
      head:
        (((idle * (1 - follow) + gaze * follow) * (1 - lift) +
          lift * 6 +
          bill * 2) *
          Math.PI) /
        180,
      lift: lift * 7 + bill * 3,
      breath: 1.85 * Math.sin((time * 4 * Math.PI) / 7) + lift * 2,
      crest:
        0.036 * Math.sin((time * 6 * Math.PI) / 7) -
        0.075 * pulse(t, 1.1, 1.32, 1.4, 1.8) +
        0.045 * bill,
      tail:
        -0.098 * pulse(t, 1.19, 1.365, 1.39, 1.89) -
        0.06 * pulse(t, 4.06, 4.2, 4.26, 4.62),
      blink:
        pulse(t, 0.53, 0.59, 0.61, 0.69) + pulse(t, 4.55, 4.61, 4.63, 4.71),
      bill,
    };
  }

  let draw, previous, animation;
  function frame(now) {
    const dt = Math.min(0.08, (now - (previous ?? now)) / 1000);
    previous = now;
    clock += dt;
    draw(pose(clock, dt));
    animation = requestAnimationFrame(frame);
  }

  function stop() {
    voice.pause();
    cancelAnimationFrame(animation);
    window.removeEventListener("pointermove", track);
  }

  function track(event) {
    if (event.pointerType === "touch") return;
    const box = canvas.getBoundingClientRect();
    const dy = ((event.clientY - box.top) / box.width) * 627 - 81;
    const dx = 175 - ((event.clientX - box.left) / box.width) * 627;
    target = Math.max(
      -7,
      Math.min(
        5,
        -Math.atan2(dy, Math.max(40, Math.min(140, dx))) * (dy > 0 ? 5 : 9),
      ),
    );
    attention = clock;
  }

  function play() {
    stop();
    if (button.hidden || !draw) return;
    previous = undefined;
    if (reduced.matches) return draw(pose(0));
    window.addEventListener("pointermove", track);
    frame(performance.now());
  }

  // Keep the illustration visible when WebGL or local texture access is unavailable.
  if (gl) {
    try {
      draw = prepare();
      draw(pose(0));
      still.hidden = true;
      canvas.hidden = false;
    } catch (error) {
      console.warn("Tero en modo estático", error);
    }
  }
  button.onclick = async () => {
    if (!voice.paused) return;
    voice.currentTime = 0;
    try {
      await voice.play();
      document.querySelector("#tero-credit").hidden = false;
      button.removeAttribute("title");
    } catch (error) {
      if (error.name !== "AbortError") button.title = "No se pudo reproducir el canto. Reintentar";
    }
  };
  reduced.addEventListener("change", play);
  return { play, stop };
}
