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
        var A = document.getElementById("editor"), I = document.getElementById("edWorks"), L = document.getElementById("edStats"), edLinksEl = document.getElementById("edLinks"), addLinkBtn = document.getElementById("addLinkBtn");
        var saveBtn = document.getElementById("saveBtn");
        var editStatus = document.getElementById("editStatus");
        var roleDialog = document.getElementById("roleDialog");
        var loginPanel = document.getElementById("loginPanel");
        var acctPanel = document.getElementById("acctPanel");
        var pwPanel = document.getElementById("pwPanel");
        var roleTitle = document.getElementById("roleTitle");
        var roleSub = document.getElementById("roleSub");
        var roleBtn = document.getElementById("roleBtn");
        var pwWarn = document.getElementById("pwWarn");
        var toastEl = document.getElementById("toast");
        var loginSubmit = document.getElementById("loginSubmit");
        var loginErr = document.getElementById("loginErr");
        var pwSubmit = document.getElementById("pwSubmit");
        var pwErr = document.getElementById("pwErr");
        var logoutBtn = document.getElementById("logoutBtn");
        var toastTimer = 0;
        var roleState = { role: "visitor", username: "", defaultPassword: false };
        var NOTICE_VISITOR = "当前为示例内容 — 管理员登录后可编辑并发布。";
        var NOTICE_ADMIN = "当前为示例内容 — 点「编辑内容」发布后即可消失。";
        var ICON_GUEST = '<svg class="role-icon" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="3.5"/><path d="M5.4 19.6c.8-3.3 3.4-5 6.6-5s5.8 1.7 6.6 5"/></svg>';
        var ICON_ADMIN = '<svg class="role-icon" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.2l6.8 2.5v5.4c0 4.3-2.8 7.7-6.8 9.4-4-1.7-6.8-5.1-6.8-9.4V5.7L12 3.2z"/><path d="M9.1 11.9l2 2 3.8-3.9"/></svg>';

        function toast(msg, kind) {
            if (!toastEl) return;
            toastEl.textContent = msg;
            toastEl.classList.toggle("is-err", kind === "err");
            toastEl.classList.add("show");
            clearTimeout(toastTimer);
            toastTimer = setTimeout(function() {
                toastEl.classList.remove("show");
            }, kind === "err" ? 4200 : 3000);
        }

        function api(path, opts) {
            opts = opts || {};
            var headers = { Accept: "application/json" };
            var init = { method: opts.method || "GET", headers: headers, credentials: "same-origin", cache: "no-store" };
            if (opts.body !== undefined) {
                headers["Content-Type"] = "application/json";
                init.body = JSON.stringify(opts.body);
            }
            if (init.method !== "GET") headers["X-Requested-With"] = "ps-admin";
            var ctrl = typeof AbortController === "function" ? new AbortController() : null;
            if (ctrl) init.signal = ctrl.signal;
            var timer = ctrl ? setTimeout(function() { ctrl.abort(); }, opts.timeoutMs || 20000) : 0;
            var clear = function() { if (timer) clearTimeout(timer); };
            return fetch("/api" + path, init).then(function(res) {
                return res.text().then(function(text) {
                    var data = {};
                    try {
                        data = text ? JSON.parse(text) : {};
                    } catch (err) {
                        data = {};
                    }
                    if (!res.ok) {
                        var e = new Error(data.error || (res.status === 429 ? "尝试次数过多，请稍后再试" : "请求失败，请稍后重试"));
                        e.status = res.status;
                        e.code = data.code || "";
                        throw e;
                    }
                    return data;
                });
            }).then(function(v) {
                clear();
                return v;
            }, function(err) {
                clear();
                if (err && err.name === "AbortError") {
                    var te = new Error("请求超时，请稍后重试");
                    te.status = 0;
                    te.code = "TIMEOUT";
                    throw te;
                }
                if (err && err.status) throw err;
                var ne = new Error("无法连接服务，请检查网络后重试");
                ne.status = 0;
                ne.code = "NETWORK";
                throw ne;
            });
        }

        function setBusy(btn, busy, label) {
            if (!btn) return;
            btn.disabled = !!busy;
            if (label) btn.textContent = label;
        }

        function animateDialog(dlg) {
            var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            window.gsap && !reduce && window.gsap.fromTo(dlg, { opacity: 0, scale: .97, y: 12 }, { opacity: 1, scale: 1, y: 0, duration: .25, ease: "power3.out", overwrite: "auto", clearProps: "transform,opacity" });
        }

        function applyRole() {
            var isAdmin = roleState.role === "admin";
            document.documentElement.setAttribute("data-role", isAdmin ? "admin" : "visitor");
            if (roleBtn) {
                roleBtn.classList.toggle("is-admin", isAdmin);
                roleBtn.setAttribute("aria-label", isAdmin ? "管理员模式 · 打开管理员面板" : "登录（当前为访客模式）");
                roleBtn.innerHTML = isAdmin ? ICON_ADMIN : ICON_GUEST;
                roleBtn.appendChild(document.createTextNode(isAdmin ? "管理员" : "登录"));
            }
            var notice = document.getElementById("demoNoticeText");
            if (notice) notice.textContent = isAdmin ? NOTICE_ADMIN : NOTICE_VISITOR;
            if (!isAdmin && A && A.open) A.close();
        }

        function refreshSession() {
            if (!/^https?:$/.test(location.protocol)) {
                if (roleBtn) roleBtn.hidden = true;
                applyRole();
                return Promise.resolve();
            }
            return api("/auth/session").then(function(data) {
                roleState = { role: data.authenticated ? "admin" : "visitor", username: data.username || "", defaultPassword: !!data.defaultPassword };
                applyRole();
            }, function() {
                roleState = { role: "visitor", username: "", defaultPassword: false };
                applyRole();
            });
        }

        function showRolePanel(panel, note) {
            if (!roleDialog) return;
            loginPanel.hidden = panel !== "login";
            acctPanel.hidden = panel !== "acct";
            pwPanel.hidden = panel !== "pw";
            if (panel === "login") {
                roleTitle.textContent = "登录";
                roleSub.textContent = "管理员登录入口，访客无需登录，直接浏览即可。";
                loginErr.textContent = note || "";
            } else if (panel === "acct") {
                roleTitle.textContent = "管理员模式";
                roleSub.textContent = "已登录 " + (roleState.username || "admin") + " · 仅你可修改并发布内容";
                pwWarn.hidden = !roleState.defaultPassword;
                setBusy(loginSubmit, false, "登录");
                setBusy(pwSubmit, false, "确认重置");
                setBusy(logoutBtn, false);
            } else {
                roleTitle.textContent = "重置密码";
                roleSub.textContent = "验证当前账号与密码后设置新密码";
                pwErr.textContent = note || "";
            }
        }

        function openRoleDialog(panel, focusName, note) {
            if (!roleDialog) return;
            showRolePanel(panel, note);
            if (!roleDialog.open) {
                roleDialog.showModal();
                updateDialogLock();
            }
            var root = panel === "login" ? loginPanel : panel === "pw" ? pwPanel : acctPanel;
            var target = focusName && root.querySelector('[name="' + focusName + '"]');
            if (!target && panel === "acct") target = document.getElementById("openEditBtn");
            target && target.focus();
        }

        roleBtn && roleBtn.addEventListener("click", function() {
            if (roleState.role === "admin") {
                openRoleDialog("acct");
            } else {
                loginPanel.reset();
                openRoleDialog("login", "username");
            }
        });

        if (roleDialog) {
            document.getElementById("roleClose").addEventListener("click", function() { roleDialog.close(); });
            document.getElementById("loginCancel").addEventListener("click", function() { roleDialog.close(); });
            document.getElementById("pwCancel").addEventListener("click", function() { showRolePanel("acct"); });
            document.getElementById("pwBack").addEventListener("click", function() {
                showRolePanel("acct");
                var back = document.getElementById("openEditBtn");
                back && back.focus();
            });
            roleDialog.addEventListener("click", function(ev) { ev.target === roleDialog && roleDialog.close(); });
            roleDialog.addEventListener("close", function() {
                loginPanel.reset();
                pwPanel.reset();
                loginErr.textContent = "";
                pwErr.textContent = "";
                setBusy(loginSubmit, false, "登录");
                setBusy(pwSubmit, false, "确认重置");
                setBusy(logoutBtn, false);
                restoreFocusIfLost();
            });
        }

        loginPanel && loginPanel.addEventListener("submit", function(ev) {
            ev.preventDefault();
            var u = loginPanel.elements.username.value.trim(), p = loginPanel.elements.password.value;
            if (!u || !p) {
                loginErr.textContent = "请输入账号和密码";
                (!u ? loginPanel.elements.username : loginPanel.elements.password).focus();
                return;
            }
            loginErr.textContent = "";
            setBusy(loginSubmit, true, "登录中…");
            api("/auth/login", { method: "POST", body: { username: u, password: p } }).then(function(data) {
                roleState = { role: "admin", username: data.username || u, defaultPassword: !!data.defaultPassword };
                applyRole();
                loginPanel.elements.password.value = "";
                openRoleDialog("acct");
            }, function(err) {
                loginErr.textContent = err && err.message ? err.message : "登录失败，请稍后重试";
                setBusy(loginSubmit, false, "登录");
                loginPanel.elements.password.select();
            });
        });

        pwPanel && pwPanel.addEventListener("submit", function(ev) {
            ev.preventDefault();
            var uname = pwPanel.elements.username.value.trim(), cur = pwPanel.elements.current.value, nw = pwPanel.elements.next.value, cf = pwPanel.elements.confirm.value;
            function fail(msg, field) {
                pwErr.textContent = msg;
                field && field.focus();
            }
            if (!uname || !cur || !nw) return fail("请填写账号、当前密码和新密码", !uname ? pwPanel.elements.username : (!cur ? pwPanel.elements.current : pwPanel.elements.next));
            if (nw.length < 6) return fail("新密码至少 6 位", pwPanel.elements.next);
            if (nw === cur) return fail("新密码不能与当前密码相同", pwPanel.elements.next);
            if (nw !== cf) return fail("两次输入的新密码不一致", pwPanel.elements.confirm);
            pwErr.textContent = "";
            setBusy(pwSubmit, true, "提交中…");
            api("/auth/password", { method: "POST", body: { username: uname, currentPassword: cur, newPassword: nw } }).then(function() {
                roleState.defaultPassword = false;
                roleDialog.close();
                toast("密码已重置，其他设备上的登录已失效");
            }, function(err) {
                if (err && err.status === 401 && (err.code === "UNAUTHENTICATED" || err.code === "SESSION_EXPIRED")) {
                    roleState = { role: "visitor", username: "", defaultPassword: false };
                    applyRole();
                    openRoleDialog("login", "username", "登录已失效，请重新登录");
                    return;
                }
                pwErr.textContent = err && err.message ? err.message : "重置失败，请稍后重试";
                setBusy(pwSubmit, false, "确认重置");
            });
        });

        document.getElementById("openEditBtn").addEventListener("click", function() {
            if (roleState.role !== "admin") {
                openRoleDialog("login", "username");
                return;
            }
            roleDialog.close();
            openEditor();
        });

        document.getElementById("openPwBtn").addEventListener("click", function() {
            pwPanel.reset();
            pwPanel.elements.username.value = roleState.username || "admin";
            showRolePanel("pw");
            pwPanel.elements.current.focus();
        });

        logoutBtn && logoutBtn.addEventListener("click", function() {
            setBusy(logoutBtn, true);
            api("/auth/logout", { method: "POST" }).then(function() {
                roleState = { role: "visitor", username: "", defaultPassword: false };
                applyRole();
                roleDialog.close();
                toast("已退出登录，当前为访客模式");
            }, function(err) {
                setBusy(logoutBtn, false);
                if (err && err.status) {
                    roleState = { role: "visitor", username: "", defaultPassword: false };
                    applyRole();
                    roleDialog.close();
                    toast("已退出登录，当前为访客模式");
                } else {
                    toast("退出失败，请检查网络后重试", "err");
                }
            });
        });

        function renderEditorStats(stats) {
            L.textContent = "";
            for (var t = Math.max(3, Array.isArray(stats) ? stats.length : 0), n = 0; n < t; n++) {
                var a = stats && stats[n] || {}, i = q("div", "ed-stat"), l = q("div", "ed-grid-3");
                l.appendChild(O("sv", "数字", a.value)), l.appendChild(O("ss", "单位", a.suffix)), l.appendChild(O("sl", "说明", a.label)), i.appendChild(l), L.appendChild(i);
            }
        }

        function renderEditorWorks(works) {
            I.textContent = "";
            for (var t = Math.max(3, Array.isArray(works) ? works.length : 0), n = 0; n < t; n++) {
                var a = works && works[n] || {}, i = q("div", "ed-work");
                i.appendChild(q("div", "ed-work-title", "作品 " + (n + 1)));
                var l = q("div", "ed-grid");
                l.appendChild(O("year", "年份", a.year)), l.appendChild(O("tag", "标签", a.tag)), l.appendChild(O("metric", "结果数字（如“3 周上线”）", a.metric)), l.appendChild(O("link", "项目网址（可选）", a.link)), l.appendChild(O("image", "截图路径（可选，如 images/1.png）", a.image)), i.appendChild(l), i.appendChild(O("title", "标题", a.title)), i.appendChild(O("summary", "一句话摘要", a.summary)), i.appendChild(O("detail", "详情说明", a.detail, 2)), I.appendChild(i);
            }
        }

        function openEditor() {
            if (roleState.role !== "admin") {
                openRoleDialog("login", "username");
                return;
            }
            if (!A || "function" != typeof A.showModal) return;
            var data = window.SITE_CONTENT || {};
            var values = {
                name: data.name,
                monogram: data.monogram,
                role: data.role,
                status: data.status,
                statement: data.statement,
                highlight: data.highlight,
                intro: data.intro,
                now: data.now,
                about: data.about,
                skills: (data.skills || []).join("\n"),
                more: (data.more || []).join("\n"),
                email: data.email,
                footer: data.footer
            };
            Object.keys(values).forEach(function(key) {
                var input = A.querySelector('[name="' + key + '"]');
                if (input) input.value = values[key] == null ? "" : String(values[key]);
            });
            renderEditorStats(data.stats);
            renderEditorWorks(data.works);
            renderEditorLinks(Array.isArray(data.links) ? data.links : []);
            setBusy(saveBtn, false, "保存并发布");
            if (editStatus) {
                editStatus.textContent = "";
                editStatus.classList.remove("is-err");
            }
            if (!A.open) {
                A.showModal();
                updateDialogLock();
                animateDialog(A);
            }
            var first = A.querySelector('[name="name"]');
            first && first.focus();
        }

        function readEditorLinks() {
            var out = [];
            if (!edLinksEl) return out;
            Array.prototype.forEach.call(edLinksEl.querySelectorAll(".ed-stat"), function(el) {
                out.push({ label: el.querySelector('[name="ll"]').value.trim(), url: el.querySelector('[name="lu"]').value.trim() });
            });
            return out;
        }

        function renderEditorLinks(links) {
            if (!edLinksEl) return;
            var list = Array.isArray(links) ? links : [];
            var count = Math.max(2, Math.min(6, list.length));
            edLinksEl.textContent = "";
            for (var n = 0; n < count; n++) {
                var a = list[n] || {}, i = q("div", "ed-stat");
                i.appendChild(O("ll", "外链 " + (n + 1) + " 名称", a.label));
                i.appendChild(O("lu", "外链 " + (n + 1) + " 网址", a.url));
                edLinksEl.appendChild(i);
            }
            if (addLinkBtn) addLinkBtn.disabled = count >= 6;
        }

        addLinkBtn && addLinkBtn.addEventListener("click", function() {
            var cur = readEditorLinks().slice(0, 5);
            cur.push({ label: "", url: "" });
            renderEditorLinks(cur);
            var rows = edLinksEl.querySelectorAll(".ed-stat");
            var last = rows[rows.length - 1];
            if (last) last.querySelector('[name="ll"]').focus();
        });

        function collectEditor() {
            var works = [], stats = [], links = [];
            Array.prototype.forEach.call(I.querySelectorAll(".ed-work"), function(el) {
                function val(name) {
                    return el.querySelector('[name="' + name + '"]').value.trim();
                }
                (val("title") || val("summary")) && works.push({
                    year: val("year"), title: val("title"), summary: val("summary"), tag: val("tag"),
                    metric: val("metric"), link: val("link"), image: val("image"), detail: val("detail")
                });
            });
            Array.prototype.forEach.call(L.querySelectorAll(".ed-stat"), function(el) {
                var v = el.querySelector('[name="sv"]').value.trim(), sfx = el.querySelector('[name="ss"]').value.trim(), lb = el.querySelector('[name="sl"]').value.trim();
                (v || lb) && stats.push({ value: v, suffix: sfx, label: lb });
            });
            readEditorLinks().forEach(function(l) {
                if (l.label && l.url) links.push(l);
            });
            return {
                name: R("name"), monogram: R("monogram"), role: R("role"), statement: R("statement"), highlight: R("highlight"), intro: R("intro"), status: R("status"), now: R("now"),
                stats: stats, about: R("about"),
                skills: R("skills").split(/\r?\n/).map(function(s) { return s.trim(); }).filter(Boolean),
                more: R("more").split(/\r?\n/).map(function(s) { return s.trim(); }).filter(Boolean),
                works: works, email: R("email"), links: links, footer: R("footer")
            };
        }

        function restoreFocusIfLost() {
            setTimeout(function() {
                if (document.querySelector("dialog[open]")) return;
                var a = document.activeElement;
                if (!a || a === document.body || (a.closest && a.closest("dialog"))) {
                    var b = document.getElementById("roleBtn");
                    b && b.focus();
                }
            }, 0);
        }

        if (A) {
            document.getElementById("closeBtn").addEventListener("click", function() { A.close(); });
            document.getElementById("cancelBtn").addEventListener("click", function() { A.close(); });
            A.addEventListener("click", function(ev) { ev.target === A && A.close(); });
            A.addEventListener("close", restoreFocusIfLost);
        }

        saveBtn && saveBtn.addEventListener("click", function() {
            if (saveBtn.disabled) return;
            if (roleState.role !== "admin") {
                A.close();
                openRoleDialog("login", "username", "请先登录管理员账号");
                return;
            }
            setBusy(saveBtn, true, "保存中…");
            if (editStatus) {
                editStatus.classList.remove("is-err");
                editStatus.textContent = "正在保存…";
            }
            api("/content", { method: "PUT", body: collectEditor() }).then(function() {
                if (editStatus) editStatus.textContent = "已保存，正在刷新…";
                try { sessionStorage.setItem("ps_flash", "已保存并发布 · 访客刷新即可看到"); } catch (err) {}
                location.reload();
            }, function(err) {
                if (err && err.status === 401) {
                    roleState = { role: "visitor", username: "", defaultPassword: false };
                    applyRole();
                    if (A.open) A.close();
                    openRoleDialog("login", "username", "登录已失效，请重新登录后再保存");
                    return;
                }
                setBusy(saveBtn, false, "保存并发布");
                if (editStatus) {
                    editStatus.textContent = err && err.message ? err.message : "保存失败，请稍后重试";
                    editStatus.classList.add("is-err");
                } else {
                    toast(err && err.message ? err.message : "保存失败，请稍后重试", "err");
                }
            });
        });

        refreshSession().then(function() {
            var flash = "";
            try {
                flash = sessionStorage.getItem("ps_flash") || "";
                sessionStorage.removeItem("ps_flash");
            } catch (err) {}
            if (flash) toast(flash);
        });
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
