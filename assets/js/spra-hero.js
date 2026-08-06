/* ==============================================================
   SPRA 3D Hero â€” WebGL wave + stack (ported from hero.html)
   Targets #spra-hero on the production page.
   ============================================================== */
(function () {
    "use strict";
    var sec = document.getElementById('spra-hero');
    if (!sec) return;

    var stage = sec.querySelector('.stage');
    var h1 = sec.querySelector('h1');
    var MOTION = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ---------- wave headline split ---------- */
    sec.querySelectorAll('.wave-text').forEach(function (el) {
        var txt = el.textContent;
        el.setAttribute('aria-label', txt);
        el.textContent = '';
        txt.split('').forEach(function (ch) {
            var s = document.createElement('span');
            s.textContent = ch === ' ' ? '\u00A0' : ch;
            el.appendChild(s);
        });
    });

    var mx = 0, my = 0, tmx = 0, tmy = 0;
    window.addEventListener('pointermove', function (e) {
        tmx = (e.clientX / innerWidth - .5) * 2;
        tmy = (e.clientY / innerHeight - .5) * 2;
    }, { passive: true });

    /* ==========================================================
       WebGL wave + stack (only when Three.js is available)
       ========================================================== */
    if (typeof THREE !== 'undefined' && stage) {
    var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
    var ease = function (p) { return p * p * (3 - 2 * p); };
    var lerp = function (a, b, t) { return a + (b - a) * t; };
    function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var x = Math.imul(a ^ a >>> 15, 1 | a); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; }; }

    /* ---------- circuit texture generator ---------- */
    function circuitTexture(seed) {
        var s = 512, c = document.createElement('canvas');
        c.width = c.height = s;
        var x = c.getContext('2d'), rnd = mulberry32(seed), step = s / 8;
        x.clearRect(0, 0, s, s);
        x.fillStyle = 'rgba(14,39,105,.16)';
        for (var gx = 0; gx < 8; gx++) for (var gy = 0; gy < 8; gy++) {
            x.beginPath(); x.arc((gx + .5) * step, (gy + .5) * step, 1.6, 0, 7); x.fill();
        }
        for (var k = 0; k < 13; k++) {
            var px = (Math.floor(rnd() * 8) + .5) * step, py = (Math.floor(rnd() * 8) + .5) * step;
            x.strokeStyle = 'rgba(14,39,105,.85)'; x.lineWidth = 3; x.lineCap = 'round'; x.lineJoin = 'round';
            x.beginPath(); x.moveTo(px, py);
            var segs = 3 + Math.floor(rnd() * 4);
            for (var sg = 0; sg < segs; sg++) {
                var len = (1 + Math.floor(rnd() * 3)) * step * (rnd() < .5 ? -1 : 1);
                if (rnd() < .5) px = clamp(px + len, step / 2, s - step / 2); else py = clamp(py + len, step / 2, s - step / 2);
                x.lineTo(px, py);
            }
            x.stroke();
            x.fillStyle = '#1351d8';
            x.beginPath(); x.arc(px, py, 5, 0, 7); x.fill();
            x.strokeStyle = 'rgba(19,81,216,.5)'; x.lineWidth = 2;
            x.beginPath(); x.arc(px, py, 10, 0, 7); x.stroke();
        }
        for (var c2 = 0; c2 < 3; c2++) {
            var w = step * (1.1 + rnd() * .9), h = step * (.7 + rnd() * .7);
            var cx = rnd() * (s - w - step) + step / 2, cy = rnd() * (s - h - step) + step / 2;
            x.fillStyle = 'rgba(19,81,216,.13)'; x.fillRect(cx, cy, w, h);
            x.strokeStyle = 'rgba(14,39,105,.7)'; x.lineWidth = 2.5; x.strokeRect(cx, cy, w, h);
            x.lineWidth = 2;
            var pins = Math.floor(w / 12);
            for (var pi = 1; pi < pins; pi++) {
                var px2 = cx + pi * (w / pins);
                x.beginPath(); x.moveTo(px2, cy); x.lineTo(px2, cy - 7); x.stroke();
                x.beginPath(); x.moveTo(px2, cy + h); x.lineTo(px2, cy + h + 7); x.stroke();
            }
        }
        var t = new THREE.CanvasTexture(c);
        t.anisotropy = 8;
        return t;
    }

    /* ---------- scene ---------- */
    var scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0xf5f8ff, 12, 36);
    var cam = new THREE.PerspectiveCamera(46, 1, .1, 120);
    var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8));
    renderer.domElement.className = 'webgl';
    stage.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xffffff, 0xdfe7f7, 1.0));
    var dir = new THREE.DirectionalLight(0xffffff, .8);
    dir.position.set(-5, 9, 6);
    scene.add(dir);

    /* --- dot wave field --- */
    var dGeo = new THREE.PlaneGeometry(60, 60, 88, 88);
    dGeo.rotateX(-Math.PI / 2);
    var dPos = dGeo.attributes.position, dCount = dPos.count;
    var dCol = new Float32Array(dCount * 3);
    dGeo.setAttribute('color', new THREE.BufferAttribute(dCol, 3));
    scene.add(new THREE.Points(dGeo, new THREE.PointsMaterial({ size: .055, vertexColors: true, transparent: true, opacity: .95, depthWrite: false })));
    var cBase = new THREE.Color(0xb8c6e2), cPeak = new THREE.Color(0x1351d8), cTmp = new THREE.Color();

    function fieldWave(x, z, t, e) {
        var d = Math.sqrt(x * x + z * z);
        return Math.sin(x * .5 + t * 1.4) + Math.cos(z * .45 - t * 1.1) + Math.sin((x + z) * .32 + t * .7)
            + Math.sin(d * .7 - t * 1.9) * (.5 + e * 1.3) * Math.exp(-d * .09);
    }

    /* --- the stack --- */
    var stack = new THREE.Group();
    stack.position.y = 2.3;
    scene.add(stack);
    var L = 7, layers = [], cA = new THREE.Color(0xccd8f0), cB = new THREE.Color(0x1351d8);

    function layerWave(x, z, t, i, e) {
        var amp = (.5 + e * .45) * .24;
        return Math.sin(x * .85 + t * 1.25 + i * .75) * amp * .55 + Math.cos(z * .75 - t * 1.05 + i * .55) * amp * .45;
    }
    function layerY(i, e) { return (i - 3) * (.4 + e * .62); }

    for (var i = 0; i < L; i++) {
        var g = new THREE.PlaneGeometry(5.6, 5.6, 36, 36);
        g.rotateX(-Math.PI / 2);
        var base = new THREE.Mesh(g, new THREE.MeshStandardMaterial({
            color: cA.clone().lerp(cB, i / (L - 1)), transparent: true, opacity: .55,
            side: THREE.DoubleSide, roughness: .8, metalness: 0, depthWrite: false
        }));
        base.renderOrder = i * 2;
        var overlay = new THREE.Mesh(g, new THREE.MeshBasicMaterial({
            map: circuitTexture(100 + i * 37), transparent: true, opacity: .9,
            side: THREE.DoubleSide, depthWrite: false
        }));
        overlay.position.y = .02;
        overlay.renderOrder = i * 2 + 1;
        base.add(overlay);
        stack.add(base);
        layers.push(base);
    }

    /* 3D chips riding the layers */
    var chips = [];
    var chipGeo = new THREE.BoxGeometry(.5, .14, .34);
    var chipInk = new THREE.MeshStandardMaterial({ color: 0x0e2769, roughness: .4, metalness: .3 });
    var chipAcc = new THREE.MeshStandardMaterial({ color: 0x1351d8, roughness: .35, metalness: .2, emissive: 0x1351d8, emissiveIntensity: .25 });
    [1, 2, 3, 4, 5].forEach(function (li) {
        var rnd = mulberry32(li * 99);
        for (var k = 0; k < 2; k++) {
            var m = new THREE.Mesh(chipGeo, k === 1 && li === 3 ? chipAcc : chipInk);
            var cx = (rnd() - .5) * 3.6, cz = (rnd() - .5) * 3.6;
            m.position.set(cx, 0, cz);
            m.rotation.y = rnd() * Math.PI;
            stack.add(m);
            chips.push({ m: m, x: cx, z: cz, li: li });
        }
    });

    /* vias â€” light lines stitching layers together */
    var VK = 16, vPos = new Float32Array(VK * 6), vMeta = [];
    var rndV = mulberry32(7);
    for (var v = 0; v < VK; v++) {
        var vx = (rndV() - .5) * 4.4, vz = (rndV() - .5) * 4.4, a = Math.floor(rndV() * 6);
        vMeta.push({ x: vx, z: vz, a: a, b: a + 1 });
    }
    var vGeo = new THREE.BufferGeometry();
    vGeo.setAttribute('position', new THREE.BufferAttribute(vPos, 3));
    stack.add(new THREE.LineSegments(vGeo, new THREE.LineBasicMaterial({ color: 0x1351d8, transparent: true, opacity: .5 })));

    /* pulse beacon on top */
    var beacon = new THREE.Mesh(new THREE.IcosahedronGeometry(.16, 1),
        new THREE.MeshStandardMaterial({ color: 0x1351d8, emissive: 0x1351d8, emissiveIntensity: .9, roughness: .3 }));
    stack.add(beacon);

    /* ---------- UI refs ---------- */
    var lis = Array.prototype.slice.call(sec.querySelectorAll('.layer'));
    var fill = sec.querySelector('.js-fill'), num = sec.querySelector('.js-num');
    var lastIdx = -1;

    /* ---------- frame update ---------- */
    function update(t, p) {
        var e = ease(p);

        for (var i = 0; i < dCount; i++) {
            var x = dPos.getX(i), z = dPos.getZ(i);
            var w = fieldWave(x, z, t, e);
            dPos.setY(i, w * (.35 + e * .75));
            var n = clamp((w + 4) / 8, 0, 1);
            cTmp.copy(cBase).lerp(cPeak, Math.pow(n, 1.6));
            dCol[i * 3] = cTmp.r; dCol[i * 3 + 1] = cTmp.g; dCol[i * 3 + 2] = cTmp.b;
        }
        dPos.needsUpdate = true;
        dGeo.attributes.color.needsUpdate = true;

        for (var li = 0; li < L; li++) {
            var arr = layers[li].geometry.attributes.position;
            for (var j = 0; j < arr.count; j++) {
                arr.array[j * 3 + 1] = layerWave(arr.getX(j), arr.getZ(j), t, li, e);
            }
            arr.needsUpdate = true;
            layers[li].position.y = layerY(li, e);
            layers[li].material.opacity = .5 + e * .25;
        }
        stack.rotation.y = t * .06 + e * .85;

        chips.forEach(function (c) {
            c.m.position.y = layerY(c.li, e) + layerWave(c.x, c.z, t, c.li, e) + .1;
        });

        for (var vk = 0; vk < VK; vk++) {
            var vm = vMeta[vk];
            var ya = layerY(vm.a, e) + layerWave(vm.x, vm.z, t, vm.a, e);
            var yb = layerY(vm.b, e) + layerWave(vm.x, vm.z, t, vm.b, e);
            vPos[vk * 6] = vm.x; vPos[vk * 6 + 1] = ya; vPos[vk * 6 + 2] = vm.z;
            vPos[vk * 6 + 3] = vm.x; vPos[vk * 6 + 4] = yb; vPos[vk * 6 + 5] = vm.z;
        }
        vGeo.attributes.position.needsUpdate = true;

        beacon.position.y = layerY(6, e) + layerWave(0, 0, t, 6, e) + .34;
        beacon.scale.setScalar(1 + Math.sin(t * 2.4) * .18);
        beacon.rotation.y = t * .8;

        cam.position.set(mx * .8, lerp(9, 3.2, e), lerp(13.5, 7.6, e));
        cam.lookAt(0, lerp(1.2, 2.3, e), 0);

        var idx = Math.min(3, Math.floor(e * 3.999));
        if (idx !== lastIdx) {
            lis.forEach(function (li, k) { li.classList.toggle('on', k === idx); });
            lastIdx = idx;
        }
        if (fill) fill.style.width = (e * 100) + '%';
        if (num) num.textContent = String(Math.round(e * 100)).padStart(3, '0') + '%';

        if (MOTION && h1 && h1.classList.contains('ready')) {
            var f = clamp(performance.now() / 1000 - (+h1.dataset.rt || 0), 0, 1);
            if (f > 0) {
                var chars = h1.querySelectorAll('.wave-text span');
                for (var c = 0; c < chars.length; c++) {
                    chars[c].style.transform = 'translate3d(0,' + (Math.sin(t * 2.3 + c * .38) * 3.5 * f).toFixed(2) + 'px,0)';
                }
            }
        }
    }

    /* ---------- loop / resize ---------- */
    var clock = new THREE.Clock();
    (function tick() {
        var t = clock.getElapsedTime() * (MOTION ? 1 : .12);
        mx += (tmx - mx) * .05;
        my += (tmy - my) * .05;
        var travel = sec.offsetHeight - innerHeight;
        var p = clamp(-sec.getBoundingClientRect().top / travel, 0, 1);
        update(t, p);
        renderer.render(scene, cam);
        requestAnimationFrame(tick);
    })();

    function resize() {
        var w = stage.clientWidth, h = stage.clientHeight;
        renderer.setSize(w, h);
        cam.aspect = w / h;
        cam.updateProjectionMatrix();
    }
    window.addEventListener('resize', resize);
    resize();

    } /* end WebGL guard */

    /* ---------- reveals ---------- */
    var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
            if (en.isIntersecting) {
                en.target.classList.add('in');
                if (en.target.classList.contains('wave-text')) {
                    var spans = en.target.querySelectorAll('span');
                    spans.forEach(function (s, i) { s.style.transitionDelay = (i * .035) + 's'; });
                    setTimeout(function () {
                        h1.classList.add('ready');
                        h1.dataset.rt = performance.now() / 1000;
                    }, 900 + spans.length * 35);
                }
                io.unobserve(en.target);
            }
        });
    }, { threshold: .15 });
    sec.querySelectorAll('[data-reveal],.wave-text').forEach(function (el) { io.observe(el); });
})();
