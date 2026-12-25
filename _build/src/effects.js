(function () {
  'use strict';
  window.__fxErrors = [];
var e = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches, t = window.matchMedia && window.matchMedia("(pointer: fine)").matches;

// Module 1 (isolated IIFE)
(function () {
    try {
        var n = document.getElementById("glCanvas"), o = {
            alpha: !1,
            antialias: !1,
            depth: !1,
            stencil: !1,
            preserveDrawingBuffer: !1,
            powerPreference: "high-performance"
        }, r = n && (n.getContext("webgl", o) || n.getContext("experimental-webgl", o));
        if (r) {
            function i(e, t) {
                var n = r.createShader(e);
                if (r.shaderSource(n, t), r.compileShader(n), !r.getShaderParameter(n, r.COMPILE_STATUS)) throw Error(r.getShaderInfoLog(n));
                return n;
            }
            var a = r.createProgram();
            if (r.attachShader(a, i(r.VERTEX_SHADER, "attribute vec2 p; void main(){ gl_Position = vec4(p,0.0,1.0); }")), r.attachShader(a, i(r.FRAGMENT_SHADER, `precision highp float;
uniform vec2 u_res; uniform float u_time; uniform vec2 u_mouse; uniform float u_scroll;
uniform vec3 u_bg; uniform vec3 u_c1; uniform vec3 u_c2; uniform float u_k; uniform float u_gallery;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453123); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float v=0.0; float a=0.5;
  for(int i=0;i<5;i++){ v+=a*noise(p); p=p*2.03+vec2(1.7,9.2); a*=0.5; } return v; }
void main(){
  vec2 uv = gl_FragCoord.xy / u_res.xy;
  vec2 p = uv - 0.5; p.x *= u_res.x / u_res.y;
  vec2 m = u_mouse - 0.5; m.x *= u_res.x / u_res.y;
  float md = length(p - m);
  // Apple fluid motion: spatial continuity — gallery glow flows in from the right following card direction
  float gSmooth = smoothstep(0.0, 1.0, u_gallery);
  float xReach = mix(1.55, -0.65, gSmooth);
  float spreadMask = smoothstep(xReach - 0.32, xReach + 0.32, uv.x);
  float galleryFlow = gSmooth * spreadMask;
  if (u_bg.b > 0.5) {
    // 亮色海洋：左浅滩托字、右侧与下方大片深海蓝，缓慢涌浪宁静流动
    float t = u_time * 0.05;
    float py = u_scroll * 0.00008;
    vec2 drift = p;
    drift.x += t * 0.30;
    drift.y += sin(drift.x * 1.2 + t) * 0.12 + py;
    vec2 q = vec2(fbm(drift * 0.75 + vec2(t * 0.25, -t * 0.2)), fbm(drift * 0.75 + vec2(5.2, 1.3 - t * 0.2)));
    float f = fbm(drift * 1.0 + q * 1.2);
    float sea1 = smoothstep(0.22, 0.62, f);
    float deep = smoothstep(0.45, 0.78, f);
    float swell = smoothstep(0.54, 0.68, f) * (1.0 - smoothstep(0.68, 0.82, f));
    vec3 shallow = vec3(0.84, 0.93, 1.0);
    vec3 midSea  = vec3(0.34, 0.65, 0.98);
    vec3 deepSea = vec3(0.15, 0.46, 0.92);
    // 右侧与下半屏渐深（海平面向远方铺开）
    float horizon = mix(0.45, 1.0, smoothstep(0.25, 0.95, uv.x)) * mix(0.85, 1.15, 1.0 - uv.y);
    vec3 sea = mix(shallow, midSea, clamp(sea1 * 0.95, 0.0, 1.0));
    sea = mix(sea, deepSea, deep * 0.68 * horizon);
    sea = mix(sea, vec3(0.90, 0.96, 1.0), swell * 0.18);
    float ripple = exp(-md * 2.6);
    sea = mix(sea, deepSea, ripple * 0.08);
    // 左侧文字区只收深蓝分量，保留浅蓝海水感同时确保灰字高对比
    float textDeepCalm = mix(0.25, 1.0, smoothstep(0.36, 0.82, uv.x));
    sea = mix(mix(shallow, midSea, sea1 * 0.14), sea, textDeepCalm);
    float scrollCalm = mix(1.0, 0.92, clamp(u_scroll / 900.0, 0.0, 1.0));
    vec3 col = mix(u_bg, sea, scrollCalm);
    // 展廊毛玻璃背后透出的冰蓝流带
    float lBandY1 = uv.y + 0.06 * sin(uv.x * 3.0 + t * 2.0) - (0.40 + 0.03 * sin(t));
    float lBandY2 = uv.y + 0.05 * sin(uv.x * 2.4 - t * 1.6) - 0.14;
    float lb1 = exp(-(lBandY1 / 0.11) * (lBandY1 / 0.11));
    float lb2 = exp(-(lBandY2 / 0.075) * (lBandY2 / 0.075));
    col = mix(col, vec3(0.22, 0.55, 1.0), clamp(lb1 * 0.45 + lb2 * 0.22, 0.0, 0.85) * galleryFlow);
    gl_FragColor = vec4(col, 1.0);
    return;
  }
    float scrollDim = mix(1.0, 0.28, clamp(u_scroll / 720.0, 0.0, 1.0));
  float leftDim = mix(0.38, 1.0, smoothstep(0.05, 0.62, uv.x));
  float t = u_time;
  
  float ang = -0.38;
  mat2 R = mat2(cos(ang), -sin(ang), sin(ang), cos(ang));
  vec2 rp = R * p;
  vec2 rm = R * m;
  float coreSum = 0.0;
  float glowSum = 0.0;
  float haloSum = 0.0;
  for (int i = 0; i < 5; i++) {
    float fi = float(i);
    float seed = fi * 7.31;
    float yc = (fi - 2.0) * 0.27 + sin(seed) * 0.06;
    float x = rp.x;
    float curve = yc
      + sin(x * 1.7 + t * 0.55 + seed) * 0.16
      + sin(x * 3.3 - t * 0.38 + seed * 1.7) * 0.05
      + (noise(vec2(x * 3.0 - t * 0.5, seed)) - 0.5) * 0.07;
    float dx = (x - rm.x) * 2.4;
    float gauss = exp(-dx * dx);
    float bend = clamp(rm.y - curve, -0.14, 0.14);
    curve += bend * gauss * 0.55;
    float d = abs(rp.y - curve);
    float segCenter = sin(seed * 2.1) * 0.7 + sin(t * 0.21 + seed) * 0.55;
    float segLen = 0.55 + 0.35 * fract(seed * 0.37);
    float u = (x - segCenter) / segLen;
    float u2 = u * u;
    float env = exp(-u2 * u2);
    coreSum += exp(-d * 520.0) * env;
    glowSum += exp(-d * 110.0) * env * 0.22;
    haloSum += exp(-d * 22.0) * env * 0.018;
  }
  vec3 goldCore = vec3(1.0, 0.94, 0.74);
  vec3 goldMid  = vec3(1.0, 0.79, 0.24);
  vec3 goldDeep = vec3(0.78, 0.50, 0.08);
  vec3 col = vec3(0.0);
  col += goldDeep * haloSum * 2.0;
  col += goldMid * glowSum * 1.25;
  col = mix(col, goldCore, clamp(coreSum * 0.85, 0.0, 1.0));
  float boost = 1.0 + 0.4 * exp(-md * md * 10.0);
  col = col * mix(leftDim, 0.88, galleryFlow) * mix(scrollDim, 1.0, galleryFlow * 0.7) * boost * u_k;
  // 展廊专属横向流金（只随 u_gallery 出现，供毛玻璃透出）：主光带位于 uv.y≈0.40（卡片正文区背后）
  float bandY1 = uv.y + 0.045 * sin(uv.x * 3.2 + t * 0.6) - (0.40 + 0.03 * sin(t * 0.35));
  float bandY2 = uv.y + 0.04 * sin(uv.x * 2.6 - t * 0.5) - (0.13 + 0.02 * cos(t * 0.4));
  float b1 = exp(-(bandY1 / 0.10) * (bandY1 / 0.10));
  float b2 = exp(-(bandY2 / 0.06) * (bandY2 / 0.06));
  float breathe = 0.72 + 0.28 * sin(uv.x * 4.2 - t * 0.55);
  vec3 bandGold = vec3(1.0, 0.68, 0.18);
  col += bandGold * (b1 * 0.52 * breathe + b2 * 0.26) * galleryFlow;
  if (!(col.r >= 0.0 && col.g >= 0.0 && col.b >= 0.0)) col = vec3(0.0);
  col = clamp(col, 0.0, 1.0);
  gl_FragColor = vec4(col, 1.0);
}`)), r.linkProgram(a), !r.getProgramParameter(a, r.LINK_STATUS)) throw Error("link failed");
            r.useProgram(a);
            var l = r.createBuffer();
            r.bindBuffer(r.ARRAY_BUFFER, l), r.bufferData(r.ARRAY_BUFFER, new Float32Array([
                -1,
                -1,
                1,
                -1,
                -1,
                1,
                -1,
                1,
                1,
                -1,
                1,
                1
            ]), r.STATIC_DRAW);
            var c = r.getAttribLocation(a, "p");
            r.enableVertexAttribArray(c), r.vertexAttribPointer(c, 2, r.FLOAT, !1, 0, 0);
            var s = r.getUniformLocation(a, "u_res"), d = r.getUniformLocation(a, "u_time"), u = r.getUniformLocation(a, "u_mouse"), f = r.getUniformLocation(a, "u_bg"), m = r.getUniformLocation(a, "u_c1"), p = r.getUniformLocation(a, "u_c2"), g = r.getUniformLocation(a, "u_k"), h = r.getUniformLocation(a, "u_scroll"), uGalleryLoc = r.getUniformLocation(a, "u_gallery"), v = .62, w = .62, x = .62, y = .62, _ = 0, b = d;
            function E() {
                var e = Math.min(window.devicePixelRatio || 1, 1.5);
                n.width = Math.floor(window.innerWidth * e), n.height = Math.floor(window.innerHeight * e), r.viewport(0, 0, n.width, n.height);
            }
            window.addEventListener("mousemove", function(e) {
                x = e.clientX / window.innerWidth, y = 1 - e.clientY / window.innerHeight;
            }, {
                passive: !0
            }), window.addEventListener("scroll", function() {
                _ = window.scrollY || 0;
            }, {
                passive: !0
            }), window.addEventListener("resize", E), E();
            var k = !1, L = 0, A = 5, S = .9, galleryVal = 0, galleryVel = 0;
            function M(e) {
                if (!k) {
                    var t = Math.min(.05, Math.max(0, (e - L) * .001) || .016), o = 1 - Math.exp(-(11 * t));
                    v += (x - v) * o, w += (y - w) * o;
                    var i = "light" === document.documentElement.getAttribute("data-theme") ? {
                        bg: [
                            .961,
                            .961,
                            .969
                        ],
                        c1: [
                            .36,
                            .64,
                            .98
                        ],
                        c2: [
                            .58,
                            .78,
                            1
                        ],
                        k: .52,
                        sp: .85
                    } : {
                        bg: [
                            0,
                            0,
                            0
                        ],
                        c1: [
                            1,
                            .79,
                            .24
                        ],
                        c2: [
                            1,
                            .92,
                            .68
                        ],
                        k: 1,
                        sp: 1.25
                    };
                    S += (i.sp - S) * .05, A += Math.min(.05, Math.max(0, (e - L) * .001) || 0) * S, L = e, galleryVel += (-2 * (2 * Math.PI / 0.85) * galleryVel - Math.pow(2 * Math.PI / 0.85, 2) * (galleryVal - (window.__fxGalleryTarget || 0))) * t, galleryVal += galleryVel * t, window.__fxGalleryVal = galleryVal, s && r.uniform2f(s, n.width, n.height), b && r.uniform1f(b, A), u && r.uniform2f(u, v, w), f && r.uniform3fv(f, i.bg), m && r.uniform3fv(m, i.c1), p && r.uniform3fv(p, i.c2), g && r.uniform1f(g, i.k), h && r.uniform1f(h, _), uGalleryLoc && r.uniform1f(uGalleryLoc, galleryVal), r.drawArrays(r.TRIANGLES, 0, 6);
                }
            }
            document.addEventListener("visibilitychange", function() {
                k = document.hidden;
            }), e ? M(5e3) : requestAnimationFrame(function e(t) {
                requestAnimationFrame(e), M(t);
            }), window.__fxGL = !0;
        } else window.__fxGL = !1, window.__fxErrors.push("webgl-context-null");
    } catch (e) {
        window.__fxGL = !1, window.__fxErrors.push("gl:" + e);
    }
})();

// Module 2 (isolated IIFE)
(function () {
    try {
        if (window.Lenis && !e) {
            var F = new window.Lenis({
                lerp: .12,
                smoothWheel: !0
            });
            if (window.__lenis = F, window.ScrollTrigger && F.on("scroll", window.ScrollTrigger.update), window.gsap) window.gsap.ticker.add(function(e) {
                F.raf(1e3 * e);
            }), window.gsap.ticker.lagSmoothing(0);
            else {
                var T = function(e) {
                    F.raf(e), requestAnimationFrame(T);
                };
                requestAnimationFrame(T);
            }
            document.querySelectorAll('a[href^="#"]').forEach(function(e) {
                e.addEventListener("click", function(t) {
                    var n = e.getAttribute("href"), o = n && n.length > 1 && document.querySelector(n);
                    o && (t.preventDefault(), F.scrollTo(o, {
                        offset: -76
                    }));
                });
            });
        }
        var a = document.getElementById("scrollProgress");
        if (a) {
            var A = !1;
            function C() {
                A = !1;
                var e = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
                a.style.transform = "scaleX(" + Math.min(1, (window.scrollY || 0) / e).toFixed(4) + ")";
            }
            window.addEventListener("scroll", function() {
                A || (A = !0, requestAnimationFrame(C));
            }, {
                passive: !0
            }), C();
        }
    } catch (e) {
        window.__fxErrors.push("lenis:" + e);
    }
})();

// Module 3 (isolated IIFE)
(function () {
    try {
        var P = document.getElementById("dialWrap"), I = document.getElementById("dialTicks"), R = document.getElementById("dialArc");
        if (P && I && R && !e) {
            var B = -90, q = -90, D = 0, U = !1, X = 0, Y = 0, W = null, N = [], H = 0, O = 0, G = 0, z = 0, V = !1, K = 0;
            function j(e) {
                var t = P.getBoundingClientRect();
                return 180 * Math.atan2(e.clientY - (t.top + t.height / 2), e.clientX - (t.left + t.width / 2)) / Math.PI;
            }
            function J(e, t) {
                return ((e - t) % 360 + 540) % 360 - 180;
            }
            function Q(e) {
                var t = Math.min(.032, (e - K) / 1e3 || .016);
                if (K = e, !U) {
                    q += 8.5 * t;
                    var n = 2 * Math.PI / .42, o = -1.72 * n * D - n * n * (B - q);
                    D += o * t, B += D * t;
                }
                H += (G - H) * Math.min(1, 14 * t), O += (z - O) * Math.min(1, 14 * t), P.style.transform = "perspective(900px) rotateX(" + H.toFixed(2) + "deg) rotateY(" + O.toFixed(2) + "deg)";
                var r = "rotate(" + B.toFixed(2) + " 180 180)";
                I.setAttribute("transform", r), R.setAttribute("transform", r), document.hidden ? V = !1 : requestAnimationFrame(Q);
            }
            function Z() {
                V || (V = !0, K = performance.now(), requestAnimationFrame(Q));
            }
            function $(e) {
                if (U && (null === W || void 0 === e.pointerId || e.pointerId === W)) {
                    U = !1, P.style.scale = "";
                    try {
                        null !== W && P.releasePointerCapture(W);
                    } catch (e) {}
                    W = null;
                    var t = performance.now(), n = 0;
                    if (t - Y < 90 && N.length >= 2) {
                        var o = N[0], r = N[N.length - 1], i = (r.t - o.t) / 1e3;
                        i > .004 && (n = (r.a - o.a) / i);
                    }
                    n = Math.max(-2400, Math.min(2400, n)), q = B + n / 1e3 * .998 / (1 - .998), D = n, Z();
                }
            }
            document.addEventListener("visibilitychange", function() {
                document.hidden || Z();
            }), Z(), P.addEventListener("pointerdown", function(e) {
                if (void 0 === e.button || 0 === e.button) {
                    U = !0, W = e.pointerId;
                    try {
                        P.setPointerCapture(W);
                    } catch (e) {}
                    X = j(e), P._grabOffset = J(B, X), N = [
                        {
                            t: Y = performance.now(),
                            a: B
                        }
                    ], G = 0, z = 0, P.style.scale = "0.985", Z(), e.preventDefault();
                }
            }), P.addEventListener("pointermove", function(e) {
                if (U && e.pointerId === W) {
                    var t = j(e), n = performance.now();
                    for(B += J(t + (P._grabOffset || 0), B), N.push({
                        t: n,
                        a: B
                    }); N.length > 2 && n - N[0].t > 110;)N.shift();
                    Y = n, Z();
                } else if ("mouse" === e.pointerType) {
                    var o = P.getBoundingClientRect();
                    G = -(7 * ((e.clientY - (o.top + o.height / 2)) / o.height)), z = (e.clientX - (o.left + o.width / 2)) / o.width * 7, Z();
                }
            }), P.addEventListener("pointerup", $), P.addEventListener("pointercancel", $), P.addEventListener("mouseleave", function() {
                U || (G = 0, z = 0, Z());
            }), P.setAttribute("tabindex", "0"), P.setAttribute("role", "slider"), P.setAttribute("aria-label", "可旋转铭牌（方向键旋转）"), P.addEventListener("keydown", function(e) {
                ("ArrowLeft" === e.key || "ArrowRight" === e.key) && (e.preventDefault(), q += "ArrowRight" === e.key ? 36 : -36, D = "ArrowRight" === e.key ? 180 : -180, Z());
            });
        }
    } catch (e) {
        window.__fxErrors.push("dial:" + e);
    }
})();

// Module 4 (isolated IIFE)
(function () {
    try {
        document.querySelectorAll(".stat-val").forEach(function(t) {
            var n = t.getAttribute("data-value") || t.textContent, o = parseFloat(n);
            if (isNaN(o) || e) {
                t.textContent = n;
                return;
            }
            var r = (n.split(".")[1] || "").length;
            t.textContent = 0..toFixed(r);
            var i = new IntersectionObserver(function(e) {
                if (e[0].isIntersecting) {
                    i.disconnect();
                    var n = performance.now();
                    requestAnimationFrame(function e(i) {
                        var a = Math.min(1, (i - n) / 1e3), l = 1 - Math.pow(2, -10 * a);
                        a >= 1 && (l = 1), t.textContent = (o * l).toFixed(r), a < 1 && requestAnimationFrame(e);
                    });
                }
            }, {
                threshold: .4
            });
            i.observe(t);
        });
    } catch (e) {
        window.__fxErrors.push("counter:" + e);
    }
})();

// Module 5 (isolated IIFE)
(function () {
    try {
        var ee = window.gsap, et = window.ScrollTrigger;
        ee && et && !e && (ee.registerPlugin(et), ee.to(".hero", {
            yPercent: -9,
            opacity: .15,
            ease: "none",
            scrollTrigger: {
                trigger: ".hero",
                start: "top top",
                end: "bottom top",
                scrub: !0
            }
        }), ee.fromTo(".stat-item", {
            y: 26,
            opacity: .35
        }, {
            y: 0,
            opacity: 1,
            stagger: .08,
            ease: "none",
            scrollTrigger: {
                trigger: "#statsBar",
                start: "top 96%",
                end: "top 58%",
                scrub: .4
            }
        }), [
            {
                sel: "#works .sec-head",
                start: "top 96%",
                end: "top 68%"
            },
            {
                sel: "#about .sec-head",
                start: "top 96%",
                end: "top 66%"
            },
            {
                sel: "#about .about-lead",
                start: "top 92%",
                end: "top 55%",
                from: {
                    y: 32,
                    opacity: .25
                }
            },
            {
                sel: "#about .skills .skill",
                start: "top 92%",
                end: "top 62%",
                from: {
                    y: 20,
                    scale: .94,
                    opacity: .2
                },
                stagger: .06
            },
            {
                sel: "#contact .contact-panel",
                start: "top 94%",
                end: "top 58%",
                from: {
                    y: 40,
                    scale: .97,
                    opacity: .3
                }
            }
        ].forEach(function(e) {
            ee.fromTo(e.sel, e.from || {
                y: 28,
                opacity: .25
            }, {
                y: 0,
                scale: 1,
                opacity: 1,
                stagger: e.stagger || 0,
                ease: "none",
                scrollTrigger: {
                    trigger: "#about .skills .skill" === e.sel ? "#about" : e.sel,
                    start: e.start,
                    end: e.end,
                    scrub: .45
                }
            });
        }));
    } catch (e) {
        window.__fxErrors.push("scroll:" + e);
    }
})();

// Module 6 (isolated IIFE)
(function () {
    try {
        if (window.gsap && window.ScrollTrigger && !e) {
            var en = document.getElementById("hTrack"), eo = document.getElementById("hProgressBar");
            if (en && en.children.length > 0 && window.gsap.matchMedia) {
                var er = window.gsap.matchMedia();
                er.add("(min-width: 900px)", function() {
                    document.documentElement.classList.add("h-pin-on"), window.gsap.set(en, {
                        x: 0
                    });
                    var e = document.getElementById("worksNote");
                    e && (e.textContent = "向下滚动横向浏览");
                    var t = function() {
                        return Math.max(0, en.scrollWidth - document.documentElement.clientWidth);
                    };
                    return window.gsap.to(en, {
                        x: function() {
                            return -t();
                        },
                        ease: "none",
                        scrollTrigger: {
                            trigger: "#works",
                            start: "top 72px",
                            end: function() {
                                return "+=" + Math.round(1.08 * t() + 180);
                            },
                            pin: !0,
                            scrub: .45,
                            invalidateOnRefresh: !0,
                            anticipatePin: 1,
                            onToggle: function(self) { window.__fxGalleryTarget = self.isActive ? 1 : 0; },
                            onUpdate: function(e) {
                                eo && (eo.style.transform = "scaleX(" + e.progress.toFixed(4) + ")");
                            }
                        }
                    }), function() {
                        window.__fxGalleryTarget = 0, document.documentElement.classList.remove("h-pin-on"), window.gsap.set(en, {
                            clearProps: "transform"
                        });
                    };
                }), er.add("(max-width: 899px)", function() {
                    document.documentElement.classList.remove("h-pin-on");
                    var e = document.getElementById("hWrap"), t = document.getElementById("worksNote");
                    t && (t.textContent = "左右滑动查看作品");
                    var n = function() {
                        var t = e.scrollWidth - e.clientWidth;
                        eo && t > 0 && (eo.style.transform = "scaleX(" + (e.scrollLeft / t).toFixed(4) + ")");
                    };
                    return e.addEventListener("scroll", n, {
                        passive: !0
                    }), function() {
                        e.removeEventListener("scroll", n);
                    };
                });
            }
            var ei = document.getElementById("emailLink");
            if (ei) {
                var d = {
                    v: 0
                };
                ei.style.setProperty("--uw", "0"), window.gsap.to(d, {
                    v: 1,
                    ease: "none",
                    scrollTrigger: {
                        trigger: "#contact",
                        start: "top 88%",
                        end: "top 52%",
                        scrub: .4
                    },
                    onUpdate: function() {
                        ei.style.setProperty("--uw", d.v.toFixed(4));
                    }
                });
            }
        }
    } catch (e) {
        window.__fxErrors.push("hscroll:" + e);
    }
})();

// Module 7 (isolated IIFE)
(function () {
    try {
        if (t && !e) {
            var ea = window.gsap;
            document.querySelectorAll(".btn, .pill-btn:not(.theme-btn)").forEach(function(e) {
                var t = ea ? ea.quickTo(e, "x", {
                    duration: .35,
                    ease: "power3.out"
                }) : null, n = ea ? ea.quickTo(e, "y", {
                    duration: .35,
                    ease: "power3.out"
                }) : null;
                e.addEventListener("mousemove", function(o) {
                    var r = e.getBoundingClientRect(), i = (o.clientX - r.left - r.width / 2) * .18, a = (o.clientY - r.top - r.height / 2) * .22;
                    t && (t(i), n(a));
                }), e.addEventListener("mouseleave", function() {
                    t && (t(0), n(0));
                });
            }), document.querySelectorAll(".h-card").forEach(function(e) {
                ea && ea.set(e, {
                    transformPerspective: 900
                });
                var t = ea ? ea.quickTo(e, "rotationX", {
                    duration: .3,
                    ease: "power3.out"
                }) : null, n = ea ? ea.quickTo(e, "rotationY", {
                    duration: .3,
                    ease: "power3.out"
                }) : null, o = ea ? ea.quickTo(e, "z", {
                    duration: .35,
                    ease: "power3.out"
                }) : null;
                e.addEventListener("mousemove", function(r) {
                    var i = e.getBoundingClientRect(), a = (r.clientX - i.left) / i.width, l = (r.clientY - i.top) / i.height;
                    e.style.setProperty("--mx", (a * i.width).toFixed(1) + "px"), e.style.setProperty("--my", (l * i.height).toFixed(1) + "px"), t && (t((.5 - l) * 4), n((a - .5) * 5), o(8));
                }), e.addEventListener("mouseleave", function() {
                    t && (t(0), n(0), o(0));
                });
            });
        }
    } catch (e) {
        window.__fxErrors.push("micro:" + e);
    }
})();

// Back-to-top rocket module (isolated IIFE)
(function () {
  var btn = document.getElementById('backTopBtn');
  if (!btn) return;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var resetTimer = null;
  function scrollTop() {
    try {
      if (window.__lenis && !reduce) { window.__lenis.scrollTo(0, { duration: 1.15 }); return; }
    } catch (e) {}
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  }
  btn.addEventListener('click', function (e) {
    e.preventDefault();
    if (!reduce) {
      btn.classList.remove('is-launching');
      // 强制重排让连续点击也能重新触发动画（从当前状态干净重播）
      void btn.offsetWidth;
      btn.classList.add('is-launching');
      clearTimeout(resetTimer);
      resetTimer = setTimeout(function () { btn.classList.remove('is-launching'); }, 900);
    }
    scrollTop();
  });
})();
})();
