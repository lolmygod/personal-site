!function(){"use strict";window.__fxErrors=[];var e=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches,t=window.matchMedia&&window.matchMedia("(pointer: fine)").matches;!function(){try{var t=document.getElementById("glCanvas"),o={alpha:!1,antialias:!1,depth:!1,stencil:!1,preserveDrawingBuffer:!1,powerPreference:"high-performance"},n=t&&(t.getContext("webgl",o)||t.getContext("experimental-webgl",o));if(n){function r(e,t){var o=n.createShader(e);if(n.shaderSource(o,t),n.compileShader(o),!n.getShaderParameter(o,n.COMPILE_STATUS))throw Error(n.getShaderInfoLog(o));return o}var i=n.createProgram();if(n.attachShader(i,r(n.VERTEX_SHADER,"attribute vec2 p; void main(){ gl_Position = vec4(p,0.0,1.0); }")),n.attachShader(i,r(n.FRAGMENT_SHADER,`precision highp float;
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
}`)),n.linkProgram(i),!n.getProgramParameter(i,n.LINK_STATUS))throw Error("link failed");n.useProgram(i);var a=n.createBuffer();n.bindBuffer(n.ARRAY_BUFFER,a),n.bufferData(n.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),n.STATIC_DRAW);var l=n.getAttribLocation(i,"p");n.enableVertexAttribArray(l),n.vertexAttribPointer(l,2,n.FLOAT,!1,0,0);var c=n.getUniformLocation(i,"u_res"),s=n.getUniformLocation(i,"u_time"),d=n.getUniformLocation(i,"u_mouse"),u=n.getUniformLocation(i,"u_bg"),f=n.getUniformLocation(i,"u_c1"),m=n.getUniformLocation(i,"u_c2"),p=n.getUniformLocation(i,"u_k"),h=n.getUniformLocation(i,"u_scroll"),g=n.getUniformLocation(i,"u_gallery"),v=.62,w=.62,x=.62,y=.62,_=0;function b(){var e=Math.min(window.devicePixelRatio||1,1.5);t.width=Math.floor(window.innerWidth*e),t.height=Math.floor(window.innerHeight*e),n.viewport(0,0,t.width,t.height)}window.addEventListener("mousemove",function(e){x=e.clientX/window.innerWidth,y=1-e.clientY/window.innerHeight},{passive:!0}),window.addEventListener("scroll",function(){_=window.scrollY||0},{passive:!0}),window.addEventListener("resize",b),b();var E=!1,L=0,A=5,S=.9,M=0,T=0;function k(e){if(!E){var o=Math.min(.05,Math.max(0,(e-L)*.001)||.016),r=1-Math.exp(-(11*o));v+=(x-v)*r,w+=(y-w)*r;var i="light"===document.documentElement.getAttribute("data-theme")?{bg:[.961,.961,.969],c1:[.36,.64,.98],c2:[.58,.78,1],k:.52,sp:.85}:{bg:[0,0,0],c1:[1,.79,.24],c2:[1,.92,.68],k:1,sp:1.25};S+=(i.sp-S)*.05,A+=Math.min(.05,Math.max(0,(e-L)*.001)||0)*S,L=e,T+=(-(2*Math.PI/.85*2)*T-Math.pow(2*Math.PI/.85,2)*(M-(window.__fxGalleryTarget||0)))*o,M+=T*o,window.__fxGalleryVal=M,c&&n.uniform2f(c,t.width,t.height),s&&n.uniform1f(s,A),d&&n.uniform2f(d,v,w),u&&n.uniform3fv(u,i.bg),f&&n.uniform3fv(f,i.c1),m&&n.uniform3fv(m,i.c2),p&&n.uniform1f(p,i.k),h&&n.uniform1f(h,_),g&&n.uniform1f(g,M),n.drawArrays(n.TRIANGLES,0,6)}}document.addEventListener("visibilitychange",function(){E=document.hidden}),e?k(5e3):requestAnimationFrame(function e(t){requestAnimationFrame(e),k(t)}),window.__fxGL=!0}else window.__fxGL=!1,window.__fxErrors.push("webgl-context-null")}catch(e){window.__fxGL=!1,window.__fxErrors.push("gl:"+e)}}(),function(){try{if(window.Lenis&&!e){var t=new window.Lenis({lerp:.12,smoothWheel:!0});if(window.__lenis=t,window.ScrollTrigger&&t.on("scroll",window.ScrollTrigger.update),window.gsap)window.gsap.ticker.add(function(e){t.raf(1e3*e)}),window.gsap.ticker.lagSmoothing(0);else{var o=function(e){t.raf(e),requestAnimationFrame(o)};requestAnimationFrame(o)}document.querySelectorAll('a[href^="#"]').forEach(function(e){e.addEventListener("click",function(o){var n=e.getAttribute("href"),r=n&&n.length>1&&document.querySelector(n);r&&(o.preventDefault(),t.scrollTo(r,{offset:-76}))})})}var n=document.getElementById("scrollProgress");if(n){var r=!1;function i(){r=!1;var e=Math.max(1,document.documentElement.scrollHeight-window.innerHeight);n.style.transform="scaleX("+Math.min(1,(window.scrollY||0)/e).toFixed(4)+")"}window.addEventListener("scroll",function(){r||(r=!0,requestAnimationFrame(i))},{passive:!0}),i()}}catch(e){window.__fxErrors.push("lenis:"+e)}}(),function(){try{var t=document.getElementById("dialWrap"),o=document.getElementById("dialTicks"),n=document.getElementById("dialArc");if(t&&o&&n&&!e){var r=-90,i=-90,a=0,l=!1,c=0,s=0,d=null,u=[],f=0,m=0,p=0,h=0,g=!1,v=0;function w(e){var o=t.getBoundingClientRect();return 180*Math.atan2(e.clientY-(o.top+o.height/2),e.clientX-(o.left+o.width/2))/Math.PI}function x(e,t){return((e-t)%360+540)%360-180}function y(e){var c=Math.min(.032,(e-v)/1e3||.016);if(v=e,!l){i+=8.5*c;var s=2*Math.PI/.42,d=-1.72*s*a-s*s*(r-i);a+=d*c,r+=a*c}f+=(p-f)*Math.min(1,14*c),m+=(h-m)*Math.min(1,14*c),t.style.transform="perspective(900px) rotateX("+f.toFixed(2)+"deg) rotateY("+m.toFixed(2)+"deg)";var u="rotate("+r.toFixed(2)+" 180 180)";o.setAttribute("transform",u),n.setAttribute("transform",u),document.hidden?g=!1:requestAnimationFrame(y)}function _(){g||(g=!0,v=performance.now(),requestAnimationFrame(y))}function b(e){if(l&&(null===d||void 0===e.pointerId||e.pointerId===d)){l=!1,t.style.scale="";try{null!==d&&t.releasePointerCapture(d)}catch(e){}d=null;var o=performance.now(),n=0;if(o-s<90&&u.length>=2){var c=u[0],f=u[u.length-1],m=(f.t-c.t)/1e3;m>.004&&(n=(f.a-c.a)/m)}n=Math.max(-2400,Math.min(2400,n)),i=r+n/1e3*.998/(1-.998),a=n,_()}}document.addEventListener("visibilitychange",function(){document.hidden||_()}),_(),t.addEventListener("pointerdown",function(e){if(void 0===e.button||0===e.button){l=!0,d=e.pointerId;try{t.setPointerCapture(d)}catch(e){}c=w(e),t._grabOffset=x(r,c),u=[{t:s=performance.now(),a:r}],p=0,h=0,t.style.scale="0.985",_(),e.preventDefault()}}),t.addEventListener("pointermove",function(e){if(l&&e.pointerId===d){var o=w(e),n=performance.now();for(r+=x(o+(t._grabOffset||0),r),u.push({t:n,a:r});u.length>2&&n-u[0].t>110;)u.shift();s=n,_()}else if("mouse"===e.pointerType){var i=t.getBoundingClientRect();p=-(7*((e.clientY-(i.top+i.height/2))/i.height)),h=(e.clientX-(i.left+i.width/2))/i.width*7,_()}}),t.addEventListener("pointerup",b),t.addEventListener("pointercancel",b),t.addEventListener("mouseleave",function(){l||(p=0,h=0,_())}),t.setAttribute("tabindex","0"),t.setAttribute("role","slider"),t.setAttribute("aria-label","可旋转铭牌（方向键旋转）"),t.addEventListener("keydown",function(e){("ArrowLeft"===e.key||"ArrowRight"===e.key)&&(e.preventDefault(),i+="ArrowRight"===e.key?36:-36,a="ArrowRight"===e.key?180:-180,_())})}}catch(e){window.__fxErrors.push("dial:"+e)}}();try{document.querySelectorAll(".stat-val").forEach(function(t){var o=t.getAttribute("data-value")||t.textContent,n=parseFloat(o);if(isNaN(n)||e){t.textContent=o;return}var r=(o.split(".")[1]||"").length;t.textContent=0..toFixed(r);var i=new IntersectionObserver(function(e){if(e[0].isIntersecting){i.disconnect();var o=performance.now();requestAnimationFrame(function e(i){var a=Math.min(1,(i-o)/1e3),l=1-Math.pow(2,-10*a);a>=1&&(l=1),t.textContent=(n*l).toFixed(r),a<1&&requestAnimationFrame(e)})}},{threshold:.4});i.observe(t)})}catch(e){window.__fxErrors.push("counter:"+e)}try{var o=window.gsap,n=window.ScrollTrigger;o&&n&&!e&&(o.registerPlugin(n),o.to(".hero",{yPercent:-9,opacity:.15,ease:"none",scrollTrigger:{trigger:".hero",start:"top top",end:"bottom top",scrub:!0}}),o.fromTo(".stat-item",{y:26,opacity:.35},{y:0,opacity:1,stagger:.08,ease:"none",scrollTrigger:{trigger:"#statsBar",start:"top 96%",end:"top 58%",scrub:.4}}),[{sel:"#works .sec-head",start:"top 96%",end:"top 68%"},{sel:"#about .sec-head",start:"top 96%",end:"top 66%"},{sel:"#about .about-lead",start:"top 92%",end:"top 55%",from:{y:32,opacity:.25}},{sel:"#about .skills .skill",start:"top 92%",end:"top 62%",from:{y:20,scale:.94,opacity:.2},stagger:.06},{sel:"#contact .contact-panel",start:"top 94%",end:"top 58%",from:{y:40,scale:.97,opacity:.3}}].forEach(function(e){o.fromTo(e.sel,e.from||{y:28,opacity:.25},{y:0,scale:1,opacity:1,stagger:e.stagger||0,ease:"none",scrollTrigger:{trigger:"#about .skills .skill"===e.sel?"#about":e.sel,start:e.start,end:e.end,scrub:.45}})}))}catch(e){window.__fxErrors.push("scroll:"+e)}!function(){try{if(window.gsap&&window.ScrollTrigger&&!e){var t=document.getElementById("hTrack"),o=document.getElementById("hProgressBar");if(t&&t.children.length>0&&window.gsap.matchMedia){var n=window.gsap.matchMedia();n.add("(min-width: 900px)",function(){document.documentElement.classList.add("h-pin-on"),window.gsap.set(t,{x:0});var e=document.getElementById("worksNote");e&&(e.textContent="向下滚动横向浏览");var n=function(){return Math.max(0,t.scrollWidth-document.documentElement.clientWidth)};return window.gsap.to(t,{x:function(){return-n()},ease:"none",scrollTrigger:{trigger:"#works",start:"top 72px",end:function(){return"+="+Math.round(1.08*n()+180)},pin:!0,scrub:.45,invalidateOnRefresh:!0,anticipatePin:1,onToggle:function(e){window.__fxGalleryTarget=+!!e.isActive},onUpdate:function(e){o&&(o.style.transform="scaleX("+e.progress.toFixed(4)+")")}}}),function(){window.__fxGalleryTarget=0,document.documentElement.classList.remove("h-pin-on"),window.gsap.set(t,{clearProps:"transform"})}}),n.add("(max-width: 899px)",function(){document.documentElement.classList.remove("h-pin-on");var e=document.getElementById("hWrap"),t=document.getElementById("worksNote");t&&(t.textContent="左右滑动查看作品");var n=function(){var t=e.scrollWidth-e.clientWidth;o&&t>0&&(o.style.transform="scaleX("+(e.scrollLeft/t).toFixed(4)+")")};return e.addEventListener("scroll",n,{passive:!0}),function(){e.removeEventListener("scroll",n)}})}var r=document.getElementById("emailLink");if(r){var i={v:0};r.style.setProperty("--uw","0"),window.gsap.to(i,{v:1,ease:"none",scrollTrigger:{trigger:"#contact",start:"top 88%",end:"top 52%",scrub:.4},onUpdate:function(){r.style.setProperty("--uw",i.v.toFixed(4))}})}}}catch(e){window.__fxErrors.push("hscroll:"+e)}}();try{if(t&&!e){var r=window.gsap;document.querySelectorAll(".btn, .pill-btn:not(.theme-btn)").forEach(function(e){var t=r?r.quickTo(e,"x",{duration:.35,ease:"power3.out"}):null,o=r?r.quickTo(e,"y",{duration:.35,ease:"power3.out"}):null;e.addEventListener("mousemove",function(n){var r=e.getBoundingClientRect(),i=(n.clientX-r.left-r.width/2)*.18,a=(n.clientY-r.top-r.height/2)*.22;t&&(t(i),o(a))}),e.addEventListener("mouseleave",function(){t&&(t(0),o(0))})}),document.querySelectorAll(".h-card").forEach(function(e){r&&r.set(e,{transformPerspective:900});var t=r?r.quickTo(e,"rotationX",{duration:.3,ease:"power3.out"}):null,o=r?r.quickTo(e,"rotationY",{duration:.3,ease:"power3.out"}):null,n=r?r.quickTo(e,"z",{duration:.35,ease:"power3.out"}):null;e.addEventListener("mousemove",function(r){var i=e.getBoundingClientRect(),a=(r.clientX-i.left)/i.width,l=(r.clientY-i.top)/i.height;e.style.setProperty("--mx",(a*i.width).toFixed(1)+"px"),e.style.setProperty("--my",(l*i.height).toFixed(1)+"px"),t&&(t((.5-l)*4),o((a-.5)*5),n(8))}),e.addEventListener("mouseleave",function(){t&&(t(0),o(0),n(0))})})}}catch(e){window.__fxErrors.push("micro:"+e)}var i=document.getElementById("backTopBtn");if(i){var a=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches,l=null;i.addEventListener("click",function(e){e.preventDefault(),a||(i.classList.remove("is-launching"),i.offsetWidth,i.classList.add("is-launching"),clearTimeout(l),l=setTimeout(function(){i.classList.remove("is-launching")},900)),function(){try{if(window.__lenis&&!a)return void window.__lenis.scrollTo(0,{duration:1.15})}catch(e){}window.scrollTo({top:0,behavior:a?"auto":"smooth"})}()})}}();