!function() {
    /[?&]solid=1/.test(location.search) && document.documentElement.setAttribute("data-solid", "1");
    var e = window.SITE_CONTENT;
    if (e && "object" == typeof e) {
        T("brandName", e.name), T("mark", e.monogram || (e.name ? String(e.name).slice(0, 1) : "")), T("dialMono", e.monogram || (e.name ? String(e.name).slice(0, 1) : "")), T("dialSub", e.role ? String(e.role).split("\xb7")[0].trim() : ""), T("statusText", e.status), T("role", e.role), T("intro", e.intro), T("footerText", e.footer), T("aboutText", e.about || e.intro), e.now ? T("nowText", e.now) : N(document.getElementById("nowBox")), document.title = M(e.name || "个人主页") + " \xb7 个人主页";
        try {
            var t = M(e.intro || e.statement || ""), n = document.querySelector('meta[property="og:title"]'), a = document.querySelector('meta[property="og:description"]');
            n && n.setAttribute("content", document.title), a && a.setAttribute("content", t), document.querySelector("meta[name=description]") && document.querySelector("meta[name=description]").setAttribute("content", t);
        } catch (e) {}
        var i = document.getElementById("statement"), l = M(e.statement), r = M(e.highlight || "");
        i.textContent = "";
        var d = r ? l.indexOf(r) : -1;
        d >= 0 ? (i.appendChild(document.createTextNode(l.slice(0, d))), i.appendChild(q("span", "accent-word", r)), i.appendChild(document.createTextNode(l.slice(d + r.length)))) : i.textContent = l;
        var o = document.getElementById("dialTicks");
        if (o) for(var m = 0; m < 60; m++){
            var c = 6 * m * Math.PI / 180, s = m % 5 == 0 ? 154 : 159, p = document.createElementNS("http://www.w3.org/2000/svg", "line");
            p.setAttribute("x1", (180 + Math.cos(c) * s).toFixed(2)), p.setAttribute("y1", (180 + Math.sin(c) * s).toFixed(2)), p.setAttribute("x2", (180 + 164 * Math.cos(c)).toFixed(2)), p.setAttribute("y2", (180 + 164 * Math.sin(c)).toFixed(2)), p.setAttribute("class", "dial-tick"), o.appendChild(p);
        }
        if (e.email) {
            var u = document.getElementById("emailLink");
            u.textContent = String(e.email), u.href = "mailto:" + String(e.email);
        } else N(document.getElementById("emailLink"));
        e.name && "你的名字" !== e.name && N(document.getElementById("demoNotice"));
        var h = document.getElementById("noticeDismiss");
        h && h.addEventListener("click", function() {
            N(document.getElementById("demoNotice"));
        });
        var v = document.getElementById("statsBar");
        (Array.isArray(e.stats) ? e.stats : []).forEach(function(e) {
            if (e) {
                var t = q("div", "stat-item"), n = q("div", "stat-num"), a = q("span", "stat-val", M(e.value));
                a.setAttribute("data-value", M(e.value)), n.appendChild(a), e.suffix && n.appendChild(q("span", "stat-suffix", M(e.suffix))), t.appendChild(n), t.appendChild(q("div", "stat-label", M(e.label))), v.appendChild(t);
            }
        }), v.children.length || N(v);
        var g = document.getElementById("skillsList");
        g.textContent = "", (Array.isArray(e.skills) ? e.skills : []).filter(Boolean).forEach(function(e) {
            g.appendChild(q("span", "skill", M(e)));
        });
        var f = document.getElementById("moreBody");
        if (f.textContent = "", Array.isArray(e.more) && e.more.length) e.more.forEach(function(e) {
            f.appendChild(q("p", "", M(e)));
        });
        else {
            var y = document.querySelector(".plain-fold");
            y && N(y);
        }
        var C = document.getElementById("linksList");
        C.textContent = "", (Array.isArray(e.links) ? e.links : []).forEach(function(e) {
            if (e && e.label && e.url && safeHref(e.url)) {
                var t = q("a", "link-pill", M(e.label) + " ↗");
                t.href = safeHref(e.url), t.target = "_blank", t.rel = "noopener noreferrer", C.appendChild(t);
            }
        });
        var k = Array.isArray(e.works) ? e.works.filter(Boolean) : [], E = document.getElementById("hTrack");
        k.forEach(function(e, t) {
            var n = q("button", "h-card");
            n.type = "button", n.setAttribute("aria-label", M(e.title) + "，查看详情");
            var a = q("div", "h-art");
            a.setAttribute("aria-hidden", "true"), a.appendChild(buildMockup(e, t)), n.appendChild(a);
            var i = q("div", "h-body"), l = q("div", "h-meta");
            l.appendChild(q("span", "h-idx", "0" + (t + 1))), l.appendChild(q("span", "h-tag", M(e.tag || "项目") + " \xb7 " + M(e.year))), i.appendChild(l), i.appendChild(q("h3", "h-title", M(e.title))), i.appendChild(q("p", "h-sum", M(e.summary)));
            var r = q("div", "h-foot");
            e.metric && r.appendChild(q("span", "h-metric", M(e.metric))), r.appendChild(q("span", "h-more", "查看详情 →")), i.appendChild(r), n.appendChild(i), n.addEventListener("click", function() {
                j(t);
            }), E.appendChild(n);
        }), T("worksNote", "共 " + k.length + " 项 \xb7 左右滑动查看作品");
        var b = 0, w = document.getElementById("workModal");
        document.getElementById("modalClose").addEventListener("click", function() {
            w.close();
        }), w.addEventListener("click", function(e) {
            e.target === w && w.close();
        }), w.addEventListener("close", function() {
            window.gsap && window.gsap.killTweensOf(w);
        }), document.getElementById("prevWork").addEventListener("click", function() {
            b > 0 && j(b - 1);
        }), document.getElementById("nextWork").addEventListener("click", function() {
            b < k.length - 1 && j(b + 1);
        }), document.addEventListener("keydown", function(e) {
            w.open && ("ArrowLeft" === e.key && b > 0 && (e.preventDefault(), j(b - 1)), "ArrowRight" === e.key && b < k.length - 1 && (e.preventDefault(), j(b + 1)));
        });
        try {
            var x = localStorage.getItem("site-theme");
            ("light" === x || "dark" === x) && document.documentElement.setAttribute("data-theme", x);
        } catch (e) {}
        document.getElementById("themeBtn").addEventListener("click", function() {
            var e = document.documentElement, t = "light" === e.getAttribute("data-theme") ? "dark" : "light";
            e.setAttribute("data-theme", t);
            try {
                localStorage.setItem("site-theme", t);
            } catch (e) {}
        });
        var B = document.getElementById("copyBtn");
        B.addEventListener("click", function() {
            var t = String(e.email || "");
            function n(e) {
                B.textContent = e ? "已复制 ✓" : "请手动复制", setTimeout(function() {
                    B.textContent = "复制邮箱";
                }, 1800);
            }
            function a() {
                var e = document.createElement("textarea");
                e.value = t, e.style.position = "fixed", e.style.opacity = "0", document.body.appendChild(e), e.select();
                var a = !1;
                try {
                    a = document.execCommand("copy");
                } catch (e) {}
                document.body.removeChild(e), n(a);
            }
            navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(t).then(function() {
                n(!0);
            }, function() {
                a();
            }) : a();
        });
        var A = document.getElementById("editor"), I = document.getElementById("edWorks"), L = document.getElementById("edStats"), editBtnEl = document.getElementById("editBtn");
        editBtnEl && "function" == typeof A.showModal ? (editBtnEl.addEventListener("click", function() {
            Object.keys(t = {
                name: (e = window.SITE_CONTENT || {}).name,
                monogram: e.monogram,
                role: e.role,
                status: e.status,
                statement: e.statement,
                highlight: e.highlight,
                intro: e.intro,
                now: e.now,
                about: e.about,
                skills: (e.skills || []).join("\n"),
                more: (e.more || []).join("\n"),
                email: e.email,
                footer: e.footer,
                l1label: e.links && e.links[0] && e.links[0].label,
                l1url: e.links && e.links[0] && e.links[0].url,
                l2label: e.links && e.links[1] && e.links[1].label,
                l2url: e.links && e.links[1] && e.links[1].url
            }).forEach(function(e) {
                var n = A.querySelector('[name="' + e + '"]');
                n && (n.value = null == t[e] ? "" : String(t[e]));
            }), function(e) {
                L.textContent = "";
                for(var t = Math.max(3, Array.isArray(e) ? e.length : 0), n = 0; n < t; n++){
                    var a = e && e[n] || {}, i = q("div", "ed-stat"), l = q("div", "ed-grid-3");
                    l.appendChild(O("sv", "数字", a.value)), l.appendChild(O("ss", "单位", a.suffix)), l.appendChild(O("sl", "说明", a.label)), i.appendChild(l), L.appendChild(i);
                }
            }(e.stats), function(e) {
                I.textContent = "";
                for(var t = Math.max(3, Array.isArray(e) ? e.length : 0), n = 0; n < t; n++){
                    var a = e && e[n] || {}, i = q("div", "ed-work");
                    i.appendChild(q("div", "ed-work-title", "作品 " + (n + 1)));
                    var l = q("div", "ed-grid");
                    l.appendChild(O("year", "年份", a.year)), l.appendChild(O("tag", "标签", a.tag)), l.appendChild(O("metric", "结果数字（如“3 周上线”）", a.metric)), l.appendChild(O("link", "项目网址（可选）", a.link)), l.appendChild(O("image", "截图路径（可选，如 images/1.png）", a.image)), i.appendChild(l), i.appendChild(O("title", "标题", a.title)), i.appendChild(O("summary", "一句话摘要", a.summary)), i.appendChild(O("detail", "详情说明", a.detail, 2)), I.appendChild(i);
                }
            }(e.works), A.showModal(), updateDialogLock();
            var e, t, n = A.querySelector('[name="name"]');
            n && n.focus();
        }), document.getElementById("closeBtn").addEventListener("click", function() {
            A.close();
        }), document.getElementById("cancelBtn").addEventListener("click", function() {
            A.close();
        }), A.addEventListener("click", function(e) {
            e.target === A && A.close();
        }), document.getElementById("downloadBtn").addEventListener("click", function() {
            var e, t, n, a = "/* 网站内容配置（由「编辑内容」生成）。 */\nwindow.SITE_CONTENT = " + JSON.stringify((e = [], Array.prototype.forEach.call(I.querySelectorAll(".ed-work"), function(t) {
                var n = function(e) {
                    return t.querySelector('[name="' + e + '"]').value.trim();
                };
                (n("title") || n("summary")) && e.push({
                    year: n("year"),
                    title: n("title"),
                    summary: n("summary"),
                    tag: n("tag"),
                    metric: n("metric"),
                    link: n("link"),
                    image: n("image"),
                    detail: n("detail")
                });
            }), t = [], Array.prototype.forEach.call(L.querySelectorAll(".ed-stat"), function(e) {
                var n = e.querySelector('[name="sv"]').value.trim(), a = e.querySelector('[name="ss"]').value.trim(), i = e.querySelector('[name="sl"]').value.trim();
                (n || i) && t.push({
                    value: n,
                    suffix: a,
                    label: i
                });
            }), n = [], R("l1label") && R("l1url") && n.push({
                label: R("l1label"),
                url: R("l1url")
            }), R("l2label") && R("l2url") && n.push({
                label: R("l2label"),
                url: R("l2url")
            }), {
                name: R("name"),
                monogram: R("monogram"),
                role: R("role"),
                statement: R("statement"),
                highlight: R("highlight"),
                intro: R("intro"),
                status: R("status"),
                now: R("now"),
                stats: t,
                about: R("about"),
                skills: R("skills").split(/\r?\n/).map(function(e) {
                    return e.trim();
                }).filter(Boolean),
                more: R("more").split(/\r?\n/).map(function(e) {
                    return e.trim();
                }).filter(Boolean),
                works: e,
                email: R("email"),
                links: n,
                footer: R("footer")
            }), null, 2) + ";\n", i = URL.createObjectURL(new Blob([
                a
            ], {
                type: "text/javascript;charset=utf-8"
            })), l = document.createElement("a");
            l.href = i, l.download = "content.js", document.body.appendChild(l), l.click(), document.body.removeChild(l), setTimeout(function() {
                URL.revokeObjectURL(i);
            }, 1500);
            var r = document.getElementById("downloadBtn");
            r.textContent = "已下载，覆盖 content.js 即可", setTimeout(function() {
                r.textContent = "下载配置";
            }, 2200);
        })) : editBtnEl && (editBtnEl.hidden = !0);
    }
    function updateDialogLock() {
        var d = document.documentElement, hasOpen = !!document.querySelector("dialog[open]");
        if (hasOpen) {
            if (!d.classList.contains("dlg-locked")) {
                window.__lockedScrollY = window.scrollY || 0;
                d.classList.add("dlg-locked");
                try { window.__lenis && window.__lenis.stop(); } catch (e) {}
            }
            return;
        }
        if (d.classList.contains("dlg-locked")) {
            d.classList.remove("dlg-locked");
            var yy = window.__lockedScrollY || 0;
            try {
                if (window.__lenis) window.__lenis.start(), window.__lenis.scrollTo(yy, {
                    immediate: !0,
                    force: !0
                });
                else window.scrollTo(0, yy);
            } catch (e) {
                try { window.scrollTo(0, yy); } catch (e2) {}
            }
        }
    }
    (function() {
        var dlgList = document.querySelectorAll("dialog");
        for (var k2 = 0; k2 < dlgList.length; k2++) {
            dlgList[k2].addEventListener("close", updateDialogLock);
            dlgList[k2].addEventListener("cancel", function() {
                setTimeout(updateDialogLock, 0);
            });
        }
        window.addEventListener("pagehide", function() {
            document.documentElement.classList.remove("dlg-locked");
            try { window.__lenis && window.__lenis.start(); } catch (e) {}
        });
    })();
    function T(e, t) {
        if (null != t && "" !== t) {
            var n = document.getElementById(e);
            n && (n.textContent = String(t));
        }
    }
    function M(e) {
        return String(null == e ? "" : e);
    }
    function N(e) {
        e && (e.hidden = !0);
    }
    function q(e, t, n) {
        var a = document.createElement(e);
        return t && (a.className = t), void 0 !== n && (a.textContent = n), a;
    }
    function buildMockup(e, t) {
        return function(e, t) {
            var n = q("div", "mockup mock-v" + t % 3);
            if (e.image) {
                n.className = "mockup has-img";
                var a = q("img", "mock-img");
                return a.src = M(e.image), a.alt = M(e.title), a.loading = "lazy", a.decoding = "async", a.addEventListener("error", function() {
                n.classList.remove("has-img"), a.remove();
            }), n.appendChild(a), n;
            }
            var i = t % 3;
            if (0 === i) {
                n.appendChild(q("div", "m0-ring"));
                var l = q("div", "m0-badge", M(e.tag || "FEATURED") + " \xb7 " + M(e.year)), r = q("div", "m0-title", M(e.title)), d = q("div", "m0-foot");
                d.appendChild(q("span", "", M(e.metric || e.summary))), d.appendChild(q("span", "m0-bar", "01 — CASE")), n.appendChild(l), n.appendChild(r), n.appendChild(d);
            } else if (1 === i) {
                var o = q("div", "m1-side");
                o.appendChild(q("div", "m1-logo"));
                for(var m = 0; m < 4; m++)o.appendChild(q("div", "m1-menu" + (0 === m ? " on" : "")));
                var c = q("div", "m1-main");
                c.appendChild(q("div", "m1-head", M(e.title)));
                var s = q("div", "m1-kpis");
                [
                    M(e.metric || "98%"),
                    "24/7",
                    "A+"
                ].forEach(function(e, t) {
                    var n = q("div", "m1-kpi");
                    n.appendChild(q("span", "m1-kv", e)), n.appendChild(q("span", "m1-kl", [
                        "指标",
                        "在线率",
                        "好评率"
                    ][t])), s.appendChild(n);
                }), c.appendChild(s);
                var p = document.createElementNS("http://www.w3.org/2000/svg", "svg");
                p.setAttribute("viewBox", "0 0 300 90"), p.setAttribute("class", "m1-chart"), p.setAttribute("preserveAspectRatio", "none"), p.innerHTML = '<path d="M0 72 L45 60 L90 63 L135 38 L180 44 L225 20 L300 8 L300 90 L0 90 Z" fill="currentColor" opacity="0.12"/><path d="M0 72 L45 60 L90 63 L135 38 L180 44 L225 20 L300 8" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>', c.appendChild(p), n.appendChild(o), n.appendChild(c);
            } else {
                var u = q("div", "m2-top");
                u.appendChild(q("span", "m2-idx", "CASE 0" + (t + 1))), u.appendChild(q("span", "m2-year", M(e.year))), n.appendChild(u);
                var h = q("div", "m2-card");
                h.appendChild(q("div", "m2-tag", M(e.tag))), h.appendChild(q("div", "m2-big", M(e.metric || "01"))), h.appendChild(q("div", "m2-t", M(e.title))), n.appendChild(h);
                var v = q("div", "m2-strip");
                n.appendChild(v);
            }
            return n;
        }(e, t);
    }
    function j(e) {
        var t = k[e];
        if (t) {
            b = e;
            var n = document.getElementById("workModal"), a = document.getElementById("modalMeta"), i = document.getElementById("modalBody");
            if (a.textContent = "", t.tag && a.appendChild(q("span", "m-tag", M(t.tag))), a.appendChild(q("span", "m-year", M(t.year))), T("modalTitle", t.title), i.textContent = "", t.metric && i.appendChild(q("p", "modal-metric", M(t.metric))), t.detail && i.appendChild(q("p", "", M(t.detail))), t.image) {
                var l = q("img");
                l.src = M(t.image), l.alt = M(t.title), l.loading = "lazy", l.decoding = "async", l.addEventListener("error", function() {
                l.remove();
            }), i.appendChild(l);
            }
            if (t.link && safeHref(t.link)) {
                var r = q("a", "btn btn-primary", "打开项目 ↗");
                r.href = safeHref(t.link), r.target = "_blank", r.rel = "noopener noreferrer", i.appendChild(r);
            }
            if (document.getElementById("modalNav").hidden = k.length < 2, T("modalIdx", e + 1 + " / " + k.length), document.getElementById("prevWork").disabled = 0 === e, document.getElementById("nextWork").disabled = e === k.length - 1, !n.open) {
                n.showModal(), updateDialogLock();
                var d = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
                window.gsap && !d && window.gsap.fromTo(n, {
                    opacity: 0,
                    scale: .97,
                    y: 12
                }, {
                    opacity: 1,
                    scale: 1,
                    y: 0,
                    duration: .25,
                    ease: "power3.out",
                    overwrite: "auto",
                    clearProps: "transform,opacity"
                });
            }
            document.getElementById("modalTitle").focus({
                preventScroll: !0
            });
        }
    }
    function O(e, t, n, a) {
        var i = document.createElement("label");
        i.appendChild(document.createTextNode(t));
        var l = document.createElement(a ? "textarea" : "input");
        return l.setAttribute("name", e), a ? l.setAttribute("rows", a) : l.setAttribute("type", "text"), l.value = null == n ? "" : String(n), i.appendChild(l), i;
    }
    function safeHref(u) {
        var s = String(null == u ? "" : u).trim();
        return /^(https?:\/\/|mailto:)/i.test(s) || /^[./]/.test(s) ? s : "";
    }
    function R(e) {
        var t = A.querySelector('[name="' + e + '"]');
        return t ? t.value.trim() : "";
    }
}();
