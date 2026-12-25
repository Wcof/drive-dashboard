(() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __esm = (fn2, res, err) => function __init() {
    if (err) throw err[0];
    try {
      return fn2 && (res = (0, fn2[__getOwnPropNames(fn2)[0]])(fn2 = 0)), res;
    } catch (e) {
      throw err = [e], e;
    }
  };
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };

  // safety-dashboard/site-model.js
  function projectSite(coords, flat, orbit) {
    if (!Array.isArray(coords) || coords.length !== 2 || !coords.every(Number.isFinite)) return null;
    const u = (coords[0] - WEST) / (EAST - WEST);
    const v = (coords[1] - NORTH) / (SOUTH - NORTH);
    if (u < 0 || u > 1 || v < 0 || v > 1) return null;
    const x = (u - 0.5) * 1e3;
    const yawOffset = orbit?.yaw ?? 0;
    const elevation = orbit?.elevation ?? ELEVATION;
    if (flat) {
      const y = (v - 0.5) * FLAT_DEPTH;
      const c = Math.cos(yawOffset), s = Math.sin(yawOffset);
      return { x: x * c - y * s, y: x * s + y * c };
    }
    const z = (v - 0.5) * DEPTH;
    const yaw = YAW + yawOffset;
    return {
      x: x * Math.cos(yaw) - z * Math.sin(yaw),
      y: (x * Math.sin(yaw) + z * Math.cos(yaw)) * Math.sin(elevation)
    };
  }
  function getLayers(ui2) {
    const patrol = ui2.mode !== "work";
    const work = ui2.mode !== "patrol";
    return {
      ...ui2,
      points: patrol && ui2.points,
      route: patrol && ui2.route,
      work: work && ui2.work,
      zones: work && ui2.zones
    };
  }
  function getSiteFeatures(data, coords) {
    const routes = Object.entries(data.tasks).map(([id2, task]) => ({
      ...task,
      id: id2,
      kind: "route",
      name: task.taskName,
      status: PATROL_STATUS[task.state],
      coords: task.robotCoords || task.path?.[0] || task.futurePath?.[0]
    }));
    const points = Object.entries(data.taskHierarchy).flatMap(
      ([taskId, task]) => task.inspectionPoints.map((point) => ({
        ...point,
        kind: "point",
        coords: coords[point.id],
        taskId,
        area: point.id.slice(3, 4)
      }))
    );
    const work = data.workTickets.map((ticket) => {
      const point = points.find((p) => p.id === ticket.pointId);
      const task = data.tasks[point?.taskId];
      return {
        ...ticket,
        kind: "work",
        point,
        coords: point?.coords,
        status: WORK_STATUS[ticket.state],
        robot: ticket.robotId || task?.bot,
        method: ticket.robotId ? "\u6307\u5B9A\u673A\u5668\u4EBA\u5DE1\u68C0" : "\u8DDF\u968F\u65E5\u5E38\u5DE1\u68C0",
        route: ticket.robotId ? null : task?.taskName
      };
    });
    const robots = data.robots.map((r) => ({ ...r, kind: "robot", name: r.task }));
    const docks = data.docks.map((d) => ({ ...d, kind: "dock" }));
    const aps = data.apDevices.map((ap2) => ({ ...ap2, kind: "ap" }));
    const alerts = data.alerts.filter((a) => ["\u672A\u786E\u8BA4", "\u5F85\u590D\u6838"].includes(a.state)).map((a) => ({ ...a, kind: "alert", name: a.device }));
    return [...robots, ...docks, ...points, ...aps, ...alerts, ...routes, ...work];
  }
  function visibleFeatures(features, ui2) {
    const layers = getLayers(ui2);
    return features.filter((feature) => {
      switch (feature.kind) {
        case "work":
          return (layers.work || layers.zones) && (layers.workStatus === "all" || feature.state === layers.workStatus);
        case "route":
          return layers.route;
        case "robot":
          return layers.robots;
        case "dock":
          return layers.docks;
        case "alert":
          return layers.alerts;
        case "ap":
          return layers.aps && layers.pointAreas[feature.area];
        case "point":
          return layers.points && layers.pointAreas[feature.area];
        default:
          return false;
      }
    });
  }
  function searchSite(features, type, text) {
    const query2 = text.trim().toLowerCase();
    if (!query2) return null;
    const candidates = features.filter((item) => type === "all" || item.kind === type);
    return candidates.find((item) => item.id.toLowerCase() === query2) || candidates.find(
      (item) => [item.id, item.name, item.ticketNo, item.point?.name, item.pointId, item.robot, item.bot, item.areaName].some((field) => field?.toLowerCase().includes(query2))
    );
  }
  var WEST, EAST, NORTH, SOUTH, DEPTH, FLAT_DEPTH, YAW, ELEVATION, siteCoord, WORK_STATUS, PATROL_STATUS;
  var init_site_model = __esm({
    "safety-dashboard/site-model.js"() {
      WEST = 121.4688;
      EAST = 121.4794;
      NORTH = 31.2356;
      SOUTH = 31.2264;
      DEPTH = 800;
      FLAT_DEPTH = 1e3 * 1558 / 2690;
      YAW = 23 * Math.PI / 180;
      ELEVATION = 41 * Math.PI / 180;
      siteCoord = (x, y) => [
        +(WEST + (EAST - WEST) * x).toFixed(6),
        +(NORTH + (SOUTH - NORTH) * y).toFixed(6)
      ];
      WORK_STATUS = { guarding: "\u770B\u62A4\u4E2D", pending: "\u5F85\u6267\u884C", completed: "\u5DF2\u5B8C\u6210" };
      PATROL_STATUS = { running: "\u6267\u884C\u4E2D", pending: "\u5F85\u6267\u884C", completed: "\u5DF2\u5B8C\u6210" };
    }
  });

  // safety-dashboard/vendor/three.js
  function sh(i12) {
    for (let t = i12.length - 1; t >= 0; --t) if (i12[t] >= 65535) return true;
    return false;
  }
  function ah(i12) {
    return ArrayBuffer.isView(i12) && !(i12 instanceof DataView);
  }
  function Wi(i12) {
    return document.createElementNS("http://www.w3.org/1999/xhtml", i12);
  }
  function fc() {
    let i12 = Wi("canvas");
    return i12.style.display = "block", i12;
  }
  function Po(...i12) {
    let t = "THREE." + i12.shift();
    bi ? bi("log", t, ...i12) : console.log(t, ...i12);
  }
  function pc(i12) {
    let t = i12[0];
    if (typeof t == "string" && t.startsWith("TSL:")) {
      let e = i12[1];
      e && e.isStackTrace ? i12[0] += " " + e.getLocation() : i12[1] = 'Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.';
    }
    return i12;
  }
  function Pt(...i12) {
    i12 = pc(i12);
    let t = "THREE." + i12.shift();
    if (bi) bi("warn", t, ...i12);
    else {
      let e = i12[0];
      e && e.isStackTrace ? console.warn(e.getError(t)) : console.warn(t, ...i12);
    }
  }
  function Ct(...i12) {
    i12 = pc(i12);
    let t = "THREE." + i12.shift();
    if (bi) bi("error", t, ...i12);
    else {
      let e = i12[0];
      e && e.isStackTrace ? console.error(e.getError(t)) : console.error(t, ...i12);
    }
  }
  function cn(...i12) {
    let t = i12.join(" ");
    t in al || (al[t] = true, Pt(...i12));
  }
  function mc(i12, t, e) {
    return new Promise(function(n, s) {
      function r() {
        switch (i12.clientWaitSync(t, i12.SYNC_FLUSH_COMMANDS_BIT, 0)) {
          case i12.WAIT_FAILED:
            s();
            break;
          case i12.TIMEOUT_EXPIRED:
            setTimeout(r, e);
            break;
          default:
            n();
        }
      }
      setTimeout(r, e);
    });
  }
  function ps() {
    let i12 = Math.random() * 4294967295 | 0, t = Math.random() * 4294967295 | 0, e = Math.random() * 4294967295 | 0, n = Math.random() * 4294967295 | 0;
    return (Me[i12 & 255] + Me[i12 >> 8 & 255] + Me[i12 >> 16 & 255] + Me[i12 >> 24 & 255] + "-" + Me[t & 255] + Me[t >> 8 & 255] + "-" + Me[t >> 16 & 15 | 64] + Me[t >> 24 & 255] + "-" + Me[e & 63 | 128] + Me[e >> 8 & 255] + "-" + Me[e >> 16 & 255] + Me[e >> 24 & 255] + Me[n & 255] + Me[n >> 8 & 255] + Me[n >> 16 & 255] + Me[n >> 24 & 255]).toLowerCase();
  }
  function Xt(i12, t, e) {
    return Math.max(t, Math.min(e, i12));
  }
  function oh(i12, t) {
    return (i12 % t + t) % t;
  }
  function Ca(i12, t, e) {
    return (1 - e) * i12 + e * t;
  }
  function xa(i12) {
    return Math.pow(2, Math.floor(Math.log2(i12)));
  }
  function Lo(i12) {
    switch (i12.constructor) {
      case Uint32Array:
        return 4294967295;
      case Uint16Array:
        return 65535;
      case Uint8Array:
      case Uint8ClampedArray:
        return 255;
      case Int32Array:
        return 2147483647;
      case Int16Array:
        return 32767;
      case Int8Array:
        return 127;
      default:
        return;
    }
  }
  function lh(i12, t) {
    if (t.constructor === Float32Array || typeof Float16Array < "u" && t.constructor === Float16Array) return i12;
    let e = Lo(t);
    if (e === void 0) throw new Error("THREE.MathUtils: Invalid component type.");
    return Math.max(i12 / e, -1);
  }
  function ch(i12, t) {
    if (t.constructor === Float32Array || typeof Float16Array < "u" && t.constructor === Float16Array) return i12;
    let e = Lo(t);
    if (e === void 0) throw new Error("THREE.MathUtils: Invalid component type.");
    return Math.round(i12 * e);
  }
  function hh() {
    let i12 = { enabled: true, workingColorSpace: Gi, spaces: {}, convert: function(s, r, a) {
      return this.enabled === false || r === a || !r || !a || (this.spaces[r].transfer === Zt && (s.r = An(s.r), s.g = An(s.g), s.b = An(s.b)), this.spaces[r].primaries !== this.spaces[a].primaries && (s.applyMatrix3(this.spaces[r].toXYZ), s.applyMatrix3(this.spaces[a].fromXYZ)), this.spaces[a].transfer === Zt && (s.r = yi(s.r), s.g = yi(s.g), s.b = yi(s.b))), s;
    }, workingToColorSpace: function(s, r) {
      return this.convert(s, this.workingColorSpace, r);
    }, colorSpaceToWorking: function(s, r) {
      return this.convert(s, r, this.workingColorSpace);
    }, getPrimaries: function(s) {
      return this.spaces[s].primaries;
    }, getTransfer: function(s) {
      return s === In ? Hi : this.spaces[s].transfer;
    }, getToneMappingMode: function(s) {
      return this.spaces[s].outputColorSpaceConfig.toneMappingMode || "standard";
    }, getLuminanceCoefficients: function(s, r = this.workingColorSpace) {
      return s.fromArray(this.spaces[r].luminanceCoefficients);
    }, define: function(s) {
      Object.assign(this.spaces, s);
    }, _getMatrix: function(s, r, a) {
      return s.copy(this.spaces[a].fromXYZ).multiply(this.spaces[r].toXYZ);
    }, _getDrawingBufferColorSpace: function(s) {
      return this.spaces[s].outputColorSpaceConfig.drawingBufferColorSpace;
    }, _getUnpackColorSpace: function(s = this.workingColorSpace) {
      return this.spaces[s].workingColorSpaceConfig.unpackColorSpace;
    } }, t = [0.64, 0.33, 0.3, 0.6, 0.15, 0.06], e = [0.2126, 0.7152, 0.0722], n = [0.3127, 0.329];
    return i12.define({ [Gi]: { primaries: t, whitePoint: n, transfer: Hi, toXYZ: ll, fromXYZ: cl, luminanceCoefficients: e, workingColorSpaceConfig: { unpackColorSpace: Ne }, outputColorSpaceConfig: { drawingBufferColorSpace: Ne } }, [Ne]: { primaries: t, whitePoint: n, transfer: Zt, toXYZ: ll, fromXYZ: cl, luminanceCoefficients: e, outputColorSpaceConfig: { drawingBufferColorSpace: Ne } } }), i12;
  }
  function An(i12) {
    return i12 < 0.04045 ? i12 * 0.0773993808 : Math.pow(i12 * 0.9478672986 + 0.0521327014, 2.4);
  }
  function yi(i12) {
    return i12 < 31308e-7 ? i12 * 12.92 : 1.055 * Math.pow(i12, 0.41666) - 0.055;
  }
  function La(i12) {
    return typeof HTMLImageElement < "u" && i12 instanceof HTMLImageElement || typeof HTMLCanvasElement < "u" && i12 instanceof HTMLCanvasElement || typeof ImageBitmap < "u" && i12 instanceof ImageBitmap ? rr.getDataURL(i12) : i12.data ? { data: Array.from(i12.data), width: i12.width, height: i12.height, type: i12.data.constructor.name } : (Pt("Texture: Unable to serialize Texture."), {});
  }
  function Oa(i12, t, e) {
    return e < 0 && (e += 1), e > 1 && (e -= 1), e < 1 / 6 ? i12 + (t - i12) * 6 * e : e < 1 / 2 ? t : e < 2 / 3 ? i12 + (t - i12) * 6 * (2 / 3 - e) : i12;
  }
  function Xa(i12, t, e, n, s) {
    for (let r = 0, a = i12.length - 3; r <= a; r += 3) {
      $n.fromArray(i12, r);
      let o = s.x * Math.abs($n.x) + s.y * Math.abs($n.y) + s.z * Math.abs($n.z), l = t.dot($n), c = e.dot($n), h = n.dot($n);
      if (Math.max(-Math.max(l, c, h), Math.min(l, c, h)) > o) return false;
    }
    return true;
  }
  function wh(i12, t, e, n, s, r, a, o) {
    let l;
    if (t.side === we ? l = n.intersectTriangle(a, r, s, true, o) : l = n.intersectTriangle(s, r, a, t.side === Gn, o), l === null) return null;
    Bs.copy(o), Bs.applyMatrix4(i12.matrixWorld);
    let c = e.ray.origin.distanceTo(Bs);
    return c < e.near || c > e.far ? null : { distance: c, point: Bs.clone(), object: i12 };
  }
  function zs(i12, t, e, n, s, r, a, o, l, c) {
    i12.getVertexAttribute("position", o, Ps), i12.getVertexAttribute("position", l, Ls), i12.getVertexAttribute("position", c, Ds);
    let h = wh(i12, t, e, n, Ps, Ls, Ds, bl);
    if (h) {
      let m = new k();
      Yi.getBarycoord(bl, Ps, Ls, Ds, m), s && (i12.getVertexAttribute("uv", o, Ns), i12.getVertexAttribute("uv", l, Us), i12.getVertexAttribute("uv", c, Fs), h.uv = new Bt().addScaledVector(Ns, m.x).addScaledVector(Us, m.y).addScaledVector(Fs, m.z)), r && (i12.getVertexAttribute("uv1", o, Ns), i12.getVertexAttribute("uv1", l, Us), i12.getVertexAttribute("uv1", c, Fs), h.uv1 = new Bt().addScaledVector(Ns, m.x).addScaledVector(Us, m.y).addScaledVector(Fs, m.z)), a && (i12.getVertexAttribute("normal", o, yl), i12.getVertexAttribute("normal", l, Ml), i12.getVertexAttribute("normal", c, Sl), h.normal = new k().addScaledVector(yl, m.x).addScaledVector(Ml, m.y).addScaledVector(Sl, m.z), h.normal.dot(n.direction) > 0 && h.normal.multiplyScalar(-1));
      let d = { a: o, b: l, c, normal: new k(), materialIndex: 0 };
      Yi.getNormal(Ps, Ls, Ds, d.normal), h.face = d, h.barycoord = m;
    }
    return h;
  }
  function ri(i12) {
    let t = {};
    for (let e in i12) {
      t[e] = {};
      for (let n in i12[e]) {
        let s = i12[e][n];
        if (wl(s)) s.isRenderTargetTexture ? (Pt("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."), t[e][n] = null) : t[e][n] = s.clone();
        else if (Array.isArray(s)) if (wl(s[0])) {
          let r = [];
          for (let a = 0, o = s.length; a < o; a++) r[a] = s[a].clone();
          t[e][n] = r;
        } else t[e][n] = s.slice();
        else t[e][n] = s;
      }
    }
    return t;
  }
  function be(i12) {
    let t = {};
    for (let e = 0; e < i12.length; e++) {
      let n = ri(i12[e]);
      for (let s in n) t[s] = n[s];
    }
    return t;
  }
  function wl(i12) {
    return i12 && (i12.isColor || i12.isMatrix3 || i12.isMatrix4 || i12.isVector2 || i12.isVector3 || i12.isVector4 || i12.isTexture || i12.isQuaternion);
  }
  function Ih(i12) {
    let t = [];
    for (let e = 0; e < i12.length; e++) t.push(i12[e].clone());
    return t;
  }
  function Do(i12) {
    let t = i12.getRenderTarget();
    return t === null ? i12.outputColorSpace : t.isXRRenderTarget === true ? t.texture.colorSpace : Wt.workingColorSpace;
  }
  function _i(i12, t) {
    return !i12 || i12.constructor === t ? i12 : typeof t.BYTES_PER_ELEMENT == "number" ? new t(i12) : Array.prototype.slice.call(i12);
  }
  function Gs(i12) {
    return i12 !== void 0 && i12.inTangents !== void 0 && i12.outTangents !== void 0;
  }
  function vc(i12, t, e, n, s) {
    let r = 1 - i12;
    return r * r * r * t + 3 * r * r * i12 * e + 3 * r * i12 * i12 * n + i12 * i12 * i12 * s;
  }
  function Dh(i12, t, e, n, s) {
    let r = 1 - i12;
    return 3 * r * r * (e - t) + 6 * r * i12 * (n - e) + 3 * i12 * i12 * (s - n);
  }
  function Nh(i12, t, e, n, s) {
    let r = (i12 - t) / (s - t);
    for (let a = 0; a < 8; a++) {
      let o = vc(r, t, e, n, s) - i12;
      if (Math.abs(o) < 1e-10) break;
      let l = Dh(r, t, e, n, s);
      if (Math.abs(l) < 1e-10) break;
      r = Math.max(0, Math.min(1, r - o / l));
    }
    return r;
  }
  function Rl(i12, t) {
    for (let e = 0, n = i12.length; e !== n; e += 2) i12[e] += t;
  }
  function Cl(i12, t) {
    for (let e = 0, n = i12.length; e !== n; e += 2) i12[e] *= t;
  }
  function Fo(i12, t, e, n) {
    let s = Hh(n);
    switch (e) {
      case Ao:
        return i12 * t;
      case Or:
        return i12 * t / s.components * s.byteLength;
      case Br:
        return i12 * t / s.components * s.byteLength;
      case Wn:
        return i12 * t * 2 / s.components * s.byteLength;
      case zr:
        return i12 * t * 2 / s.components * s.byteLength;
      case Eo:
        return i12 * t * 3 / s.components * s.byteLength;
      case sn:
        return i12 * t * 4 / s.components * s.byteLength;
      case kr:
        return i12 * t * 4 / s.components * s.byteLength;
      case ls:
      case cs:
        return Math.floor((i12 + 3) / 4) * Math.floor((t + 3) / 4) * 8;
      case hs:
      case us:
        return Math.floor((i12 + 3) / 4) * Math.floor((t + 3) / 4) * 16;
      case Gr:
      case Wr:
        return Math.max(i12, 16) * Math.max(t, 8) / 4;
      case Vr:
      case Hr:
        return Math.max(i12, 8) * Math.max(t, 8) / 2;
      case Xr:
      case qr:
      case Zr:
      case Jr:
        return Math.floor((i12 + 3) / 4) * Math.floor((t + 3) / 4) * 8;
      case Yr:
      case ds:
      case $r:
        return Math.floor((i12 + 3) / 4) * Math.floor((t + 3) / 4) * 16;
      case Kr:
        return Math.floor((i12 + 3) / 4) * Math.floor((t + 3) / 4) * 16;
      case Qr:
        return Math.floor((i12 + 4) / 5) * Math.floor((t + 3) / 4) * 16;
      case jr:
        return Math.floor((i12 + 4) / 5) * Math.floor((t + 4) / 5) * 16;
      case ta:
        return Math.floor((i12 + 5) / 6) * Math.floor((t + 4) / 5) * 16;
      case ea:
        return Math.floor((i12 + 5) / 6) * Math.floor((t + 5) / 6) * 16;
      case na:
        return Math.floor((i12 + 7) / 8) * Math.floor((t + 4) / 5) * 16;
      case ia:
        return Math.floor((i12 + 7) / 8) * Math.floor((t + 5) / 6) * 16;
      case sa:
        return Math.floor((i12 + 7) / 8) * Math.floor((t + 7) / 8) * 16;
      case ra:
        return Math.floor((i12 + 9) / 10) * Math.floor((t + 4) / 5) * 16;
      case aa:
        return Math.floor((i12 + 9) / 10) * Math.floor((t + 5) / 6) * 16;
      case oa:
        return Math.floor((i12 + 9) / 10) * Math.floor((t + 7) / 8) * 16;
      case la:
        return Math.floor((i12 + 9) / 10) * Math.floor((t + 9) / 10) * 16;
      case ca:
        return Math.floor((i12 + 11) / 12) * Math.floor((t + 9) / 10) * 16;
      case ha:
        return Math.floor((i12 + 11) / 12) * Math.floor((t + 11) / 12) * 16;
      case ua:
      case da:
      case fa:
        return Math.ceil(i12 / 4) * Math.ceil(t / 4) * 16;
      case pa:
      case ma:
        return Math.ceil(i12 / 4) * Math.ceil(t / 4) * 8;
      case fs:
      case ga:
        return Math.ceil(i12 / 4) * Math.ceil(t / 4) * 16;
    }
    throw new Error(`Unable to determine texture byte length for ${e} format.`);
  }
  function Hh(i12) {
    switch (i12) {
      case Ie:
      case Mo:
        return { byteLength: 1, components: 1 };
      case Ii:
      case So:
      case nn:
        return { byteLength: 2, components: 1 };
      case Ur:
      case Fr:
        return { byteLength: 2, components: 4 };
      case en:
      case Nr:
      case Be:
        return { byteLength: 4, components: 1 };
      case bo:
      case To:
        return { byteLength: 4, components: 3 };
    }
    throw new Error(`THREE.TextureUtils: Unknown texture type ${i12}.`);
  }
  function Gc() {
    let i12 = null, t = false, e = null, n = null;
    function s(r, a) {
      n = i12.requestAnimationFrame(s), e(r, a);
    }
    return { start: function() {
      t !== true && e !== null && i12 !== null && (n = i12.requestAnimationFrame(s), t = true);
    }, stop: function() {
      i12 !== null && i12.cancelAnimationFrame(n), t = false;
    }, setAnimationLoop: function(r) {
      e = r;
    }, setContext: function(r) {
      i12 = r;
    } };
  }
  function Xh(i12) {
    let t = /* @__PURE__ */ new WeakMap();
    function e(l, c) {
      let h = l.array, m = l.usage, d = h.byteLength, g = i12.createBuffer();
      i12.bindBuffer(c, g), i12.bufferData(c, h, m), l.onUploadCallback();
      let _;
      if (h instanceof Float32Array) _ = i12.FLOAT;
      else if (typeof Float16Array < "u" && h instanceof Float16Array) _ = i12.HALF_FLOAT;
      else if (h instanceof Uint16Array) _ = i12.UNSIGNED_SHORT;
      else if (h instanceof Int16Array) _ = i12.SHORT;
      else if (h instanceof Uint32Array) _ = i12.UNSIGNED_INT;
      else if (h instanceof Int32Array) _ = i12.INT;
      else if (h instanceof Int8Array) _ = i12.BYTE;
      else if (h instanceof Uint8Array) _ = i12.UNSIGNED_BYTE;
      else if (h instanceof Uint8ClampedArray) _ = i12.UNSIGNED_BYTE;
      else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: " + h);
      return { buffer: g, type: _, bytesPerElement: h.BYTES_PER_ELEMENT, version: l.version, size: d };
    }
    function n(l, c, h) {
      let m = c.array, d = c.updateRanges;
      if (i12.bindBuffer(h, l), d.length === 0) i12.bufferSubData(h, 0, m);
      else {
        d.sort(s);
        let g = 0;
        for (let _ = 1; _ < d.length; _++) {
          let b = d[g], p = d[_];
          p.start <= b.start + b.count + 1 ? b.count = Math.max(b.count, p.start + p.count - b.start) : (++g, d[g] = p);
        }
        d.length = g + 1;
        for (let _ = 0, b = d.length; _ < b; _++) {
          let p = d[_];
          i12.bufferSubData(h, p.start * m.BYTES_PER_ELEMENT, m, p.start, p.count);
        }
        c.clearUpdateRanges();
      }
      c.onUploadCallback();
    }
    function s(l, c) {
      return l.start - c.start;
    }
    function r(l) {
      return l.isInterleavedBufferAttribute && (l = l.data), t.get(l);
    }
    function a(l) {
      l.isInterleavedBufferAttribute && (l = l.data);
      let c = t.get(l);
      c && (i12.deleteBuffer(c.buffer), t.delete(l));
    }
    function o(l, c) {
      if (l.isInterleavedBufferAttribute && (l = l.data), l.isGLBufferAttribute) {
        let m = t.get(l);
        (!m || m.version < l.version) && t.set(l, { buffer: l.buffer, type: l.type, bytesPerElement: l.elementSize, version: l.version });
        return;
      }
      let h = t.get(l);
      if (h === void 0) t.set(l, e(l, c));
      else if (h.version < l.version) {
        if (h.size !== l.array.byteLength) throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");
        n(h.buffer, l, c), h.version = l.version;
      }
    }
    return { get: r, remove: a, update: o };
  }
  function Sa(i12, t, e) {
    return new _s(i12, { minFilter: ii, generateMipmaps: t, type: nn, colorSpace: Gi, depthBuffer: e });
  }
  function Li(i12, t, e) {
    return new pn({ name: i12, uniforms: t, vertexShader: Ot.cube_vert, fragmentShader: e, side: we, blending: ei, depthTest: false, depthWrite: false });
  }
  function Mc(i12) {
    return Li(i12 + "EquirectangularToCubemap", { envMap: { value: null } }, `

		varying vec3 vWorldDirection;

		uniform sampler2D envMap;

		#include <common>

		void main() {

			// Average four subpixel samples to preserve small, bright features.
			vec3 direction = normalize( vWorldDirection );
			vec3 dx = dFdx( direction ) * 0.25;
			vec3 dy = dFdy( direction ) * 0.25;

			vec3 color = textureLod( envMap, equirectUv( normalize( direction - dx - dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction + dx - dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction - dx + dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction + dx + dy ) ), 0.0 ).rgb;
			gl_FragColor = vec4( color * 0.25, 1.0 );

		}
	`);
  }
  function Sc(i12) {
    return Li(i12 + "CubemapToCubemap", { envMap: { value: null }, flipEnvMap: { value: -1 } }, `

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float flipEnvMap;

		void main() {

			gl_FragColor = vec4( textureLod( envMap, vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ), 0.0 ).rgb, 1.0 );

		}
	`);
  }
  function Rf() {
    return Li("BackgroundBlur", { envMap: { value: null }, falloff: { value: 0 }, level: { value: 0 }, sourceSize: { value: 0 }, radius: { value: 0 } }, `

		#include <common>

		uniform samplerCube envMap;
		uniform float falloff;
		uniform float level;
		uniform int sourceSize;
		uniform int radius;

		varying vec3 vWorldDirection;

		// The texels of a cube map get smaller towards the edges of a face.
		// Taps read a coarser level there, so that they do not skip texels.
		vec3 sampleSource( vec3 tap ) {

			vec3 a = abs( tap );

			float m = max( a.x, max( a.y, a.z ) );

			return textureLod( envMap, tap, m < 1.0 ? level - 2.0 * log2( m ) : level ).rgb;

		}

		void main() {

			vec3 direction = normalize( vWorldDirection );
			float spacing = 2.0 / float( sourceSize );
			vec3 color = vec3( 0.0 );
			float weightSum = 0.0;

			if ( radius > 0 ) {

				vec3 up = abs( direction.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
				vec3 tangent = normalize( cross( up, direction ) );
				vec3 bitangent = cross( direction, tangent );

				// Weight tangent-plane taps by angular Gaussian and solid angle.
				// Uniform bounds prevent loop unrolling.
				int radius2 = radius * radius;

				for ( int i = - radius; i <= radius; i ++ ) {

					int jMax = int( sqrt( float( radius2 - i * i ) + 0.5 ) );
					float ox = float( i ) * spacing;
					vec3 row = direction + ox * tangent;

					for ( int j = 0; j <= jMax; j ++ ) {

						float oy = float( j ) * spacing;
						float r2 = ox * ox + oy * oy;
						float theta = atan( sqrt( r2 ) );
						float invR = inversesqrt( 1.0 + r2 );
						float weight = exp( falloff * theta * theta ) * invR * invR * invR;
						vec3 dy = oy * bitangent;

						color += weight * sampleSource( row + dy );
						weightSum += weight;

						// Mirrored taps share Gaussian and solid angle weights.
						if ( j > 0 ) {

							color += weight * sampleSource( row - dy );
							weightSum += weight;

						}

					}

				}

			} else {

				// Wide blurs pair every texel of the source with its antipode.
				for ( int axis = 0; axis < 3; axis ++ ) {

					for ( int y = 0; y < sourceSize; y ++ ) {

						for ( int x = 0; x < sourceSize; x ++ ) {

							vec2 st = ( vec2( float( x ), float( y ) ) + 0.5 ) * spacing - 1.0;

							vec3 d = axis == 0 ? vec3( 1.0, st ) : axis == 1 ? vec3( st.x, 1.0, st.y ) : vec3( st, 1.0 );
							float r2 = dot( d, d );
							float solidAngle = inversesqrt( r2 * r2 * r2 );
							float theta = acos( clamp( dot( direction, d * inversesqrt( r2 ) ), - 1.0, 1.0 ) );
							float weight = exp( falloff * theta * theta ) * solidAngle;

							color += weight * textureLod( envMap, d, level ).rgb;
							weightSum += weight;

							theta = PI - theta;
							weight = exp( falloff * theta * theta ) * solidAngle;

							color += weight * textureLod( envMap, - d, level ).rgb;
							weightSum += weight;

						}

					}

				}

			}

			gl_FragColor = vec4( color / weightSum, 1.0 );

		}
	`);
  }
  function If(i12, t, e, n, s, r) {
    let a = new kt(0), o = s === true ? 0 : 1, l, c, h = null, m = 0, d = null, g = /* @__PURE__ */ new WeakMap(), _ = null;
    function b(w) {
      let S = w.isScene === true ? w.background : null;
      if (S && S.isTexture) {
        let u = S.mapping;
        (u === Cn || u === Hn || u === as || u === os) && w.backgroundBlurriness > 0 && S.isPMREMTexture === false ? S = p(w) : S = t.get(S);
      }
      return S;
    }
    function p(w) {
      let S = w.background, u = g.get(w);
      u === void 0 && (u = { texture: null, version: 0, blurriness: 0, renderTarget: null, onTextureDispose: function() {
        u.texture.removeEventListener("dispose", u.onTextureDispose), u.texture = null, u.renderTarget.dispose(), u.renderTarget = null;
      } }, g.set(w, u));
      let y = w.backgroundBlurriness;
      if (u.texture !== S || u.version !== S.pmremVersion || u.blurriness !== y) {
        let D = S.image;
        if (!(D && (S.isCubeTexture === true ? D.length === 6 && D.includes(void 0) === false : D.height > 0))) return null;
        _ === null && (_ = new zo(i12)), u.renderTarget = _.fromTexture(S, y, u.renderTarget), u.texture !== S && (u.texture !== null && u.texture.removeEventListener("dispose", u.onTextureDispose), S.addEventListener("dispose", u.onTextureDispose), u.texture = S), u.version = S.pmremVersion, u.blurriness = y;
      }
      return u.renderTarget.texture;
    }
    function f(w) {
      let S = false, u = b(w);
      u === null ? I(a, o) : u && u.isColor && (I(u, 1), S = true);
      let y = i12.xr.getEnvironmentBlendMode();
      y === "additive" ? e.buffers.color.setClear(0, 0, 0, 1, r) : y === "alpha-blend" && e.buffers.color.setClear(0, 0, 0, 0, r), (i12.autoClear || S) && (e.buffers.depth.setTest(true), e.buffers.depth.setMask(true), e.buffers.color.setMask(true), i12.clear(i12.autoClearColor, i12.autoClearDepth, i12.autoClearStencil));
    }
    function T(w, S) {
      let u = b(S);
      u && u.isCubeTexture ? (c === void 0 && (c = new Xe(new ti(1, 1, 1), new pn({ name: "BackgroundCubeMaterial", uniforms: ri(vn.backgroundCube.uniforms), vertexShader: vn.backgroundCube.vertexShader, fragmentShader: vn.backgroundCube.fragmentShader, side: we, depthTest: false, depthWrite: false, fog: false, allowOverride: false })), c.geometry.deleteAttribute("normal"), c.geometry.deleteAttribute("uv"), c.onBeforeRender = function(y, D, R) {
        this.matrixWorld.copyPosition(R.matrixWorld);
      }, Object.defineProperty(c.material, "envMap", { get: function() {
        return this.uniforms.envMap.value;
      } }), n.update(c)), c.material.uniforms.envMap.value = u, c.material.uniforms.backgroundBlurriness.value = S.backgroundBlurriness, c.material.uniforms.backgroundIntensity.value = S.backgroundIntensity, c.material.uniforms.backgroundRotation.value.setFromMatrix4(Cf.makeRotationFromEuler(S.backgroundRotation)).transpose(), u.isRenderTargetTexture === false && c.material.uniforms.backgroundRotation.value.premultiply(Hc), c.material.toneMapped = Wt.getTransfer(u.colorSpace) !== Zt, (h !== u || m !== u.version || d !== i12.toneMapping) && (c.material.needsUpdate = true, h = u, m = u.version, d = i12.toneMapping), c.layers.enableAll(), w.unshift(c, c.geometry, c.material, 0, 0, null)) : u && u.isTexture && (l === void 0 && (l = new Xe(new es(2, 2), new pn({ name: "BackgroundMaterial", uniforms: ri(vn.background.uniforms), vertexShader: vn.background.vertexShader, fragmentShader: vn.background.fragmentShader, side: Gn, depthTest: false, depthWrite: false, fog: false, allowOverride: false })), l.geometry.deleteAttribute("normal"), Object.defineProperty(l.material, "map", { get: function() {
        return this.uniforms.t2D.value;
      } }), n.update(l)), l.material.uniforms.t2D.value = u, l.material.uniforms.backgroundIntensity.value = S.backgroundIntensity, l.material.toneMapped = Wt.getTransfer(u.colorSpace) !== Zt, u.matrixAutoUpdate === true && u.updateMatrix(), l.material.uniforms.uvTransform.value.copy(u.matrix), (h !== u || m !== u.version || d !== i12.toneMapping) && (l.material.needsUpdate = true, h = u, m = u.version, d = i12.toneMapping), l.layers.enableAll(), w.unshift(l, l.geometry, l.material, 0, 0, null));
    }
    function I(w, S) {
      w.getRGB(va, Do(i12)), e.buffers.color.setClear(va.r, va.g, va.b, S, r);
    }
    function A() {
      c !== void 0 && (c.geometry.dispose(), c.material.dispose(), c = void 0), l !== void 0 && (l.geometry.dispose(), l.material.dispose(), l = void 0), g = /* @__PURE__ */ new WeakMap(), _ !== null && (_.dispose(), _ = null);
    }
    return { getClearColor: function() {
      return a;
    }, setClearColor: function(w, S = 1) {
      a.set(w), o = S, I(a, o);
    }, getClearAlpha: function() {
      return o;
    }, setClearAlpha: function(w) {
      o = w, I(a, o);
    }, render: f, addToRenderList: T, dispose: A };
  }
  function Pf(i12, t) {
    let e = i12.getParameter(i12.MAX_VERTEX_ATTRIBS), n = {}, s = d(null), r = s, a = false;
    function o(N, O, P, B, H) {
      let J = false, G = m(N, B, P, O);
      r !== G && (r = G, c(r.object)), J = g(N, B, P, H), J && _(N, B, P, H), H !== null && t.update(H, i12.ELEMENT_ARRAY_BUFFER), (J || a) && (a = false, A(N, O, P, B), H !== null && i12.bindBuffer(i12.ELEMENT_ARRAY_BUFFER, t.get(H).buffer));
    }
    function l() {
      return i12.createVertexArray();
    }
    function c(N) {
      return i12.bindVertexArray(N);
    }
    function h(N) {
      return i12.deleteVertexArray(N);
    }
    function m(N, O, P, B) {
      let H = B.wireframe === true, J = n[O.id];
      J === void 0 && (J = {}, n[O.id] = J);
      let G = N.isInstancedMesh === true ? N.id : 0, K = J[G];
      K === void 0 && (K = {}, J[G] = K);
      let W = K[P.id];
      W === void 0 && (W = {}, K[P.id] = W);
      let Q = W[H];
      return Q === void 0 && (Q = d(l()), W[H] = Q), Q;
    }
    function d(N) {
      let O = [], P = [], B = [];
      for (let H = 0; H < e; H++) O[H] = 0, P[H] = 0, B[H] = 0;
      return { geometry: null, program: null, wireframe: false, newAttributes: O, enabledAttributes: P, attributeDivisors: B, object: N, attributes: {}, index: null };
    }
    function g(N, O, P, B) {
      let H = r.attributes, J = O.attributes, G = 0, K = P.getAttributes();
      for (let W in K) if (K[W].location >= 0) {
        let gt = H[W], _t = J[W];
        if (_t === void 0 && (W === "instanceMatrix" && N.instanceMatrix && (_t = N.instanceMatrix), W === "instanceColor" && N.instanceColor && (_t = N.instanceColor)), gt === void 0 || gt.attribute !== _t || _t && gt.data !== _t.data) return true;
        G++;
      }
      return r.attributesNum !== G || r.index !== B;
    }
    function _(N, O, P, B) {
      let H = {}, J = O.attributes, G = 0, K = P.getAttributes();
      for (let W in K) if (K[W].location >= 0) {
        let gt = J[W];
        gt === void 0 && (W === "instanceMatrix" && N.instanceMatrix && (gt = N.instanceMatrix), W === "instanceColor" && N.instanceColor && (gt = N.instanceColor));
        let _t = {};
        _t.attribute = gt, gt && gt.data && (_t.data = gt.data), H[W] = _t, G++;
      }
      r.attributes = H, r.attributesNum = G, r.index = B;
    }
    function b() {
      let N = r.newAttributes;
      for (let O = 0, P = N.length; O < P; O++) N[O] = 0;
    }
    function p(N) {
      f(N, 0);
    }
    function f(N, O) {
      let P = r.newAttributes, B = r.enabledAttributes, H = r.attributeDivisors;
      P[N] = 1, B[N] === 0 && (i12.enableVertexAttribArray(N), B[N] = 1), H[N] !== O && (i12.vertexAttribDivisor(N, O), H[N] = O);
    }
    function T() {
      let N = r.newAttributes, O = r.enabledAttributes;
      for (let P = 0, B = O.length; P < B; P++) O[P] !== N[P] && (i12.disableVertexAttribArray(P), O[P] = 0);
    }
    function I(N, O, P, B, H, J, G) {
      G === true ? i12.vertexAttribIPointer(N, O, P, H, J) : i12.vertexAttribPointer(N, O, P, B, H, J);
    }
    function A(N, O, P, B) {
      b();
      let H = B.attributes, J = P.getAttributes(), G = O.defaultAttributeValues;
      for (let K in J) {
        let W = J[K];
        if (W.location >= 0) {
          let Q = H[K];
          if (Q === void 0 && (K === "instanceMatrix" && N.instanceMatrix && (Q = N.instanceMatrix), K === "instanceColor" && N.instanceColor && (Q = N.instanceColor)), Q !== void 0) {
            let gt = Q.normalized, _t = Q.itemSize, Vt = t.get(Q);
            if (Vt === void 0) continue;
            let Z = Vt.buffer, ft = Vt.type, vt = Vt.bytesPerElement, At = ft === i12.INT || ft === i12.UNSIGNED_INT || Q.gpuType === Nr;
            if (Q.isInterleavedBufferAttribute) {
              let pt = Q.data, Nt = pt.isInterleavedBuffer === true ? pt.stride : pt.itemSize, ce = Q.offset;
              if (pt.isInstancedInterleavedBuffer || pt.isInstancedBufferAttribute) {
                for (let Et = 0; Et < W.locationSize; Et++) f(W.location + Et, pt.meshPerAttribute);
                N.isInstancedMesh !== true && B._maxInstanceCount === void 0 && (B._maxInstanceCount = pt.meshPerAttribute * pt.count);
              } else for (let Et = 0; Et < W.locationSize; Et++) p(W.location + Et);
              i12.bindBuffer(i12.ARRAY_BUFFER, Z);
              for (let Et = 0; Et < W.locationSize; Et++) I(W.location + Et, _t / W.locationSize, ft, gt, Nt * vt, (ce + _t / W.locationSize * Et) * vt, At);
            } else {
              if (Q.isInstancedBufferAttribute) {
                for (let pt = 0; pt < W.locationSize; pt++) f(W.location + pt, Q.meshPerAttribute);
                N.isInstancedMesh !== true && B._maxInstanceCount === void 0 && (B._maxInstanceCount = Q.meshPerAttribute * Q.count);
              } else for (let pt = 0; pt < W.locationSize; pt++) p(W.location + pt);
              i12.bindBuffer(i12.ARRAY_BUFFER, Z);
              for (let pt = 0; pt < W.locationSize; pt++) I(W.location + pt, _t / W.locationSize, ft, gt, _t * vt, _t / W.locationSize * pt * vt, At);
            }
          } else if (G !== void 0) {
            let gt = G[K];
            if (gt !== void 0) switch (gt.length) {
              case 2:
                i12.vertexAttrib2fv(W.location, gt);
                break;
              case 3:
                i12.vertexAttrib3fv(W.location, gt);
                break;
              case 4:
                i12.vertexAttrib4fv(W.location, gt);
                break;
              default:
                i12.vertexAttrib1fv(W.location, gt);
            }
          }
        }
      }
      T();
    }
    function w() {
      D();
      for (let N in n) {
        let O = n[N];
        for (let P in O) {
          let B = O[P];
          for (let H in B) {
            let J = B[H];
            for (let G in J) h(J[G].object), delete J[G];
            delete B[H];
          }
        }
        delete n[N];
      }
    }
    function S(N) {
      if (n[N.id] === void 0) return;
      let O = n[N.id];
      for (let P in O) {
        let B = O[P];
        for (let H in B) {
          let J = B[H];
          for (let G in J) h(J[G].object), delete J[G];
          delete B[H];
        }
      }
      delete n[N.id];
    }
    function u(N) {
      for (let O in n) {
        let P = n[O];
        for (let B in P) {
          let H = P[B];
          if (H[N.id] === void 0) continue;
          let J = H[N.id];
          for (let G in J) h(J[G].object), delete J[G];
          delete H[N.id];
        }
      }
    }
    function y(N) {
      for (let O in n) {
        let P = n[O], B = N.isInstancedMesh === true ? N.id : 0, H = P[B];
        if (H !== void 0) {
          for (let J in H) {
            let G = H[J];
            for (let K in G) h(G[K].object), delete G[K];
            delete H[J];
          }
          delete P[B], Object.keys(P).length === 0 && delete n[O];
        }
      }
    }
    function D() {
      R(), a = true, r !== s && (r = s, c(r.object));
    }
    function R() {
      s.geometry = null, s.program = null, s.wireframe = false;
    }
    return { setup: o, reset: D, resetDefaultState: R, dispose: w, releaseStatesOfGeometry: S, releaseStatesOfObject: y, releaseStatesOfProgram: u, initAttributes: b, enableAttribute: p, disableUnusedAttributes: T };
  }
  function Lf(i12, t, e) {
    let n;
    function s(l) {
      n = l;
    }
    function r(l, c) {
      i12.drawArrays(n, l, c), e.update(c, n, 1);
    }
    function a(l, c, h) {
      h !== 0 && (i12.drawArraysInstanced(n, l, c, h), e.update(c, n, h));
    }
    function o(l, c, h) {
      if (h === 0) return;
      t.get("WEBGL_multi_draw").multiDrawArraysWEBGL(n, l, 0, c, 0, h);
      let d = 0;
      for (let g = 0; g < h; g++) d += c[g];
      e.update(d, n, 1);
    }
    this.setMode = s, this.render = r, this.renderInstances = a, this.renderMultiDraw = o;
  }
  function Df(i12, t, e, n) {
    let s;
    function r() {
      if (s !== void 0) return s;
      if (t.has("EXT_texture_filter_anisotropic") === true) {
        let u = t.get("EXT_texture_filter_anisotropic");
        s = i12.getParameter(u.MAX_TEXTURE_MAX_ANISOTROPY_EXT);
      } else s = 0;
      return s;
    }
    function a(u) {
      return !(u !== sn && n.convert(u) !== i12.getParameter(i12.IMPLEMENTATION_COLOR_READ_FORMAT));
    }
    function o(u) {
      let y = u === nn && (t.has("EXT_color_buffer_half_float") || t.has("EXT_color_buffer_float"));
      return !(u !== Ie && u !== Be && !y && n.convert(u) !== i12.getParameter(i12.IMPLEMENTATION_COLOR_READ_TYPE));
    }
    function l(u) {
      if (u === "highp") {
        if (i12.getShaderPrecisionFormat(i12.VERTEX_SHADER, i12.HIGH_FLOAT).precision > 0 && i12.getShaderPrecisionFormat(i12.FRAGMENT_SHADER, i12.HIGH_FLOAT).precision > 0) return "highp";
        u = "mediump";
      }
      return u === "mediump" && i12.getShaderPrecisionFormat(i12.VERTEX_SHADER, i12.MEDIUM_FLOAT).precision > 0 && i12.getShaderPrecisionFormat(i12.FRAGMENT_SHADER, i12.MEDIUM_FLOAT).precision > 0 ? "mediump" : "lowp";
    }
    let c = e.precision !== void 0 ? e.precision : "highp", h = l(c);
    h !== c && (Pt("WebGLRenderer:", c, "not supported, using", h, "instead."), c = h);
    let m = e.reversedDepthBuffer === true && t.has("EXT_clip_control"), d = e.logarithmicDepthBuffer === true && m === false;
    e.reversedDepthBuffer === true && m === false && Pt("WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer."), e.logarithmicDepthBuffer === true && m === true && Pt("WebGLRenderer: Logarithmic depth buffer is ignored when reversed depth buffer is enabled.");
    let g = i12.getParameter(i12.MAX_TEXTURE_IMAGE_UNITS), _ = i12.getParameter(i12.MAX_VERTEX_TEXTURE_IMAGE_UNITS), b = i12.getParameter(i12.MAX_TEXTURE_SIZE), p = i12.getParameter(i12.MAX_CUBE_MAP_TEXTURE_SIZE), f = i12.getParameter(i12.MAX_VERTEX_ATTRIBS), T = i12.getParameter(i12.MAX_VERTEX_UNIFORM_VECTORS), I = i12.getParameter(i12.MAX_VARYING_VECTORS), A = i12.getParameter(i12.MAX_FRAGMENT_UNIFORM_VECTORS), w = i12.getParameter(i12.MAX_SAMPLES), S = i12.getParameter(i12.SAMPLES);
    return { isWebGL2: true, getMaxAnisotropy: r, getMaxPrecision: l, textureFormatReadable: a, textureTypeReadable: o, precision: c, logarithmicDepthBuffer: d, reversedDepthBuffer: m, maxTextures: g, maxVertexTextures: _, maxTextureSize: b, maxCubemapSize: p, maxAttributes: f, maxVertexUniforms: T, maxVaryings: I, maxFragmentUniforms: A, maxSamples: w, samples: S };
  }
  function Nf(i12) {
    let t = this, e = null, n = 0, s = false, r = false, a = new je(), o = new Lt(), l = { value: null, needsUpdate: false };
    this.uniform = l, this.numPlanes = 0, this.numIntersection = 0, this.init = function(m, d) {
      let g = m.length !== 0 || d || n !== 0 || s;
      return s = d, n = m.length, g;
    }, this.beginShadows = function() {
      r = true, h(null);
    }, this.endShadows = function() {
      r = false;
    }, this.setGlobalState = function(m, d) {
      e = h(m, d, 0);
    }, this.setState = function(m, d, g) {
      let _ = m.clippingPlanes, b = m.clipIntersection, p = m.clipShadows, f = i12.get(m);
      if (!s || _ === null || _.length === 0 || r && !p) r ? h(null) : c();
      else {
        let T = r ? 0 : n, I = T * 4, A = f.clippingState || null;
        l.value = A, A = h(_, d, I, g);
        for (let w = 0; w !== I; ++w) A[w] = e[w];
        f.clippingState = A, this.numIntersection = b ? this.numPlanes : 0, this.numPlanes += T;
      }
    };
    function c() {
      l.value !== e && (l.value = e, l.needsUpdate = n > 0), t.numPlanes = n, t.numIntersection = 0;
    }
    function h(m, d, g, _) {
      let b = m !== null ? m.length : 0, p = null;
      if (b !== 0) {
        if (p = l.value, _ !== true || p === null) {
          let f = g + b * 4, T = d.matrixWorldInverse;
          o.getNormalMatrix(T), (p === null || p.length < f) && (p = new Float32Array(f));
          for (let I = 0, A = g; I !== b; ++I, A += 4) a.copy(m[I]).applyMatrix4(T, o), a.normal.toArray(p, A), p[A + 3] = a.constant;
        }
        l.value = p, l.needsUpdate = true;
      }
      return t.numPlanes = b, t.numIntersection = 0, p;
    }
  }
  function kf() {
    return Li("PMREMGGXConvolution", { envMap: { value: null }, roughness: { value: 0 }, lodBias: { value: 0 } }, `

		#define GGX_SAMPLES ${Wc}u

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float roughness;
		uniform float lodBias;

		#include <common>

		// Van der Corput radical inverse
		float radicalInverse_VdC( uint bits ) {

			bits = ( bits << 16u ) | ( bits >> 16u );
			bits = ( ( bits & 0x55555555u ) << 1u ) | ( ( bits & 0xAAAAAAAAu ) >> 1u );
			bits = ( ( bits & 0x33333333u ) << 2u ) | ( ( bits & 0xCCCCCCCCu ) >> 2u );
			bits = ( ( bits & 0x0F0F0F0Fu ) << 4u ) | ( ( bits & 0xF0F0F0F0u ) >> 4u );
			bits = ( ( bits & 0x00FF00FFu ) << 8u ) | ( ( bits & 0xFF00FF00u ) >> 8u );
			return float( bits ) * 2.3283064365386963e-10; // / 0x100000000

		}

		// Hammersley sequence
		vec2 hammersley( uint i, uint N ) {

			return vec2( float( i ) / float( N ), radicalInverse_VdC( i ) );

		}

		void main() {

			vec3 N = normalize( vWorldDirection );

			// For very low roughness, just sample the environment directly
			if ( roughness < 0.001 ) {

				gl_FragColor = vec4( textureLod( envMap, N, 0.0 ).rgb, 1.0 );
				return;

			}

			float alpha = roughness * roughness;
			float alpha2 = alpha * alpha;

			// Tangent space basis for VNDF sampling
			vec3 up = abs( N.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
			vec3 tangent = normalize( cross( up, N ) );
			vec3 bitangent = cross( N, tangent );

			vec3 prefilteredColor = vec3( 0.0 );
			float totalWeight = 0.0;

			for ( uint i = 0u; i < GGX_SAMPLES; i ++ ) {

				vec2 Xi = hammersley( i, GGX_SAMPLES );

				// With V = N, sample the reflected direction directly.
				float invQ = 1.0 / ( 1.0 - Xi.x + alpha2 * Xi.x );
				float NdotL = ( 1.0 - Xi.x - alpha2 * Xi.x ) * invQ;

				if ( NdotL > 0.0 ) {

					float phi = 2.0 * PI * Xi.y;
					float sinTheta = 2.0 * alpha * sqrt( Xi.x * ( 1.0 - Xi.x ) ) * invQ;
					vec3 L = N * NdotL + ( tangent * cos( phi ) + bitangent * sin( phi ) ) * sinTheta;

					// Match the source mip to the sample's solid angle. The terms
					// independent of the sample are precomputed in lodBias.
					float d = alpha2 * invQ;
					float lod = max( log2( d ) + lodBias, 0.0 );

					// Weight by NdotL for the split-sum approximation
					prefilteredColor += textureLod( envMap, L, lod ).rgb * NdotL;
					totalWeight += NdotL;

				}

			}

			gl_FragColor = vec4( prefilteredColor / totalWeight, 1.0 );

		}
	`);
  }
  function Vf() {
    return Li("PMREMGGXIntegration", { envMap: { value: null }, roughness: { value: 0 }, sourceLod: { value: 0 }, sourceSize: { value: Xc } }, `

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float roughness;
		uniform float sourceLod;
		uniform int sourceSize;

		void main() {

			vec3 N = normalize( vWorldDirection );

			float alpha = roughness * roughness;
			float alpha2 = alpha * alpha;

			float texelSize = 2.0 / float( sourceSize );

			vec3 prefilteredColor = vec3( 0.0 );
			float totalWeight = 0.0;

			// Pair opposite texels: only the one in N's hemisphere contributes.
			for ( int face = 0; face < 3; face ++ ) {

				for ( int y = 0; y < sourceSize; y ++ ) {

					for ( int x = 0; x < sourceSize; x ++ ) {

						vec2 uv = ( vec2( x, y ) + 0.5 ) * texelSize - 1.0;
						vec3 texelDirection = face == 0 ? vec3( 1.0, uv ) : ( face == 1 ? vec3( uv.x, 1.0, uv.y ) : vec3( uv, 1.0 ) );

						float invDistance = inversesqrt( 1.0 + dot( uv, uv ) );
						float NdotL = dot( N, texelDirection );
						texelDirection *= NdotL < 0.0 ? - 1.0 : 1.0;
						NdotL = abs( NdotL ) * invDistance;

						// With V = N, NdotH squared is ( 1 + NdotL ) / 2. Common factors
						// in the GGX distribution and texel solid angle cancel when normalized.
						float d = 1.0 + alpha2 + ( alpha2 - 1.0 ) * NdotL;
						float weight = NdotL * invDistance * invDistance * invDistance / ( d * d );

						prefilteredColor += textureLod( envMap, texelDirection, sourceLod ).rgb * weight;
						totalWeight += weight;

					}

				}

			}

			gl_FragColor = vec4( prefilteredColor / totalWeight, 1.0 );

		}
	`);
  }
  function Gf() {
    return Li("PMREMSphericalGaussianBlur", { envMap: { value: null }, sigma: { value: 0 } }, `

		#define SAMPLES ${Ff}
		#define GOLDEN_ANGLE 2.39996322973

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float sigma;

		#include <common>

		void main() {

			vec3 outputDirection = normalize( vWorldDirection );

			vec3 up = abs( outputDirection.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
			vec3 tangent = normalize( cross( up, outputDirection ) );
			vec3 bitangent = cross( outputDirection, tangent );

			// Truncate the kernel at three standard deviations or at the antipode.
			float thetaMax = min( 3.0 * sigma, PI );
			float truncation = 1.0 - exp( - 0.5 * thetaMax * thetaMax / ( sigma * sigma ) );

			vec3 accumColor = vec3( 0.0 );
			float accumWeight = 0.0;

			for ( int i = 0; i < SAMPLES; i ++ ) {

				// Stratified inverse-CDF sampling of the Gaussian, placed on a golden-angle spiral.
				float stratum = ( float( i ) + 0.5 ) / float( SAMPLES );
				float theta = sigma * sqrt( - 2.0 * log( 1.0 - stratum * truncation ) );
				float phi = float( i ) * GOLDEN_ANGLE;

				vec3 offset = cos( phi ) * tangent + sin( phi ) * bitangent;
				vec3 sampleDirection = cos( theta ) * outputDirection + sin( theta ) * offset;

				// Correct the planar sample density to solid angle.
				float weight = sin( theta ) / theta;

				accumColor += weight * textureLod( envMap, sampleDirection, 0.0 ).rgb;
				accumWeight += weight;

			}

			gl_FragColor = vec4( accumColor / accumWeight, 1.0 );

		}
	`);
  }
  function Hf(i12) {
    let t = /* @__PURE__ */ new WeakMap(), e = /* @__PURE__ */ new WeakMap(), n = null;
    function s(d, g = false) {
      return d == null ? null : g ? a(d) : r(d);
    }
    function r(d) {
      if (d && d.isTexture) {
        let g = d.mapping;
        if (g === as || g === os) if (t.has(d)) {
          let _ = t.get(d).texture;
          return o(_, d.mapping);
        } else {
          let _ = d.image;
          if (_ && _.height > 0) {
            let b = new _s(_.height);
            return b.fromEquirectangularTexture(i12, d), t.set(d, b), d.addEventListener("dispose", c), o(b.texture, d.mapping);
          } else return null;
        }
      }
      return d;
    }
    function a(d) {
      if (d && d.isTexture && d.isPMREMTexture !== true) {
        let g = d.mapping, _ = g === as || g === os, b = g === Cn || g === Hn;
        if (_ || b) {
          let p = e.get(d), f = p !== void 0 ? p.texture.pmremVersion : 0;
          if (d.isRenderTargetTexture && d.pmremVersion !== f) return n === null && (n = new ba(i12)), p = _ ? n.fromEquirectangular(d, p) : n.fromCubemap(d, p), p.texture.pmremVersion = d.pmremVersion, e.set(d, p), p.texture;
          if (p !== void 0) return p.texture;
          {
            let T = d.image;
            return _ && T && T.height > 0 || b && T && l(T) ? (n === null && (n = new ba(i12)), p = _ ? n.fromEquirectangular(d) : n.fromCubemap(d), p.texture.pmremVersion = d.pmremVersion, e.set(d, p), d.addEventListener("dispose", h), p.texture) : null;
          }
        }
      }
      return d;
    }
    function o(d, g) {
      return g === as ? d.mapping = Cn : g === os && (d.mapping = Hn), d;
    }
    function l(d) {
      let g = 0, _ = 6;
      for (let b = 0; b < _; b++) d[b] !== void 0 && g++;
      return g === _;
    }
    function c(d) {
      let g = d.target;
      g.removeEventListener("dispose", c);
      let _ = t.get(g);
      _ !== void 0 && (t.delete(g), _.dispose());
    }
    function h(d) {
      let g = d.target;
      g.removeEventListener("dispose", h);
      let _ = e.get(g);
      _ !== void 0 && (e.delete(g), _.dispose());
    }
    function m() {
      t = /* @__PURE__ */ new WeakMap(), e = /* @__PURE__ */ new WeakMap(), n !== null && (n.dispose(), n = null);
    }
    return { get: s, dispose: m };
  }
  function Wf(i12) {
    let t = {};
    function e(n) {
      if (t[n] !== void 0) return t[n];
      let s = i12.getExtension(n);
      return t[n] = s, s;
    }
    return { has: function(n) {
      return e(n) !== null;
    }, init: function() {
      e("EXT_color_buffer_float"), e("WEBGL_clip_cull_distance"), e("OES_texture_float_linear"), e("EXT_color_buffer_half_float"), e("WEBGL_multisampled_render_to_texture"), e("WEBGL_render_shared_exponent");
    }, get: function(n) {
      let s = e(n);
      return s === null && cn("WebGLRenderer: " + n + " extension not supported."), s;
    } };
  }
  function Xf(i12, t, e, n) {
    let s = {}, r = /* @__PURE__ */ new WeakMap(), a = new FinalizationRegistry((_) => delete s[_]);
    function o(_) {
      l(_.target);
    }
    function l(_) {
      _.index !== null && t.remove(_.index);
      for (let p in _.attributes) t.remove(_.attributes[p]);
      _.removeEventListener("dispose", o), delete s[_.id], a.unregister(_);
      let b = r.get(_);
      b && (t.remove(b), r.delete(_)), n.releaseStatesOfGeometry(_), _.isInstancedBufferGeometry === true && delete _._maxInstanceCount, e.memory.geometries--;
    }
    function c(_, b) {
      return s[b.id] !== void 0 || (b.addEventListener("dispose", o), s[b.id] = new WeakRef(b), a.register(b, b.id, b), e.memory.geometries++), b;
    }
    function h(_) {
      let b = _.attributes;
      for (let p in b) t.update(b[p], i12.ARRAY_BUFFER);
    }
    function m(_) {
      let b = _.index, p = _.attributes.position, f = 0;
      if (p === void 0) return;
      let T = b !== null ? b.count : p.count - 1, I = p.count >= 65535 ? Ji : Zi, A = new I(Math.ceil(T / 3) * 6, 1), w = A.array;
      if (b !== null) {
        let u = b.array;
        f = b.version;
        for (let y = 0, D = 0; y < T; y += 3) {
          let R = u[y + 0], N = u[y + 1], O = u[y + 2];
          w[D++] = R, w[D++] = N, w[D++] = N, w[D++] = O, w[D++] = O, w[D++] = R;
        }
      } else {
        f = p.version;
        for (let u = 0, y = 0; u < T; u += 3) {
          let D = u + 0, R = u + 1, N = u + 2;
          w[y++] = D, w[y++] = R, w[y++] = R, w[y++] = N, w[y++] = N, w[y++] = D;
        }
      }
      A.version = f;
      let S = r.get(_);
      S && t.remove(S), r.set(_, A);
    }
    function d(_) {
      let b = r.get(_);
      if (b) {
        let p = _.index;
        p !== null && b.version < p.version && m(_);
      } else m(_);
      return r.get(_);
    }
    function g() {
      for (let _ in s) {
        let b = s[_].deref();
        b !== void 0 && l(b);
      }
    }
    return { get: c, update: h, getWireframeAttribute: d, dispose: g };
  }
  function qf(i12, t, e) {
    let n;
    function s(m) {
      n = m;
    }
    let r, a;
    function o(m) {
      r = m.type, a = m.bytesPerElement;
    }
    function l(m, d) {
      i12.drawElements(n, d, r, m * a), e.update(d, n, 1);
    }
    function c(m, d, g) {
      g !== 0 && (i12.drawElementsInstanced(n, d, r, m * a, g), e.update(d, n, g));
    }
    function h(m, d, g) {
      if (g === 0) return;
      t.get("WEBGL_multi_draw").multiDrawElementsWEBGL(n, d, 0, r, m, 0, g);
      let b = 0;
      for (let p = 0; p < g; p++) b += d[p];
      e.update(b, n, 1);
    }
    this.setMode = s, this.setIndex = o, this.render = l, this.renderInstances = c, this.renderMultiDraw = h;
  }
  function Yf(i12) {
    let t = { geometries: 0, textures: 0 }, e = { frame: 0, calls: 0, triangles: 0, points: 0, lines: 0 };
    function n(r, a, o) {
      switch (e.calls++, a) {
        case i12.TRIANGLES:
          e.triangles += o * (r / 3);
          break;
        case i12.LINES:
          e.lines += o * (r / 2);
          break;
        case i12.LINE_STRIP:
          e.lines += o * (r - 1);
          break;
        case i12.LINE_LOOP:
          e.lines += o * r;
          break;
        case i12.POINTS:
          e.points += o * r;
          break;
        default:
          Ct("WebGLInfo: Unknown draw mode:", a);
          break;
      }
    }
    function s() {
      e.calls = 0, e.triangles = 0, e.points = 0, e.lines = 0;
    }
    return { memory: t, render: e, programs: null, autoReset: true, reset: s, update: n };
  }
  function Zf(i12, t, e) {
    let n = /* @__PURE__ */ new WeakMap(), s = new jt();
    function r(a, o, l) {
      let c = a.morphTargetInfluences, h = o.morphAttributes.position || o.morphAttributes.normal || o.morphAttributes.color, m = h !== void 0 ? h.length : 0, d = n.get(o);
      if (d === void 0 || d.count !== m) {
        let D = function() {
          u.dispose(), n.delete(o), o.removeEventListener("dispose", D);
        };
        d !== void 0 && d.texture.dispose();
        let g = o.morphAttributes.position !== void 0, _ = o.morphAttributes.normal !== void 0, b = o.morphAttributes.color !== void 0, p = o.morphAttributes.position || [], f = o.morphAttributes.normal || [], T = o.morphAttributes.color || [], I = 0;
        g === true && (I = 1), _ === true && (I = 2), b === true && (I = 3);
        let A = o.attributes.position.count * I, w = 1;
        A > t.maxTextureSize && (w = Math.ceil(A / t.maxTextureSize), A = t.maxTextureSize);
        let S = new Float32Array(A * w * 4 * m), u = new Xi(S, A, w, m);
        u.type = Be, u.needsUpdate = true;
        let y = I * 4;
        for (let R = 0; R < m; R++) {
          let N = p[R], O = f[R], P = T[R], B = A * w * 4 * R;
          for (let H = 0; H < N.count; H++) {
            let J = H * y;
            g === true && (s.fromBufferAttribute(N, H), S[B + J + 0] = s.x, S[B + J + 1] = s.y, S[B + J + 2] = s.z, S[B + J + 3] = 0), _ === true && (s.fromBufferAttribute(O, H), S[B + J + 4] = s.x, S[B + J + 5] = s.y, S[B + J + 6] = s.z, S[B + J + 7] = 0), b === true && (s.fromBufferAttribute(P, H), S[B + J + 8] = s.x, S[B + J + 9] = s.y, S[B + J + 10] = s.z, S[B + J + 11] = P.itemSize === 4 ? s.w : 1);
          }
        }
        d = { count: m, texture: u, size: new Bt(A, w) }, n.set(o, d), o.addEventListener("dispose", D);
      }
      if (a.isInstancedMesh === true && a.morphTexture !== null) l.getUniforms().setValue(i12, "morphTexture", a.morphTexture, e);
      else {
        let g = 0;
        for (let b = 0; b < c.length; b++) g += c[b];
        let _ = o.morphTargetsRelative ? 1 : 1 - g;
        l.getUniforms().setValue(i12, "morphTargetBaseInfluence", _), l.getUniforms().setValue(i12, "morphTargetInfluences", c);
      }
      l.getUniforms().setValue(i12, "morphTargetsTexture", d.texture, e), l.getUniforms().setValue(i12, "morphTargetsTextureSize", d.size);
    }
    return { update: r };
  }
  function Jf(i12, t, e, n, s) {
    let r = /* @__PURE__ */ new WeakMap();
    function a(c) {
      let h = s.render.frame, m = c.geometry, d = t.get(c, m);
      if (r.get(d) !== h && (t.update(d), r.set(d, h)), c.isInstancedMesh && (c.hasEventListener("dispose", l) === false && c.addEventListener("dispose", l), r.get(c) !== h && (e.update(c.instanceMatrix, i12.ARRAY_BUFFER), c.instanceColor !== null && e.update(c.instanceColor, i12.ARRAY_BUFFER), r.set(c, h))), c.isSkinnedMesh) {
        let g = c.skeleton;
        r.get(g) !== h && (g.update(), r.set(g, h));
      }
      return d;
    }
    function o() {
      r = /* @__PURE__ */ new WeakMap();
    }
    function l(c) {
      let h = c.target;
      h.removeEventListener("dispose", l), n.releaseStatesOfObject(h), e.remove(h.instanceMatrix), h.instanceColor !== null && e.remove(h.instanceColor);
    }
    return { update: a, dispose: o };
  }
  function Kf(i12, t, e, n, s, r) {
    let a = new Fe(t, e, { type: i12, depthBuffer: s, stencilBuffer: r, samples: n ? 4 : 0, storeMultisampledDepthBuffer: false, storeMultisampledStencilBuffer: false, resolveDepthBuffer: false, resolveStencilBuffer: false }), o = null, l = null, c = null, h = new wn();
    h.setAttribute("position", new Ae([-1, 3, 0, -1, -1, 0, 3, -1, 0], 3)), h.setAttribute("uv", new Ae([0, 2, 0, 0, 2, 0], 2));
    let m = new pr({ uniforms: { tDiffuse: { value: null } }, vertexShader: `
			precision highp float;

			uniform mat4 modelViewMatrix;
			uniform mat4 projectionMatrix;

			attribute vec3 position;
			attribute vec2 uv;

			varying vec2 vUv;

			void main() {
				vUv = uv;
				gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
			}`, fragmentShader: `
			precision highp float;

			uniform sampler2D tDiffuse;

			varying vec2 vUv;

			#include <tonemapping_pars_fragment>
			#include <colorspace_pars_fragment>

			void main() {
				gl_FragColor = texture2D( tDiffuse, vUv );

				#ifdef LINEAR_TONE_MAPPING
					gl_FragColor.rgb = LinearToneMapping( gl_FragColor.rgb );
				#elif defined( REINHARD_TONE_MAPPING )
					gl_FragColor.rgb = ReinhardToneMapping( gl_FragColor.rgb );
				#elif defined( CINEON_TONE_MAPPING )
					gl_FragColor.rgb = CineonToneMapping( gl_FragColor.rgb );
				#elif defined( ACES_FILMIC_TONE_MAPPING )
					gl_FragColor.rgb = ACESFilmicToneMapping( gl_FragColor.rgb );
				#elif defined( AGX_TONE_MAPPING )
					gl_FragColor.rgb = AgXToneMapping( gl_FragColor.rgb );
				#elif defined( NEUTRAL_TONE_MAPPING )
					gl_FragColor.rgb = NeutralToneMapping( gl_FragColor.rgb );
				#elif defined( CUSTOM_TONE_MAPPING )
					gl_FragColor.rgb = CustomToneMapping( gl_FragColor.rgb );
				#endif

				#ifdef SRGB_TRANSFER
					gl_FragColor = sRGBTransferOETF( gl_FragColor );
				#endif
			}`, depthTest: false, depthWrite: false }), d = new Xe(h, m), g = new Ei(-1, 1, 1, -1, 0, 1), _ = null, b = null, p = false, f, T = null, I = [], A = false, w = performance.now();
    this.setSize = function(S, u) {
      a.setSize(S, u), o !== null && o.setSize(S, u), l !== null && l.setSize(S, u);
      for (let y = 0; y < I.length; y++) {
        let D = I[y];
        D.setSize && D.setSize(S, u);
      }
    }, this.setEffects = function(S) {
      I = S, A = I.length > 0 && I[0].isRenderPass === true;
      let u = a.width, y = a.height;
      I.length > 0 && o === null && (o = new Fe(u, y, { type: nn, depthBuffer: false, stencilBuffer: false }), l = new Fe(u, y, { type: nn, depthBuffer: false, stencilBuffer: false }));
      let D = s === true && I.some((R) => R.needsDepthTexture === true);
      D !== (a.depthTexture !== null) && (D === true && c === null && (c = new Rn(u, y), r === true && (c.format = _n, c.type = si)), a.dispose(), a.depthTexture = D ? c : null, a.resolveDepthBuffer = D, a.storeMultisampledDepthBuffer = D);
      for (let R = 0; R < I.length; R++) {
        let N = I[R];
        N.setSize && N.setSize(u, y), D && N.needsDepthTexture === true && N.setDepthTexture && N.setDepthTexture(c);
      }
    }, this.begin = function(S, u) {
      if (p || S.toneMapping === gn && I.length === 0) return false;
      if (T = u, u !== null) {
        let y = u.width, D = u.height;
        (a.width !== y || a.height !== D) && this.setSize(y, D);
      }
      return A === false && S.setRenderTarget(a), f = S.toneMapping, S.toneMapping = gn, true;
    }, this.hasRenderPass = function() {
      return A;
    }, this.end = function(S) {
      S.toneMapping = f, p = true;
      let u = performance.now(), y = (u - w) / 1e3;
      w = u;
      let D = a, R = o;
      for (let N = 0; N < I.length; N++) {
        let O = I[N];
        O.enabled !== false && (O.render(S, R, D, y), O.needsSwap !== false && (D = R, R = R === o ? l : o));
      }
      if (_ !== S.outputColorSpace || b !== S.toneMapping) {
        _ = S.outputColorSpace, b = S.toneMapping, m.defines = {}, Wt.getTransfer(_) === Zt && (m.defines.SRGB_TRANSFER = "");
        let N = $f[b];
        N && (m.defines[N] = ""), m.needsUpdate = true;
      }
      m.uniforms.tDiffuse.value = D.texture, S.setRenderTarget(T), S.render(d, g), T = null, p = false;
    }, this.isCompositing = function() {
      return p;
    }, this.dispose = function() {
      a.dispose(), o !== null && o.dispose(), l !== null && l.dispose(), c !== null && c.dispose(), h.dispose(), m.dispose();
    };
  }
  function Di(i12, t, e) {
    let n = i12[0];
    if (n <= 0 || n > 0) return i12;
    let s = t * e, r = Ac[s];
    if (r === void 0 && (r = new Float32Array(s), Ac[s] = r), t !== 0) {
      n.toArray(r, 0);
      for (let a = 1, o = 0; a !== t; ++a) o += e, i12[a].toArray(r, o);
    }
    return r;
  }
  function pe(i12, t) {
    if (i12.length !== t.length) return false;
    for (let e = 0, n = i12.length; e < n; e++) if (i12[e] !== t[e]) return false;
    return true;
  }
  function me(i12, t) {
    for (let e = 0, n = t.length; e < n; e++) i12[e] = t[e];
  }
  function Ta(i12, t) {
    let e = Ec[t];
    e === void 0 && (e = new Int32Array(t), Ec[t] = e);
    for (let n = 0; n !== t; ++n) e[n] = i12.allocateTextureUnit();
    return e;
  }
  function Qf(i12, t) {
    let e = this.cache;
    e[0] !== t && (i12.uniform1f(this.addr, t), e[0] = t);
  }
  function jf(i12, t) {
    let e = this.cache;
    if (t.x !== void 0) (e[0] !== t.x || e[1] !== t.y) && (i12.uniform2f(this.addr, t.x, t.y), e[0] = t.x, e[1] = t.y);
    else {
      if (pe(e, t)) return;
      i12.uniform2fv(this.addr, t), me(e, t);
    }
  }
  function tp(i12, t) {
    let e = this.cache;
    if (t.x !== void 0) (e[0] !== t.x || e[1] !== t.y || e[2] !== t.z) && (i12.uniform3f(this.addr, t.x, t.y, t.z), e[0] = t.x, e[1] = t.y, e[2] = t.z);
    else if (t.r !== void 0) (e[0] !== t.r || e[1] !== t.g || e[2] !== t.b) && (i12.uniform3f(this.addr, t.r, t.g, t.b), e[0] = t.r, e[1] = t.g, e[2] = t.b);
    else {
      if (pe(e, t)) return;
      i12.uniform3fv(this.addr, t), me(e, t);
    }
  }
  function ep(i12, t) {
    let e = this.cache;
    if (t.x !== void 0) (e[0] !== t.x || e[1] !== t.y || e[2] !== t.z || e[3] !== t.w) && (i12.uniform4f(this.addr, t.x, t.y, t.z, t.w), e[0] = t.x, e[1] = t.y, e[2] = t.z, e[3] = t.w);
    else {
      if (pe(e, t)) return;
      i12.uniform4fv(this.addr, t), me(e, t);
    }
  }
  function np(i12, t) {
    let e = this.cache, n = t.elements;
    if (n === void 0) {
      if (pe(e, t)) return;
      i12.uniformMatrix2fv(this.addr, false, t), me(e, t);
    } else {
      if (pe(e, n)) return;
      Cc.set(n), i12.uniformMatrix2fv(this.addr, false, Cc), me(e, n);
    }
  }
  function ip(i12, t) {
    let e = this.cache, n = t.elements;
    if (n === void 0) {
      if (pe(e, t)) return;
      i12.uniformMatrix3fv(this.addr, false, t), me(e, t);
    } else {
      if (pe(e, n)) return;
      Rc.set(n), i12.uniformMatrix3fv(this.addr, false, Rc), me(e, n);
    }
  }
  function sp(i12, t) {
    let e = this.cache, n = t.elements;
    if (n === void 0) {
      if (pe(e, t)) return;
      i12.uniformMatrix4fv(this.addr, false, t), me(e, t);
    } else {
      if (pe(e, n)) return;
      wc.set(n), i12.uniformMatrix4fv(this.addr, false, wc), me(e, n);
    }
  }
  function rp(i12, t) {
    let e = this.cache;
    t = Number(t), e[0] !== t && (i12.uniform1i(this.addr, t), e[0] = t);
  }
  function ap(i12, t) {
    let e = this.cache;
    if (t.x !== void 0) (e[0] !== t.x || e[1] !== t.y) && (i12.uniform2i(this.addr, t.x, t.y), e[0] = t.x, e[1] = t.y);
    else {
      if (pe(e, t)) return;
      i12.uniform2iv(this.addr, t), me(e, t);
    }
  }
  function op(i12, t) {
    let e = this.cache;
    if (t.x !== void 0) (e[0] !== t.x || e[1] !== t.y || e[2] !== t.z) && (i12.uniform3i(this.addr, t.x, t.y, t.z), e[0] = t.x, e[1] = t.y, e[2] = t.z);
    else {
      if (pe(e, t)) return;
      i12.uniform3iv(this.addr, t), me(e, t);
    }
  }
  function lp(i12, t) {
    let e = this.cache;
    if (t.x !== void 0) (e[0] !== t.x || e[1] !== t.y || e[2] !== t.z || e[3] !== t.w) && (i12.uniform4i(this.addr, t.x, t.y, t.z, t.w), e[0] = t.x, e[1] = t.y, e[2] = t.z, e[3] = t.w);
    else {
      if (pe(e, t)) return;
      i12.uniform4iv(this.addr, t), me(e, t);
    }
  }
  function cp(i12, t) {
    let e = this.cache;
    e[0] !== t && (i12.uniform1ui(this.addr, t), e[0] = t);
  }
  function hp(i12, t) {
    let e = this.cache;
    if (t.x !== void 0) (e[0] !== t.x || e[1] !== t.y) && (i12.uniform2ui(this.addr, t.x, t.y), e[0] = t.x, e[1] = t.y);
    else {
      if (pe(e, t)) return;
      i12.uniform2uiv(this.addr, t), me(e, t);
    }
  }
  function up(i12, t) {
    let e = this.cache;
    if (t.x !== void 0) (e[0] !== t.x || e[1] !== t.y || e[2] !== t.z) && (i12.uniform3ui(this.addr, t.x, t.y, t.z), e[0] = t.x, e[1] = t.y, e[2] = t.z);
    else {
      if (pe(e, t)) return;
      i12.uniform3uiv(this.addr, t), me(e, t);
    }
  }
  function dp(i12, t) {
    let e = this.cache;
    if (t.x !== void 0) (e[0] !== t.x || e[1] !== t.y || e[2] !== t.z || e[3] !== t.w) && (i12.uniform4ui(this.addr, t.x, t.y, t.z, t.w), e[0] = t.x, e[1] = t.y, e[2] = t.z, e[3] = t.w);
    else {
      if (pe(e, t)) return;
      i12.uniform4uiv(this.addr, t), me(e, t);
    }
  }
  function Aa(i12) {
    return i12.version === 0 && (i12.compareFunction = Co, i12.needsUpdate = true), i12;
  }
  function fp(i12, t, e) {
    let n = this.cache, s = e.allocateTextureUnit();
    n[0] !== s && (i12.uniform1i(this.addr, s), n[0] = s);
    let r;
    this.type === i12.SAMPLER_2D_SHADOW ? r = Aa(Yc) : r = qc, e.setTexture2D(t || r, s);
  }
  function pp(i12, t, e) {
    let n = this.cache, s = e.allocateTextureUnit();
    n[0] !== s && (i12.uniform1i(this.addr, s), n[0] = s), e.setTexture3D(t || $c, s);
  }
  function mp(i12, t, e) {
    let n = this.cache, s = e.allocateTextureUnit();
    n[0] !== s && (i12.uniform1i(this.addr, s), n[0] = s);
    let r;
    this.type === i12.SAMPLER_CUBE_SHADOW ? r = Aa(Zc) : r = Kc, e.setTextureCube(t || r, s);
  }
  function gp(i12, t, e) {
    let n = this.cache, s = e.allocateTextureUnit();
    n[0] !== s && (i12.uniform1i(this.addr, s), n[0] = s), e.setTexture2DArray(t || Jc, s);
  }
  function _p(i12) {
    switch (i12) {
      case 5126:
        return Qf;
      case 35664:
        return jf;
      case 35665:
        return tp;
      case 35666:
        return ep;
      case 35674:
        return np;
      case 35675:
        return ip;
      case 35676:
        return sp;
      case 5124:
      case 35670:
        return rp;
      case 35667:
      case 35671:
        return ap;
      case 35668:
      case 35672:
        return op;
      case 35669:
      case 35673:
        return lp;
      case 5125:
        return cp;
      case 36294:
        return hp;
      case 36295:
        return up;
      case 36296:
        return dp;
      case 35678:
      case 36198:
      case 36298:
      case 36306:
      case 35682:
        return fp;
      case 35679:
      case 36299:
      case 36307:
        return pp;
      case 35680:
      case 36300:
      case 36308:
      case 36293:
        return mp;
      case 36289:
      case 36303:
      case 36311:
      case 36292:
        return gp;
    }
  }
  function xp(i12, t) {
    i12.uniform1fv(this.addr, t);
  }
  function vp(i12, t) {
    let e = Di(t, this.size, 2);
    i12.uniform2fv(this.addr, e);
  }
  function yp(i12, t) {
    let e = Di(t, this.size, 3);
    i12.uniform3fv(this.addr, e);
  }
  function Mp(i12, t) {
    let e = Di(t, this.size, 4);
    i12.uniform4fv(this.addr, e);
  }
  function Sp(i12, t) {
    let e = Di(t, this.size, 4);
    i12.uniformMatrix2fv(this.addr, false, e);
  }
  function bp(i12, t) {
    let e = Di(t, this.size, 9);
    i12.uniformMatrix3fv(this.addr, false, e);
  }
  function Tp(i12, t) {
    let e = Di(t, this.size, 16);
    i12.uniformMatrix4fv(this.addr, false, e);
  }
  function Ap(i12, t) {
    i12.uniform1iv(this.addr, t);
  }
  function Ep(i12, t) {
    i12.uniform2iv(this.addr, t);
  }
  function wp(i12, t) {
    i12.uniform3iv(this.addr, t);
  }
  function Rp(i12, t) {
    i12.uniform4iv(this.addr, t);
  }
  function Cp(i12, t) {
    i12.uniform1uiv(this.addr, t);
  }
  function Ip(i12, t) {
    i12.uniform2uiv(this.addr, t);
  }
  function Pp(i12, t) {
    i12.uniform3uiv(this.addr, t);
  }
  function Lp(i12, t) {
    i12.uniform4uiv(this.addr, t);
  }
  function Dp(i12, t, e) {
    let n = this.cache, s = t.length, r = Ta(e, s);
    pe(n, r) || (i12.uniform1iv(this.addr, r), me(n, r));
    let a;
    this.type === i12.SAMPLER_2D_SHADOW ? a = Aa(Yc) : a = qc;
    for (let o = 0; o !== s; ++o) e.setTexture2D(t[o] || a, r[o]);
  }
  function Np(i12, t, e) {
    let n = this.cache, s = t.length, r = Ta(e, s);
    pe(n, r) || (i12.uniform1iv(this.addr, r), me(n, r));
    for (let a = 0; a !== s; ++a) e.setTexture3D(t[a] || $c, r[a]);
  }
  function Up(i12, t, e) {
    let n = this.cache, s = t.length, r = Ta(e, s);
    pe(n, r) || (i12.uniform1iv(this.addr, r), me(n, r));
    let a;
    this.type === i12.SAMPLER_CUBE_SHADOW ? a = Aa(Zc) : a = Kc;
    for (let o = 0; o !== s; ++o) e.setTextureCube(t[o] || a, r[o]);
  }
  function Fp(i12, t, e) {
    let n = this.cache, s = t.length, r = Ta(e, s);
    pe(n, r) || (i12.uniform1iv(this.addr, r), me(n, r));
    for (let a = 0; a !== s; ++a) e.setTexture2DArray(t[a] || Jc, r[a]);
  }
  function Op(i12) {
    switch (i12) {
      case 5126:
        return xp;
      case 35664:
        return vp;
      case 35665:
        return yp;
      case 35666:
        return Mp;
      case 35674:
        return Sp;
      case 35675:
        return bp;
      case 35676:
        return Tp;
      case 5124:
      case 35670:
        return Ap;
      case 35667:
      case 35671:
        return Ep;
      case 35668:
      case 35672:
        return wp;
      case 35669:
      case 35673:
        return Rp;
      case 5125:
        return Cp;
      case 36294:
        return Ip;
      case 36295:
        return Pp;
      case 36296:
        return Lp;
      case 35678:
      case 36198:
      case 36298:
      case 36306:
      case 35682:
        return Dp;
      case 35679:
      case 36299:
      case 36307:
        return Np;
      case 35680:
      case 36300:
      case 36308:
      case 36293:
        return Up;
      case 36289:
      case 36303:
      case 36311:
      case 36292:
        return Fp;
    }
  }
  function Ic(i12, t) {
    i12.seq.push(t), i12.map[t.id] = t;
  }
  function Bp(i12, t, e) {
    let n = i12.name, s = n.length;
    for (Oo.lastIndex = 0; ; ) {
      let r = Oo.exec(n), a = Oo.lastIndex, o = r[1], l = r[2] === "]", c = r[3];
      if (l && (o = o | 0), c === void 0 || c === "[" && a + 2 === s) {
        Ic(e, c === void 0 ? new ko(o, i12, t) : new Vo(o, i12, t));
        break;
      } else {
        let m = e.map[o];
        m === void 0 && (m = new Go(o), Ic(e, m)), e = m;
      }
    }
  }
  function Pc(i12, t, e) {
    let n = i12.createShader(t);
    return i12.shaderSource(n, e), i12.compileShader(n), n;
  }
  function Vp(i12, t) {
    let e = i12.split(`
`), n = [], s = Math.max(t - 6, 0), r = Math.min(t + 6, e.length);
    for (let a = s; a < r; a++) {
      let o = a + 1;
      n.push(`${o === t ? ">" : " "} ${o}: ${e[a]}`);
    }
    return n.join(`
`);
  }
  function Gp(i12) {
    Wt._getMatrix(Lc, Wt.workingColorSpace, i12);
    let t = `mat3( ${Lc.elements.map((e) => e.toFixed(4))} )`;
    switch (Wt.getTransfer(i12)) {
      case Hi:
        return [t, "LinearTransferOETF"];
      case Zt:
        return [t, "sRGBTransferOETF"];
      default:
        return Pt("WebGLProgram: Unsupported color space: ", i12), [t, "LinearTransferOETF"];
    }
  }
  function Dc(i12, t, e) {
    let n = i12.getShaderParameter(t, i12.COMPILE_STATUS), r = (i12.getShaderInfoLog(t) || "").trim();
    if (n && r === "") return "";
    let a = /ERROR: 0:(\d+)/.exec(r);
    if (a) {
      let o = parseInt(a[1]);
      return e.toUpperCase() + `

` + r + `

` + Vp(i12.getShaderSource(t), o);
    } else return r;
  }
  function Hp(i12, t) {
    let e = Gp(t);
    return [`vec4 ${i12}( vec4 value ) {`, `	return ${e[1]}( vec4( ${e[0]} * value.rgb, value.a ) );`, "}"].join(`
`);
  }
  function Xp(i12, t) {
    let e = Wp[t];
    return e === void 0 ? (Pt("WebGLProgram: Unsupported toneMapping:", t), "vec3 " + i12 + "( vec3 color ) { return LinearToneMapping( color ); }") : "vec3 " + i12 + "( vec3 color ) { return " + e + "ToneMapping( color ); }";
  }
  function qp() {
    Wt.getLuminanceCoefficients(ya);
    let i12 = ya.x.toFixed(4), t = ya.y.toFixed(4), e = ya.z.toFixed(4);
    return ["float luminance( const in vec3 rgb ) {", `	const vec3 weights = vec3( ${i12}, ${t}, ${e} );`, "	return dot( weights, rgb );", "}"].join(`
`);
  }
  function Yp(i12) {
    return [i12.extensionClipCullDistance ? "#extension GL_ANGLE_clip_cull_distance : require" : "", i12.extensionMultiDraw ? "#extension GL_ANGLE_multi_draw : require" : ""].filter(gs).join(`
`);
  }
  function Zp(i12) {
    let t = [];
    for (let e in i12) {
      let n = i12[e];
      n !== false && t.push("#define " + e + " " + n);
    }
    return t.join(`
`);
  }
  function Jp(i12, t) {
    let e = {}, n = i12.getProgramParameter(t, i12.ACTIVE_ATTRIBUTES);
    for (let s = 0; s < n; s++) {
      let r = i12.getActiveAttrib(t, s), a = r.name, o = 1;
      r.type === i12.FLOAT_MAT2 && (o = 2), r.type === i12.FLOAT_MAT3 && (o = 3), r.type === i12.FLOAT_MAT4 && (o = 4), e[a] = { type: r.type, location: i12.getAttribLocation(t, a), locationSize: o };
    }
    return e;
  }
  function gs(i12) {
    return i12 !== "";
  }
  function Nc(i12, t) {
    let e = t.numSpotLightShadows + t.numSpotLightMaps - t.numSpotLightShadowsWithMaps;
    return i12.replace(/NUM_SUN_LIGHTS/g, t.numSunLights).replace(/NUM_DIR_LIGHTS/g, t.numDirLights).replace(/NUM_SPOT_LIGHTS/g, t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g, t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g, e).replace(/NUM_RECT_AREA_LIGHTS/g, t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g, t.numPointLights).replace(/NUM_HEMI_LIGHTS/g, t.numHemiLights).replace(/NUM_SUN_LIGHT_SHADOWS/g, t.numSunLightShadows).replace(/NUM_DIR_LIGHT_SHADOWS/g, t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g, t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g, t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g, t.numPointLightShadows).replace(/NUM_LIGHT_PROBE_GRIDS/g, t.numLightProbeGrids);
  }
  function Uc(i12, t) {
    return i12.replace(/NUM_CLIPPING_PLANES/g, t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g, t.numClippingPlanes - t.numClipIntersection);
  }
  function Ho(i12) {
    return i12.replace($p, Kp);
  }
  function Kp(i12, t) {
    let e = Ot[t];
    if (e === void 0) throw new Error("THREE.WebGLProgram: Can not resolve #include <" + t + ">");
    return Ho(e);
  }
  function Fc(i12) {
    return i12.replace(Qp, jp);
  }
  function jp(i12, t, e, n) {
    let s = "";
    for (let r = parseInt(t); r < parseInt(e); r++) s += n.replace(/\[\s*i\s*\]/g, "[ " + r + " ]").replace(/UNROLLED_LOOP_INDEX/g, r);
    return s;
  }
  function Oc(i12) {
    let t = `precision ${i12.precision} float;
	precision ${i12.precision} int;
	precision ${i12.precision} sampler2D;
	precision ${i12.precision} samplerCube;
	precision ${i12.precision} sampler3D;
	precision ${i12.precision} sampler2DArray;
	precision ${i12.precision} sampler2DShadow;
	precision ${i12.precision} samplerCubeShadow;
	precision ${i12.precision} sampler2DArrayShadow;
	precision ${i12.precision} isampler2D;
	precision ${i12.precision} isampler3D;
	precision ${i12.precision} isamplerCube;
	precision ${i12.precision} isampler2DArray;
	precision ${i12.precision} usampler2D;
	precision ${i12.precision} usampler3D;
	precision ${i12.precision} usamplerCube;
	precision ${i12.precision} usampler2DArray;
	`;
    return i12.precision === "highp" ? t += `
#define HIGH_PRECISION` : i12.precision === "mediump" ? t += `
#define MEDIUM_PRECISION` : i12.precision === "lowp" && (t += `
#define LOW_PRECISION`), t;
  }
  function em(i12) {
    return tm[i12.shadowMapType] || "SHADOWMAP_TYPE_BASIC";
  }
  function im(i12) {
    return i12.envMap === false ? "ENVMAP_MODE_REFLECTION" : nm[i12.envMapMode] || "ENVMAP_MODE_REFLECTION";
  }
  function rm(i12) {
    return i12.envMap === false ? "ENVMAP_BLENDING_NONE" : sm[i12.combine] || "ENVMAP_BLENDING_NONE";
  }
  function am(i12, t, e, n) {
    let s = i12.getContext(), r = e.defines, a = e.vertexShader, o = e.fragmentShader, l = em(e), c = e.envMapPMREM === true ? "ENVMAP_TYPE_PMREM" : "ENVMAP_TYPE_CUBE", h = im(e), m = rm(e), d = Yp(e), g = Zp(r), _ = s.createProgram(), b, p, f = e.glslVersion ? "#version " + e.glslVersion + `
` : "";
    e.isRawShaderMaterial ? (b = ["#define SHADER_TYPE " + e.shaderType, "#define SHADER_NAME " + e.shaderName, g].filter(gs).join(`
`), b.length > 0 && (b += `
`), p = ["#define SHADER_TYPE " + e.shaderType, "#define SHADER_NAME " + e.shaderName, g].filter(gs).join(`
`), p.length > 0 && (p += `
`)) : (b = [Oc(e), "#define SHADER_TYPE " + e.shaderType, "#define SHADER_NAME " + e.shaderName, g, e.extensionClipCullDistance ? "#define USE_CLIP_DISTANCE" : "", e.batching ? "#define USE_BATCHING" : "", e.batchingColor ? "#define USE_BATCHING_COLOR" : "", e.instancing ? "#define USE_INSTANCING" : "", e.instancingColor ? "#define USE_INSTANCING_COLOR" : "", e.instancingMorph ? "#define USE_INSTANCING_MORPH" : "", e.useFog && e.fog ? "#define USE_FOG" : "", e.useFog && e.fogExp2 ? "#define FOG_EXP2" : "", e.map ? "#define USE_MAP" : "", e.envMap ? "#define USE_ENVMAP" : "", e.envMap ? "#define " + h : "", e.lightMap ? "#define USE_LIGHTMAP" : "", e.aoMap ? "#define USE_AOMAP" : "", e.bumpMap ? "#define USE_BUMPMAP" : "", e.normalMap ? "#define USE_NORMALMAP" : "", e.normalMapObjectSpace ? "#define USE_NORMALMAP_OBJECTSPACE" : "", e.normalMapTangentSpace ? "#define USE_NORMALMAP_TANGENTSPACE" : "", e.displacementMap ? "#define USE_DISPLACEMENTMAP" : "", e.emissiveMap ? "#define USE_EMISSIVEMAP" : "", e.anisotropy ? "#define USE_ANISOTROPY" : "", e.anisotropyMap ? "#define USE_ANISOTROPYMAP" : "", e.clearcoatMap ? "#define USE_CLEARCOATMAP" : "", e.clearcoatRoughnessMap ? "#define USE_CLEARCOAT_ROUGHNESSMAP" : "", e.clearcoatNormalMap ? "#define USE_CLEARCOAT_NORMALMAP" : "", e.diffuseRoughnessMap ? "#define USE_DIFFUSE_ROUGHNESSMAP" : "", e.iridescenceMap ? "#define USE_IRIDESCENCEMAP" : "", e.iridescenceThicknessMap ? "#define USE_IRIDESCENCE_THICKNESSMAP" : "", e.specularMap ? "#define USE_SPECULARMAP" : "", e.specularColorMap ? "#define USE_SPECULAR_COLORMAP" : "", e.specularIntensityMap ? "#define USE_SPECULAR_INTENSITYMAP" : "", e.roughnessMap ? "#define USE_ROUGHNESSMAP" : "", e.metalnessMap ? "#define USE_METALNESSMAP" : "", e.alphaMap ? "#define USE_ALPHAMAP" : "", e.alphaHash ? "#define USE_ALPHAHASH" : "", e.transmission ? "#define USE_TRANSMISSION" : "", e.transmissionMap ? "#define USE_TRANSMISSIONMAP" : "", e.thicknessMap ? "#define USE_THICKNESSMAP" : "", e.sheenColorMap ? "#define USE_SHEEN_COLORMAP" : "", e.sheenRoughnessMap ? "#define USE_SHEEN_ROUGHNESSMAP" : "", e.mapUv ? "#define MAP_UV " + e.mapUv : "", e.alphaMapUv ? "#define ALPHAMAP_UV " + e.alphaMapUv : "", e.lightMapUv ? "#define LIGHTMAP_UV " + e.lightMapUv : "", e.aoMapUv ? "#define AOMAP_UV " + e.aoMapUv : "", e.emissiveMapUv ? "#define EMISSIVEMAP_UV " + e.emissiveMapUv : "", e.bumpMapUv ? "#define BUMPMAP_UV " + e.bumpMapUv : "", e.normalMapUv ? "#define NORMALMAP_UV " + e.normalMapUv : "", e.displacementMapUv ? "#define DISPLACEMENTMAP_UV " + e.displacementMapUv : "", e.metalnessMapUv ? "#define METALNESSMAP_UV " + e.metalnessMapUv : "", e.roughnessMapUv ? "#define ROUGHNESSMAP_UV " + e.roughnessMapUv : "", e.anisotropyMapUv ? "#define ANISOTROPYMAP_UV " + e.anisotropyMapUv : "", e.clearcoatMapUv ? "#define CLEARCOATMAP_UV " + e.clearcoatMapUv : "", e.clearcoatNormalMapUv ? "#define CLEARCOAT_NORMALMAP_UV " + e.clearcoatNormalMapUv : "", e.clearcoatRoughnessMapUv ? "#define CLEARCOAT_ROUGHNESSMAP_UV " + e.clearcoatRoughnessMapUv : "", e.diffuseRoughnessMapUv ? "#define DIFFUSE_ROUGHNESSMAP_UV " + e.diffuseRoughnessMapUv : "", e.iridescenceMapUv ? "#define IRIDESCENCEMAP_UV " + e.iridescenceMapUv : "", e.iridescenceThicknessMapUv ? "#define IRIDESCENCE_THICKNESSMAP_UV " + e.iridescenceThicknessMapUv : "", e.sheenColorMapUv ? "#define SHEEN_COLORMAP_UV " + e.sheenColorMapUv : "", e.sheenRoughnessMapUv ? "#define SHEEN_ROUGHNESSMAP_UV " + e.sheenRoughnessMapUv : "", e.specularMapUv ? "#define SPECULARMAP_UV " + e.specularMapUv : "", e.specularColorMapUv ? "#define SPECULAR_COLORMAP_UV " + e.specularColorMapUv : "", e.specularIntensityMapUv ? "#define SPECULAR_INTENSITYMAP_UV " + e.specularIntensityMapUv : "", e.transmissionMapUv ? "#define TRANSMISSIONMAP_UV " + e.transmissionMapUv : "", e.thicknessMapUv ? "#define THICKNESSMAP_UV " + e.thicknessMapUv : "", e.vertexTangents && e.flatShading === false ? "#define USE_TANGENT" : "", e.vertexNormals ? "#define HAS_NORMAL" : "", e.vertexColors ? "#define USE_COLOR" : "", e.vertexAlphas ? "#define USE_COLOR_ALPHA" : "", e.vertexUv1s ? "#define USE_UV1" : "", e.vertexUv2s ? "#define USE_UV2" : "", e.vertexUv3s ? "#define USE_UV3" : "", e.pointsUvs ? "#define USE_POINTS_UV" : "", e.flatShading ? "#define FLAT_SHADED" : "", e.skinning ? "#define USE_SKINNING" : "", e.morphTargets ? "#define USE_MORPHTARGETS" : "", e.morphNormals && e.flatShading === false ? "#define USE_MORPHNORMALS" : "", e.morphColors ? "#define USE_MORPHCOLORS" : "", e.morphTargetsCount > 0 ? "#define MORPHTARGETS_TEXTURE_STRIDE " + e.morphTextureStride : "", e.morphTargetsCount > 0 ? "#define MORPHTARGETS_COUNT " + e.morphTargetsCount : "", e.doubleSided ? "#define DOUBLE_SIDED" : "", e.flipSided ? "#define FLIP_SIDED" : "", e.shadowMapEnabled ? "#define USE_SHADOWMAP" : "", e.shadowMapEnabled ? "#define " + l : "", e.sizeAttenuation ? "#define USE_SIZEATTENUATION" : "", e.logarithmicDepthBuffer ? "#define USE_LOGARITHMIC_DEPTH_BUFFER" : "", e.reversedDepthBuffer ? "#define USE_REVERSED_DEPTH_BUFFER" : "", "uniform mat4 modelMatrix;", "uniform mat4 modelViewMatrix;", "uniform mat4 projectionMatrix;", "uniform mat4 viewMatrix;", "uniform mat3 normalMatrix;", "uniform vec3 cameraPosition;", "uniform bool isOrthographic;", "#ifdef USE_INSTANCING", "	attribute mat4 instanceMatrix;", "#endif", "#ifdef USE_INSTANCING_COLOR", "	attribute vec3 instanceColor;", "#endif", "#ifdef USE_INSTANCING_MORPH", "	uniform sampler2D morphTexture;", "#endif", "attribute vec3 position;", "attribute vec3 normal;", "attribute vec2 uv;", "#ifdef USE_UV1", "	attribute vec2 uv1;", "#endif", "#ifdef USE_UV2", "	attribute vec2 uv2;", "#endif", "#ifdef USE_UV3", "	attribute vec2 uv3;", "#endif", "#ifdef USE_TANGENT", "	attribute vec4 tangent;", "#endif", "#if defined( USE_COLOR_ALPHA )", "	attribute vec4 color;", "#elif defined( USE_COLOR )", "	attribute vec3 color;", "#endif", "#ifdef USE_SKINNING", "	attribute vec4 skinIndex;", "	attribute vec4 skinWeight;", "#endif", `
`].filter(gs).join(`
`), p = [Oc(e), "#define SHADER_TYPE " + e.shaderType, "#define SHADER_NAME " + e.shaderName, g, e.useFog && e.fog ? "#define USE_FOG" : "", e.useFog && e.fogExp2 ? "#define FOG_EXP2" : "", e.alphaToCoverage ? "#define ALPHA_TO_COVERAGE" : "", e.map ? "#define USE_MAP" : "", e.matcap ? "#define USE_MATCAP" : "", e.envMap ? "#define USE_ENVMAP" : "", e.envMap ? "#define " + c : "", e.envMap ? "#define " + h : "", e.envMap ? "#define " + m : "", e.envMapPMREM ? "#define ENVMAP_MAX_LOD " + e.envMapMaxLod + ".0" : "", e.envMapPMREM ? "#define ENVMAP_SIZE " + e.envMapSize + ".0" : "", e.lightMap ? "#define USE_LIGHTMAP" : "", e.aoMap ? "#define USE_AOMAP" : "", e.bumpMap ? "#define USE_BUMPMAP" : "", e.normalMap ? "#define USE_NORMALMAP" : "", e.normalMapObjectSpace ? "#define USE_NORMALMAP_OBJECTSPACE" : "", e.normalMapTangentSpace ? "#define USE_NORMALMAP_TANGENTSPACE" : "", e.packedNormalMap ? "#define USE_PACKED_NORMALMAP" : "", e.emissiveMap ? "#define USE_EMISSIVEMAP" : "", e.anisotropy ? "#define USE_ANISOTROPY" : "", e.anisotropyMap ? "#define USE_ANISOTROPYMAP" : "", e.clearcoat ? "#define USE_CLEARCOAT" : "", e.clearcoatMap ? "#define USE_CLEARCOATMAP" : "", e.clearcoatRoughnessMap ? "#define USE_CLEARCOAT_ROUGHNESSMAP" : "", e.clearcoatNormalMap ? "#define USE_CLEARCOAT_NORMALMAP" : "", e.diffuseRoughness ? "#define USE_DIFFUSE_ROUGHNESS" : "", e.diffuseRoughnessMap ? "#define USE_DIFFUSE_ROUGHNESSMAP" : "", e.dispersion ? "#define USE_DISPERSION" : "", e.retroreflection ? "#define USE_RETROREFLECTION" : "", e.iridescence ? "#define USE_IRIDESCENCE" : "", e.iridescenceMap ? "#define USE_IRIDESCENCEMAP" : "", e.iridescenceThicknessMap ? "#define USE_IRIDESCENCE_THICKNESSMAP" : "", e.specularMap ? "#define USE_SPECULARMAP" : "", e.specularColorMap ? "#define USE_SPECULAR_COLORMAP" : "", e.specularIntensityMap ? "#define USE_SPECULAR_INTENSITYMAP" : "", e.roughnessMap ? "#define USE_ROUGHNESSMAP" : "", e.metalnessMap ? "#define USE_METALNESSMAP" : "", e.alphaMap ? "#define USE_ALPHAMAP" : "", e.alphaTest ? "#define USE_ALPHATEST" : "", e.alphaHash ? "#define USE_ALPHAHASH" : "", e.sheen ? "#define USE_SHEEN" : "", e.sheenColorMap ? "#define USE_SHEEN_COLORMAP" : "", e.sheenRoughnessMap ? "#define USE_SHEEN_ROUGHNESSMAP" : "", e.transmission ? "#define USE_TRANSMISSION" : "", e.transmissionMap ? "#define USE_TRANSMISSIONMAP" : "", e.thicknessMap ? "#define USE_THICKNESSMAP" : "", e.vertexTangents && e.flatShading === false ? "#define USE_TANGENT" : "", e.vertexColors || e.instancingColor ? "#define USE_COLOR" : "", e.vertexAlphas || e.batchingColor ? "#define USE_COLOR_ALPHA" : "", e.vertexUv1s ? "#define USE_UV1" : "", e.vertexUv2s ? "#define USE_UV2" : "", e.vertexUv3s ? "#define USE_UV3" : "", e.pointsUvs ? "#define USE_POINTS_UV" : "", e.gradientMap ? "#define USE_GRADIENTMAP" : "", e.flatShading ? "#define FLAT_SHADED" : "", e.doubleSided ? "#define DOUBLE_SIDED" : "", e.flipSided ? "#define FLIP_SIDED" : "", e.shadowMapEnabled ? "#define USE_SHADOWMAP" : "", e.shadowMapEnabled ? "#define " + l : "", e.premultipliedAlpha ? "#define PREMULTIPLIED_ALPHA" : "", e.decodeVideoTexture ? "#define DECODE_VIDEO_TEXTURE" : "", e.decodeVideoTextureEmissive ? "#define DECODE_VIDEO_TEXTURE_EMISSIVE" : "", e.logarithmicDepthBuffer ? "#define USE_LOGARITHMIC_DEPTH_BUFFER" : "", e.reversedDepthBuffer ? "#define USE_REVERSED_DEPTH_BUFFER" : "", "uniform mat4 viewMatrix;", "uniform vec3 cameraPosition;", "uniform bool isOrthographic;", e.toneMapping !== gn ? "#define TONE_MAPPING" : "", e.toneMapping !== gn ? Ot.tonemapping_pars_fragment : "", e.toneMapping !== gn ? Xp("toneMapping", e.toneMapping) : "", e.dithering ? "#define DITHERING" : "", e.opaque ? "#define OPAQUE" : "", Ot.colorspace_pars_fragment, Hp("linearToOutputTexel", e.outputColorSpace), qp(), e.useDepthPacking ? "#define DEPTH_PACKING " + e.depthPacking : "", `
`].filter(gs).join(`
`)), a = Ho(a), a = Nc(a, e), a = Uc(a, e), o = Ho(o), o = Nc(o, e), o = Uc(o, e), a = Fc(a), o = Fc(o), e.isRawShaderMaterial !== true && (f = `#version 300 es
`, b = [d, "#define attribute in", "#define varying out", "#define texture2D texture"].join(`
`) + `
` + b, p = ["#define varying in", e.glslVersion === Io ? "" : "layout(location = 0) out highp vec4 pc_fragColor;", e.glslVersion === Io ? "" : "#define gl_FragColor pc_fragColor", "#define gl_FragDepthEXT gl_FragDepth", "#define texture2D texture", "#define textureCube texture", "#define texture2DProj textureProj", "#define texture2DLodEXT textureLod", "#define texture2DProjLodEXT textureProjLod", "#define textureCubeLodEXT textureLod", "#define texture2DGradEXT textureGrad", "#define texture2DProjGradEXT textureProjGrad", "#define textureCubeGradEXT textureGrad"].join(`
`) + `
` + p);
    let T = f + b + a, I = f + p + o, A = Pc(s, s.VERTEX_SHADER, T), w = Pc(s, s.FRAGMENT_SHADER, I);
    s.attachShader(_, A), s.attachShader(_, w), e.index0AttributeName !== void 0 ? s.bindAttribLocation(_, 0, e.index0AttributeName) : e.hasPositionAttribute === true && s.bindAttribLocation(_, 0, "position"), s.linkProgram(_);
    function S(R) {
      if (i12.debug.checkShaderErrors) {
        let N = s.getProgramInfoLog(_) || "", O = s.getShaderInfoLog(A) || "", P = s.getShaderInfoLog(w) || "", B = N.trim(), H = O.trim(), J = P.trim(), G = true, K = true;
        if (s.getProgramParameter(_, s.LINK_STATUS) === false) if (G = false, typeof i12.debug.onShaderError == "function") i12.debug.onShaderError(s, _, A, w);
        else {
          let W = Dc(s, A, "vertex"), Q = Dc(s, w, "fragment");
          Ct("WebGLProgram: Shader Error " + s.getError() + " - VALIDATE_STATUS " + s.getProgramParameter(_, s.VALIDATE_STATUS) + `

Material Name: ` + R.name + `
Material Type: ` + R.type + `

Program Info Log: ` + B + `
` + W + `
` + Q);
        }
        else B !== "" ? Pt("WebGLProgram: Program Info Log:", B) : (H === "" || J === "") && (K = false);
        K && (R.diagnostics = { runnable: G, programLog: B, vertexShader: { log: H, prefix: b }, fragmentShader: { log: J, prefix: p } });
      }
      s.deleteShader(A), s.deleteShader(w), u = new Pi(s, _), y = Jp(s, _);
    }
    let u;
    this.getUniforms = function() {
      return u === void 0 && S(this), u;
    };
    let y;
    this.getAttributes = function() {
      return y === void 0 && S(this), y;
    };
    let D = e.rendererExtensionParallelShaderCompile === false;
    return this.isReady = function() {
      return D === false && (D = s.getProgramParameter(_, zp)), D;
    }, this.destroy = function() {
      n.releaseStatesOfProgram(this), s.deleteProgram(_), this.program = void 0;
    }, this.type = e.shaderType, this.name = e.shaderName, this.id = kp++, this.cacheKey = t, this.usedTimes = 1, this.program = _, this.vertexShader = A, this.fragmentShader = w, this;
  }
  function lm(i12) {
    return i12 === Wn || i12 === ds || i12 === fs;
  }
  function cm(i12, t, e, n, s, r) {
    let a = new qi(), o = new Wo(), l = /* @__PURE__ */ new Set(), c = [], h = /* @__PURE__ */ new Map(), m = n.logarithmicDepthBuffer, d = { MeshDepthMaterial: "depth", MeshDistanceMaterial: "distance", MeshNormalMaterial: "normal", MeshBasicMaterial: "basic", MeshLambertMaterial: "lambert", MeshPhongMaterial: "phong", MeshToonMaterial: "toon", MeshStandardMaterial: "physical", MeshPhysicalMaterial: "physical", MeshMatcapMaterial: "matcap", LineBasicMaterial: "basic", LineDashedMaterial: "dashed", PointsMaterial: "points", ShadowMaterial: "shadow", SpriteMaterial: "sprite" };
    function g(u) {
      return l.add(u), u === 0 ? "uv" : `uv${u}`;
    }
    function _(u, y, D, R, N, O) {
      let P = R.fog, B = N.geometry, H = u.isMeshStandardMaterial || u.isMeshLambertMaterial || u.isMeshPhongMaterial ? R.environment : null, J = u.isMeshStandardMaterial || u.isMeshLambertMaterial && !u.envMap || u.isMeshPhongMaterial && !u.envMap, G = t.get(u.envMap || H, J), K = d[u.type], W = n.precision;
      u.precision !== null && (W = n.getMaxPrecision(u.precision), W !== u.precision && Pt("WebGLProgram.getParameters:", u.precision, "not supported, using", W, "instead."));
      let Q = B.morphAttributes.position || B.morphAttributes.normal || B.morphAttributes.color, gt = Q !== void 0 ? Q.length : 0, _t = 0;
      B.morphAttributes.position !== void 0 && (_t = 1), B.morphAttributes.normal !== void 0 && (_t = 2), B.morphAttributes.color !== void 0 && (_t = 3);
      let Vt, Z, ft, vt;
      if (K) {
        let ut = vn[K];
        Vt = ut.vertexShader, Z = ut.fragmentShader;
      } else {
        Vt = u.vertexShader, Z = u.fragmentShader;
        let ut = o.getVertexShaderStage(u), Ft = o.getFragmentShaderStage(u);
        o.update(u, ut, Ft), ft = ut.id, vt = Ft.id;
      }
      let At = i12.getRenderTarget(), pt = i12.state.buffers.depth.getReversed(), Nt = N.isInstancedMesh === true, ce = N.isBatchedMesh === true, Et = !!u.map, Jt = !!u.matcap, ne = !!G, Gt = ne && G.isPMREMTexture === true, _e = !!u.aoMap, oe = !!u.lightMap, ze = !!u.bumpMap && u.wireframe === false, ie = !!u.normalMap, qe = !!u.displacementMap, xe = !!u.emissiveMap, Pe = !!u.metalnessMap, ke = !!u.roughnessMap, Ve = u.anisotropy > 0, L = u.clearcoat > 0, Ge = u.diffuseRoughness > 0, se = u.dispersion > 0, re = u.retroreflectivity > 0, rt = u.iridescence > 0, de = u.sheen > 0, wt = u.transmission > 0, Dt = Ve && !!u.anisotropyMap, M = L && !!u.clearcoatMap, x = L && !!u.clearcoatNormalMap, U = L && !!u.clearcoatRoughnessMap, j = Ge && !!u.diffuseRoughnessMap, $ = rt && !!u.iridescenceMap, it = rt && !!u.iridescenceThicknessMap, at = de && !!u.sheenColorMap, q = de && !!u.sheenRoughnessMap, Y = !!u.specularMap, st = !!u.specularColorMap, xt = !!u.specularIntensityMap, E = wt && !!u.transmissionMap, X = wt && !!u.thicknessMap, tt = !!u.gradientMap, nt = !!u.alphaMap, ct = u.alphaTest > 0, ht = !!u.alphaHash, Rt = !!u.extensions, et = gn;
      u.toneMapped && (At === null || At.isXRRenderTarget === true) && (et = i12.toneMapping);
      let Ut = Gt ? G.isCompressedCubeTexture ? G.image[0].mipmaps : G.mipmaps : null, bt = { shaderID: K, shaderType: u.type, shaderName: u.name, vertexShader: Vt, fragmentShader: Z, defines: u.defines, customVertexShaderID: ft, customFragmentShaderID: vt, isRawShaderMaterial: u.isRawShaderMaterial === true, glslVersion: u.glslVersion, precision: W, batching: ce, batchingColor: ce && N._colorsTexture !== null, instancing: Nt, instancingColor: Nt && N.instanceColor !== null, instancingMorph: Nt && N.morphTexture !== null, outputColorSpace: At === null ? i12.outputColorSpace : At.isXRRenderTarget === true ? At.texture.colorSpace : Wt.workingColorSpace, alphaToCoverage: !!u.alphaToCoverage, map: Et, matcap: Jt, envMap: ne, envMapMode: ne && G.mapping, envMapPMREM: Gt, envMapMaxLod: Gt ? Ut.length - 1 : null, envMapSize: Gt ? Ut[0].width : null, aoMap: _e, lightMap: oe, bumpMap: ze, normalMap: ie, displacementMap: qe, emissiveMap: xe, normalMapObjectSpace: ie && u.normalMapType === rc, normalMapTangentSpace: ie && u.normalMapType === _a, packedNormalMap: ie && u.normalMapType === _a && lm(u.normalMap.format), metalnessMap: Pe, roughnessMap: ke, anisotropy: Ve, anisotropyMap: Dt, clearcoat: L, clearcoatMap: M, clearcoatNormalMap: x, clearcoatRoughnessMap: U, diffuseRoughness: Ge, diffuseRoughnessMap: j, dispersion: se, retroreflection: re, iridescence: rt, iridescenceMap: $, iridescenceThicknessMap: it, sheen: de, sheenColorMap: at, sheenRoughnessMap: q, specularMap: Y, specularColorMap: st, specularIntensityMap: xt, transmission: wt, transmissionMap: E, thicknessMap: X, gradientMap: tt, opaque: u.transparent === false && u.blending === Ci && u.alphaToCoverage === false, alphaMap: nt, alphaTest: ct, alphaHash: ht, combine: u.combine, mapUv: Et && g(u.map.channel), aoMapUv: _e && g(u.aoMap.channel), lightMapUv: oe && g(u.lightMap.channel), bumpMapUv: ze && g(u.bumpMap.channel), normalMapUv: ie && g(u.normalMap.channel), displacementMapUv: qe && g(u.displacementMap.channel), emissiveMapUv: xe && g(u.emissiveMap.channel), metalnessMapUv: Pe && g(u.metalnessMap.channel), roughnessMapUv: ke && g(u.roughnessMap.channel), anisotropyMapUv: Dt && g(u.anisotropyMap.channel), clearcoatMapUv: M && g(u.clearcoatMap.channel), clearcoatNormalMapUv: x && g(u.clearcoatNormalMap.channel), clearcoatRoughnessMapUv: U && g(u.clearcoatRoughnessMap.channel), diffuseRoughnessMapUv: j && g(u.diffuseRoughnessMap.channel), iridescenceMapUv: $ && g(u.iridescenceMap.channel), iridescenceThicknessMapUv: it && g(u.iridescenceThicknessMap.channel), sheenColorMapUv: at && g(u.sheenColorMap.channel), sheenRoughnessMapUv: q && g(u.sheenRoughnessMap.channel), specularMapUv: Y && g(u.specularMap.channel), specularColorMapUv: st && g(u.specularColorMap.channel), specularIntensityMapUv: xt && g(u.specularIntensityMap.channel), transmissionMapUv: E && g(u.transmissionMap.channel), thicknessMapUv: X && g(u.thicknessMap.channel), alphaMapUv: nt && g(u.alphaMap.channel), vertexTangents: !!B.attributes.tangent && (ie || Ve), vertexNormals: !!B.attributes.normal, vertexColors: u.vertexColors, vertexAlphas: u.vertexColors === true && !!B.attributes.color && B.attributes.color.itemSize === 4, pointsUvs: N.isPoints === true && !!B.attributes.uv && (Et || nt), fog: !!P, useFog: u.fog === true, fogExp2: !!P && P.isFogExp2, flatShading: u.wireframe === false && (u.flatShading === true || B.attributes.normal === void 0 && ie === false && (u.isMeshLambertMaterial || u.isMeshPhongMaterial || u.isMeshStandardMaterial || u.isMeshPhysicalMaterial)), sizeAttenuation: u.sizeAttenuation === true, logarithmicDepthBuffer: m, reversedDepthBuffer: pt, skinning: N.isSkinnedMesh === true, hasPositionAttribute: B.attributes.position !== void 0, morphTargets: B.morphAttributes.position !== void 0, morphNormals: B.morphAttributes.normal !== void 0, morphColors: B.morphAttributes.color !== void 0, morphTargetsCount: gt, morphTextureStride: _t, numSunLights: y.sun.length, numDirLights: y.directional.length, numPointLights: y.point.length, numSpotLights: y.spot.length, numSpotLightMaps: y.spotLightMap.length, numRectAreaLights: y.rectArea.length, numHemiLights: y.hemi.length, numSunLightShadows: y.sunShadowMap.length, numDirLightShadows: y.directionalShadowMap.length, numPointLightShadows: y.pointShadowMap.length, numSpotLightShadows: y.spotShadowMap.length, numSpotLightShadowsWithMaps: y.numSpotLightShadowsWithMaps, numLightProbeGrids: O.filter((ut) => ut.texture !== null).length, numClippingPlanes: r.numPlanes, numClipIntersection: r.numIntersection, dithering: u.dithering, shadowMapEnabled: i12.shadowMap.enabled && D.length > 0, shadowMapType: i12.shadowMap.type, toneMapping: et, decodeVideoTexture: Et && u.map.isVideoTexture === true && Wt.getTransfer(u.map.colorSpace) === Zt, decodeVideoTextureEmissive: xe && u.emissiveMap.isVideoTexture === true && Wt.getTransfer(u.emissiveMap.colorSpace) === Zt, premultipliedAlpha: u.premultipliedAlpha, doubleSided: u.side === mn, flipSided: u.side === we, useDepthPacking: u.depthPacking >= 0, depthPacking: u.depthPacking || 0, index0AttributeName: u.index0AttributeName, extensionClipCullDistance: Rt && u.extensions.clipCullDistance === true && e.has("WEBGL_clip_cull_distance"), extensionMultiDraw: (Rt && u.extensions.multiDraw === true || ce) && e.has("WEBGL_multi_draw"), rendererExtensionParallelShaderCompile: e.has("KHR_parallel_shader_compile"), customProgramCacheKey: u.customProgramCacheKey() };
      return bt.vertexUv1s = l.has(1), bt.vertexUv2s = l.has(2), bt.vertexUv3s = l.has(3), l.clear(), bt;
    }
    function b(u) {
      let y = [];
      if (u.shaderID ? y.push(u.shaderID) : (y.push(u.customVertexShaderID), y.push(u.customFragmentShaderID)), u.defines !== void 0) for (let D in u.defines) y.push(D), y.push(u.defines[D]);
      return u.isRawShaderMaterial === false && (p(y, u), f(y, u)), y.push(u.customProgramCacheKey), y.join();
    }
    function p(u, y) {
      u.push(y.precision), u.push(y.outputColorSpace), u.push(y.envMapMode), u.push(y.envMapPMREM), u.push(y.envMapMaxLod), u.push(y.envMapSize), u.push(y.mapUv), u.push(y.alphaMapUv), u.push(y.lightMapUv), u.push(y.aoMapUv), u.push(y.bumpMapUv), u.push(y.normalMapUv), u.push(y.displacementMapUv), u.push(y.emissiveMapUv), u.push(y.metalnessMapUv), u.push(y.roughnessMapUv), u.push(y.anisotropyMapUv), u.push(y.clearcoatMapUv), u.push(y.clearcoatNormalMapUv), u.push(y.clearcoatRoughnessMapUv), u.push(y.diffuseRoughnessMapUv), u.push(y.iridescenceMapUv), u.push(y.iridescenceThicknessMapUv), u.push(y.sheenColorMapUv), u.push(y.sheenRoughnessMapUv), u.push(y.specularMapUv), u.push(y.specularColorMapUv), u.push(y.specularIntensityMapUv), u.push(y.transmissionMapUv), u.push(y.thicknessMapUv), u.push(y.combine), u.push(y.fogExp2), u.push(y.sizeAttenuation), u.push(y.morphTargetsCount), u.push(y.numSunLights), u.push(y.numDirLights), u.push(y.numPointLights), u.push(y.numSpotLights), u.push(y.numSpotLightMaps), u.push(y.numHemiLights), u.push(y.numRectAreaLights), u.push(y.numSunLightShadows), u.push(y.numDirLightShadows), u.push(y.numPointLightShadows), u.push(y.numSpotLightShadows), u.push(y.numSpotLightShadowsWithMaps), u.push(y.numLightProbeGrids), u.push(y.shadowMapType), u.push(y.toneMapping), u.push(y.numClippingPlanes), u.push(y.numClipIntersection), u.push(y.depthPacking);
    }
    function f(u, y) {
      a.disableAll(), y.instancing && a.enable(0), y.instancingColor && a.enable(1), y.instancingMorph && a.enable(2), y.matcap && a.enable(3), y.envMap && a.enable(4), y.normalMapObjectSpace && a.enable(5), y.normalMapTangentSpace && a.enable(6), y.clearcoat && a.enable(7), y.iridescence && a.enable(8), y.alphaTest && a.enable(9), y.vertexColors && a.enable(10), y.vertexAlphas && a.enable(11), y.vertexUv1s && a.enable(12), y.vertexUv2s && a.enable(13), y.vertexUv3s && a.enable(14), y.vertexTangents && a.enable(15), y.anisotropy && a.enable(16), y.alphaHash && a.enable(17), y.batching && a.enable(18), y.dispersion && a.enable(19), y.retroreflection && a.enable(24), y.diffuseRoughness && a.enable(25), y.batchingColor && a.enable(20), y.gradientMap && a.enable(21), y.packedNormalMap && a.enable(22), y.vertexNormals && a.enable(23), u.push(a.mask), a.disableAll(), y.fog && a.enable(0), y.useFog && a.enable(1), y.flatShading && a.enable(2), y.logarithmicDepthBuffer && a.enable(3), y.reversedDepthBuffer && a.enable(4), y.skinning && a.enable(5), y.morphTargets && a.enable(6), y.morphNormals && a.enable(7), y.morphColors && a.enable(8), y.premultipliedAlpha && a.enable(9), y.shadowMapEnabled && a.enable(10), y.doubleSided && a.enable(11), y.flipSided && a.enable(12), y.useDepthPacking && a.enable(13), y.dithering && a.enable(14), y.transmission && a.enable(15), y.sheen && a.enable(16), y.opaque && a.enable(17), y.pointsUvs && a.enable(18), y.decodeVideoTexture && a.enable(19), y.decodeVideoTextureEmissive && a.enable(20), y.alphaToCoverage && a.enable(21), y.numLightProbeGrids > 0 && a.enable(22), y.hasPositionAttribute && a.enable(23), u.push(a.mask);
    }
    function T(u) {
      let y = d[u.type], D;
      if (y) {
        let R = vn[y];
        D = xc.clone(R.uniforms);
      } else D = u.uniforms;
      return D;
    }
    function I(u, y) {
      let D = h.get(y);
      return D !== void 0 ? ++D.usedTimes : (D = new am(i12, y, u, s), c.push(D), h.set(y, D)), D;
    }
    function A(u) {
      if (--u.usedTimes === 0) {
        let y = c.indexOf(u);
        c[y] = c[c.length - 1], c.pop(), h.delete(u.cacheKey), u.destroy();
      }
    }
    function w(u) {
      o.remove(u);
    }
    function S() {
      o.dispose();
    }
    return { getParameters: _, getProgramCacheKey: b, getUniforms: T, acquireProgram: I, releaseProgram: A, releaseShaderCache: w, programs: c, dispose: S };
  }
  function hm() {
    let i12 = /* @__PURE__ */ new WeakMap();
    function t(a) {
      return i12.has(a);
    }
    function e(a) {
      let o = i12.get(a);
      return o === void 0 && (o = {}, i12.set(a, o)), o;
    }
    function n(a) {
      i12.delete(a);
    }
    function s(a, o, l) {
      i12.get(a)[o] = l;
    }
    function r() {
      i12 = /* @__PURE__ */ new WeakMap();
    }
    return { has: t, get: e, remove: n, update: s, dispose: r };
  }
  function um(i12, t) {
    return i12.groupOrder !== t.groupOrder ? i12.groupOrder - t.groupOrder : i12.renderOrder !== t.renderOrder ? i12.renderOrder - t.renderOrder : i12.material.id !== t.material.id ? i12.material.id - t.material.id : i12.materialVariant !== t.materialVariant ? i12.materialVariant - t.materialVariant : i12.z !== t.z ? i12.z - t.z : i12.id - t.id;
  }
  function Bc(i12, t) {
    return i12.groupOrder !== t.groupOrder ? i12.groupOrder - t.groupOrder : i12.renderOrder !== t.renderOrder ? i12.renderOrder - t.renderOrder : i12.z !== t.z ? t.z - i12.z : i12.id - t.id;
  }
  function zc() {
    let i12 = [], t = 0, e = [], n = [], s = [];
    function r() {
      t = 0, e.length = 0, n.length = 0, s.length = 0;
    }
    function a(d) {
      let g = 0;
      return d.isInstancedMesh && (g += 2), d.isSkinnedMesh && (g += 1), g;
    }
    function o(d, g, _, b, p, f) {
      let T = i12[t];
      return T === void 0 ? (T = { id: d.id, object: d, geometry: g, material: _, materialVariant: a(d), groupOrder: b, renderOrder: d.renderOrder, z: p, group: f }, i12[t] = T) : (T.id = d.id, T.object = d, T.geometry = g, T.material = _, T.materialVariant = a(d), T.groupOrder = b, T.renderOrder = d.renderOrder, T.z = p, T.group = f), t++, T;
    }
    function l(d, g, _, b, p, f, T) {
      T.reversedDepth === true && (p = -p);
      let I = o(d, g, _, b, p, f);
      _.transmission > 0 ? n.push(I) : _.transparent === true ? s.push(I) : e.push(I);
    }
    function c(d, g, _, b, p, f) {
      let T = o(d, g, _, b, p, f);
      _.transmission > 0 ? n.unshift(T) : _.transparent === true ? s.unshift(T) : e.unshift(T);
    }
    function h(d, g) {
      e.length > 1 && e.sort(d || um), n.length > 1 && n.sort(g || Bc), s.length > 1 && s.sort(g || Bc);
    }
    function m() {
      for (let d = t, g = i12.length; d < g; d++) {
        let _ = i12[d];
        if (_.id === null) break;
        _.id = null, _.object = null, _.geometry = null, _.material = null, _.group = null;
      }
    }
    return { opaque: e, transmissive: n, transparent: s, init: r, push: l, unshift: c, finish: m, sort: h };
  }
  function dm() {
    let i12 = /* @__PURE__ */ new WeakMap();
    function t(n, s) {
      let r = i12.get(n), a;
      return r === void 0 ? (a = new zc(), i12.set(n, [a])) : s >= r.length ? (a = new zc(), r.push(a)) : a = r[s], a;
    }
    function e() {
      i12 = /* @__PURE__ */ new WeakMap();
    }
    return { get: t, dispose: e };
  }
  function fm() {
    let i12 = {};
    return { get: function(t) {
      if (i12[t.id] !== void 0) return i12[t.id];
      let e;
      switch (t.type) {
        case "SunLight":
        case "DirectionalLight":
          e = { direction: new k(), color: new kt() };
          break;
        case "SpotLight":
          e = { position: new k(), direction: new k(), color: new kt(), distance: 0, coneCos: 0, penumbraCos: 0, decay: 0 };
          break;
        case "PointLight":
          e = { position: new k(), color: new kt(), distance: 0, decay: 0 };
          break;
        case "HemisphereLight":
          e = { direction: new k(), skyColor: new kt(), groundColor: new kt() };
          break;
        case "RectAreaLight":
          e = { color: new kt(), position: new k(), halfWidth: new k(), halfHeight: new k() };
          break;
      }
      return i12[t.id] = e, e;
    } };
  }
  function pm() {
    let i12 = {};
    return { get: function(t) {
      if (i12[t.id] !== void 0) return i12[t.id];
      let e;
      switch (t.type) {
        case "SunLight":
        case "DirectionalLight":
          e = { shadowIntensity: 1, shadowBias: 0, shadowNormalBias: 0, shadowRadius: 1, shadowMapSize: new Bt() };
          break;
        case "SpotLight":
          e = { shadowIntensity: 1, shadowBias: 0, shadowNormalBias: 0, shadowRadius: 1, shadowMapSize: new Bt() };
          break;
        case "PointLight":
          e = { shadowIntensity: 1, shadowBias: 0, shadowNormalBias: 0, shadowRadius: 1, shadowMapSize: new Bt(), shadowCameraNear: 1, shadowCameraFar: 1e3 };
          break;
      }
      return i12[t.id] = e, e;
    } };
  }
  function gm(i12, t) {
    return (t.castShadow ? 2 : 0) - (i12.castShadow ? 2 : 0) + (t.map ? 1 : 0) - (i12.map ? 1 : 0);
  }
  function _m(i12) {
    let t = new fm(), e = pm(), n = { version: 0, hash: { sunLength: -1, directionalLength: -1, pointLength: -1, spotLength: -1, rectAreaLength: -1, hemiLength: -1, numSunShadows: -1, numDirectionalShadows: -1, numPointShadows: -1, numSpotShadows: -1, numSpotMaps: -1 }, ambient: [0, 0, 0], sun: [], sunShadow: [], sunShadowMap: [], sunShadowMatrix: [], sunShadowCascade: [], directional: [], directionalShadow: [], directionalShadowMap: [], directionalShadowMatrix: [], spot: [], spotLightMap: [], spotShadow: [], spotShadowMap: [], spotLightMatrix: [], rectArea: [], rectAreaLTC1: null, rectAreaLTC2: null, point: [], pointShadow: [], pointShadowMap: [], pointShadowMatrix: [], hemi: [], numSpotLightShadowsWithMaps: 0 }, s = new k(), r = new $t(), a = new $t();
    function o(c) {
      let h = 0, m = 0, d = 0, g = 0, _ = 0, b = 0, p = 0, f = 0, T = 0, I = 0, A = 0, w = 0, S = 0, u = 0, y = 0, D = 0;
      c.sort(gm);
      for (let N = 0, O = c.length; N < O; N++) {
        let P = c[N], B = P.color, H = P.intensity, J = P.distance, G = null;
        if (P.shadow && P.shadow.map && (P.shadow.map.texture.format === Wn ? G = P.shadow.map.texture : G = P.shadow.map.depthTexture || P.shadow.map.texture), P.isAmbientLight) h += B.r * H, m += B.g * H, d += B.b * H;
        else if (P.isSunLight) {
          let K = t.get(P);
          if (K.color.copy(P.color).multiplyScalar(P.intensity), P.castShadow) {
            let W = P.shadow, Q = e.get(P);
            Q.shadowIntensity = W.intensity, Q.shadowBias = W.bias, Q.shadowNormalBias = W.normalBias, Q.shadowRadius = W.radius, Q.shadowMapSize.copy(W.mapSize).multiply(W.getFrameExtents()), n.sunShadow[_] = Q, n.sunShadowMap[_] = G;
            let gt = W.getViewportCount();
            for (let _t = 0; _t < gt; _t++) n.sunShadowMatrix[b + _t] = W.getMatrix(_t), n.sunShadowCascade[b + _t] = W._cascadeData[_t];
            b += gt, _++;
          }
          n.sun[g] = K, g++;
        } else if (P.isDirectionalLight) {
          let K = t.get(P);
          if (K.color.copy(P.color).multiplyScalar(P.intensity), P.castShadow) {
            let W = P.shadow, Q = e.get(P);
            Q.shadowIntensity = W.intensity, Q.shadowBias = W.bias, Q.shadowNormalBias = W.normalBias, Q.shadowRadius = W.radius, Q.shadowMapSize = W.mapSize, n.directionalShadow[p] = Q, n.directionalShadowMap[p] = G, n.directionalShadowMatrix[p] = P.shadow.matrix, w++;
          }
          n.directional[p] = K, p++;
        } else if (P.isSpotLight) {
          let K = t.get(P);
          K.position.setFromMatrixPosition(P.matrixWorld), K.color.copy(B).multiplyScalar(H), K.distance = J, K.coneCos = Math.cos(P.angle), K.penumbraCos = Math.cos(P.angle * (1 - P.penumbra)), K.decay = P.decay, n.spot[T] = K;
          let W = P.shadow;
          if (P.map && (n.spotLightMap[y] = P.map, y++, W.updateMatrices(P), P.castShadow && D++), n.spotLightMatrix[T] = W.matrix, P.castShadow) {
            let Q = e.get(P);
            Q.shadowIntensity = W.intensity, Q.shadowBias = W.bias, Q.shadowNormalBias = W.normalBias, Q.shadowRadius = W.radius, Q.shadowMapSize = W.mapSize, n.spotShadow[T] = Q, n.spotShadowMap[T] = G, u++;
          }
          T++;
        } else if (P.isRectAreaLight) {
          let K = t.get(P);
          K.color.copy(B).multiplyScalar(H), K.halfWidth.set(P.width * 0.5, 0, 0), K.halfHeight.set(0, P.height * 0.5, 0), n.rectArea[I] = K, I++;
        } else if (P.isPointLight) {
          let K = t.get(P);
          if (K.color.copy(P.color).multiplyScalar(P.intensity), K.distance = P.distance, K.decay = P.decay, P.castShadow) {
            let W = P.shadow, Q = e.get(P);
            Q.shadowIntensity = W.intensity, Q.shadowBias = W.bias, Q.shadowNormalBias = W.normalBias, Q.shadowRadius = W.radius, Q.shadowMapSize = W.mapSize, Q.shadowCameraNear = W.camera.near, Q.shadowCameraFar = W.camera.far, n.pointShadow[f] = Q, n.pointShadowMap[f] = G, n.pointShadowMatrix[f] = P.shadow.matrix, S++;
          }
          n.point[f] = K, f++;
        } else if (P.isHemisphereLight) {
          let K = t.get(P);
          K.skyColor.copy(P.color).multiplyScalar(H), K.groundColor.copy(P.groundColor).multiplyScalar(H), n.hemi[A] = K, A++;
        }
      }
      I > 0 && (i12.has("OES_texture_float_linear") === true ? (n.rectAreaLTC1 = dt.LTC_FLOAT_1, n.rectAreaLTC2 = dt.LTC_FLOAT_2) : (n.rectAreaLTC1 = dt.LTC_HALF_1, n.rectAreaLTC2 = dt.LTC_HALF_2)), n.ambient[0] = h, n.ambient[1] = m, n.ambient[2] = d;
      let R = n.hash;
      (R.sunLength !== g || R.directionalLength !== p || R.pointLength !== f || R.spotLength !== T || R.rectAreaLength !== I || R.hemiLength !== A || R.numSunShadows !== _ || R.numDirectionalShadows !== w || R.numPointShadows !== S || R.numSpotShadows !== u || R.numSpotMaps !== y) && (n.sun.length = g, n.directional.length = p, n.spot.length = T, n.rectArea.length = I, n.point.length = f, n.hemi.length = A, n.sunShadow.length = _, n.sunShadowMap.length = _, n.sunShadowMatrix.length = b, n.sunShadowCascade.length = b, n.directionalShadow.length = w, n.directionalShadowMap.length = w, n.directionalShadowMatrix.length = w, n.pointShadow.length = S, n.pointShadowMap.length = S, n.pointShadowMatrix.length = S, n.spotShadow.length = u, n.spotShadowMap.length = u, n.spotLightMatrix.length = u + y - D, n.spotLightMap.length = y, n.numSpotLightShadowsWithMaps = D, R.sunLength = g, R.directionalLength = p, R.pointLength = f, R.spotLength = T, R.rectAreaLength = I, R.hemiLength = A, R.numSunShadows = _, R.numDirectionalShadows = w, R.numPointShadows = S, R.numSpotShadows = u, R.numSpotMaps = y, n.version = mm++);
    }
    function l(c, h) {
      let m = 0, d = 0, g = 0, _ = 0, b = 0, p = 0, f = h.matrixWorldInverse;
      for (let T = 0, I = c.length; T < I; T++) {
        let A = c[T];
        if (A.isSunLight) {
          let w = n.sun[m];
          w.direction.setFromMatrixPosition(A.matrixWorld), w.direction.transformDirection(f), m++;
        } else if (A.isDirectionalLight) {
          let w = n.directional[d];
          w.direction.setFromMatrixPosition(A.matrixWorld), s.setFromMatrixPosition(A.target.matrixWorld), w.direction.sub(s), w.direction.transformDirection(f), d++;
        } else if (A.isSpotLight) {
          let w = n.spot[_];
          w.position.setFromMatrixPosition(A.matrixWorld), w.position.applyMatrix4(f), w.direction.setFromMatrixPosition(A.matrixWorld), s.setFromMatrixPosition(A.target.matrixWorld), w.direction.sub(s), w.direction.transformDirection(f), _++;
        } else if (A.isRectAreaLight) {
          let w = n.rectArea[b];
          w.position.setFromMatrixPosition(A.matrixWorld), w.position.applyMatrix4(f), a.identity(), r.copy(A.matrixWorld), r.premultiply(f), a.extractRotation(r), w.halfWidth.set(A.width * 0.5, 0, 0), w.halfHeight.set(0, A.height * 0.5, 0), w.halfWidth.applyMatrix4(a), w.halfHeight.applyMatrix4(a), b++;
        } else if (A.isPointLight) {
          let w = n.point[g];
          w.position.setFromMatrixPosition(A.matrixWorld), w.position.applyMatrix4(f), g++;
        } else if (A.isHemisphereLight) {
          let w = n.hemi[p];
          w.direction.setFromMatrixPosition(A.matrixWorld), w.direction.transformDirection(f), p++;
        }
      }
    }
    return { setup: o, setupView: l, state: n };
  }
  function kc(i12) {
    let t = new _m(i12), e = [], n = [], s = [];
    function r(m) {
      h.camera = m, e.length = 0, n.length = 0, s.length = 0;
    }
    function a(m) {
      m.isLightProbeGrid ? s.push(m) : e.push(m);
    }
    function o(m) {
      n.push(m);
    }
    function l() {
      t.setup(e), s.sort((m, d) => m.priority - d.priority || m.id - d.id);
    }
    function c(m) {
      t.setupView(e, m);
    }
    let h = { lightsArray: e, shadowsArray: n, lightProbeGridArray: s, camera: null, lights: t, transmissionRenderTarget: {}, textureUnits: 0 };
    return { init: r, state: h, setupLights: l, setupLightsView: c, pushLight: a, pushShadow: o };
  }
  function xm(i12) {
    let t = /* @__PURE__ */ new WeakMap();
    function e(s, r = 0) {
      let a = t.get(s), o;
      return a === void 0 ? (o = new kc(i12), t.set(s, [o])) : r >= a.length ? (o = new kc(i12), a.push(o)) : o = a[r], o;
    }
    function n() {
      t = /* @__PURE__ */ new WeakMap();
    }
    return { get: e, dispose: n };
  }
  function bm(i12, t, e) {
    let n = new Bn(), s = new Bt(), r = new Bt(), a = new jt(), o = new gr(), l = new _r(), c = {}, h = e.maxTextureSize, m = { [Gn]: we, [we]: Gn, [mn]: mn }, d = new pn({ defines: { VSM_SAMPLES: 8 }, uniforms: { shadow_pass: { value: null }, resolution: { value: new Bt() }, radius: { value: 4 } }, vertexShader: vm, fragmentShader: ym }), g = d.clone();
    g.defines.HORIZONTAL_PASS = 1;
    let _ = new wn();
    _.setAttribute("position", new tn(new Float32Array([-1, -1, 0.5, 3, -1, 0.5, -1, 3, 0.5]), 3));
    let b = new Xe(_, d), p = this;
    this.enabled = false, this.autoUpdate = true, this.needsUpdate = false, this.type = rs;
    let f = this.type;
    this.render = function(S, u, y) {
      if (p.enabled === false || p.autoUpdate === false && p.needsUpdate === false || S.length === 0) return;
      this.type === Fl && (Pt("WebGLShadowMap: PCFSoftShadowMap has been removed. Using PCFShadowMap instead."), this.type = rs);
      let D = i12.getRenderTarget(), R = i12.getActiveCubeFace(), N = i12.getActiveMipmapLevel(), O = i12.state;
      O.setBlending(ei), O.buffers.depth.getReversed() === true ? O.buffers.color.setClear(0, 0, 0, 0) : O.buffers.color.setClear(1, 1, 1, 1), O.buffers.depth.setTest(true), O.setScissorTest(false);
      let P = f !== this.type;
      P && u.traverse(function(B) {
        B.material && (Array.isArray(B.material) ? B.material.forEach((H) => H.needsUpdate = true) : B.material.needsUpdate = true);
      });
      for (let B = 0, H = S.length; B < H; B++) {
        let J = S[B], G = J.shadow;
        if (G === void 0) {
          Pt("WebGLShadowMap:", J, "has no shadow.");
          continue;
        }
        if (G.autoUpdate === false && G.needsUpdate === false) continue;
        s.copy(G.mapSize);
        let K = G.getFrameExtents();
        s.multiply(K), r.copy(G.mapSize), (s.x > h || s.y > h) && (s.x > h && (r.x = Math.floor(h / K.x), s.x = r.x * K.x, G.mapSize.x = r.x), s.y > h && (r.y = Math.floor(h / K.y), s.y = r.y * K.y, G.mapSize.y = r.y));
        let W = i12.state.buffers.depth.getReversed();
        if (G.camera._reversedDepth = W, G.map === null || P === true) {
          if (G.map !== null && (G.map.depthTexture !== null && (G.map.depthTexture.dispose(), G.map.depthTexture = null), G.map.dispose()), this.type === Ri) {
            if (J.isPointLight) {
              Pt("WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.");
              continue;
            }
            G.map = new Fe(s.x, s.y, { format: Wn, type: nn, minFilter: Ee, magFilter: Ee, generateMipmaps: false }), G.map.texture.name = J.name + ".shadowMap", G.map.depthTexture = new Rn(s.x, s.y, Be), G.map.depthTexture.name = J.name + ".shadowMapDepth", G.map.depthTexture.format = hn, G.map.depthTexture.compareFunction = null, G.map.depthTexture.minFilter = ae, G.map.depthTexture.magFilter = ae;
          } else J.isPointLight ? (G.map = new _s(s.x), G.map.depthTexture = new ji(s.x, en)) : (G.map = new Fe(s.x, s.y), G.map.depthTexture = new Rn(s.x, s.y, en)), G.map.depthTexture.name = J.name + ".shadowMap", G.map.depthTexture.format = hn, this.type === rs ? (G.map.depthTexture.compareFunction = W ? Ro : wo, G.map.depthTexture.minFilter = Ee, G.map.depthTexture.magFilter = Ee) : (G.map.depthTexture.compareFunction = null, G.map.depthTexture.minFilter = ae, G.map.depthTexture.magFilter = ae);
          G.camera.updateProjectionMatrix();
        }
        G.map.isWebGLCubeRenderTarget !== true && (G.map.width !== s.x || G.map.height !== s.y) && G.map.setSize(s.x, s.y);
        let Q = G.map.isWebGLCubeRenderTarget ? 6 : G.getViewportCount();
        J.isPointLight !== true && G.updateMatrices(J, y);
        let gt = (G.camera.layers.mask & 4294967294) !== 0 ? G.camera.layers : y.layers;
        for (let _t = 0; _t < Q; _t++) {
          let Vt = G.getCamera(_t);
          if (J.isPointLight) {
            let Z = G.camera, ft = G.matrix, vt = J.distance || Z.far;
            vt !== Z.far && (Z.far = vt, Z.updateProjectionMatrix()), ms.setFromMatrixPosition(J.matrixWorld), Z.position.copy(ms), Bo.copy(Z.position), Bo.add(Mm[_t]), Z.up.copy(Sm[_t]), Z.lookAt(Bo), Z.updateMatrixWorld(), ft.makeTranslation(-ms.x, -ms.y, -ms.z), Vc.multiplyMatrices(Z.projectionMatrix, Z.matrixWorldInverse), G._frustum.setFromProjectionMatrix(Vc, Z.coordinateSystem, Z.reversedDepth);
          }
          if (G.map.isWebGLCubeRenderTarget) i12.setRenderTarget(G.map, _t), i12.clear();
          else {
            _t === 0 && (i12.setRenderTarget(G.map), i12.clear());
            let Z = G.getViewport(_t);
            a.set(r.x * Z.x, r.y * Z.y, r.x * Z.z, r.y * Z.w), O.viewport(a);
          }
          n = G.getFrustum(_t), A(u, y, Vt, J, gt, this.type);
        }
        G.isPointLightShadow !== true && this.type === Ri && T(G, y), G.needsUpdate = false;
      }
      f = this.type, p.needsUpdate = false, i12.setRenderTarget(D, R, N);
    };
    function T(S, u) {
      let y = t.update(b);
      d.defines.VSM_SAMPLES !== S.blurSamples && (d.defines.VSM_SAMPLES = S.blurSamples, g.defines.VSM_SAMPLES = S.blurSamples, d.needsUpdate = true, g.needsUpdate = true), S.mapPass === null ? S.mapPass = new Fe(s.x, s.y, { format: Wn, type: nn }) : (S.mapPass.width !== S.map.width || S.mapPass.height !== S.map.height) && S.mapPass.setSize(S.map.width, S.map.height), d.uniforms.shadow_pass.value = S.map.depthTexture, d.uniforms.resolution.value.set(S.map.width, S.map.height), d.uniforms.radius.value = S.radius, i12.setRenderTarget(S.mapPass), i12.clear(), i12.renderBufferDirect(u, null, y, d, b, null), g.uniforms.shadow_pass.value = S.mapPass.texture, g.uniforms.resolution.value.set(S.map.width, S.map.height), g.uniforms.radius.value = S.radius, i12.setRenderTarget(S.map), i12.clear(), i12.renderBufferDirect(u, null, y, g, b, null);
    }
    function I(S, u, y, D) {
      let R = null, N = y.isPointLight === true ? S.customDistanceMaterial : S.customDepthMaterial;
      if (N !== void 0) R = N;
      else if (R = y.isPointLight === true ? l : o, i12.localClippingEnabled && u.clipShadows === true && Array.isArray(u.clippingPlanes) && u.clippingPlanes.length !== 0 || u.displacementMap && u.displacementScale !== 0 || u.alphaMap && u.alphaTest > 0 || u.map && u.alphaTest > 0 || u.alphaToCoverage === true) {
        let O = R.uuid, P = u.uuid, B = c[O];
        B === void 0 && (B = {}, c[O] = B);
        let H = B[P];
        H === void 0 && (H = R.clone(), B[P] = H, u.addEventListener("dispose", w)), R = H;
      }
      if (R.visible = u.visible, R.wireframe = u.wireframe, D === Ri ? R.side = u.shadowSide !== null ? u.shadowSide : u.side : R.side = u.shadowSide !== null ? u.shadowSide : m[u.side], R.alphaMap = u.alphaMap, R.alphaTest = u.alphaToCoverage === true ? 0.5 : u.alphaTest, R.map = u.map, R.clipShadows = u.clipShadows, R.clippingPlanes = u.clippingPlanes, R.clipIntersection = u.clipIntersection, R.displacementMap = u.displacementMap, R.displacementScale = u.displacementScale, R.displacementBias = u.displacementBias, R.wireframeLinewidth = u.wireframeLinewidth, R.linewidth = u.linewidth, y.isPointLight === true && R.isMeshDistanceMaterial === true) {
        let O = i12.properties.get(R);
        O.light = y;
      }
      return R;
    }
    function A(S, u, y, D, R, N) {
      if (S.visible === false) return;
      if (S.layers.test(R) && (S.isMesh || S.isLine || S.isPoints) && (S.castShadow || S.receiveShadow && N === Ri) && (!S.frustumCulled || S.intersectsFrustum(n))) {
        S.modelViewMatrix.multiplyMatrices(y.matrixWorldInverse, S.matrixWorld);
        let B = t.update(S), H = S.material;
        if (Array.isArray(H)) {
          let J = B.groups;
          for (let G = 0, K = J.length; G < K; G++) {
            let W = J[G], Q = H[W.materialIndex];
            if (Q && Q.visible) {
              let gt = I(S, Q, D, N);
              S.onBeforeShadow(i12, S, u, y, B, gt, W), i12.renderBufferDirect(y, null, B, gt, S, W), S.onAfterShadow(i12, S, u, y, B, gt, W);
            }
          }
        } else if (H.visible) {
          let J = I(S, H, D, N);
          S.onBeforeShadow(i12, S, u, y, B, J, null), i12.renderBufferDirect(y, null, B, J, S, null), S.onAfterShadow(i12, S, u, y, B, J, null);
        }
      }
      let P = S.children;
      for (let B = 0, H = P.length; B < H; B++) A(P[B], u, y, D, R, N);
    }
    function w(S) {
      S.target.removeEventListener("dispose", w);
      for (let y in c) {
        let D = c[y], R = S.target.uuid;
        R in D && (D[R].dispose(), delete D[R]);
      }
    }
  }
  function Tm(i12, t) {
    function e() {
      let E = false, X = new jt(), tt = null, nt = new jt(0, 0, 0, 0);
      return { setMask: function(ct) {
        tt !== ct && !E && (i12.colorMask(ct, ct, ct, ct), tt = ct);
      }, setLocked: function(ct) {
        E = ct;
      }, setClear: function(ct, ht, Rt, et, Ut) {
        Ut === true && (ct *= et, ht *= et, Rt *= et), X.set(ct, ht, Rt, et), nt.equals(X) === false && (i12.clearColor(ct, ht, Rt, et), nt.copy(X));
      }, reset: function() {
        E = false, tt = null, nt.set(-1, 0, 0, 0);
      } };
    }
    function n() {
      let E = false, X = false, tt = null, nt = null, ct = null;
      return { setReversed: function(ht) {
        if (X !== ht) {
          let Rt = t.get("EXT_clip_control");
          ht ? Rt.clipControlEXT(Rt.LOWER_LEFT_EXT, Rt.ZERO_TO_ONE_EXT) : Rt.clipControlEXT(Rt.LOWER_LEFT_EXT, Rt.NEGATIVE_ONE_TO_ONE_EXT), X = ht;
          let et = ct;
          ct = null, this.setClear(et);
        }
      }, getReversed: function() {
        return X;
      }, setTest: function(ht) {
        ht ? pt(i12.DEPTH_TEST) : Nt(i12.DEPTH_TEST);
      }, setMask: function(ht) {
        tt !== ht && !E && (i12.depthMask(ht), tt = ht);
      }, setFunc: function(ht) {
        if (X && (ht = gc[ht]), nt !== ht) {
          switch (ht) {
            case Zs:
              i12.depthFunc(i12.NEVER);
              break;
            case Js:
              i12.depthFunc(i12.ALWAYS);
              break;
            case $s:
              i12.depthFunc(i12.LESS);
              break;
            case Mi:
              i12.depthFunc(i12.LEQUAL);
              break;
            case Ks:
              i12.depthFunc(i12.EQUAL);
              break;
            case Qs:
              i12.depthFunc(i12.GEQUAL);
              break;
            case js:
              i12.depthFunc(i12.GREATER);
              break;
            case tr:
              i12.depthFunc(i12.NOTEQUAL);
              break;
            default:
              i12.depthFunc(i12.LEQUAL);
          }
          nt = ht;
        }
      }, setLocked: function(ht) {
        E = ht;
      }, setClear: function(ht) {
        ct !== ht && (ct = ht, X && (ht = 1 - ht), i12.clearDepth(ht));
      }, reset: function() {
        E = false, tt = null, nt = null, ct = null, X = false;
      } };
    }
    function s() {
      let E = false, X = null, tt = null, nt = null, ct = null, ht = null, Rt = null, et = null, Ut = null;
      return { setTest: function(bt) {
        E || (bt ? pt(i12.STENCIL_TEST) : Nt(i12.STENCIL_TEST));
      }, setMask: function(bt) {
        X !== bt && !E && (i12.stencilMask(bt), X = bt);
      }, setFunc: function(bt, ut, Ft) {
        (tt !== bt || nt !== ut || ct !== Ft) && (i12.stencilFunc(bt, ut, Ft), tt = bt, nt = ut, ct = Ft);
      }, setOp: function(bt, ut, Ft) {
        (ht !== bt || Rt !== ut || et !== Ft) && (i12.stencilOp(bt, ut, Ft), ht = bt, Rt = ut, et = Ft);
      }, setLocked: function(bt) {
        E = bt;
      }, setClear: function(bt) {
        Ut !== bt && (i12.clearStencil(bt), Ut = bt);
      }, reset: function() {
        E = false, X = null, tt = null, nt = null, ct = null, ht = null, Rt = null, et = null, Ut = null;
      } };
    }
    let r = new e(), a = new n(), o = new s(), l = {}, c = /* @__PURE__ */ new WeakMap(), h = {}, m = {}, d = {}, g = /* @__PURE__ */ new WeakMap(), _ = [], b = null, p = false, f = null, T = null, I = null, A = null, w = null, S = null, u = null, y = new kt(0, 0, 0), D = 0, R = false, N = null, O = null, P = null, B = null, H = null, J = i12.getParameter(i12.MAX_COMBINED_TEXTURE_IMAGE_UNITS), G = false, K = 0, W = i12.getParameter(i12.VERSION);
    W.indexOf("WebGL") !== -1 ? (K = parseFloat(/^WebGL (\d)/.exec(W)[1]), G = K >= 1) : W.indexOf("OpenGL ES") !== -1 && (K = parseFloat(/^OpenGL ES (\d)/.exec(W)[1]), G = K >= 2);
    let Q = null, gt = {}, _t = i12.getParameter(i12.SCISSOR_BOX), Vt = i12.getParameter(i12.VIEWPORT), Z = new jt().fromArray(_t), ft = new jt().fromArray(Vt);
    function vt(E, X, tt, nt) {
      let ct = new Uint8Array(4), ht = i12.createTexture();
      i12.bindTexture(E, ht), i12.texParameteri(E, i12.TEXTURE_MIN_FILTER, i12.NEAREST), i12.texParameteri(E, i12.TEXTURE_MAG_FILTER, i12.NEAREST);
      for (let Rt = 0; Rt < tt; Rt++) E === i12.TEXTURE_3D || E === i12.TEXTURE_2D_ARRAY ? i12.texImage3D(X, 0, i12.RGBA, 1, 1, nt, 0, i12.RGBA, i12.UNSIGNED_BYTE, ct) : i12.texImage2D(X + Rt, 0, i12.RGBA, 1, 1, 0, i12.RGBA, i12.UNSIGNED_BYTE, ct);
      return ht;
    }
    let At = {};
    At[i12.TEXTURE_2D] = vt(i12.TEXTURE_2D, i12.TEXTURE_2D, 1), At[i12.TEXTURE_CUBE_MAP] = vt(i12.TEXTURE_CUBE_MAP, i12.TEXTURE_CUBE_MAP_POSITIVE_X, 6), At[i12.TEXTURE_2D_ARRAY] = vt(i12.TEXTURE_2D_ARRAY, i12.TEXTURE_2D_ARRAY, 1, 1), At[i12.TEXTURE_3D] = vt(i12.TEXTURE_3D, i12.TEXTURE_3D, 1, 1), r.setClear(0, 0, 0, 1), a.setClear(1), o.setClear(0), pt(i12.DEPTH_TEST), a.setFunc(Mi), ie(false), qe(ro), pt(i12.CULL_FACE), oe(ei);
    function pt(E) {
      h[E] !== true && (i12.enable(E), h[E] = true);
    }
    function Nt(E) {
      h[E] !== false && (i12.disable(E), h[E] = false);
    }
    function ce(E, X) {
      return E === i12.FRAMEBUFFER ? d[i12.DRAW_FRAMEBUFFER] === X && d[i12.READ_FRAMEBUFFER] === X ? false : (i12.bindFramebuffer(i12.FRAMEBUFFER, X), d[i12.DRAW_FRAMEBUFFER] = X, d[i12.READ_FRAMEBUFFER] = X, true) : d[E] === X ? false : (i12.bindFramebuffer(E, X), d[E] = X, true);
    }
    function Et(E) {
      return E === i12.FRAMEBUFFER && (E = i12.DRAW_FRAMEBUFFER), d[E] || null;
    }
    function Jt(E, X) {
      let tt = _, nt = false;
      if (E) {
        tt = g.get(X), tt === void 0 && (tt = [], g.set(X, tt));
        let ct = E.textures;
        if (tt.length !== ct.length || tt[0] !== i12.COLOR_ATTACHMENT0) {
          for (let ht = 0, Rt = ct.length; ht < Rt; ht++) tt[ht] = i12.COLOR_ATTACHMENT0 + ht;
          tt.length = ct.length, nt = true;
        }
      } else tt[0] !== i12.BACK && (tt[0] = i12.BACK, nt = true);
      nt && i12.drawBuffers(tt);
    }
    function ne(E) {
      return b !== E ? (i12.useProgram(E), b = E, true) : false;
    }
    let Gt = { [ni]: i12.FUNC_ADD, [Bl]: i12.FUNC_SUBTRACT, [zl]: i12.FUNC_REVERSE_SUBTRACT };
    Gt[kl] = i12.MIN, Gt[Vl] = i12.MAX;
    let _e = { [Gl]: i12.ZERO, [Hl]: i12.ONE, [Wl]: i12.SRC_COLOR, [co]: i12.SRC_ALPHA, [$l]: i12.SRC_ALPHA_SATURATE, [Zl]: i12.DST_COLOR, [ql]: i12.DST_ALPHA, [Xl]: i12.ONE_MINUS_SRC_COLOR, [ho]: i12.ONE_MINUS_SRC_ALPHA, [Jl]: i12.ONE_MINUS_DST_COLOR, [Yl]: i12.ONE_MINUS_DST_ALPHA, [Kl]: i12.CONSTANT_COLOR, [Ql]: i12.ONE_MINUS_CONSTANT_COLOR, [jl]: i12.CONSTANT_ALPHA, [tc]: i12.ONE_MINUS_CONSTANT_ALPHA };
    function oe(E, X, tt, nt, ct, ht, Rt, et, Ut, bt) {
      if (E === ei) {
        p === true && (Nt(i12.BLEND), p = false);
        return;
      }
      if (p === false && (pt(i12.BLEND), p = true), E !== Ol) {
        if (E !== f || bt !== R) {
          if ((T !== ni || w !== ni) && (i12.blendEquation(i12.FUNC_ADD), T = ni, w = ni), bt) switch (E) {
            case Ci:
              i12.blendFuncSeparate(i12.ONE, i12.ONE_MINUS_SRC_ALPHA, i12.ONE, i12.ONE_MINUS_SRC_ALPHA);
              break;
            case ao:
              i12.blendFunc(i12.ONE, i12.ONE);
              break;
            case oo:
              i12.blendFuncSeparate(i12.ZERO, i12.ONE_MINUS_SRC_COLOR, i12.ZERO, i12.ONE);
              break;
            case lo:
              i12.blendFuncSeparate(i12.DST_COLOR, i12.ONE_MINUS_SRC_ALPHA, i12.ZERO, i12.ONE);
              break;
            default:
              Ct("WebGLState: Invalid blending: ", E);
              break;
          }
          else switch (E) {
            case Ci:
              i12.blendFuncSeparate(i12.SRC_ALPHA, i12.ONE_MINUS_SRC_ALPHA, i12.ONE, i12.ONE_MINUS_SRC_ALPHA);
              break;
            case ao:
              i12.blendFuncSeparate(i12.SRC_ALPHA, i12.ONE, i12.ONE, i12.ONE);
              break;
            case oo:
              Ct("WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true");
              break;
            case lo:
              Ct("WebGLState: MultiplyBlending requires material.premultipliedAlpha = true");
              break;
            default:
              Ct("WebGLState: Invalid blending: ", E);
              break;
          }
          I = null, A = null, S = null, u = null, y.set(0, 0, 0), D = 0, f = E, R = bt;
        }
        return;
      }
      ct = ct || X, ht = ht || tt, Rt = Rt || nt, (X !== T || ct !== w) && (i12.blendEquationSeparate(Gt[X], Gt[ct]), T = X, w = ct), (tt !== I || nt !== A || ht !== S || Rt !== u) && (i12.blendFuncSeparate(_e[tt], _e[nt], _e[ht], _e[Rt]), I = tt, A = nt, S = ht, u = Rt), (et.equals(y) === false || Ut !== D) && (i12.blendColor(et.r, et.g, et.b, Ut), y.copy(et), D = Ut), f = E, R = false;
    }
    function ze(E, X) {
      E.side === mn ? Nt(i12.CULL_FACE) : pt(i12.CULL_FACE);
      let tt = E.side === we;
      X && (tt = !tt), ie(tt), E.blending === Ci && E.transparent === false ? oe(ei) : oe(E.blending, E.blendEquation, E.blendSrc, E.blendDst, E.blendEquationAlpha, E.blendSrcAlpha, E.blendDstAlpha, E.blendColor, E.blendAlpha, E.premultipliedAlpha), a.setFunc(E.depthFunc), a.setTest(E.depthTest), a.setMask(E.depthWrite), r.setMask(E.colorWrite);
      let nt = E.stencilWrite;
      o.setTest(nt), nt && (o.setMask(E.stencilWriteMask), o.setFunc(E.stencilFunc, E.stencilRef, E.stencilFuncMask), o.setOp(E.stencilFail, E.stencilZFail, E.stencilZPass)), Pe(E.polygonOffset, E.polygonOffsetFactor, E.polygonOffsetUnits), E.alphaToCoverage === true ? pt(i12.SAMPLE_ALPHA_TO_COVERAGE) : Nt(i12.SAMPLE_ALPHA_TO_COVERAGE);
    }
    function ie(E) {
      N !== E && (E ? i12.frontFace(i12.CW) : i12.frontFace(i12.CCW), N = E);
    }
    function qe(E) {
      E !== Nl ? (pt(i12.CULL_FACE), E !== O && (E === ro ? i12.cullFace(i12.BACK) : E === Ul ? i12.cullFace(i12.FRONT) : i12.cullFace(i12.FRONT_AND_BACK))) : Nt(i12.CULL_FACE), O = E;
    }
    function xe(E) {
      E !== P && (G && i12.lineWidth(E), P = E);
    }
    function Pe(E, X, tt) {
      E ? (pt(i12.POLYGON_OFFSET_FILL), (B !== X || H !== tt) && (B = X, H = tt, a.getReversed() && (X = -X, tt = -tt), i12.polygonOffset(X, tt))) : Nt(i12.POLYGON_OFFSET_FILL);
    }
    function ke(E) {
      E ? pt(i12.SCISSOR_TEST) : Nt(i12.SCISSOR_TEST);
    }
    function Ve(E) {
      E === void 0 && (E = i12.TEXTURE0 + J - 1), Q !== E && (i12.activeTexture(E), Q = E);
    }
    function L(E, X, tt) {
      tt === void 0 && (Q === null ? tt = i12.TEXTURE0 + J - 1 : tt = Q);
      let nt = gt[tt];
      nt === void 0 && (nt = { type: void 0, texture: void 0 }, gt[tt] = nt), (nt.type !== E || nt.texture !== X) && (Q !== tt && (i12.activeTexture(tt), Q = tt), i12.bindTexture(E, X || At[E]), nt.type = E, nt.texture = X);
    }
    function Ge() {
      let E = gt[Q];
      E !== void 0 && E.type !== void 0 && (i12.bindTexture(E.type, null), E.type = void 0, E.texture = void 0);
    }
    function se() {
      try {
        i12.compressedTexImage2D(...arguments);
      } catch (E) {
        Ct("WebGLState:", E);
      }
    }
    function re() {
      try {
        i12.compressedTexImage3D(...arguments);
      } catch (E) {
        Ct("WebGLState:", E);
      }
    }
    function rt() {
      try {
        i12.texSubImage2D(...arguments);
      } catch (E) {
        Ct("WebGLState:", E);
      }
    }
    function de() {
      try {
        i12.texSubImage3D(...arguments);
      } catch (E) {
        Ct("WebGLState:", E);
      }
    }
    function wt() {
      try {
        i12.compressedTexSubImage2D(...arguments);
      } catch (E) {
        Ct("WebGLState:", E);
      }
    }
    function Dt() {
      try {
        i12.compressedTexSubImage3D(...arguments);
      } catch (E) {
        Ct("WebGLState:", E);
      }
    }
    function M() {
      try {
        i12.texStorage2D(...arguments);
      } catch (E) {
        Ct("WebGLState:", E);
      }
    }
    function x() {
      try {
        i12.texStorage3D(...arguments);
      } catch (E) {
        Ct("WebGLState:", E);
      }
    }
    function U() {
      try {
        i12.texImage2D(...arguments);
      } catch (E) {
        Ct("WebGLState:", E);
      }
    }
    function j() {
      try {
        i12.texImage3D(...arguments);
      } catch (E) {
        Ct("WebGLState:", E);
      }
    }
    function $(E) {
      return m[E] !== void 0 ? m[E] : i12.getParameter(E);
    }
    function it(E, X) {
      m[E] !== X && (i12.pixelStorei(E, X), m[E] = X);
    }
    function at(E) {
      Z.equals(E) === false && (i12.scissor(E.x, E.y, E.z, E.w), Z.copy(E));
    }
    function q(E) {
      ft.equals(E) === false && (i12.viewport(E.x, E.y, E.z, E.w), ft.copy(E));
    }
    function Y(E, X) {
      let tt = c.get(X);
      tt === void 0 && (tt = /* @__PURE__ */ new WeakMap(), c.set(X, tt));
      let nt = tt.get(E);
      nt === void 0 && (nt = i12.getUniformBlockIndex(X, E.name), i12.uniformBlockBinding(X, nt, nt), tt.set(E, nt));
    }
    function st(E, X, tt) {
      let ct = c.get(X).get(E);
      l[ct] !== tt && (i12.bindBufferBase(i12.UNIFORM_BUFFER, ct, tt), l[ct] = tt);
    }
    function xt() {
      i12.disable(i12.BLEND), i12.disable(i12.CULL_FACE), i12.disable(i12.DEPTH_TEST), i12.disable(i12.POLYGON_OFFSET_FILL), i12.disable(i12.SCISSOR_TEST), i12.disable(i12.STENCIL_TEST), i12.disable(i12.SAMPLE_ALPHA_TO_COVERAGE), i12.blendEquation(i12.FUNC_ADD), i12.blendFunc(i12.ONE, i12.ZERO), i12.blendFuncSeparate(i12.ONE, i12.ZERO, i12.ONE, i12.ZERO), i12.blendColor(0, 0, 0, 0), i12.colorMask(true, true, true, true), i12.clearColor(0, 0, 0, 0), i12.depthMask(true), i12.depthFunc(i12.LESS), a.setReversed(false), i12.clearDepth(1), i12.stencilMask(4294967295), i12.stencilFunc(i12.ALWAYS, 0, 4294967295), i12.stencilOp(i12.KEEP, i12.KEEP, i12.KEEP), i12.clearStencil(0), i12.cullFace(i12.BACK), i12.frontFace(i12.CCW), i12.polygonOffset(0, 0), i12.activeTexture(i12.TEXTURE0), i12.bindFramebuffer(i12.FRAMEBUFFER, null), i12.bindFramebuffer(i12.DRAW_FRAMEBUFFER, null), i12.bindFramebuffer(i12.READ_FRAMEBUFFER, null), i12.useProgram(null), i12.lineWidth(1), i12.scissor(0, 0, i12.canvas.width, i12.canvas.height), i12.viewport(0, 0, i12.canvas.width, i12.canvas.height), i12.pixelStorei(i12.PACK_ALIGNMENT, 4), i12.pixelStorei(i12.UNPACK_ALIGNMENT, 4), i12.pixelStorei(i12.UNPACK_FLIP_Y_WEBGL, false), i12.pixelStorei(i12.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false), i12.pixelStorei(i12.UNPACK_COLORSPACE_CONVERSION_WEBGL, i12.BROWSER_DEFAULT_WEBGL), i12.pixelStorei(i12.PACK_ROW_LENGTH, 0), i12.pixelStorei(i12.PACK_SKIP_PIXELS, 0), i12.pixelStorei(i12.PACK_SKIP_ROWS, 0), i12.pixelStorei(i12.UNPACK_ROW_LENGTH, 0), i12.pixelStorei(i12.UNPACK_IMAGE_HEIGHT, 0), i12.pixelStorei(i12.UNPACK_SKIP_PIXELS, 0), i12.pixelStorei(i12.UNPACK_SKIP_ROWS, 0), i12.pixelStorei(i12.UNPACK_SKIP_IMAGES, 0), h = {}, m = {}, Q = null, gt = {}, d = {}, l = {}, g = /* @__PURE__ */ new WeakMap(), _ = [], b = null, p = false, f = null, T = null, I = null, A = null, w = null, S = null, u = null, y = new kt(0, 0, 0), D = 0, R = false, N = null, O = null, P = null, B = null, H = null, Z.set(0, 0, i12.canvas.width, i12.canvas.height), ft.set(0, 0, i12.canvas.width, i12.canvas.height), r.reset(), a.reset(), o.reset();
    }
    return { buffers: { color: r, depth: a, stencil: o }, enable: pt, disable: Nt, bindFramebuffer: ce, getBoundFramebuffer: Et, drawBuffers: Jt, useProgram: ne, setBlending: oe, setMaterial: ze, setFlipSided: ie, setCullFace: qe, setLineWidth: xe, setPolygonOffset: Pe, setScissorTest: ke, activeTexture: Ve, bindTexture: L, unbindTexture: Ge, compressedTexImage2D: se, compressedTexImage3D: re, texImage2D: U, texImage3D: j, pixelStorei: it, getParameter: $, updateUBOMapping: Y, uniformBlockBinding: st, texStorage2D: M, texStorage3D: x, texSubImage2D: rt, texSubImage3D: de, compressedTexSubImage2D: wt, compressedTexSubImage3D: Dt, scissor: at, viewport: q, reset: xt };
  }
  function Am(i12, t, e, n, s, r, a) {
    let o = t.has("WEBGL_multisampled_render_to_texture") ? t.get("WEBGL_multisampled_render_to_texture") : null, l = typeof navigator > "u" ? false : /OculusBrowser/g.test(navigator.userAgent), c = new Bt(), h = /* @__PURE__ */ new WeakMap(), m = /* @__PURE__ */ new Set(), d, g = /* @__PURE__ */ new WeakMap(), _ = /* @__PURE__ */ new Set(), b = new FinalizationRegistry((M) => _.delete(M)), p = false;
    try {
      p = typeof OffscreenCanvas < "u" && new OffscreenCanvas(1, 1).getContext("2d") !== null;
    } catch {
    }
    function f(M, x) {
      return p ? new OffscreenCanvas(M, x) : Wi("canvas");
    }
    function T(M, x, U) {
      let j = 1, $ = Dt(M);
      if (($.width > U || $.height > U) && (j = U / Math.max($.width, $.height)), j < 1) if (typeof HTMLImageElement < "u" && M instanceof HTMLImageElement || typeof HTMLCanvasElement < "u" && M instanceof HTMLCanvasElement || typeof ImageBitmap < "u" && M instanceof ImageBitmap || typeof VideoFrame < "u" && M instanceof VideoFrame) {
        let it = Math.floor(j * $.width), at = Math.floor(j * $.height);
        d === void 0 && (d = f(it, at));
        let q = x ? f(it, at) : d;
        return q.width = it, q.height = at, q.getContext("2d").drawImage(M, 0, 0, it, at), Pt("WebGLRenderer: Texture has been resized from (" + $.width + "x" + $.height + ") to (" + it + "x" + at + ")."), q;
      } else return "data" in M && Pt("WebGLRenderer: Image in DataTexture is too big (" + $.width + "x" + $.height + ")."), M;
      return M;
    }
    function I(M) {
      return M.type === Be && (t.has("OES_texture_float_linear") === false || t.has("EXT_color_buffer_float") === false) ? false : M.generateMipmaps;
    }
    function A(M) {
      i12.generateMipmap(M);
    }
    function w(M) {
      return M.isWebGLCubeRenderTarget ? i12.TEXTURE_CUBE_MAP : M.isWebGL3DRenderTarget ? i12.TEXTURE_3D : M.isWebGLArrayRenderTarget || M.isCompressedArrayTexture ? i12.TEXTURE_2D_ARRAY : i12.TEXTURE_2D;
    }
    function S(M, x, U, j, $, it = false) {
      if (M !== null) {
        if (i12[M] !== void 0) return i12[M];
        Pt("WebGLRenderer: Attempt to use non-existing WebGL internal format '" + M + "'");
      }
      let at;
      j && (at = t.get("EXT_texture_norm16"), at || Pt("WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension"));
      let q = x;
      if (x === i12.RED && (U === i12.FLOAT && (q = i12.R32F), U === i12.HALF_FLOAT && (q = i12.R16F), U === i12.UNSIGNED_BYTE && (q = i12.R8), U === i12.UNSIGNED_SHORT && at && (q = at.R16_EXT), U === i12.SHORT && at && (q = at.R16_SNORM_EXT)), x === i12.RED_INTEGER && (U === i12.UNSIGNED_BYTE && (q = i12.R8UI), U === i12.UNSIGNED_SHORT && (q = i12.R16UI), U === i12.UNSIGNED_INT && (q = i12.R32UI), U === i12.BYTE && (q = i12.R8I), U === i12.SHORT && (q = i12.R16I), U === i12.INT && (q = i12.R32I)), x === i12.RG && (U === i12.FLOAT && (q = i12.RG32F), U === i12.HALF_FLOAT && (q = i12.RG16F), U === i12.UNSIGNED_BYTE && (q = i12.RG8), U === i12.UNSIGNED_SHORT && at && (q = at.RG16_EXT), U === i12.SHORT && at && (q = at.RG16_SNORM_EXT)), x === i12.RG_INTEGER && (U === i12.UNSIGNED_BYTE && (q = i12.RG8UI), U === i12.UNSIGNED_SHORT && (q = i12.RG16UI), U === i12.UNSIGNED_INT && (q = i12.RG32UI), U === i12.BYTE && (q = i12.RG8I), U === i12.SHORT && (q = i12.RG16I), U === i12.INT && (q = i12.RG32I)), x === i12.RGB_INTEGER && (U === i12.UNSIGNED_BYTE && (q = i12.RGB8UI), U === i12.UNSIGNED_SHORT && (q = i12.RGB16UI), U === i12.UNSIGNED_INT && (q = i12.RGB32UI), U === i12.BYTE && (q = i12.RGB8I), U === i12.SHORT && (q = i12.RGB16I), U === i12.INT && (q = i12.RGB32I)), x === i12.RGBA_INTEGER && (U === i12.UNSIGNED_BYTE && (q = i12.RGBA8UI), U === i12.UNSIGNED_SHORT && (q = i12.RGBA16UI), U === i12.UNSIGNED_INT && (q = i12.RGBA32UI), U === i12.BYTE && (q = i12.RGBA8I), U === i12.SHORT && (q = i12.RGBA16I), U === i12.INT && (q = i12.RGBA32I)), x === i12.RGB && (U === i12.UNSIGNED_SHORT && at && (q = at.RGB16_EXT), U === i12.SHORT && at && (q = at.RGB16_SNORM_EXT), U === i12.UNSIGNED_INT_5_9_9_9_REV && (q = i12.RGB9_E5), U === i12.UNSIGNED_INT_10F_11F_11F_REV && (q = i12.R11F_G11F_B10F)), x === i12.RGBA) {
        let Y = it ? Hi : Wt.getTransfer($);
        U === i12.FLOAT && (q = i12.RGBA32F), U === i12.HALF_FLOAT && (q = i12.RGBA16F), U === i12.UNSIGNED_BYTE && (q = Y === Zt ? i12.SRGB8_ALPHA8 : i12.RGBA8), U === i12.UNSIGNED_SHORT && at && (q = at.RGBA16_EXT), U === i12.SHORT && at && (q = at.RGBA16_SNORM_EXT), U === i12.UNSIGNED_SHORT_4_4_4_4 && (q = i12.RGBA4), U === i12.UNSIGNED_SHORT_5_5_5_1 && (q = i12.RGB5_A1);
      }
      return (q === i12.R16F || q === i12.R32F || q === i12.RG16F || q === i12.RG32F || q === i12.RGBA16F || q === i12.RGBA32F) && t.get("EXT_color_buffer_float"), q;
    }
    function u(M, x) {
      let U;
      return M ? x === null || x === en || x === si ? U = i12.DEPTH24_STENCIL8 : x === Be ? U = i12.DEPTH32F_STENCIL8 : x === Ii && (U = i12.DEPTH24_STENCIL8, Pt("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")) : x === null || x === en || x === si ? U = i12.DEPTH_COMPONENT24 : x === Be ? U = i12.DEPTH_COMPONENT32F : x === Ii && (U = i12.DEPTH_COMPONENT16), U;
    }
    function y(M, x) {
      return I(M) === true || M.isFramebufferTexture && M.minFilter !== ae && M.minFilter !== Ee ? Math.log2(Math.max(x.width, x.height)) + 1 : M.mipmaps.length > 0 ? M.mipmaps.length : M.isCompressedTexture && Array.isArray(M.image) ? x.mipmaps.length : 1;
    }
    function D(M) {
      let x = new WeakRef(M);
      n.get(M).__ref = x, _.add(x), b.register(M, x, x);
    }
    function R(M) {
      let x = n.get(M).__ref;
      x !== void 0 && (_.delete(x), b.unregister(x));
    }
    function N(M) {
      P(M.target);
    }
    function O(M) {
      B(M.target);
    }
    function P(M) {
      M.removeEventListener("dispose", N), R(M), J(M), M.isVideoTexture && h.delete(M), M.isHTMLTexture && m.delete(M);
    }
    function B(M) {
      M.removeEventListener("dispose", O), R(M), K(M);
    }
    function H() {
      for (let M of _) {
        let x = M.deref();
        x !== void 0 && (x.isRenderTarget === true ? B(x) : P(x));
      }
      _.clear(), m.clear();
    }
    function J(M) {
      let x = n.get(M);
      if (x.__webglInit === void 0) return;
      let U = M.source, j = g.get(U);
      if (j) {
        let $ = j[x.__cacheKey];
        $.usedTimes--, $.usedTimes === 0 && G(M), Object.keys(j).length === 0 && g.delete(U);
      }
      n.remove(M);
    }
    function G(M) {
      let x = n.get(M);
      i12.deleteTexture(x.__webglTexture);
      let U = M.source, j = g.get(U);
      delete j[x.__cacheKey], a.memory.textures--;
    }
    function K(M) {
      let x = n.get(M);
      x.__depthDisposeCallback && x.__depthDisposeCallback();
      let U = M.depthTexture;
      if (U && U.renderTarget === M && P(U), M.isWebGLCubeRenderTarget) for (let $ = 0; $ < 6; $++) {
        if (Array.isArray(x.__webglFramebuffer[$])) for (let it = 0; it < x.__webglFramebuffer[$].length; it++) i12.deleteFramebuffer(x.__webglFramebuffer[$][it]);
        else i12.deleteFramebuffer(x.__webglFramebuffer[$]);
        x.__webglDepthbuffer && i12.deleteRenderbuffer(x.__webglDepthbuffer[$]);
      }
      else {
        if (Array.isArray(x.__webglFramebuffer)) for (let $ = 0; $ < x.__webglFramebuffer.length; $++) i12.deleteFramebuffer(x.__webglFramebuffer[$]);
        else i12.deleteFramebuffer(x.__webglFramebuffer);
        if (x.__webglDepthbuffer && i12.deleteRenderbuffer(x.__webglDepthbuffer), x.__webglMultisampledFramebuffer && i12.deleteFramebuffer(x.__webglMultisampledFramebuffer), x.__webglColorRenderbuffer) for (let $ = 0; $ < x.__webglColorRenderbuffer.length; $++) x.__webglColorRenderbuffer[$] && i12.deleteRenderbuffer(x.__webglColorRenderbuffer[$]);
        x.__webglDepthRenderbuffer && i12.deleteRenderbuffer(x.__webglDepthRenderbuffer);
      }
      let j = M.textures;
      for (let $ = 0, it = j.length; $ < it; $++) {
        let at = n.get(j[$]);
        at.__webglTexture && (i12.deleteTexture(at.__webglTexture), a.memory.textures--), n.remove(j[$]);
      }
      n.remove(M);
    }
    let W = 0;
    function Q() {
      W = 0;
    }
    function gt() {
      return W;
    }
    function _t(M) {
      W = M;
    }
    function Vt() {
      let M = W;
      return M >= s.maxTextures && Pt("WebGLTextures: Trying to use " + (M + 1) + " texture units while this GPU supports only " + s.maxTextures), W += 1, M;
    }
    function Z(M) {
      let x = [];
      return x.push(M.wrapS), x.push(M.wrapT), x.push(M.wrapR || 0), x.push(M.magFilter), x.push(M.minFilter), x.push(M.anisotropy), x.push(M.internalFormat), x.push(M.format), x.push(M.type), x.push(M.generateMipmaps), x.push(M.mipmapsAutoUpdate), x.push(M.premultiplyAlpha), x.push(M.flipY), x.push(M.unpackAlignment), x.push(M.colorSpace), x.join();
    }
    function ft(M, x) {
      let U = n.get(M);
      if (M.isVideoTexture && de(M), M.isRenderTargetTexture === false && M.isExternalTexture !== true && M.version > 0 && U.__version !== M.version) {
        let j = M.image;
        if (j === null) Pt("WebGLRenderer: Texture marked for update but no image data found.");
        else if (j.complete === false) Pt("WebGLRenderer: Texture marked for update but image is incomplete");
        else {
          oe(U, M, x);
          return;
        }
      } else M.isExternalTexture && (U.__webglTexture = M.sourceTexture ? M.sourceTexture : null);
      e.bindTexture(i12.TEXTURE_2D, U.__webglTexture, i12.TEXTURE0 + x);
    }
    function vt(M, x) {
      let U = n.get(M);
      if (M.isRenderTargetTexture === false && M.version > 0 && U.__version !== M.version) {
        oe(U, M, x);
        return;
      } else M.isExternalTexture && (U.__webglTexture = M.sourceTexture ? M.sourceTexture : null);
      e.bindTexture(i12.TEXTURE_2D_ARRAY, U.__webglTexture, i12.TEXTURE0 + x);
    }
    function At(M, x) {
      let U = n.get(M);
      if (M.isRenderTargetTexture === false && M.version > 0 && U.__version !== M.version) {
        oe(U, M, x);
        return;
      }
      e.bindTexture(i12.TEXTURE_3D, U.__webglTexture, i12.TEXTURE0 + x);
    }
    function pt(M, x) {
      let U = n.get(M);
      if (M.version > 0 && U.__version !== M.version) {
        ze(U, M, x);
        return;
      }
      e.bindTexture(i12.TEXTURE_CUBE_MAP, U.__webglTexture, i12.TEXTURE0 + x);
    }
    let Nt = { [er]: i12.REPEAT, [ln]: i12.CLAMP_TO_EDGE, [nr]: i12.MIRRORED_REPEAT }, ce = { [ae]: i12.NEAREST, [Dr]: i12.NEAREST_MIPMAP_NEAREST, [yo]: i12.NEAREST_MIPMAP_LINEAR, [Ee]: i12.LINEAR, [ic]: i12.LINEAR_MIPMAP_NEAREST, [ii]: i12.LINEAR_MIPMAP_LINEAR }, Et = { [oc]: i12.NEVER, [Co]: i12.ALWAYS, [lc]: i12.LESS, [wo]: i12.LEQUAL, [cc]: i12.EQUAL, [Ro]: i12.GEQUAL, [hc]: i12.GREATER, [uc]: i12.NOTEQUAL };
    function Jt(M, x) {
      let U = x.magFilter, j = x.minFilter;
      if (x.type === Be && x.format !== hn && x.format !== _n && t.has("OES_texture_float_linear") === false && ((U !== ae || j !== ae && j !== Dr) && cn("WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device. Falling back to nearest filtering."), U = ae, j = j !== ae && j !== Ee && x.mipmaps.length > 0 ? Dr : ae), i12.texParameteri(M, i12.TEXTURE_WRAP_S, Nt[x.wrapS]), i12.texParameteri(M, i12.TEXTURE_WRAP_T, Nt[x.wrapT]), (M === i12.TEXTURE_3D || M === i12.TEXTURE_2D_ARRAY) && i12.texParameteri(M, i12.TEXTURE_WRAP_R, Nt[x.wrapR]), i12.texParameteri(M, i12.TEXTURE_MAG_FILTER, ce[U]), i12.texParameteri(M, i12.TEXTURE_MIN_FILTER, ce[j]), x.compareFunction && (i12.texParameteri(M, i12.TEXTURE_COMPARE_MODE, i12.COMPARE_REF_TO_TEXTURE), i12.texParameteri(M, i12.TEXTURE_COMPARE_FUNC, Et[x.compareFunction])), t.has("EXT_texture_filter_anisotropic") === true) {
        if (x.magFilter === ae || x.minFilter !== yo && x.minFilter !== ii || x.type === Be && t.has("OES_texture_float_linear") === false) return;
        if (x.anisotropy > 1 || n.get(x).__currentAnisotropy) {
          let $ = t.get("EXT_texture_filter_anisotropic");
          i12.texParameterf(M, $.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(x.anisotropy, s.getMaxAnisotropy())), n.get(x).__currentAnisotropy = x.anisotropy;
        }
      }
    }
    function ne(M, x) {
      let U = false;
      M.__webglInit === void 0 && (M.__webglInit = true, x.addEventListener("dispose", N), D(x));
      let j = x.source, $ = g.get(j);
      $ === void 0 && ($ = {}, g.set(j, $));
      let it = Z(x);
      if (it !== M.__cacheKey) {
        $[it] === void 0 && ($[it] = { texture: i12.createTexture(), usedTimes: 0 }, a.memory.textures++, U = true), $[it].usedTimes++;
        let at = $[M.__cacheKey];
        at !== void 0 && ($[M.__cacheKey].usedTimes--, at.usedTimes === 0 && G(x)), M.__cacheKey = it, M.__webglTexture = $[it].texture;
      }
      return U;
    }
    function Gt(M, x, U) {
      return Math.floor(Math.floor(M / U) / x);
    }
    function _e(M, x, U, j) {
      let it = M.updateRanges;
      if (it.length === 0) e.texSubImage2D(i12.TEXTURE_2D, 0, 0, 0, x.width, x.height, U, j, x.data);
      else {
        it.sort((xt, E) => xt.start - E.start);
        let at = 0;
        for (let xt = 1; xt < it.length; xt++) {
          let E = it[at], X = it[xt], tt = E.start + E.count, nt = Gt(X.start, x.width, 4), ct = Gt(E.start, x.width, 4);
          X.start <= tt + 1 && nt === ct && Gt(X.start + X.count - 1, x.width, 4) === nt ? E.count = Math.max(E.count, X.start + X.count - E.start) : (++at, it[at] = X);
        }
        it.length = at + 1;
        let q = e.getParameter(i12.UNPACK_ROW_LENGTH), Y = e.getParameter(i12.UNPACK_SKIP_PIXELS), st = e.getParameter(i12.UNPACK_SKIP_ROWS);
        e.pixelStorei(i12.UNPACK_ROW_LENGTH, x.width);
        for (let xt = 0, E = it.length; xt < E; xt++) {
          let X = it[xt], tt = Math.floor(X.start / 4), nt = Math.ceil(X.count / 4), ct = tt % x.width, ht = Math.floor(tt / x.width), Rt = nt, et = 1;
          e.pixelStorei(i12.UNPACK_SKIP_PIXELS, ct), e.pixelStorei(i12.UNPACK_SKIP_ROWS, ht), e.texSubImage2D(i12.TEXTURE_2D, 0, ct, ht, Rt, et, U, j, x.data);
        }
        M.clearUpdateRanges(), e.pixelStorei(i12.UNPACK_ROW_LENGTH, q), e.pixelStorei(i12.UNPACK_SKIP_PIXELS, Y), e.pixelStorei(i12.UNPACK_SKIP_ROWS, st);
      }
    }
    function oe(M, x, U) {
      let j = i12.TEXTURE_2D;
      (x.isDataArrayTexture || x.isCompressedArrayTexture) && (j = i12.TEXTURE_2D_ARRAY), x.isData3DTexture && (j = i12.TEXTURE_3D);
      let $ = ne(M, x), it = x.source;
      e.bindTexture(j, M.__webglTexture, i12.TEXTURE0 + U);
      let at = n.get(it);
      if (it.version !== at.__version || $ === true) {
        if (e.activeTexture(i12.TEXTURE0 + U), (typeof ImageBitmap < "u" && x.image instanceof ImageBitmap) === false) {
          let et = Wt.getPrimaries(Wt.workingColorSpace), Ut = x.colorSpace === In ? null : Wt.getPrimaries(x.colorSpace), bt = x.colorSpace === In || et === Ut ? i12.NONE : i12.BROWSER_DEFAULT_WEBGL;
          e.pixelStorei(i12.UNPACK_FLIP_Y_WEBGL, x.flipY), e.pixelStorei(i12.UNPACK_PREMULTIPLY_ALPHA_WEBGL, x.premultiplyAlpha), e.pixelStorei(i12.UNPACK_COLORSPACE_CONVERSION_WEBGL, bt);
        }
        e.pixelStorei(i12.UNPACK_ALIGNMENT, x.unpackAlignment);
        let Y = T(x.image, false, s.maxTextureSize);
        Y = wt(x, Y);
        let st = r.convert(x.format, x.colorSpace), xt = r.convert(x.type), E = S(x.internalFormat, st, xt, x.normalized, x.colorSpace, x.isVideoTexture);
        Jt(j, x);
        let X, tt = x.mipmaps, nt = x.isVideoTexture !== true, ct = at.__version === void 0 || $ === true, ht = it.dataReady, Rt = y(x, Y);
        if (x.isDepthTexture) E = u(x.format === _n, x.type), ct && (nt ? e.texStorage2D(i12.TEXTURE_2D, 1, E, Y.width, Y.height) : e.texImage2D(i12.TEXTURE_2D, 0, E, Y.width, Y.height, 0, st, xt, null));
        else if (x.isDataTexture) if (tt.length > 0) {
          nt && ct && e.texStorage2D(i12.TEXTURE_2D, Rt, E, tt[0].width, tt[0].height);
          for (let et = 0, Ut = tt.length; et < Ut; et++) X = tt[et], nt ? ht && e.texSubImage2D(i12.TEXTURE_2D, et, 0, 0, X.width, X.height, st, xt, X.data) : e.texImage2D(i12.TEXTURE_2D, et, E, X.width, X.height, 0, st, xt, X.data);
          x.generateMipmaps = false;
        } else nt ? (ct && e.texStorage2D(i12.TEXTURE_2D, Rt, E, Y.width, Y.height), ht && _e(x, Y, st, xt)) : e.texImage2D(i12.TEXTURE_2D, 0, E, Y.width, Y.height, 0, st, xt, Y.data);
        else if (x.isCompressedTexture) if (x.isCompressedArrayTexture) {
          nt && ct && e.texStorage3D(i12.TEXTURE_2D_ARRAY, Rt, E, tt[0].width, tt[0].height, Y.depth);
          for (let et = 0, Ut = tt.length; et < Ut; et++) if (X = tt[et], x.format !== sn) if (st !== null) if (nt) {
            if (ht) if (x.layerUpdates.size > 0) {
              let bt = Fo(X.width, X.height, x.format, x.type);
              for (let ut of x.layerUpdates) {
                let Ft = X.data.subarray(ut * bt / X.data.BYTES_PER_ELEMENT, (ut + 1) * bt / X.data.BYTES_PER_ELEMENT);
                e.compressedTexSubImage3D(i12.TEXTURE_2D_ARRAY, et, 0, 0, ut, X.width, X.height, 1, st, Ft);
              }
            } else e.compressedTexSubImage3D(i12.TEXTURE_2D_ARRAY, et, 0, 0, 0, X.width, X.height, Y.depth, st, X.data);
          } else e.compressedTexImage3D(i12.TEXTURE_2D_ARRAY, et, E, X.width, X.height, Y.depth, 0, X.data, 0, 0);
          else Pt("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");
          else nt ? ht && e.texSubImage3D(i12.TEXTURE_2D_ARRAY, et, 0, 0, 0, X.width, X.height, Y.depth, st, xt, X.data) : e.texImage3D(i12.TEXTURE_2D_ARRAY, et, E, X.width, X.height, Y.depth, 0, st, xt, X.data);
          x.layerUpdates.size > 0 && x.clearLayerUpdates();
        } else {
          nt && ct && e.texStorage2D(i12.TEXTURE_2D, Rt, E, tt[0].width, tt[0].height);
          for (let et = 0, Ut = tt.length; et < Ut; et++) X = tt[et], x.format !== sn ? st !== null ? nt ? ht && e.compressedTexSubImage2D(i12.TEXTURE_2D, et, 0, 0, X.width, X.height, st, X.data) : e.compressedTexImage2D(i12.TEXTURE_2D, et, E, X.width, X.height, 0, X.data) : Pt("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()") : nt ? ht && e.texSubImage2D(i12.TEXTURE_2D, et, 0, 0, X.width, X.height, st, xt, X.data) : e.texImage2D(i12.TEXTURE_2D, et, E, X.width, X.height, 0, st, xt, X.data);
        }
        else if (x.isDataArrayTexture) if (nt) {
          if (ct && e.texStorage3D(i12.TEXTURE_2D_ARRAY, Rt, E, Y.width, Y.height, Y.depth), ht) if (x.layerUpdates.size > 0) {
            let et = Fo(Y.width, Y.height, x.format, x.type);
            for (let Ut of x.layerUpdates) {
              let bt = Y.data.subarray(Ut * et / Y.data.BYTES_PER_ELEMENT, (Ut + 1) * et / Y.data.BYTES_PER_ELEMENT);
              e.texSubImage3D(i12.TEXTURE_2D_ARRAY, 0, 0, 0, Ut, Y.width, Y.height, 1, st, xt, bt);
            }
            x.clearLayerUpdates();
          } else e.texSubImage3D(i12.TEXTURE_2D_ARRAY, 0, 0, 0, 0, Y.width, Y.height, Y.depth, st, xt, Y.data);
        } else e.texImage3D(i12.TEXTURE_2D_ARRAY, 0, E, Y.width, Y.height, Y.depth, 0, st, xt, Y.data);
        else if (x.isData3DTexture) nt ? (ct && e.texStorage3D(i12.TEXTURE_3D, Rt, E, Y.width, Y.height, Y.depth), ht && e.texSubImage3D(i12.TEXTURE_3D, 0, 0, 0, 0, Y.width, Y.height, Y.depth, st, xt, Y.data)) : e.texImage3D(i12.TEXTURE_3D, 0, E, Y.width, Y.height, Y.depth, 0, st, xt, Y.data);
        else if (x.isFramebufferTexture) {
          if (ct) if (nt) e.texStorage2D(i12.TEXTURE_2D, Rt, E, Y.width, Y.height);
          else {
            let et = Y.width, Ut = Y.height;
            for (let bt = 0; bt < Rt; bt++) e.texImage2D(i12.TEXTURE_2D, bt, E, et, Ut, 0, st, xt, null), et >>= 1, Ut >>= 1;
          }
        } else if (x.isHTMLTexture) {
          if (typeof i12.texElementSubImage2D == "function") {
            let et = i12.canvas;
            if (et.getAttribute("content") !== "drawable" && et.setAttribute("content", "drawable"), Y.hasAttribute("drawable") || Y.setAttribute("drawable", ""), Y.parentNode !== et) {
              et.appendChild(Y), m.add(x), et.onpaint = (Ft) => {
                let he = Ft.changedElements;
                for (let Ye of m) he.includes(Ye.image) && (Ye.needsUpdate = true);
              }, et.requestPaint();
              return;
            }
            let Ut;
            try {
              Ut = et.getElementImageDefaultSize(Y);
            } catch (Ft) {
              if (Ft.name !== "InvalidStateError") throw Ft;
              et.requestPaint();
              return;
            }
            let bt = Math.ceil(Ut.width), ut = Math.ceil(Ut.height);
            if (bt === 0 || ut === 0) return;
            (ct || M.__width !== bt || M.__height !== ut) && (e.texImage2D(i12.TEXTURE_2D, 0, i12.RGBA8, bt, ut, 0, i12.RGBA, i12.UNSIGNED_BYTE, null), M.__width = bt, M.__height = ut), i12.texElementSubImage2D(i12.TEXTURE_2D, 0, 0, 0, Y, { width: bt, height: ut }), i12.texParameteri(i12.TEXTURE_2D, i12.TEXTURE_MIN_FILTER, i12.LINEAR), i12.texParameteri(i12.TEXTURE_2D, i12.TEXTURE_WRAP_S, i12.CLAMP_TO_EDGE), i12.texParameteri(i12.TEXTURE_2D, i12.TEXTURE_WRAP_T, i12.CLAMP_TO_EDGE);
          }
        } else if (tt.length > 0) {
          if (nt && ct) {
            let et = Dt(tt[0]);
            e.texStorage2D(i12.TEXTURE_2D, Rt, E, et.width, et.height);
          }
          for (let et = 0, Ut = tt.length; et < Ut; et++) X = tt[et], nt ? ht && e.texSubImage2D(i12.TEXTURE_2D, et, 0, 0, st, xt, X) : e.texImage2D(i12.TEXTURE_2D, et, E, st, xt, X);
          x.generateMipmaps = false;
        } else if (nt) {
          if (ct) {
            let et = Dt(Y);
            e.texStorage2D(i12.TEXTURE_2D, Rt, E, et.width, et.height);
          }
          ht && e.texSubImage2D(i12.TEXTURE_2D, 0, 0, 0, st, xt, Y);
        } else e.texImage2D(i12.TEXTURE_2D, 0, E, st, xt, Y);
        I(x) && x.mipmapsAutoUpdate === true && A(j), at.__version = it.version, x.onUpdate && x.onUpdate(x);
      }
      M.__version = x.version;
    }
    function ze(M, x, U) {
      if (x.image.length !== 6) return;
      let j = ne(M, x), $ = x.source;
      e.bindTexture(i12.TEXTURE_CUBE_MAP, M.__webglTexture, i12.TEXTURE0 + U);
      let it = n.get($);
      if ($.version !== it.__version || j === true) {
        e.activeTexture(i12.TEXTURE0 + U);
        let at = Wt.getPrimaries(Wt.workingColorSpace), q = x.colorSpace === In ? null : Wt.getPrimaries(x.colorSpace), Y = x.colorSpace === In || at === q ? i12.NONE : i12.BROWSER_DEFAULT_WEBGL;
        e.pixelStorei(i12.UNPACK_FLIP_Y_WEBGL, x.flipY), e.pixelStorei(i12.UNPACK_PREMULTIPLY_ALPHA_WEBGL, x.premultiplyAlpha), e.pixelStorei(i12.UNPACK_ALIGNMENT, x.unpackAlignment), e.pixelStorei(i12.UNPACK_COLORSPACE_CONVERSION_WEBGL, Y);
        let st = x.isCompressedTexture || x.image[0].isCompressedTexture, xt = x.image[0] && x.image[0].isDataTexture, E = [];
        for (let ut = 0; ut < 6; ut++) !st && !xt ? E[ut] = T(x.image[ut], true, s.maxCubemapSize) : E[ut] = xt ? x.image[ut].image : x.image[ut], E[ut] = wt(x, E[ut]);
        let X = E[0], tt = r.convert(x.format, x.colorSpace), nt = r.convert(x.type), ct = S(x.internalFormat, tt, nt, x.normalized, x.colorSpace), ht = x.isVideoTexture !== true, Rt = it.__version === void 0 || j === true, et = $.dataReady, Ut = y(x, X);
        Jt(i12.TEXTURE_CUBE_MAP, x);
        let bt;
        if (x.isDepthTexture) {
          if (ct = u(x.format === _n, x.type), Rt) if (ht) e.texStorage2D(i12.TEXTURE_CUBE_MAP, 1, ct, X.width, X.height);
          else for (let ut = 0; ut < 6; ut++) e.texImage2D(i12.TEXTURE_CUBE_MAP_POSITIVE_X + ut, 0, ct, X.width, X.height, 0, tt, nt, null);
        } else if (st) {
          ht && Rt && e.texStorage2D(i12.TEXTURE_CUBE_MAP, Ut, ct, X.width, X.height);
          for (let ut = 0; ut < 6; ut++) {
            bt = E[ut].mipmaps;
            for (let Ft = 0; Ft < bt.length; Ft++) {
              let he = bt[Ft];
              x.format !== sn ? tt !== null ? ht ? et && e.compressedTexSubImage2D(i12.TEXTURE_CUBE_MAP_POSITIVE_X + ut, Ft, 0, 0, he.width, he.height, tt, he.data) : e.compressedTexImage2D(i12.TEXTURE_CUBE_MAP_POSITIVE_X + ut, Ft, ct, he.width, he.height, 0, he.data) : Pt("WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()") : ht ? et && e.texSubImage2D(i12.TEXTURE_CUBE_MAP_POSITIVE_X + ut, Ft, 0, 0, he.width, he.height, tt, nt, he.data) : e.texImage2D(i12.TEXTURE_CUBE_MAP_POSITIVE_X + ut, Ft, ct, he.width, he.height, 0, tt, nt, he.data);
            }
          }
        } else {
          if (bt = x.mipmaps, ht && Rt) {
            bt.length > 0 && Ut++;
            let ut = Dt(E[0]);
            e.texStorage2D(i12.TEXTURE_CUBE_MAP, Ut, ct, ut.width, ut.height);
          }
          for (let ut = 0; ut < 6; ut++) if (xt) {
            ht ? et && e.texSubImage2D(i12.TEXTURE_CUBE_MAP_POSITIVE_X + ut, 0, 0, 0, E[ut].width, E[ut].height, tt, nt, E[ut].data) : e.texImage2D(i12.TEXTURE_CUBE_MAP_POSITIVE_X + ut, 0, ct, E[ut].width, E[ut].height, 0, tt, nt, E[ut].data);
            for (let Ft = 0; Ft < bt.length; Ft++) {
              let Ye = bt[Ft].image[ut].image;
              ht ? et && e.texSubImage2D(i12.TEXTURE_CUBE_MAP_POSITIVE_X + ut, Ft + 1, 0, 0, Ye.width, Ye.height, tt, nt, Ye.data) : e.texImage2D(i12.TEXTURE_CUBE_MAP_POSITIVE_X + ut, Ft + 1, ct, Ye.width, Ye.height, 0, tt, nt, Ye.data);
            }
          } else {
            ht ? et && e.texSubImage2D(i12.TEXTURE_CUBE_MAP_POSITIVE_X + ut, 0, 0, 0, tt, nt, E[ut]) : e.texImage2D(i12.TEXTURE_CUBE_MAP_POSITIVE_X + ut, 0, ct, tt, nt, E[ut]);
            for (let Ft = 0; Ft < bt.length; Ft++) {
              let he = bt[Ft];
              ht ? et && e.texSubImage2D(i12.TEXTURE_CUBE_MAP_POSITIVE_X + ut, Ft + 1, 0, 0, tt, nt, he.image[ut]) : e.texImage2D(i12.TEXTURE_CUBE_MAP_POSITIVE_X + ut, Ft + 1, ct, tt, nt, he.image[ut]);
            }
          }
        }
        I(x) && x.mipmapsAutoUpdate === true && A(i12.TEXTURE_CUBE_MAP), it.__version = $.version, x.onUpdate && x.onUpdate(x);
      }
      M.__version = x.version;
    }
    function ie(M, x, U, j, $, it) {
      let at = r.convert(U.format, U.colorSpace), q = r.convert(U.type), Y = S(U.internalFormat, at, q, U.normalized, U.colorSpace), st = n.get(x), xt = n.get(U);
      if (xt.__renderTarget = x, !st.__hasExternalTextures) {
        let E = Math.max(1, x.width >> it), X = Math.max(1, x.height >> it);
        $ === i12.TEXTURE_3D || $ === i12.TEXTURE_2D_ARRAY ? e.texImage3D($, it, Y, E, X, x.depth, 0, at, q, null) : e.texImage2D($, it, Y, E, X, 0, at, q, null);
      }
      e.bindFramebuffer(i12.FRAMEBUFFER, M), rt(x) ? o.framebufferTexture2DMultisampleEXT(i12.FRAMEBUFFER, j, $, xt.__webglTexture, 0, re(x)) : ($ === i12.TEXTURE_2D || $ >= i12.TEXTURE_CUBE_MAP_POSITIVE_X && $ <= i12.TEXTURE_CUBE_MAP_NEGATIVE_Z) && i12.framebufferTexture2D(i12.FRAMEBUFFER, j, $, xt.__webglTexture, it), e.bindFramebuffer(i12.FRAMEBUFFER, null);
    }
    function qe(M, x, U) {
      if (i12.bindRenderbuffer(i12.RENDERBUFFER, M), x.depthBuffer) {
        let j = x.depthTexture, $ = j && j.isDepthTexture ? j.type : null, it = u(x.stencilBuffer, $), at = x.stencilBuffer ? i12.DEPTH_STENCIL_ATTACHMENT : i12.DEPTH_ATTACHMENT;
        rt(x) ? o.renderbufferStorageMultisampleEXT(i12.RENDERBUFFER, re(x), it, x.width, x.height) : U ? i12.renderbufferStorageMultisample(i12.RENDERBUFFER, re(x), it, x.width, x.height) : i12.renderbufferStorage(i12.RENDERBUFFER, it, x.width, x.height), i12.framebufferRenderbuffer(i12.FRAMEBUFFER, at, i12.RENDERBUFFER, M);
      } else {
        let j = x.textures;
        for (let $ = 0; $ < j.length; $++) {
          let it = j[$], at = r.convert(it.format, it.colorSpace), q = r.convert(it.type), Y = S(it.internalFormat, at, q, it.normalized, it.colorSpace);
          rt(x) ? o.renderbufferStorageMultisampleEXT(i12.RENDERBUFFER, re(x), Y, x.width, x.height) : U ? i12.renderbufferStorageMultisample(i12.RENDERBUFFER, re(x), Y, x.width, x.height) : i12.renderbufferStorage(i12.RENDERBUFFER, Y, x.width, x.height);
        }
      }
      i12.bindRenderbuffer(i12.RENDERBUFFER, null);
    }
    function xe(M, x, U) {
      let j = x.isWebGLCubeRenderTarget === true;
      if (e.bindFramebuffer(i12.FRAMEBUFFER, M), !(x.depthTexture && x.depthTexture.isDepthTexture)) throw new Error("THREE.WebGLTextures: renderTarget.depthTexture must be an instance of THREE.DepthTexture.");
      let $ = n.get(x.depthTexture);
      $.__renderTarget = x;
      let it = j ? x.depthTexture.image[0] : x.depthTexture.image;
      (!$.__webglTexture || it.width !== x.width || it.height !== x.height) && (it.width = x.width, it.height = x.height, x.depthTexture.needsUpdate = true), j ? pt(x.depthTexture, 0) : ft(x.depthTexture, 0);
      let at = $.__webglTexture, q = re(x), Y = j ? i12.TEXTURE_CUBE_MAP_POSITIVE_X + U : i12.TEXTURE_2D, st = x.depthTexture.format === _n ? i12.DEPTH_STENCIL_ATTACHMENT : i12.DEPTH_ATTACHMENT;
      if (x.depthTexture.format === hn) rt(x) ? o.framebufferTexture2DMultisampleEXT(i12.FRAMEBUFFER, st, Y, at, 0, q) : i12.framebufferTexture2D(i12.FRAMEBUFFER, st, Y, at, 0);
      else if (x.depthTexture.format === _n) rt(x) ? o.framebufferTexture2DMultisampleEXT(i12.FRAMEBUFFER, st, Y, at, 0, q) : i12.framebufferTexture2D(i12.FRAMEBUFFER, st, Y, at, 0);
      else throw new Error("THREE.WebGLTextures: Unknown depthTexture format.");
    }
    function Pe(M) {
      let x = n.get(M), U = M.isWebGLCubeRenderTarget === true;
      if (x.__boundDepthTexture !== M.depthTexture) {
        let j = M.depthTexture;
        if (x.__depthDisposeCallback && x.__depthDisposeCallback(), j) {
          let $ = () => {
            delete x.__boundDepthTexture, delete x.__depthDisposeCallback, j.removeEventListener("dispose", $);
          };
          j.addEventListener("dispose", $), x.__depthDisposeCallback = $;
        }
        x.__boundDepthTexture = j;
      }
      if (M.depthTexture && !x.__autoAllocateDepthBuffer) if (U) for (let j = 0; j < 6; j++) xe(x.__webglFramebuffer[j], M, j);
      else M.texture.mipmaps.length > 0 ? xe(x.__webglFramebuffer[0], M, 0) : xe(x.__webglFramebuffer, M, 0);
      else if (U) {
        x.__webglDepthbuffer = [];
        for (let j = 0; j < 6; j++) if (e.bindFramebuffer(i12.FRAMEBUFFER, x.__webglFramebuffer[j]), x.__webglDepthbuffer[j] === void 0) x.__webglDepthbuffer[j] = i12.createRenderbuffer(), qe(x.__webglDepthbuffer[j], M, false);
        else {
          let $ = M.stencilBuffer ? i12.DEPTH_STENCIL_ATTACHMENT : i12.DEPTH_ATTACHMENT, it = x.__webglDepthbuffer[j];
          i12.bindRenderbuffer(i12.RENDERBUFFER, it), i12.framebufferRenderbuffer(i12.FRAMEBUFFER, $, i12.RENDERBUFFER, it);
        }
      } else if (M.texture.mipmaps.length > 0 ? e.bindFramebuffer(i12.FRAMEBUFFER, x.__webglFramebuffer[0]) : e.bindFramebuffer(i12.FRAMEBUFFER, x.__webglFramebuffer), x.__webglDepthbuffer === void 0) x.__webglDepthbuffer = i12.createRenderbuffer(), qe(x.__webglDepthbuffer, M, false);
      else {
        let $ = M.stencilBuffer ? i12.DEPTH_STENCIL_ATTACHMENT : i12.DEPTH_ATTACHMENT, it = x.__webglDepthbuffer;
        i12.bindRenderbuffer(i12.RENDERBUFFER, it), i12.framebufferRenderbuffer(i12.FRAMEBUFFER, $, i12.RENDERBUFFER, it);
      }
      e.bindFramebuffer(i12.FRAMEBUFFER, null);
    }
    function ke(M, x, U) {
      let j = n.get(M);
      x !== void 0 && ie(j.__webglFramebuffer, M, M.texture, i12.COLOR_ATTACHMENT0, i12.TEXTURE_2D, 0), U !== void 0 && Pe(M);
    }
    function Ve(M) {
      let x = M.texture, U = n.get(M), j = n.get(x);
      M.addEventListener("dispose", O), D(M);
      let $ = M.textures, it = M.isWebGLCubeRenderTarget === true, at = $.length > 1;
      if (at || (j.__webglTexture === void 0 && (j.__webglTexture = i12.createTexture()), j.__version = x.version, a.memory.textures++), it) {
        U.__webglFramebuffer = [];
        for (let q = 0; q < 6; q++) if (x.mipmaps.length > 0) {
          U.__webglFramebuffer[q] = [];
          for (let Y = 0; Y < x.mipmaps.length; Y++) U.__webglFramebuffer[q][Y] = i12.createFramebuffer();
        } else U.__webglFramebuffer[q] = i12.createFramebuffer();
      } else {
        if (x.mipmaps.length > 0) {
          U.__webglFramebuffer = [];
          for (let q = 0; q < x.mipmaps.length; q++) U.__webglFramebuffer[q] = i12.createFramebuffer();
        } else U.__webglFramebuffer = i12.createFramebuffer();
        if (at) for (let q = 0, Y = $.length; q < Y; q++) {
          let st = n.get($[q]);
          st.__webglTexture === void 0 && (st.__webglTexture = i12.createTexture(), a.memory.textures++);
        }
        if (M.samples > 0 && rt(M) === false) {
          U.__webglMultisampledFramebuffer = i12.createFramebuffer(), U.__webglColorRenderbuffer = [], e.bindFramebuffer(i12.FRAMEBUFFER, U.__webglMultisampledFramebuffer);
          for (let q = 0; q < $.length; q++) {
            let Y = $[q];
            U.__webglColorRenderbuffer[q] = i12.createRenderbuffer(), i12.bindRenderbuffer(i12.RENDERBUFFER, U.__webglColorRenderbuffer[q]);
            let st = r.convert(Y.format, Y.colorSpace), xt = r.convert(Y.type), E = S(Y.internalFormat, st, xt, Y.normalized, Y.colorSpace, M.isXRRenderTarget === true), X = re(M);
            i12.renderbufferStorageMultisample(i12.RENDERBUFFER, X, E, M.width, M.height), i12.framebufferRenderbuffer(i12.FRAMEBUFFER, i12.COLOR_ATTACHMENT0 + q, i12.RENDERBUFFER, U.__webglColorRenderbuffer[q]);
          }
          i12.bindRenderbuffer(i12.RENDERBUFFER, null), M.depthBuffer && (U.__webglDepthRenderbuffer = i12.createRenderbuffer(), qe(U.__webglDepthRenderbuffer, M, true)), e.bindFramebuffer(i12.FRAMEBUFFER, null);
        }
      }
      if (it) {
        e.bindTexture(i12.TEXTURE_CUBE_MAP, j.__webglTexture), Jt(i12.TEXTURE_CUBE_MAP, x);
        for (let q = 0; q < 6; q++) if (x.mipmaps.length > 0) for (let Y = 0; Y < x.mipmaps.length; Y++) ie(U.__webglFramebuffer[q][Y], M, x, i12.COLOR_ATTACHMENT0, i12.TEXTURE_CUBE_MAP_POSITIVE_X + q, Y);
        else ie(U.__webglFramebuffer[q], M, x, i12.COLOR_ATTACHMENT0, i12.TEXTURE_CUBE_MAP_POSITIVE_X + q, 0);
        I(x) ? A(i12.TEXTURE_CUBE_MAP) : x.mipmaps.length > 0 && i12.texParameteri(i12.TEXTURE_CUBE_MAP, i12.TEXTURE_MAX_LEVEL, x.mipmaps.length - 1), e.unbindTexture();
      } else if (at) {
        for (let q = 0, Y = $.length; q < Y; q++) {
          let st = $[q], xt = n.get(st), E = i12.TEXTURE_2D;
          (M.isWebGL3DRenderTarget || M.isWebGLArrayRenderTarget) && (E = M.isWebGL3DRenderTarget ? i12.TEXTURE_3D : i12.TEXTURE_2D_ARRAY), e.bindTexture(E, xt.__webglTexture), Jt(E, st), ie(U.__webglFramebuffer, M, st, i12.COLOR_ATTACHMENT0 + q, E, 0), I(st) && A(E);
        }
        e.unbindTexture();
      } else {
        let q = i12.TEXTURE_2D;
        if ((M.isWebGL3DRenderTarget || M.isWebGLArrayRenderTarget) && (q = M.isWebGL3DRenderTarget ? i12.TEXTURE_3D : i12.TEXTURE_2D_ARRAY), e.bindTexture(q, j.__webglTexture), Jt(q, x), x.mipmaps.length > 0) for (let Y = 0; Y < x.mipmaps.length; Y++) ie(U.__webglFramebuffer[Y], M, x, i12.COLOR_ATTACHMENT0, q, Y);
        else ie(U.__webglFramebuffer, M, x, i12.COLOR_ATTACHMENT0, q, 0);
        I(x) ? A(q) : x.mipmaps.length > 0 && i12.texParameteri(q, i12.TEXTURE_MAX_LEVEL, x.mipmaps.length - 1), e.unbindTexture();
      }
      M.depthBuffer && Pe(M);
    }
    function L(M) {
      let x = M.textures;
      for (let U = 0, j = x.length; U < j; U++) {
        let $ = x[U];
        if (I($) && $.mipmapsAutoUpdate === true) {
          let it = w(M), at = n.get($).__webglTexture;
          e.bindTexture(it, at), A(it), e.unbindTexture();
        }
      }
    }
    let Ge = [];
    function se(M) {
      if (M.samples > 0) {
        if (rt(M) === false) {
          let x = M.textures, U = M.width, j = M.height, $ = i12.COLOR_BUFFER_BIT, it = M.stencilBuffer ? i12.DEPTH_STENCIL_ATTACHMENT : i12.DEPTH_ATTACHMENT, at = n.get(M), q = x.length > 1;
          if (q) for (let st = 0; st < x.length; st++) e.bindFramebuffer(i12.FRAMEBUFFER, at.__webglMultisampledFramebuffer), i12.framebufferRenderbuffer(i12.FRAMEBUFFER, i12.COLOR_ATTACHMENT0 + st, i12.RENDERBUFFER, null), e.bindFramebuffer(i12.FRAMEBUFFER, at.__webglFramebuffer), i12.framebufferTexture2D(i12.DRAW_FRAMEBUFFER, i12.COLOR_ATTACHMENT0 + st, i12.TEXTURE_2D, null, 0);
          e.bindFramebuffer(i12.READ_FRAMEBUFFER, at.__webglMultisampledFramebuffer), M.texture.mipmaps.length > 0 ? e.bindFramebuffer(i12.DRAW_FRAMEBUFFER, at.__webglFramebuffer[0]) : e.bindFramebuffer(i12.DRAW_FRAMEBUFFER, at.__webglFramebuffer);
          for (let st = 0; st < x.length; st++) {
            if (M.resolveDepthBuffer && (M.depthBuffer && ($ |= i12.DEPTH_BUFFER_BIT), M.stencilBuffer && M.resolveStencilBuffer && ($ |= i12.STENCIL_BUFFER_BIT)), q) {
              i12.framebufferRenderbuffer(i12.READ_FRAMEBUFFER, i12.COLOR_ATTACHMENT0, i12.RENDERBUFFER, at.__webglColorRenderbuffer[st]);
              let xt = n.get(x[st]).__webglTexture;
              i12.framebufferTexture2D(i12.DRAW_FRAMEBUFFER, i12.COLOR_ATTACHMENT0, i12.TEXTURE_2D, xt, 0);
            }
            i12.blitFramebuffer(0, 0, U, j, 0, 0, U, j, $, i12.NEAREST), l === true && (Ge.length = 0, Ge.push(i12.COLOR_ATTACHMENT0 + st), M.depthBuffer && M.storeMultisampledDepthBuffer === false && Ge.push(it), i12.invalidateFramebuffer(i12.READ_FRAMEBUFFER, Ge));
          }
          if (e.bindFramebuffer(i12.READ_FRAMEBUFFER, null), e.bindFramebuffer(i12.DRAW_FRAMEBUFFER, null), q) for (let st = 0; st < x.length; st++) {
            e.bindFramebuffer(i12.FRAMEBUFFER, at.__webglMultisampledFramebuffer), i12.framebufferRenderbuffer(i12.FRAMEBUFFER, i12.COLOR_ATTACHMENT0 + st, i12.RENDERBUFFER, at.__webglColorRenderbuffer[st]);
            let xt = n.get(x[st]).__webglTexture;
            e.bindFramebuffer(i12.FRAMEBUFFER, at.__webglFramebuffer), i12.framebufferTexture2D(i12.DRAW_FRAMEBUFFER, i12.COLOR_ATTACHMENT0 + st, i12.TEXTURE_2D, xt, 0);
          }
          e.bindFramebuffer(i12.DRAW_FRAMEBUFFER, at.__webglMultisampledFramebuffer);
        } else if (M.depthBuffer && M.storeMultisampledDepthBuffer === false && l) {
          let x = M.stencilBuffer ? i12.DEPTH_STENCIL_ATTACHMENT : i12.DEPTH_ATTACHMENT;
          i12.invalidateFramebuffer(i12.DRAW_FRAMEBUFFER, [x]);
        }
      }
    }
    function re(M) {
      return Math.min(s.maxSamples, M.samples);
    }
    function rt(M) {
      let x = n.get(M);
      return M.samples > 0 && t.has("WEBGL_multisampled_render_to_texture") === true && x.__useRenderToTexture !== false;
    }
    function de(M) {
      let x = a.render.frame;
      h.get(M) !== x && (h.set(M, x), M.update());
    }
    function wt(M, x) {
      let U = M.colorSpace, j = M.format, $ = M.type;
      return M.isCompressedTexture === true || M.isVideoTexture === true || U !== Gi && U !== In && (Wt.getTransfer(U) === Zt ? (j !== sn || $ !== Ie) && Pt("WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType.") : Ct("WebGLTextures: Unsupported texture color space:", U)), x;
    }
    function Dt(M) {
      return typeof HTMLImageElement < "u" && M instanceof HTMLImageElement ? (c.width = M.naturalWidth || M.width, c.height = M.naturalHeight || M.height) : typeof VideoFrame < "u" && M instanceof VideoFrame ? (c.width = M.displayWidth, c.height = M.displayHeight) : (c.width = M.width, c.height = M.height), c;
    }
    this.allocateTextureUnit = Vt, this.resetTextureUnits = Q, this.getTextureUnits = gt, this.setTextureUnits = _t, this.setTexture2D = ft, this.setTexture2DArray = vt, this.setTexture3D = At, this.setTextureCube = pt, this.rebindTextures = ke, this.setupRenderTarget = Ve, this.updateRenderTargetMipmap = L, this.updateMultisampleRenderTarget = se, this.setupDepthRenderbuffer = Pe, this.setupFrameBufferTexture = ie, this.useMultisampledRTT = rt, this.dispose = H;
  }
  function Em(i12, t) {
    function e(n, s = In) {
      let r, a = Wt.getTransfer(s);
      if (n === Ie) return i12.UNSIGNED_BYTE;
      if (n === Ur) return i12.UNSIGNED_SHORT_4_4_4_4;
      if (n === Fr) return i12.UNSIGNED_SHORT_5_5_5_1;
      if (n === bo) return i12.UNSIGNED_INT_5_9_9_9_REV;
      if (n === To) return i12.UNSIGNED_INT_10F_11F_11F_REV;
      if (n === Mo) return i12.BYTE;
      if (n === So) return i12.SHORT;
      if (n === Ii) return i12.UNSIGNED_SHORT;
      if (n === Nr) return i12.INT;
      if (n === en) return i12.UNSIGNED_INT;
      if (n === Be) return i12.FLOAT;
      if (n === nn) return i12.HALF_FLOAT;
      if (n === Ao) return i12.ALPHA;
      if (n === Eo) return i12.RGB;
      if (n === sn) return i12.RGBA;
      if (n === hn) return i12.DEPTH_COMPONENT;
      if (n === _n) return i12.DEPTH_STENCIL;
      if (n === Or) return i12.RED;
      if (n === Br) return i12.RED_INTEGER;
      if (n === Wn) return i12.RG;
      if (n === zr) return i12.RG_INTEGER;
      if (n === kr) return i12.RGBA_INTEGER;
      if (n === ls || n === cs || n === hs || n === us) if (a === Zt) if (r = t.get("WEBGL_compressed_texture_s3tc_srgb"), r !== null) {
        if (n === ls) return r.COMPRESSED_SRGB_S3TC_DXT1_EXT;
        if (n === cs) return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;
        if (n === hs) return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;
        if (n === us) return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT;
      } else return null;
      else if (r = t.get("WEBGL_compressed_texture_s3tc"), r !== null) {
        if (n === ls) return r.COMPRESSED_RGB_S3TC_DXT1_EXT;
        if (n === cs) return r.COMPRESSED_RGBA_S3TC_DXT1_EXT;
        if (n === hs) return r.COMPRESSED_RGBA_S3TC_DXT3_EXT;
        if (n === us) return r.COMPRESSED_RGBA_S3TC_DXT5_EXT;
      } else return null;
      if (n === Vr || n === Gr || n === Hr || n === Wr) if (r = t.get("WEBGL_compressed_texture_pvrtc"), r !== null) {
        if (n === Vr) return r.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;
        if (n === Gr) return r.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;
        if (n === Hr) return r.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;
        if (n === Wr) return r.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG;
      } else return null;
      if (n === Xr || n === qr || n === Yr || n === Zr || n === Jr || n === ds || n === $r) if (r = t.get("WEBGL_compressed_texture_etc"), r !== null) {
        if (n === Xr || n === qr) return a === Zt ? r.COMPRESSED_SRGB8_ETC2 : r.COMPRESSED_RGB8_ETC2;
        if (n === Yr) return a === Zt ? r.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC : r.COMPRESSED_RGBA8_ETC2_EAC;
        if (n === Zr) return r.COMPRESSED_R11_EAC;
        if (n === Jr) return r.COMPRESSED_SIGNED_R11_EAC;
        if (n === ds) return r.COMPRESSED_RG11_EAC;
        if (n === $r) return r.COMPRESSED_SIGNED_RG11_EAC;
      } else return null;
      if (n === Kr || n === Qr || n === jr || n === ta || n === ea || n === na || n === ia || n === sa || n === ra || n === aa || n === oa || n === la || n === ca || n === ha) if (r = t.get("WEBGL_compressed_texture_astc"), r !== null) {
        if (n === Kr) return a === Zt ? r.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR : r.COMPRESSED_RGBA_ASTC_4x4_KHR;
        if (n === Qr) return a === Zt ? r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR : r.COMPRESSED_RGBA_ASTC_5x4_KHR;
        if (n === jr) return a === Zt ? r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR : r.COMPRESSED_RGBA_ASTC_5x5_KHR;
        if (n === ta) return a === Zt ? r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR : r.COMPRESSED_RGBA_ASTC_6x5_KHR;
        if (n === ea) return a === Zt ? r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR : r.COMPRESSED_RGBA_ASTC_6x6_KHR;
        if (n === na) return a === Zt ? r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR : r.COMPRESSED_RGBA_ASTC_8x5_KHR;
        if (n === ia) return a === Zt ? r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR : r.COMPRESSED_RGBA_ASTC_8x6_KHR;
        if (n === sa) return a === Zt ? r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR : r.COMPRESSED_RGBA_ASTC_8x8_KHR;
        if (n === ra) return a === Zt ? r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR : r.COMPRESSED_RGBA_ASTC_10x5_KHR;
        if (n === aa) return a === Zt ? r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR : r.COMPRESSED_RGBA_ASTC_10x6_KHR;
        if (n === oa) return a === Zt ? r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR : r.COMPRESSED_RGBA_ASTC_10x8_KHR;
        if (n === la) return a === Zt ? r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR : r.COMPRESSED_RGBA_ASTC_10x10_KHR;
        if (n === ca) return a === Zt ? r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR : r.COMPRESSED_RGBA_ASTC_12x10_KHR;
        if (n === ha) return a === Zt ? r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR : r.COMPRESSED_RGBA_ASTC_12x12_KHR;
      } else return null;
      if (n === ua || n === da || n === fa) if (r = t.get("EXT_texture_compression_bptc"), r !== null) {
        if (n === ua) return a === Zt ? r.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT : r.COMPRESSED_RGBA_BPTC_UNORM_EXT;
        if (n === da) return r.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;
        if (n === fa) return r.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT;
      } else return null;
      if (n === pa || n === ma || n === fs || n === ga) if (r = t.get("EXT_texture_compression_rgtc"), r !== null) {
        if (n === pa) return r.COMPRESSED_RED_RGTC1_EXT;
        if (n === ma) return r.COMPRESSED_SIGNED_RED_RGTC1_EXT;
        if (n === fs) return r.COMPRESSED_RED_GREEN_RGTC2_EXT;
        if (n === ga) return r.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT;
      } else return null;
      return n === si ? i12.UNSIGNED_INT_24_8 : i12[n] !== void 0 ? i12[n] : null;
    }
    return { convert: e };
  }
  function Im(i12, t) {
    function e(p, f) {
      p.matrixAutoUpdate === true && p.updateMatrix(), f.value.copy(p.matrix);
    }
    function n(p, f) {
      f.color.getRGB(p.fogColor.value, Do(i12)), f.isFog ? (p.fogNear.value = f.near, p.fogFar.value = f.far) : f.isFogExp2 && (p.fogDensity.value = f.density);
    }
    function s(p, f, T, I, A) {
      f.isNodeMaterial ? f.uniformsNeedUpdate = false : f.isMeshBasicMaterial ? r(p, f) : f.isMeshLambertMaterial ? (r(p, f), f.envMap && (p.envMapIntensity.value = f.envMapIntensity)) : f.isMeshToonMaterial ? (r(p, f), m(p, f)) : f.isMeshPhongMaterial ? (r(p, f), h(p, f), f.envMap && (p.envMapIntensity.value = f.envMapIntensity)) : f.isMeshStandardMaterial ? (r(p, f), d(p, f), f.isMeshPhysicalMaterial && g(p, f, A)) : f.isMeshMatcapMaterial ? (r(p, f), _(p, f)) : f.isMeshDepthMaterial ? r(p, f) : f.isMeshDistanceMaterial ? (r(p, f), b(p, f)) : f.isMeshNormalMaterial ? r(p, f) : f.isLineBasicMaterial ? (a(p, f), f.isLineDashedMaterial && o(p, f)) : f.isPointsMaterial ? l(p, f, T, I) : f.isSpriteMaterial ? c(p, f) : f.isShadowMaterial ? (p.color.value.copy(f.color), p.opacity.value = f.opacity) : f.isShaderMaterial && (f.uniformsNeedUpdate = false);
    }
    function r(p, f) {
      p.opacity.value = f.opacity, f.color && p.diffuse.value.copy(f.color), f.emissive && p.emissive.value.copy(f.emissive).multiplyScalar(f.emissiveIntensity), f.map && (p.map.value = f.map, e(f.map, p.mapTransform)), f.alphaMap && (p.alphaMap.value = f.alphaMap, e(f.alphaMap, p.alphaMapTransform)), f.bumpMap && (p.bumpMap.value = f.bumpMap, e(f.bumpMap, p.bumpMapTransform), p.bumpScale.value = f.bumpScale, f.side === we && (p.bumpScale.value *= -1)), f.normalMap && (p.normalMap.value = f.normalMap, e(f.normalMap, p.normalMapTransform), p.normalScale.value.copy(f.normalScale), f.side === we && p.normalScale.value.negate()), f.displacementMap && (p.displacementMap.value = f.displacementMap, e(f.displacementMap, p.displacementMapTransform), p.displacementScale.value = f.displacementScale, p.displacementBias.value = f.displacementBias), f.emissiveMap && (p.emissiveMap.value = f.emissiveMap, e(f.emissiveMap, p.emissiveMapTransform)), f.specularMap && (p.specularMap.value = f.specularMap, e(f.specularMap, p.specularMapTransform)), f.alphaTest > 0 && (p.alphaTest.value = f.alphaTest);
      let T = t.get(f), I = T.envMap, A = T.envMapRotation;
      I && (p.envMap.value = I, p.envMapRotation.value.setFromMatrix4(Cm.makeRotationFromEuler(A)).transpose(), I.isCubeTexture && I.isRenderTargetTexture === false && p.envMapRotation.value.premultiply(Qc), p.reflectivity.value = f.reflectivity, p.ior.value = f.ior, p.refractionRatio.value = f.refractionRatio), f.lightMap && (p.lightMap.value = f.lightMap, p.lightMapIntensity.value = f.lightMapIntensity, e(f.lightMap, p.lightMapTransform)), f.aoMap && (p.aoMap.value = f.aoMap, p.aoMapIntensity.value = f.aoMapIntensity, e(f.aoMap, p.aoMapTransform));
    }
    function a(p, f) {
      p.diffuse.value.copy(f.color), p.opacity.value = f.opacity, f.map && (p.map.value = f.map, e(f.map, p.mapTransform));
    }
    function o(p, f) {
      p.dashSize.value = f.dashSize, p.totalSize.value = f.dashSize + f.gapSize, p.scale.value = f.scale;
    }
    function l(p, f, T, I) {
      p.diffuse.value.copy(f.color), p.opacity.value = f.opacity, p.size.value = f.size * T, p.scale.value = I * 0.5, f.map && (p.map.value = f.map, e(f.map, p.uvTransform)), f.alphaMap && (p.alphaMap.value = f.alphaMap, e(f.alphaMap, p.alphaMapTransform)), f.alphaTest > 0 && (p.alphaTest.value = f.alphaTest);
    }
    function c(p, f) {
      p.diffuse.value.copy(f.color), p.opacity.value = f.opacity, p.rotation.value = f.rotation, f.map && (p.map.value = f.map, e(f.map, p.mapTransform)), f.alphaMap && (p.alphaMap.value = f.alphaMap, e(f.alphaMap, p.alphaMapTransform)), f.alphaTest > 0 && (p.alphaTest.value = f.alphaTest);
    }
    function h(p, f) {
      p.specular.value.copy(f.specular), p.shininess.value = Math.max(f.shininess, 1e-4);
    }
    function m(p, f) {
      f.gradientMap && (p.gradientMap.value = f.gradientMap);
    }
    function d(p, f) {
      p.metalness.value = f.metalness, f.metalnessMap && (p.metalnessMap.value = f.metalnessMap, e(f.metalnessMap, p.metalnessMapTransform)), p.roughness.value = f.roughness, f.roughnessMap && (p.roughnessMap.value = f.roughnessMap, e(f.roughnessMap, p.roughnessMapTransform)), f.envMap && (p.envMapIntensity.value = f.envMapIntensity);
    }
    function g(p, f, T) {
      p.ior.value = f.ior, f.diffuseRoughness > 0 && (p.diffuseRoughness.value = f.diffuseRoughness, f.diffuseRoughnessMap && (p.diffuseRoughnessMap.value = f.diffuseRoughnessMap, e(f.diffuseRoughnessMap, p.diffuseRoughnessMapTransform))), f.sheen > 0 && (p.sheenColor.value.copy(f.sheenColor).multiplyScalar(f.sheen), p.sheenRoughness.value = f.sheenRoughness, f.sheenColorMap && (p.sheenColorMap.value = f.sheenColorMap, e(f.sheenColorMap, p.sheenColorMapTransform)), f.sheenRoughnessMap && (p.sheenRoughnessMap.value = f.sheenRoughnessMap, e(f.sheenRoughnessMap, p.sheenRoughnessMapTransform))), f.clearcoat > 0 && (p.clearcoat.value = f.clearcoat, p.clearcoatRoughness.value = f.clearcoatRoughness, f.clearcoatMap && (p.clearcoatMap.value = f.clearcoatMap, e(f.clearcoatMap, p.clearcoatMapTransform)), f.clearcoatRoughnessMap && (p.clearcoatRoughnessMap.value = f.clearcoatRoughnessMap, e(f.clearcoatRoughnessMap, p.clearcoatRoughnessMapTransform)), f.clearcoatNormalMap && (p.clearcoatNormalMap.value = f.clearcoatNormalMap, e(f.clearcoatNormalMap, p.clearcoatNormalMapTransform), p.clearcoatNormalScale.value.copy(f.clearcoatNormalScale), f.side === we && p.clearcoatNormalScale.value.negate())), f.dispersion > 0 && (p.dispersion.value = f.dispersion), f.retroreflectivity > 0 && (p.retroreflectivity.value = f.retroreflectivity), f.iridescence > 0 && (p.iridescence.value = f.iridescence, p.iridescenceIOR.value = f.iridescenceIOR, p.iridescenceThicknessMinimum.value = f.iridescenceThicknessMinimum, p.iridescenceThicknessMaximum.value = f.iridescenceThicknessMaximum, f.iridescenceMap && (p.iridescenceMap.value = f.iridescenceMap, e(f.iridescenceMap, p.iridescenceMapTransform)), f.iridescenceThicknessMap && (p.iridescenceThicknessMap.value = f.iridescenceThicknessMap, e(f.iridescenceThicknessMap, p.iridescenceThicknessMapTransform))), f.transmission > 0 && (p.transmission.value = f.transmission, p.transmissionSamplerMap.value = T.texture, p.transmissionSamplerSize.value.set(T.width, T.height), f.transmissionMap && (p.transmissionMap.value = f.transmissionMap, e(f.transmissionMap, p.transmissionMapTransform)), p.thickness.value = f.thickness, f.thicknessMap && (p.thicknessMap.value = f.thicknessMap, e(f.thicknessMap, p.thicknessMapTransform)), p.attenuationDistance.value = f.attenuationDistance, p.attenuationColor.value.copy(f.attenuationColor)), f.anisotropy > 0 && (p.anisotropyVector.value.set(f.anisotropy * Math.cos(f.anisotropyRotation), f.anisotropy * Math.sin(f.anisotropyRotation)), f.anisotropyMap && (p.anisotropyMap.value = f.anisotropyMap, e(f.anisotropyMap, p.anisotropyMapTransform))), p.specularIntensity.value = f.specularIntensity, p.specularColor.value.copy(f.specularColor), f.specularColorMap && (p.specularColorMap.value = f.specularColorMap, e(f.specularColorMap, p.specularColorMapTransform)), f.specularIntensityMap && (p.specularIntensityMap.value = f.specularIntensityMap, e(f.specularIntensityMap, p.specularIntensityMapTransform));
    }
    function _(p, f) {
      f.matcap && (p.matcap.value = f.matcap);
    }
    function b(p, f) {
      let T = t.get(f).light;
      p.referencePosition.value.setFromMatrixPosition(T.matrixWorld), p.nearDistance.value = T.shadow.camera.near, p.farDistance.value = T.shadow.camera.far;
    }
    return { refreshFogUniforms: n, refreshMaterialUniforms: s };
  }
  function Pm(i12, t, e, n) {
    let s = {}, r = {};
    function a(T, I) {
      let A = I.program;
      n.uniformBlockBinding(T, A, s[T.id]);
    }
    function o(T, I) {
      let A = s[T.id];
      A === void 0 && (_(T), A = l(T), s[T.id] = A, T.addEventListener("dispose", p));
      let w = I.program;
      n.updateUBOMapping(T, w);
      let S = t.render.frame;
      r[T.id] !== S && (c(T), r[T.id] = S);
    }
    function l(T) {
      let I = i12.createBuffer(), A = T.__size, w = T.usage;
      return i12.bindBuffer(i12.UNIFORM_BUFFER, I), i12.bufferData(i12.UNIFORM_BUFFER, A, w), i12.bindBuffer(i12.UNIFORM_BUFFER, null), I;
    }
    function c(T) {
      let I = s[T.id], A = T.uniforms, w = T.__cache;
      i12.bindBuffer(i12.UNIFORM_BUFFER, I);
      for (let S = 0, u = A.length; S < u; S++) {
        let y = A[S];
        if (Array.isArray(y)) for (let D = 0, R = y.length; D < R; D++) h(y[D], S, D, w);
        else h(y, S, 0, w);
      }
      i12.bindBuffer(i12.UNIFORM_BUFFER, null);
    }
    function h(T, I, A, w) {
      if (d(T, I, A, w) === true) {
        let S = T.__offset, u = T.value;
        if (Array.isArray(u)) {
          let y = 0;
          for (let D = 0; D < u.length; D++) {
            let R = u[D], N = b(R, true);
            m(R, T.__data, y), y += N.storage / Float32Array.BYTES_PER_ELEMENT;
          }
        } else m(u, T.__data, 0);
        i12.bufferSubData(i12.UNIFORM_BUFFER, S, T.__data);
      }
    }
    function m(T, I, A) {
      typeof T == "number" || typeof T == "boolean" ? I[A] = T : T.isMatrix3 ? (I[A] = T.elements[0], I[A + 1] = T.elements[1], I[A + 2] = T.elements[2], I[A + 3] = 0, I[A + 4] = T.elements[3], I[A + 5] = T.elements[4], I[A + 6] = T.elements[5], I[A + 7] = 0, I[A + 8] = T.elements[6], I[A + 9] = T.elements[7], I[A + 10] = T.elements[8], I[A + 11] = 0) : ArrayBuffer.isView(T) ? I.set(T.subarray(0, I.length - A), A) : T.toArray(I, A);
    }
    function d(T, I, A, w) {
      let S = T.value, u = I + "_" + A;
      if (Array.isArray(S)) {
        w[u] === void 0 && (w[u] = []);
        let y = w[u], D = false;
        for (let R = 0; R < S.length; R++) g(S[R], y, R) === true && (D = true);
        return D;
      }
      return g(S, w, u);
    }
    function g(T, I, A) {
      if (I[A] === void 0) return typeof T == "number" || typeof T == "boolean" ? I[A] = T : ArrayBuffer.isView(T) ? I[A] = T.slice() : I[A] = T.clone(), true;
      {
        let w = I[A];
        if (typeof T == "number" || typeof T == "boolean") {
          if (w !== T) return I[A] = T, true;
        } else {
          if (ArrayBuffer.isView(T)) return true;
          if (w.equals(T) === false) return w.copy(T), true;
        }
      }
      return false;
    }
    function _(T) {
      let I = T.uniforms, A = 0, w = 16;
      for (let u = 0, y = I.length; u < y; u++) {
        let D = Array.isArray(I[u]) ? I[u] : [I[u]];
        for (let R = 0, N = D.length; R < N; R++) {
          let O = D[R], P = Array.isArray(O.value) ? O.value : [O.value], B = Array.isArray(I[u]) || Array.isArray(O.value), H = A;
          for (let G = 0, K = P.length; G < K; G++) {
            let W = P[G], Q = b(W, B), gt = A % w, _t = gt % Q.boundary, Vt = gt + _t;
            A += _t, Vt !== 0 && w - Vt < Q.storage && (A += w - Vt), G === 0 && (H = A), A += Q.storage;
          }
          let J = O.type === "int" ? Int32Array : O.type === "uint" ? Uint32Array : Float32Array;
          O.__data = new J((A - H) / Float32Array.BYTES_PER_ELEMENT), O.__offset = H;
        }
      }
      let S = A % w;
      return S > 0 && (A += w - S), T.__size = A, T.__cache = {}, this;
    }
    function b(T, I) {
      let A = { boundary: 0, storage: 0 };
      return typeof T == "number" || typeof T == "boolean" ? (A.boundary = 4, A.storage = 4) : T.isVector2 ? (A.boundary = 8, A.storage = 8) : T.isVector3 || T.isColor ? (A.boundary = 16, A.storage = 12) : T.isVector4 ? (A.boundary = 16, A.storage = 16) : T.isMatrix3 ? (A.boundary = 16, A.storage = 48) : T.isMatrix4 ? (A.boundary = 16, A.storage = 64) : T.isTexture ? Pt("WebGLRenderer: Texture samplers can not be part of an uniforms group.") : ArrayBuffer.isView(T) ? (A.boundary = 16, A.storage = T.byteLength) : Pt("WebGLRenderer: Unsupported uniform value type.", T), I === true && (A.boundary = 16, A.storage = Math.ceil(A.storage / 16) * 16), A;
    }
    function p(T) {
      let I = T.target;
      I.removeEventListener("dispose", p), i12.deleteBuffer(s[I.id]), delete s[I.id], delete r[I.id];
    }
    function f() {
      for (let T in s) i12.deleteBuffer(s[T]);
      s = {}, r = {};
    }
    return { bind: a, update: o, dispose: f };
  }
  function Dm() {
    return xn === null && (xn = new $i(Lm, 16, 16, Wn, nn), xn.name = "DFG_LUT", xn.minFilter = Ee, xn.magFilter = Ee, xn.wrapS = ln, xn.wrapT = ln, xn.generateMipmaps = false, xn.needsUpdate = true), xn;
  }
  var Nl, ro, Ul, rs, Fl, Ri, Gn, we, mn, ei, Ci, ao, oo, lo, Ol, ni, Bl, zl, kl, Vl, Gl, Hl, Wl, Xl, co, ho, ql, Yl, Zl, Jl, $l, Kl, Ql, jl, tc, Zs, Js, $s, Mi, Ks, Qs, js, tr, Lr, ec, nc, gn, uo, fo, po, mo, go, _o, xo, vo, Cn, Hn, as, os, er, ln, nr, ae, Dr, yo, Ee, ic, ii, Ie, Mo, So, Ii, Nr, en, Be, nn, Ur, Fr, si, bo, To, Ao, Eo, sn, hn, _n, Or, Br, Wn, zr, kr, ls, cs, hs, us, Vr, Gr, Hr, Wr, Xr, qr, Yr, Zr, Jr, ds, $r, Kr, Qr, jr, ta, ea, na, ia, sa, ra, aa, oa, la, ca, ha, ua, da, fa, pa, ma, fs, ga, Vi, ir, qs, Qa, ja, to, eo, sc, _a, rc, In, Ne, Gi, Hi, Zt, Ys, ac, oc, lc, cc, wo, hc, uc, Ro, Co, dc, Io, We, Si, rh, al, bi, gc, un, Me, Ra, sr, _a2, Bt, dn, _a3, k, Ia, ol, _a4, Lt, Pa, ll, cl, Wt, ai, rr, uh, Ti, dh, Da, Re, _a5, jt, ar, Fe, Xi, or, _a6, $t, oi, Je, fh, ph, Ln, ys, Le, hl, ul, En, qi, mh, dl, li, yn, Ms, Ui, gh, _h, fl, pl, ml, gl, xh, ci, Na, Ua, Fa, Ce, jn, vh, Ai, _c, $e, Zn, kt, Se, lr, Ke, Mn, Ba, Sn, hi, ui, _l, za, ka, Va, Ga, Ha, Wa, Yi, fn, bn, Qe, Ss, di, fi, pi, Dn, Nn, Jn, Fi, bs, Ts, $n, yh, ue, As, Mh, tn, Zi, Ji, Ae, Sh, Oi, qa, Fn, bh, He, Ya, mi, De, Bi, an, Es, ws, wn, Za, Th, Ah, je, Eh, On, Tn, Ja, Rs, Cs, cr, hr, xl, Kn, Is, vl, Ps, Ls, Ds, yl, Ml, Sl, Ns, Us, Fs, $a, Os, bl, Bs, Xe, $i, Ki, gi, Tl, ks, Al, Rh, zi, ki, ur, Qn, Ch, Vs, Bn, El, dr, Qi, Rn, ji, ts, ti, fr, es, xc, Ph, Lh, pn, pr, mr, gr, _r, zn, xr, vr, yr, Mr, Oe, kn, Sr, br, Tr, ns, Vn, Ar, Er, yc, wr, is, Rr, Ka, Il, Pl, Cr, Hs, Ws, on, ss, Un, Ll, Dl, Ue, Ei, no, Ir, xi, vi, wi, Pr, No, Uh, Uo, Fh, Oh, Bh, zh, kh, Vh, Gh, Xs, io, ee, Nm, _a7, so, qh, Yh, Zh, Jh, $h, Kh, Qh, jh, tu, eu, nu, iu, su, ru, au, ou, lu, cu, hu, uu, du, fu, pu, mu, gu, _u, xu, vu, yu, Mu, Su, bu, Tu, Au, Eu, wu, Ru, Cu, Iu, Pu, Lu, Du, Nu, Uu, Fu, Ou, Bu, zu, ku, Vu, Gu, Hu, Wu, Xu, qu, Yu, Zu, Ju, $u, Ku, Qu, ju, td, ed, nd, id, sd, rd, ad, od, ld, cd, hd, ud, dd, fd, pd, md, gd, _d, xd, vd, yd, Md, Sd, bd, Td, Ad, Ed, wd, Rd, Cd, Id, Pd, Ld, Dd, Nd, Ud, Fd, Od, Bd, zd, kd, Vd, Gd, Hd, Wd, Xd, qd, Yd, Zd, Jd, $d, Kd, Qd, jd, tf, ef, nf, sf, rf, af, of, lf, cf, hf, uf, df, ff, pf, mf, gf, _f, xf, vf, yf, Mf, Sf, bf, Tf, Af, Ot, _s, Ma, Ef, bc, wf, zo, dt, vn, va, Cf, Hc, Tc, Uf, Ff, Wc, Xc, Of, Bf, zf, ba, $f, qc, Yc, Zc, Jc, $c, Kc, Ac, Ec, wc, Rc, Cc, ko, Vo, Go, Oo, Pi, zp, kp, Lc, Wp, ya, $p, Qp, tm, nm, sm, om, Wo, Xo, mm, vm, ym, Mm, Sm, Vc, ms, Bo, wm, Rm, qo, Yo, Cm, Qc, Lm, xn, Zo;
  var init_three = __esm({
    "safety-dashboard/vendor/three.js"() {
      Nl = 0;
      ro = 1;
      Ul = 2;
      rs = 1;
      Fl = 2;
      Ri = 3;
      Gn = 0;
      we = 1;
      mn = 2;
      ei = 0;
      Ci = 1;
      ao = 2;
      oo = 3;
      lo = 4;
      Ol = 5;
      ni = 100;
      Bl = 101;
      zl = 102;
      kl = 103;
      Vl = 104;
      Gl = 200;
      Hl = 201;
      Wl = 202;
      Xl = 203;
      co = 204;
      ho = 205;
      ql = 206;
      Yl = 207;
      Zl = 208;
      Jl = 209;
      $l = 210;
      Kl = 211;
      Ql = 212;
      jl = 213;
      tc = 214;
      Zs = 0;
      Js = 1;
      $s = 2;
      Mi = 3;
      Ks = 4;
      Qs = 5;
      js = 6;
      tr = 7;
      Lr = 0;
      ec = 1;
      nc = 2;
      gn = 0;
      uo = 1;
      fo = 2;
      po = 3;
      mo = 4;
      go = 5;
      _o = 6;
      xo = 7;
      vo = 300;
      Cn = 301;
      Hn = 302;
      as = 303;
      os = 304;
      er = 1e3;
      ln = 1001;
      nr = 1002;
      ae = 1003;
      Dr = 1004;
      yo = 1005;
      Ee = 1006;
      ic = 1007;
      ii = 1008;
      Ie = 1009;
      Mo = 1010;
      So = 1011;
      Ii = 1012;
      Nr = 1013;
      en = 1014;
      Be = 1015;
      nn = 1016;
      Ur = 1017;
      Fr = 1018;
      si = 1020;
      bo = 35902;
      To = 35899;
      Ao = 1021;
      Eo = 1022;
      sn = 1023;
      hn = 1026;
      _n = 1027;
      Or = 1028;
      Br = 1029;
      Wn = 1030;
      zr = 1031;
      kr = 1033;
      ls = 33776;
      cs = 33777;
      hs = 33778;
      us = 33779;
      Vr = 35840;
      Gr = 35841;
      Hr = 35842;
      Wr = 35843;
      Xr = 36196;
      qr = 37492;
      Yr = 37496;
      Zr = 37488;
      Jr = 37489;
      ds = 37490;
      $r = 37491;
      Kr = 37808;
      Qr = 37809;
      jr = 37810;
      ta = 37811;
      ea = 37812;
      na = 37813;
      ia = 37814;
      sa = 37815;
      ra = 37816;
      aa = 37817;
      oa = 37818;
      la = 37819;
      ca = 37820;
      ha = 37821;
      ua = 36492;
      da = 36494;
      fa = 36495;
      pa = 36283;
      ma = 36284;
      fs = 36285;
      ga = 36286;
      Vi = 2300;
      ir = 2301;
      qs = 2302;
      Qa = 2303;
      ja = 2400;
      to = 2401;
      eo = 2402;
      sc = 3200;
      _a = 0;
      rc = 1;
      In = "";
      Ne = "srgb";
      Gi = "srgb-linear";
      Hi = "linear";
      Zt = "srgb";
      Ys = 7680;
      ac = 519;
      oc = 512;
      lc = 513;
      cc = 514;
      wo = 515;
      hc = 516;
      uc = 517;
      Ro = 518;
      Co = 519;
      dc = 35044;
      Io = "300 es";
      We = 2e3;
      Si = 2001;
      rh = { Int8Array, Uint8Array, Uint8ClampedArray, Int16Array, Uint16Array, Int32Array, Uint32Array, Float32Array, Float64Array };
      typeof Float16Array < "u" && (rh.Float16Array = Float16Array);
      al = {};
      bi = null;
      gc = { [Zs]: Zs, [$s]: js, [Ks]: Ks, [Mi]: Qs, [Js]: Js, [js]: $s, [tr]: tr, [Qs]: Mi };
      un = class {
        addEventListener(t, e) {
          this._listeners === void 0 && (this._listeners = {});
          let n = this._listeners;
          n[t] === void 0 && (n[t] = []), n[t].indexOf(e) === -1 && n[t].push(e);
        }
        hasEventListener(t, e) {
          let n = this._listeners;
          return n === void 0 ? false : n[t] !== void 0 && n[t].indexOf(e) !== -1;
        }
        removeEventListener(t, e) {
          let n = this._listeners;
          if (n === void 0) return;
          let s = n[t];
          if (s !== void 0) {
            let r = s.indexOf(e);
            r !== -1 && s.splice(r, 1);
          }
        }
        dispatchEvent(t) {
          let e = this._listeners;
          if (e === void 0) return;
          let n = e[t.type];
          if (n !== void 0) {
            t.target = this;
            let s = n.slice(0);
            for (let r = 0, a = s.length; r < a; r++) s[r].call(this, t);
            t.target = null;
          }
        }
      };
      Me = ["00", "01", "02", "03", "04", "05", "06", "07", "08", "09", "0a", "0b", "0c", "0d", "0e", "0f", "10", "11", "12", "13", "14", "15", "16", "17", "18", "19", "1a", "1b", "1c", "1d", "1e", "1f", "20", "21", "22", "23", "24", "25", "26", "27", "28", "29", "2a", "2b", "2c", "2d", "2e", "2f", "30", "31", "32", "33", "34", "35", "36", "37", "38", "39", "3a", "3b", "3c", "3d", "3e", "3f", "40", "41", "42", "43", "44", "45", "46", "47", "48", "49", "4a", "4b", "4c", "4d", "4e", "4f", "50", "51", "52", "53", "54", "55", "56", "57", "58", "59", "5a", "5b", "5c", "5d", "5e", "5f", "60", "61", "62", "63", "64", "65", "66", "67", "68", "69", "6a", "6b", "6c", "6d", "6e", "6f", "70", "71", "72", "73", "74", "75", "76", "77", "78", "79", "7a", "7b", "7c", "7d", "7e", "7f", "80", "81", "82", "83", "84", "85", "86", "87", "88", "89", "8a", "8b", "8c", "8d", "8e", "8f", "90", "91", "92", "93", "94", "95", "96", "97", "98", "99", "9a", "9b", "9c", "9d", "9e", "9f", "a0", "a1", "a2", "a3", "a4", "a5", "a6", "a7", "a8", "a9", "aa", "ab", "ac", "ad", "ae", "af", "b0", "b1", "b2", "b3", "b4", "b5", "b6", "b7", "b8", "b9", "ba", "bb", "bc", "bd", "be", "bf", "c0", "c1", "c2", "c3", "c4", "c5", "c6", "c7", "c8", "c9", "ca", "cb", "cc", "cd", "ce", "cf", "d0", "d1", "d2", "d3", "d4", "d5", "d6", "d7", "d8", "d9", "da", "db", "dc", "dd", "de", "df", "e0", "e1", "e2", "e3", "e4", "e5", "e6", "e7", "e8", "e9", "ea", "eb", "ec", "ed", "ee", "ef", "f0", "f1", "f2", "f3", "f4", "f5", "f6", "f7", "f8", "f9", "fa", "fb", "fc", "fd", "fe", "ff"];
      Ra = Math.PI / 180;
      sr = 180 / Math.PI;
      Bt = (_a2 = class {
        constructor(t = 0, e = 0) {
          this.x = t, this.y = e;
        }
        get width() {
          return this.x;
        }
        set width(t) {
          this.x = t;
        }
        get height() {
          return this.y;
        }
        set height(t) {
          this.y = t;
        }
        set(t, e) {
          return this.x = t, this.y = e, this;
        }
        setScalar(t) {
          return this.x = t, this.y = t, this;
        }
        setX(t) {
          return this.x = t, this;
        }
        setY(t) {
          return this.y = t, this;
        }
        setComponent(t, e) {
          switch (t) {
            case 0:
              this.x = e;
              break;
            case 1:
              this.y = e;
              break;
            default:
              throw new Error("THREE.Vector2: index is out of range: " + t);
          }
          return this;
        }
        getComponent(t) {
          switch (t) {
            case 0:
              return this.x;
            case 1:
              return this.y;
            default:
              throw new Error("THREE.Vector2: index is out of range: " + t);
          }
        }
        clone() {
          return new this.constructor(this.x, this.y);
        }
        copy(t) {
          return this.x = t.x, this.y = t.y, this;
        }
        add(t) {
          return this.x += t.x, this.y += t.y, this;
        }
        addScalar(t) {
          return this.x += t, this.y += t, this;
        }
        addVectors(t, e) {
          return this.x = t.x + e.x, this.y = t.y + e.y, this;
        }
        addScaledVector(t, e) {
          return this.x += t.x * e, this.y += t.y * e, this;
        }
        sub(t) {
          return this.x -= t.x, this.y -= t.y, this;
        }
        subScalar(t) {
          return this.x -= t, this.y -= t, this;
        }
        subVectors(t, e) {
          return this.x = t.x - e.x, this.y = t.y - e.y, this;
        }
        multiply(t) {
          return this.x *= t.x, this.y *= t.y, this;
        }
        multiplyScalar(t) {
          return this.x *= t, this.y *= t, this;
        }
        divide(t) {
          return this.x /= t.x, this.y /= t.y, this;
        }
        divideScalar(t) {
          return this.multiplyScalar(1 / t);
        }
        applyMatrix3(t) {
          let e = this.x, n = this.y, s = t.elements;
          return this.x = s[0] * e + s[3] * n + s[6], this.y = s[1] * e + s[4] * n + s[7], this;
        }
        min(t) {
          return this.x = Math.min(this.x, t.x), this.y = Math.min(this.y, t.y), this;
        }
        max(t) {
          return this.x = Math.max(this.x, t.x), this.y = Math.max(this.y, t.y), this;
        }
        clamp(t, e) {
          return this.x = Xt(this.x, t.x, e.x), this.y = Xt(this.y, t.y, e.y), this;
        }
        clampScalar(t, e) {
          return this.x = Xt(this.x, t, e), this.y = Xt(this.y, t, e), this;
        }
        clampLength(t, e) {
          let n = this.length();
          return this.divideScalar(n || 1).multiplyScalar(Xt(n, t, e));
        }
        floor() {
          return this.x = Math.floor(this.x), this.y = Math.floor(this.y), this;
        }
        ceil() {
          return this.x = Math.ceil(this.x), this.y = Math.ceil(this.y), this;
        }
        round() {
          return this.x = Math.round(this.x), this.y = Math.round(this.y), this;
        }
        roundToZero() {
          return this.x = Math.trunc(this.x), this.y = Math.trunc(this.y), this;
        }
        negate() {
          return this.x = -this.x, this.y = -this.y, this;
        }
        dot(t) {
          return this.x * t.x + this.y * t.y;
        }
        cross(t) {
          return this.x * t.y - this.y * t.x;
        }
        lengthSq() {
          return this.x * this.x + this.y * this.y;
        }
        length() {
          return Math.sqrt(this.x * this.x + this.y * this.y);
        }
        manhattanLength() {
          return Math.abs(this.x) + Math.abs(this.y);
        }
        normalize() {
          return this.divideScalar(this.length() || 1);
        }
        angle() {
          return Math.atan2(-this.y, -this.x) + Math.PI;
        }
        angleTo(t) {
          let e = Math.sqrt(this.lengthSq() * t.lengthSq());
          if (e === 0) return Math.PI / 2;
          let n = this.dot(t) / e;
          return Math.acos(Xt(n, -1, 1));
        }
        distanceTo(t) {
          return Math.sqrt(this.distanceToSquared(t));
        }
        distanceToSquared(t) {
          let e = this.x - t.x, n = this.y - t.y;
          return e * e + n * n;
        }
        manhattanDistanceTo(t) {
          return Math.abs(this.x - t.x) + Math.abs(this.y - t.y);
        }
        setLength(t) {
          return this.normalize().multiplyScalar(t);
        }
        lerp(t, e) {
          return this.x += (t.x - this.x) * e, this.y += (t.y - this.y) * e, this;
        }
        lerpVectors(t, e, n) {
          return this.x = t.x + (e.x - t.x) * n, this.y = t.y + (e.y - t.y) * n, this;
        }
        equals(t) {
          return t.x === this.x && t.y === this.y;
        }
        fromArray(t, e = 0) {
          return this.x = t[e], this.y = t[e + 1], this;
        }
        toArray(t = [], e = 0) {
          return t[e] = this.x, t[e + 1] = this.y, t;
        }
        fromBufferAttribute(t, e) {
          return this.x = t.getX(e), this.y = t.getY(e), this;
        }
        rotateAround(t, e) {
          let n = Math.cos(e), s = Math.sin(e), r = this.x - t.x, a = this.y - t.y;
          return this.x = r * n - a * s + t.x, this.y = r * s + a * n + t.y, this;
        }
        random() {
          return this.x = Math.random(), this.y = Math.random(), this;
        }
        *[Symbol.iterator]() {
          yield this.x, yield this.y;
        }
      }, _a2.prototype.isVector2 = true, _a2);
      dn = class {
        constructor(t = 0, e = 0, n = 0, s = 1) {
          this.isQuaternion = true, this._x = t, this._y = e, this._z = n, this._w = s;
        }
        static slerpFlat(t, e, n, s, r, a, o) {
          let l = n[s + 0], c = n[s + 1], h = n[s + 2], m = n[s + 3], d = r[a + 0], g = r[a + 1], _ = r[a + 2], b = r[a + 3];
          if (m !== b || l !== d || c !== g || h !== _) {
            let p = l * d + c * g + h * _ + m * b;
            p < 0 && (d = -d, g = -g, _ = -_, b = -b, p = -p);
            let f = 1 - o;
            if (p < 0.9995) {
              let T = Math.acos(p), I = Math.sin(T);
              f = Math.sin(f * T) / I, o = Math.sin(o * T) / I, l = l * f + d * o, c = c * f + g * o, h = h * f + _ * o, m = m * f + b * o;
            } else {
              l = l * f + d * o, c = c * f + g * o, h = h * f + _ * o, m = m * f + b * o;
              let T = 1 / Math.sqrt(l * l + c * c + h * h + m * m);
              l *= T, c *= T, h *= T, m *= T;
            }
          }
          t[e] = l, t[e + 1] = c, t[e + 2] = h, t[e + 3] = m;
        }
        static multiplyQuaternionsFlat(t, e, n, s, r, a) {
          let o = n[s], l = n[s + 1], c = n[s + 2], h = n[s + 3], m = r[a], d = r[a + 1], g = r[a + 2], _ = r[a + 3];
          return t[e] = o * _ + h * m + l * g - c * d, t[e + 1] = l * _ + h * d + c * m - o * g, t[e + 2] = c * _ + h * g + o * d - l * m, t[e + 3] = h * _ - o * m - l * d - c * g, t;
        }
        get x() {
          return this._x;
        }
        set x(t) {
          this._x = t, this._onChangeCallback();
        }
        get y() {
          return this._y;
        }
        set y(t) {
          this._y = t, this._onChangeCallback();
        }
        get z() {
          return this._z;
        }
        set z(t) {
          this._z = t, this._onChangeCallback();
        }
        get w() {
          return this._w;
        }
        set w(t) {
          this._w = t, this._onChangeCallback();
        }
        set(t, e, n, s) {
          return this._x = t, this._y = e, this._z = n, this._w = s, this._onChangeCallback(), this;
        }
        clone() {
          return new this.constructor(this._x, this._y, this._z, this._w);
        }
        copy(t) {
          return this._x = t.x, this._y = t.y, this._z = t.z, this._w = t.w, this._onChangeCallback(), this;
        }
        setFromEuler(t, e = true) {
          let n = t._x, s = t._y, r = t._z, a = t._order, o = Math.cos, l = Math.sin, c = o(n / 2), h = o(s / 2), m = o(r / 2), d = l(n / 2), g = l(s / 2), _ = l(r / 2);
          switch (a) {
            case "XYZ":
              this._x = d * h * m + c * g * _, this._y = c * g * m - d * h * _, this._z = c * h * _ + d * g * m, this._w = c * h * m - d * g * _;
              break;
            case "YXZ":
              this._x = d * h * m + c * g * _, this._y = c * g * m - d * h * _, this._z = c * h * _ - d * g * m, this._w = c * h * m + d * g * _;
              break;
            case "ZXY":
              this._x = d * h * m - c * g * _, this._y = c * g * m + d * h * _, this._z = c * h * _ + d * g * m, this._w = c * h * m - d * g * _;
              break;
            case "ZYX":
              this._x = d * h * m - c * g * _, this._y = c * g * m + d * h * _, this._z = c * h * _ - d * g * m, this._w = c * h * m + d * g * _;
              break;
            case "YZX":
              this._x = d * h * m + c * g * _, this._y = c * g * m + d * h * _, this._z = c * h * _ - d * g * m, this._w = c * h * m - d * g * _;
              break;
            case "XZY":
              this._x = d * h * m - c * g * _, this._y = c * g * m - d * h * _, this._z = c * h * _ + d * g * m, this._w = c * h * m + d * g * _;
              break;
            default:
              Pt("Quaternion: .setFromEuler() encountered an unknown order: " + a);
          }
          return e === true && this._onChangeCallback(), this;
        }
        setFromAxisAngle(t, e) {
          let n = e / 2, s = Math.sin(n);
          return this._x = t.x * s, this._y = t.y * s, this._z = t.z * s, this._w = Math.cos(n), this._onChangeCallback(), this;
        }
        setFromRotationMatrix(t) {
          let e = t.elements, n = e[0], s = e[4], r = e[8], a = e[1], o = e[5], l = e[9], c = e[2], h = e[6], m = e[10], d = n + o + m;
          if (d > 0) {
            let g = 0.5 / Math.sqrt(d + 1);
            this._w = 0.25 / g, this._x = (h - l) * g, this._y = (r - c) * g, this._z = (a - s) * g;
          } else if (n > o && n > m) {
            let g = 2 * Math.sqrt(1 + n - o - m);
            this._w = (h - l) / g, this._x = 0.25 * g, this._y = (s + a) / g, this._z = (r + c) / g;
          } else if (o > m) {
            let g = 2 * Math.sqrt(1 + o - n - m);
            this._w = (r - c) / g, this._x = (s + a) / g, this._y = 0.25 * g, this._z = (l + h) / g;
          } else {
            let g = 2 * Math.sqrt(1 + m - n - o);
            this._w = (a - s) / g, this._x = (r + c) / g, this._y = (l + h) / g, this._z = 0.25 * g;
          }
          return this._onChangeCallback(), this;
        }
        setFromUnitVectors(t, e) {
          let n = t.dot(e) + 1;
          return n < 1e-8 ? (n = 0, Math.abs(t.x) > Math.abs(t.z) ? (this._x = -t.y, this._y = t.x, this._z = 0, this._w = n) : (this._x = 0, this._y = -t.z, this._z = t.y, this._w = n)) : (this._x = t.y * e.z - t.z * e.y, this._y = t.z * e.x - t.x * e.z, this._z = t.x * e.y - t.y * e.x, this._w = n), this.normalize();
        }
        angleTo(t) {
          return 2 * Math.acos(Math.abs(Xt(this.dot(t), -1, 1)));
        }
        rotateTowards(t, e) {
          let n = this.angleTo(t);
          if (n === 0) return this;
          let s = Math.min(1, e / n);
          return this.slerp(t, s), this;
        }
        identity() {
          return this.set(0, 0, 0, 1);
        }
        invert() {
          return this.conjugate();
        }
        conjugate() {
          return this._x *= -1, this._y *= -1, this._z *= -1, this._onChangeCallback(), this;
        }
        dot(t) {
          return this._x * t._x + this._y * t._y + this._z * t._z + this._w * t._w;
        }
        lengthSq() {
          return this._x * this._x + this._y * this._y + this._z * this._z + this._w * this._w;
        }
        length() {
          return Math.sqrt(this._x * this._x + this._y * this._y + this._z * this._z + this._w * this._w);
        }
        normalize() {
          let t = this.length();
          return t === 0 ? (this._x = 0, this._y = 0, this._z = 0, this._w = 1) : (t = 1 / t, this._x = this._x * t, this._y = this._y * t, this._z = this._z * t, this._w = this._w * t), this._onChangeCallback(), this;
        }
        multiply(t) {
          return this.multiplyQuaternions(this, t);
        }
        premultiply(t) {
          return this.multiplyQuaternions(t, this);
        }
        multiplyQuaternions(t, e) {
          let n = t._x, s = t._y, r = t._z, a = t._w, o = e._x, l = e._y, c = e._z, h = e._w;
          return this._x = n * h + a * o + s * c - r * l, this._y = s * h + a * l + r * o - n * c, this._z = r * h + a * c + n * l - s * o, this._w = a * h - n * o - s * l - r * c, this._onChangeCallback(), this;
        }
        slerp(t, e) {
          let n = t._x, s = t._y, r = t._z, a = t._w, o = this.dot(t);
          o < 0 && (n = -n, s = -s, r = -r, a = -a, o = -o);
          let l = 1 - e;
          if (o < 0.9995) {
            let c = Math.acos(o), h = Math.sin(c);
            l = Math.sin(l * c) / h, e = Math.sin(e * c) / h, this._x = this._x * l + n * e, this._y = this._y * l + s * e, this._z = this._z * l + r * e, this._w = this._w * l + a * e, this._onChangeCallback();
          } else this._x = this._x * l + n * e, this._y = this._y * l + s * e, this._z = this._z * l + r * e, this._w = this._w * l + a * e, this.normalize();
          return this;
        }
        slerpQuaternions(t, e, n) {
          return this.copy(t).slerp(e, n);
        }
        random() {
          let t = 2 * Math.PI * Math.random(), e = 2 * Math.PI * Math.random(), n = Math.random(), s = Math.sqrt(1 - n), r = Math.sqrt(n);
          return this.set(s * Math.sin(t), s * Math.cos(t), r * Math.sin(e), r * Math.cos(e));
        }
        equals(t) {
          return t._x === this._x && t._y === this._y && t._z === this._z && t._w === this._w;
        }
        fromArray(t, e = 0) {
          return this._x = t[e], this._y = t[e + 1], this._z = t[e + 2], this._w = t[e + 3], this._onChangeCallback(), this;
        }
        toArray(t = [], e = 0) {
          return t[e] = this._x, t[e + 1] = this._y, t[e + 2] = this._z, t[e + 3] = this._w, t;
        }
        fromBufferAttribute(t, e) {
          return this._x = t.getX(e), this._y = t.getY(e), this._z = t.getZ(e), this._w = t.getW(e), this._onChangeCallback(), this;
        }
        toJSON() {
          return this.toArray();
        }
        _onChange(t) {
          return this._onChangeCallback = t, this;
        }
        _onChangeCallback() {
        }
        *[Symbol.iterator]() {
          yield this._x, yield this._y, yield this._z, yield this._w;
        }
      };
      k = (_a3 = class {
        constructor(t = 0, e = 0, n = 0) {
          this.x = t, this.y = e, this.z = n;
        }
        set(t, e, n) {
          return n === void 0 && (n = this.z), this.x = t, this.y = e, this.z = n, this;
        }
        setScalar(t) {
          return this.x = t, this.y = t, this.z = t, this;
        }
        setX(t) {
          return this.x = t, this;
        }
        setY(t) {
          return this.y = t, this;
        }
        setZ(t) {
          return this.z = t, this;
        }
        setComponent(t, e) {
          switch (t) {
            case 0:
              this.x = e;
              break;
            case 1:
              this.y = e;
              break;
            case 2:
              this.z = e;
              break;
            default:
              throw new Error("THREE.Vector3: index is out of range: " + t);
          }
          return this;
        }
        getComponent(t) {
          switch (t) {
            case 0:
              return this.x;
            case 1:
              return this.y;
            case 2:
              return this.z;
            default:
              throw new Error("THREE.Vector3: index is out of range: " + t);
          }
        }
        clone() {
          return new this.constructor(this.x, this.y, this.z);
        }
        copy(t) {
          return this.x = t.x, this.y = t.y, this.z = t.z, this;
        }
        add(t) {
          return this.x += t.x, this.y += t.y, this.z += t.z, this;
        }
        addScalar(t) {
          return this.x += t, this.y += t, this.z += t, this;
        }
        addVectors(t, e) {
          return this.x = t.x + e.x, this.y = t.y + e.y, this.z = t.z + e.z, this;
        }
        addScaledVector(t, e) {
          return this.x += t.x * e, this.y += t.y * e, this.z += t.z * e, this;
        }
        sub(t) {
          return this.x -= t.x, this.y -= t.y, this.z -= t.z, this;
        }
        subScalar(t) {
          return this.x -= t, this.y -= t, this.z -= t, this;
        }
        subVectors(t, e) {
          return this.x = t.x - e.x, this.y = t.y - e.y, this.z = t.z - e.z, this;
        }
        multiply(t) {
          return this.x *= t.x, this.y *= t.y, this.z *= t.z, this;
        }
        multiplyScalar(t) {
          return this.x *= t, this.y *= t, this.z *= t, this;
        }
        multiplyVectors(t, e) {
          return this.x = t.x * e.x, this.y = t.y * e.y, this.z = t.z * e.z, this;
        }
        applyEuler(t) {
          return this.applyQuaternion(ol.setFromEuler(t));
        }
        applyAxisAngle(t, e) {
          return this.applyQuaternion(ol.setFromAxisAngle(t, e));
        }
        applyMatrix3(t) {
          let e = this.x, n = this.y, s = this.z, r = t.elements;
          return this.x = r[0] * e + r[3] * n + r[6] * s, this.y = r[1] * e + r[4] * n + r[7] * s, this.z = r[2] * e + r[5] * n + r[8] * s, this;
        }
        applyNormalMatrix(t) {
          return this.applyMatrix3(t).normalize();
        }
        applyMatrix4(t) {
          let e = this.x, n = this.y, s = this.z, r = t.elements, a = 1 / (r[3] * e + r[7] * n + r[11] * s + r[15]);
          return this.x = (r[0] * e + r[4] * n + r[8] * s + r[12]) * a, this.y = (r[1] * e + r[5] * n + r[9] * s + r[13]) * a, this.z = (r[2] * e + r[6] * n + r[10] * s + r[14]) * a, this;
        }
        applyQuaternion(t) {
          let e = this.x, n = this.y, s = this.z, r = t.x, a = t.y, o = t.z, l = t.w, c = 2 * (a * s - o * n), h = 2 * (o * e - r * s), m = 2 * (r * n - a * e);
          return this.x = e + l * c + a * m - o * h, this.y = n + l * h + o * c - r * m, this.z = s + l * m + r * h - a * c, this;
        }
        project(t) {
          return this.applyMatrix4(t.matrixWorldInverse).applyMatrix4(t.projectionMatrix);
        }
        unproject(t) {
          return this.applyMatrix4(t.projectionMatrixInverse).applyMatrix4(t.matrixWorld);
        }
        transformDirection(t) {
          let e = this.x, n = this.y, s = this.z, r = t.elements;
          return this.x = r[0] * e + r[4] * n + r[8] * s, this.y = r[1] * e + r[5] * n + r[9] * s, this.z = r[2] * e + r[6] * n + r[10] * s, this.normalize();
        }
        divide(t) {
          return this.x /= t.x, this.y /= t.y, this.z /= t.z, this;
        }
        divideScalar(t) {
          return this.multiplyScalar(1 / t);
        }
        min(t) {
          return this.x = Math.min(this.x, t.x), this.y = Math.min(this.y, t.y), this.z = Math.min(this.z, t.z), this;
        }
        max(t) {
          return this.x = Math.max(this.x, t.x), this.y = Math.max(this.y, t.y), this.z = Math.max(this.z, t.z), this;
        }
        clamp(t, e) {
          return this.x = Xt(this.x, t.x, e.x), this.y = Xt(this.y, t.y, e.y), this.z = Xt(this.z, t.z, e.z), this;
        }
        clampScalar(t, e) {
          return this.x = Xt(this.x, t, e), this.y = Xt(this.y, t, e), this.z = Xt(this.z, t, e), this;
        }
        clampLength(t, e) {
          let n = this.length();
          return this.divideScalar(n || 1).multiplyScalar(Xt(n, t, e));
        }
        floor() {
          return this.x = Math.floor(this.x), this.y = Math.floor(this.y), this.z = Math.floor(this.z), this;
        }
        ceil() {
          return this.x = Math.ceil(this.x), this.y = Math.ceil(this.y), this.z = Math.ceil(this.z), this;
        }
        round() {
          return this.x = Math.round(this.x), this.y = Math.round(this.y), this.z = Math.round(this.z), this;
        }
        roundToZero() {
          return this.x = Math.trunc(this.x), this.y = Math.trunc(this.y), this.z = Math.trunc(this.z), this;
        }
        negate() {
          return this.x = -this.x, this.y = -this.y, this.z = -this.z, this;
        }
        dot(t) {
          return this.x * t.x + this.y * t.y + this.z * t.z;
        }
        lengthSq() {
          return this.x * this.x + this.y * this.y + this.z * this.z;
        }
        length() {
          return Math.sqrt(this.x * this.x + this.y * this.y + this.z * this.z);
        }
        manhattanLength() {
          return Math.abs(this.x) + Math.abs(this.y) + Math.abs(this.z);
        }
        normalize() {
          return this.divideScalar(this.length() || 1);
        }
        setLength(t) {
          return this.normalize().multiplyScalar(t);
        }
        lerp(t, e) {
          return this.x += (t.x - this.x) * e, this.y += (t.y - this.y) * e, this.z += (t.z - this.z) * e, this;
        }
        lerpVectors(t, e, n) {
          return this.x = t.x + (e.x - t.x) * n, this.y = t.y + (e.y - t.y) * n, this.z = t.z + (e.z - t.z) * n, this;
        }
        cross(t) {
          return this.crossVectors(this, t);
        }
        crossVectors(t, e) {
          let n = t.x, s = t.y, r = t.z, a = e.x, o = e.y, l = e.z;
          return this.x = s * l - r * o, this.y = r * a - n * l, this.z = n * o - s * a, this;
        }
        projectOnVector(t) {
          let e = t.lengthSq();
          if (e === 0) return this.set(0, 0, 0);
          let n = t.dot(this) / e;
          return this.copy(t).multiplyScalar(n);
        }
        projectOnPlane(t) {
          return Ia.copy(this).projectOnVector(t), this.sub(Ia);
        }
        reflect(t) {
          return this.sub(Ia.copy(t).multiplyScalar(2 * this.dot(t)));
        }
        angleTo(t) {
          let e = Math.sqrt(this.lengthSq() * t.lengthSq());
          if (e === 0) return Math.PI / 2;
          let n = this.dot(t) / e;
          return Math.acos(Xt(n, -1, 1));
        }
        distanceTo(t) {
          return Math.sqrt(this.distanceToSquared(t));
        }
        distanceToSquared(t) {
          let e = this.x - t.x, n = this.y - t.y, s = this.z - t.z;
          return e * e + n * n + s * s;
        }
        manhattanDistanceTo(t) {
          return Math.abs(this.x - t.x) + Math.abs(this.y - t.y) + Math.abs(this.z - t.z);
        }
        setFromSpherical(t) {
          return this.setFromSphericalCoords(t.radius, t.phi, t.theta);
        }
        setFromSphericalCoords(t, e, n) {
          let s = Math.sin(e) * t;
          return this.x = s * Math.sin(n), this.y = Math.cos(e) * t, this.z = s * Math.cos(n), this;
        }
        setFromCylindrical(t) {
          return this.setFromCylindricalCoords(t.radius, t.theta, t.y);
        }
        setFromCylindricalCoords(t, e, n) {
          return this.x = t * Math.sin(e), this.y = n, this.z = t * Math.cos(e), this;
        }
        setFromMatrixPosition(t) {
          let e = t.elements;
          return this.x = e[12], this.y = e[13], this.z = e[14], this;
        }
        setFromMatrixScale(t) {
          let e = this.setFromMatrixColumn(t, 0).length(), n = this.setFromMatrixColumn(t, 1).length(), s = this.setFromMatrixColumn(t, 2).length();
          return this.x = e, this.y = n, this.z = s, this;
        }
        setFromMatrixColumn(t, e) {
          return this.fromArray(t.elements, e * 4);
        }
        setFromMatrix3Column(t, e) {
          return this.fromArray(t.elements, e * 3);
        }
        setFromEuler(t) {
          return this.x = t._x, this.y = t._y, this.z = t._z, this;
        }
        setFromColor(t) {
          return this.x = t.r, this.y = t.g, this.z = t.b, this;
        }
        equals(t) {
          return t.x === this.x && t.y === this.y && t.z === this.z;
        }
        fromArray(t, e = 0) {
          return this.x = t[e], this.y = t[e + 1], this.z = t[e + 2], this;
        }
        toArray(t = [], e = 0) {
          return t[e] = this.x, t[e + 1] = this.y, t[e + 2] = this.z, t;
        }
        fromBufferAttribute(t, e) {
          return this.x = t.getX(e), this.y = t.getY(e), this.z = t.getZ(e), this;
        }
        random() {
          return this.x = Math.random(), this.y = Math.random(), this.z = Math.random(), this;
        }
        randomDirection() {
          let t = Math.random() * Math.PI * 2, e = Math.random() * 2 - 1, n = Math.sqrt(1 - e * e);
          return this.x = n * Math.cos(t), this.y = e, this.z = n * Math.sin(t), this;
        }
        *[Symbol.iterator]() {
          yield this.x, yield this.y, yield this.z;
        }
      }, _a3.prototype.isVector3 = true, _a3);
      Ia = new k();
      ol = new dn();
      Lt = (_a4 = class {
        constructor(t, e, n, s, r, a, o, l, c) {
          this.elements = [1, 0, 0, 0, 1, 0, 0, 0, 1], t !== void 0 && this.set(t, e, n, s, r, a, o, l, c);
        }
        set(t, e, n, s, r, a, o, l, c) {
          let h = this.elements;
          return h[0] = t, h[1] = s, h[2] = o, h[3] = e, h[4] = r, h[5] = l, h[6] = n, h[7] = a, h[8] = c, this;
        }
        identity() {
          return this.set(1, 0, 0, 0, 1, 0, 0, 0, 1), this;
        }
        copy(t) {
          let e = this.elements, n = t.elements;
          return e[0] = n[0], e[1] = n[1], e[2] = n[2], e[3] = n[3], e[4] = n[4], e[5] = n[5], e[6] = n[6], e[7] = n[7], e[8] = n[8], this;
        }
        extractBasis(t, e, n) {
          return t.setFromMatrix3Column(this, 0), e.setFromMatrix3Column(this, 1), n.setFromMatrix3Column(this, 2), this;
        }
        setFromMatrix4(t) {
          let e = t.elements;
          return this.set(e[0], e[4], e[8], e[1], e[5], e[9], e[2], e[6], e[10]), this;
        }
        multiply(t) {
          return this.multiplyMatrices(this, t);
        }
        premultiply(t) {
          return this.multiplyMatrices(t, this);
        }
        multiplyMatrices(t, e) {
          let n = t.elements, s = e.elements, r = this.elements, a = n[0], o = n[3], l = n[6], c = n[1], h = n[4], m = n[7], d = n[2], g = n[5], _ = n[8], b = s[0], p = s[3], f = s[6], T = s[1], I = s[4], A = s[7], w = s[2], S = s[5], u = s[8];
          return r[0] = a * b + o * T + l * w, r[3] = a * p + o * I + l * S, r[6] = a * f + o * A + l * u, r[1] = c * b + h * T + m * w, r[4] = c * p + h * I + m * S, r[7] = c * f + h * A + m * u, r[2] = d * b + g * T + _ * w, r[5] = d * p + g * I + _ * S, r[8] = d * f + g * A + _ * u, this;
        }
        multiplyScalar(t) {
          let e = this.elements;
          return e[0] *= t, e[3] *= t, e[6] *= t, e[1] *= t, e[4] *= t, e[7] *= t, e[2] *= t, e[5] *= t, e[8] *= t, this;
        }
        determinant() {
          let t = this.elements, e = t[0], n = t[1], s = t[2], r = t[3], a = t[4], o = t[5], l = t[6], c = t[7], h = t[8];
          return e * a * h - e * o * c - n * r * h + n * o * l + s * r * c - s * a * l;
        }
        invert() {
          let t = this.elements, e = t[0], n = t[1], s = t[2], r = t[3], a = t[4], o = t[5], l = t[6], c = t[7], h = t[8], m = h * a - o * c, d = o * l - h * r, g = c * r - a * l, _ = e * m + n * d + s * g;
          if (_ === 0) return this.set(0, 0, 0, 0, 0, 0, 0, 0, 0);
          let b = 1 / _;
          return t[0] = m * b, t[1] = (s * c - h * n) * b, t[2] = (o * n - s * a) * b, t[3] = d * b, t[4] = (h * e - s * l) * b, t[5] = (s * r - o * e) * b, t[6] = g * b, t[7] = (n * l - c * e) * b, t[8] = (a * e - n * r) * b, this;
        }
        transpose() {
          let t, e = this.elements;
          return t = e[1], e[1] = e[3], e[3] = t, t = e[2], e[2] = e[6], e[6] = t, t = e[5], e[5] = e[7], e[7] = t, this;
        }
        getNormalMatrix(t) {
          return this.setFromMatrix4(t).invert().transpose();
        }
        transposeIntoArray(t) {
          let e = this.elements;
          return t[0] = e[0], t[1] = e[3], t[2] = e[6], t[3] = e[1], t[4] = e[4], t[5] = e[7], t[6] = e[2], t[7] = e[5], t[8] = e[8], this;
        }
        setUvTransform(t, e, n, s, r, a, o) {
          let l = Math.cos(r), c = Math.sin(r);
          return this.set(n * l, n * c, -n * (l * a + c * o) + a + t, -s * c, s * l, -s * (-c * a + l * o) + o + e, 0, 0, 1), this;
        }
        scale(t, e) {
          return cn("Matrix3: .scale() is deprecated. Use .makeScale() instead."), this.premultiply(Pa.makeScale(t, e)), this;
        }
        rotate(t) {
          return cn("Matrix3: .rotate() is deprecated. Use .makeRotation() instead."), this.premultiply(Pa.makeRotation(-t)), this;
        }
        translate(t, e) {
          return cn("Matrix3: .translate() is deprecated. Use .makeTranslation() instead."), this.premultiply(Pa.makeTranslation(t, e)), this;
        }
        makeTranslation(t, e) {
          return t.isVector2 ? this.set(1, 0, t.x, 0, 1, t.y, 0, 0, 1) : this.set(1, 0, t, 0, 1, e, 0, 0, 1), this;
        }
        makeRotation(t) {
          let e = Math.cos(t), n = Math.sin(t);
          return this.set(e, -n, 0, n, e, 0, 0, 0, 1), this;
        }
        makeScale(t, e) {
          return this.set(t, 0, 0, 0, e, 0, 0, 0, 1), this;
        }
        equals(t) {
          let e = this.elements, n = t.elements;
          for (let s = 0; s < 9; s++) if (e[s] !== n[s]) return false;
          return true;
        }
        fromArray(t, e = 0) {
          for (let n = 0; n < 9; n++) this.elements[n] = t[n + e];
          return this;
        }
        toArray(t = [], e = 0) {
          let n = this.elements;
          return t[e] = n[0], t[e + 1] = n[1], t[e + 2] = n[2], t[e + 3] = n[3], t[e + 4] = n[4], t[e + 5] = n[5], t[e + 6] = n[6], t[e + 7] = n[7], t[e + 8] = n[8], t;
        }
        clone() {
          return new this.constructor().fromArray(this.elements);
        }
      }, _a4.prototype.isMatrix3 = true, _a4);
      Pa = new Lt();
      ll = new Lt().set(0.4123908, 0.3575843, 0.1804808, 0.212639, 0.7151687, 0.0721923, 0.0193308, 0.1191948, 0.9505322);
      cl = new Lt().set(3.2409699, -1.5373832, -0.4986108, -0.9692436, 1.8759675, 0.0415551, 0.0556301, -0.203977, 1.0569715);
      Wt = hh();
      rr = class {
        static getDataURL(t, e = "image/png") {
          if (/^data:/i.test(t.src) || typeof HTMLCanvasElement > "u") return t.src;
          let n;
          if (t instanceof HTMLCanvasElement) n = t;
          else {
            ai === void 0 && (ai = Wi("canvas")), ai.width = t.width, ai.height = t.height;
            let s = ai.getContext("2d");
            t instanceof ImageData ? s.putImageData(t, 0, 0) : s.drawImage(t, 0, 0, t.width, t.height), n = ai;
          }
          return n.toDataURL(e);
        }
        static sRGBToLinear(t) {
          if (typeof HTMLImageElement < "u" && t instanceof HTMLImageElement || typeof HTMLCanvasElement < "u" && t instanceof HTMLCanvasElement || typeof ImageBitmap < "u" && t instanceof ImageBitmap) {
            let e = Wi("canvas");
            e.width = t.width, e.height = t.height;
            let n = e.getContext("2d");
            n.drawImage(t, 0, 0, t.width, t.height);
            let s = n.getImageData(0, 0, t.width, t.height), r = s.data;
            for (let a = 0; a < r.length; a++) r[a] = An(r[a] / 255) * 255;
            return n.putImageData(s, 0, 0), e;
          } else if (t.data) {
            let e = t.data.slice(0);
            for (let n = 0; n < e.length; n++) e instanceof Uint8Array || e instanceof Uint8ClampedArray ? e[n] = Math.floor(An(e[n] / 255) * 255) : e[n] = An(e[n]);
            return { data: e, width: t.width, height: t.height };
          } else return Pt("ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."), t;
        }
      };
      uh = 0;
      Ti = class {
        constructor(t = null) {
          this.isTextureSource = true, Object.defineProperty(this, "id", { value: uh++ }), this.uuid = ps(), this.data = t, this.dataReady = true, this.version = 0;
        }
        getSize(t) {
          let e = this.data;
          return typeof HTMLVideoElement < "u" && e instanceof HTMLVideoElement ? t.set(e.videoWidth, e.videoHeight, 0) : typeof VideoFrame < "u" && e instanceof VideoFrame ? t.set(e.displayWidth, e.displayHeight, 0) : e !== null ? t.set(e.width || 0, e.height || 0, e.depth || 0) : t.set(0, 0, 0), t;
        }
        set needsUpdate(t) {
          t === true && this.version++;
        }
        toJSON(t) {
          let e = t === void 0 || typeof t == "string";
          if (!e && t.images[this.uuid] !== void 0) return t.images[this.uuid];
          let n = { uuid: this.uuid, url: "" }, s = this.data;
          if (s !== null) {
            let r;
            if (Array.isArray(s)) {
              r = [];
              for (let a = 0, o = s.length; a < o; a++) s[a].isDataTexture ? r.push(La(s[a].image)) : r.push(La(s[a]));
            } else r = La(s);
            n.url = r;
          }
          return e || (t.images[this.uuid] = n), n;
        }
      };
      dh = 0;
      Da = new k();
      Re = class i extends un {
        constructor(t = i.DEFAULT_IMAGE, e = i.DEFAULT_MAPPING, n = ln, s = ln, r = Ee, a = ii, o = sn, l = Ie, c = i.DEFAULT_ANISOTROPY, h = In) {
          super(), this.isTexture = true, Object.defineProperty(this, "id", { value: dh++ }), this.uuid = ps(), this.name = "", this.source = new Ti(t), this.mipmaps = [], this.mapping = e, this.channel = 0, this.wrapS = n, this.wrapT = s, this.magFilter = r, this.minFilter = a, this.anisotropy = c, this.format = o, this.internalFormat = null, this.type = l, this.offset = new Bt(0, 0), this.repeat = new Bt(1, 1), this.center = new Bt(0, 0), this.rotation = 0, this.matrixAutoUpdate = true, this.matrix = new Lt(), this.generateMipmaps = true, this.mipmapsAutoUpdate = true, this.premultiplyAlpha = false, this.flipY = true, this.unpackAlignment = 4, this.colorSpace = h, this.userData = {}, this.updateRanges = [], this.version = 0, this.onUpdate = null, this.renderTarget = null, this.isRenderTargetTexture = false, this.isArrayTexture = !!(t && t.depth && t.depth > 1), this.pmremVersion = 0, this.isPMREMTexture = false, this.normalized = false;
        }
        get width() {
          return this.source.getSize(Da).x;
        }
        get height() {
          return this.source.getSize(Da).y;
        }
        get depth() {
          return this.source.getSize(Da).z;
        }
        get image() {
          return this.source.data;
        }
        set image(t) {
          this.source.data = t;
        }
        updateMatrix() {
          this.matrix.setUvTransform(this.offset.x, this.offset.y, this.repeat.x, this.repeat.y, this.rotation, this.center.x, this.center.y);
        }
        addUpdateRange(t, e) {
          this.updateRanges.push({ start: t, count: e });
        }
        clearUpdateRanges() {
          this.updateRanges.length = 0;
        }
        clone() {
          return new this.constructor().copy(this);
        }
        copy(t) {
          return this.name = t.name, this.source = t.source, this.mipmaps = t.mipmaps.slice(0), this.mapping = t.mapping, this.channel = t.channel, this.wrapS = t.wrapS, this.wrapT = t.wrapT, this.magFilter = t.magFilter, this.minFilter = t.minFilter, this.anisotropy = t.anisotropy, this.format = t.format, this.internalFormat = t.internalFormat, this.type = t.type, this.normalized = t.normalized, this.offset.copy(t.offset), this.repeat.copy(t.repeat), this.center.copy(t.center), this.rotation = t.rotation, this.matrixAutoUpdate = t.matrixAutoUpdate, this.matrix.copy(t.matrix), this.generateMipmaps = t.generateMipmaps, this.mipmapsAutoUpdate = t.mipmapsAutoUpdate, this.premultiplyAlpha = t.premultiplyAlpha, this.flipY = t.flipY, this.unpackAlignment = t.unpackAlignment, this.colorSpace = t.colorSpace, this.renderTarget = t.renderTarget, this.isRenderTargetTexture = t.isRenderTargetTexture, this.isPMREMTexture = t.isPMREMTexture, this.isArrayTexture = t.isArrayTexture, this.userData = JSON.parse(JSON.stringify(t.userData)), this.needsUpdate = true, this;
        }
        setValues(t) {
          for (let e in t) {
            let n = t[e];
            if (n === void 0) {
              Pt(`Texture.setValues(): parameter '${e}' has value of undefined.`);
              continue;
            }
            let s = this[e];
            if (s === void 0) {
              Pt(`Texture.setValues(): property '${e}' does not exist.`);
              continue;
            }
            s && n && s.isVector2 && n.isVector2 || s && n && s.isVector3 && n.isVector3 || s && n && s.isMatrix3 && n.isMatrix3 ? s.copy(n) : this[e] = n;
          }
        }
        toJSON(t) {
          let e = t === void 0 || typeof t == "string";
          if (!e && t.textures[this.uuid] !== void 0) return t.textures[this.uuid];
          let n = { metadata: { version: 4.7, type: "Texture", generator: "Texture.toJSON" }, uuid: this.uuid, name: this.name, image: this.source.toJSON(t).uuid, mapping: this.mapping, channel: this.channel, repeat: [this.repeat.x, this.repeat.y], offset: [this.offset.x, this.offset.y], center: [this.center.x, this.center.y], rotation: this.rotation, wrap: [this.wrapS, this.wrapT], format: this.format, internalFormat: this.internalFormat, type: this.type, normalized: this.normalized, colorSpace: this.colorSpace, minFilter: this.minFilter, magFilter: this.magFilter, anisotropy: this.anisotropy, flipY: this.flipY, generateMipmaps: this.generateMipmaps, mipmapsAutoUpdate: this.mipmapsAutoUpdate, premultiplyAlpha: this.premultiplyAlpha, unpackAlignment: this.unpackAlignment };
          return Object.keys(this.userData).length > 0 && (n.userData = this.userData), e || (t.textures[this.uuid] = n), n;
        }
        dispose() {
          this.dispatchEvent({ type: "dispose" });
        }
        transformUv(t) {
          if (this.mapping !== vo) return t;
          if (t.applyMatrix3(this.matrix), t.x < 0 || t.x > 1) switch (this.wrapS) {
            case er:
              t.x = t.x - Math.floor(t.x);
              break;
            case ln:
              t.x = t.x < 0 ? 0 : 1;
              break;
            case nr:
              Math.abs(Math.floor(t.x) % 2) === 1 ? t.x = Math.ceil(t.x) - t.x : t.x = t.x - Math.floor(t.x);
              break;
          }
          if (t.y < 0 || t.y > 1) switch (this.wrapT) {
            case er:
              t.y = t.y - Math.floor(t.y);
              break;
            case ln:
              t.y = t.y < 0 ? 0 : 1;
              break;
            case nr:
              Math.abs(Math.floor(t.y) % 2) === 1 ? t.y = Math.ceil(t.y) - t.y : t.y = t.y - Math.floor(t.y);
              break;
          }
          return this.flipY && (t.y = 1 - t.y), t;
        }
        set needsUpdate(t) {
          t === true && (this.version++, this.source.needsUpdate = true);
        }
        set needsPMREMUpdate(t) {
          t === true && this.pmremVersion++;
        }
      };
      Re.DEFAULT_IMAGE = null;
      Re.DEFAULT_MAPPING = vo;
      Re.DEFAULT_ANISOTROPY = 1;
      jt = (_a5 = class {
        constructor(t = 0, e = 0, n = 0, s = 1) {
          this.x = t, this.y = e, this.z = n, this.w = s;
        }
        get width() {
          return this.z;
        }
        set width(t) {
          this.z = t;
        }
        get height() {
          return this.w;
        }
        set height(t) {
          this.w = t;
        }
        set(t, e, n, s) {
          return this.x = t, this.y = e, this.z = n, this.w = s, this;
        }
        setScalar(t) {
          return this.x = t, this.y = t, this.z = t, this.w = t, this;
        }
        setX(t) {
          return this.x = t, this;
        }
        setY(t) {
          return this.y = t, this;
        }
        setZ(t) {
          return this.z = t, this;
        }
        setW(t) {
          return this.w = t, this;
        }
        setComponent(t, e) {
          switch (t) {
            case 0:
              this.x = e;
              break;
            case 1:
              this.y = e;
              break;
            case 2:
              this.z = e;
              break;
            case 3:
              this.w = e;
              break;
            default:
              throw new Error("THREE.Vector4: index is out of range: " + t);
          }
          return this;
        }
        getComponent(t) {
          switch (t) {
            case 0:
              return this.x;
            case 1:
              return this.y;
            case 2:
              return this.z;
            case 3:
              return this.w;
            default:
              throw new Error("THREE.Vector4: index is out of range: " + t);
          }
        }
        clone() {
          return new this.constructor(this.x, this.y, this.z, this.w);
        }
        copy(t) {
          return this.x = t.x, this.y = t.y, this.z = t.z, this.w = t.w !== void 0 ? t.w : 1, this;
        }
        add(t) {
          return this.x += t.x, this.y += t.y, this.z += t.z, this.w += t.w, this;
        }
        addScalar(t) {
          return this.x += t, this.y += t, this.z += t, this.w += t, this;
        }
        addVectors(t, e) {
          return this.x = t.x + e.x, this.y = t.y + e.y, this.z = t.z + e.z, this.w = t.w + e.w, this;
        }
        addScaledVector(t, e) {
          return this.x += t.x * e, this.y += t.y * e, this.z += t.z * e, this.w += t.w * e, this;
        }
        sub(t) {
          return this.x -= t.x, this.y -= t.y, this.z -= t.z, this.w -= t.w, this;
        }
        subScalar(t) {
          return this.x -= t, this.y -= t, this.z -= t, this.w -= t, this;
        }
        subVectors(t, e) {
          return this.x = t.x - e.x, this.y = t.y - e.y, this.z = t.z - e.z, this.w = t.w - e.w, this;
        }
        multiply(t) {
          return this.x *= t.x, this.y *= t.y, this.z *= t.z, this.w *= t.w, this;
        }
        multiplyScalar(t) {
          return this.x *= t, this.y *= t, this.z *= t, this.w *= t, this;
        }
        applyMatrix4(t) {
          let e = this.x, n = this.y, s = this.z, r = this.w, a = t.elements;
          return this.x = a[0] * e + a[4] * n + a[8] * s + a[12] * r, this.y = a[1] * e + a[5] * n + a[9] * s + a[13] * r, this.z = a[2] * e + a[6] * n + a[10] * s + a[14] * r, this.w = a[3] * e + a[7] * n + a[11] * s + a[15] * r, this;
        }
        divide(t) {
          return this.x /= t.x, this.y /= t.y, this.z /= t.z, this.w /= t.w, this;
        }
        divideScalar(t) {
          return this.multiplyScalar(1 / t);
        }
        setAxisAngleFromQuaternion(t) {
          let e = Xt(t.w, -1, 1);
          this.w = 2 * Math.acos(e);
          let n = Math.sqrt(1 - e * e);
          return n < 1e-4 ? (this.x = 1, this.y = 0, this.z = 0) : (this.x = t.x / n, this.y = t.y / n, this.z = t.z / n), this;
        }
        setAxisAngleFromRotationMatrix(t) {
          let e, n, s, r, l = t.elements, c = l[0], h = l[4], m = l[8], d = l[1], g = l[5], _ = l[9], b = l[2], p = l[6], f = l[10];
          if (Math.abs(h - d) < 0.01 && Math.abs(m - b) < 0.01 && Math.abs(_ - p) < 0.01) {
            if (Math.abs(h + d) < 0.1 && Math.abs(m + b) < 0.1 && Math.abs(_ + p) < 0.1 && Math.abs(c + g + f - 3) < 0.1) return this.set(1, 0, 0, 0), this;
            e = Math.PI;
            let I = (c + 1) / 2, A = (g + 1) / 2, w = (f + 1) / 2, S = (h + d) / 4, u = (m + b) / 4, y = (_ + p) / 4;
            return I > A && I > w ? I < 0.01 ? (n = 0, s = 0.707106781, r = 0.707106781) : (n = Math.sqrt(I), s = S / n, r = u / n) : A > w ? A < 0.01 ? (n = 0.707106781, s = 0, r = 0.707106781) : (s = Math.sqrt(A), n = S / s, r = y / s) : w < 0.01 ? (n = 0.707106781, s = 0.707106781, r = 0) : (r = Math.sqrt(w), n = u / r, s = y / r), this.set(n, s, r, e), this;
          }
          let T = Math.sqrt((p - _) * (p - _) + (m - b) * (m - b) + (d - h) * (d - h));
          return Math.abs(T) < 1e-3 && (T = 1), this.x = (p - _) / T, this.y = (m - b) / T, this.z = (d - h) / T, this.w = Math.acos((c + g + f - 1) / 2), this;
        }
        setFromMatrixPosition(t) {
          let e = t.elements;
          return this.x = e[12], this.y = e[13], this.z = e[14], this.w = e[15], this;
        }
        min(t) {
          return this.x = Math.min(this.x, t.x), this.y = Math.min(this.y, t.y), this.z = Math.min(this.z, t.z), this.w = Math.min(this.w, t.w), this;
        }
        max(t) {
          return this.x = Math.max(this.x, t.x), this.y = Math.max(this.y, t.y), this.z = Math.max(this.z, t.z), this.w = Math.max(this.w, t.w), this;
        }
        clamp(t, e) {
          return this.x = Xt(this.x, t.x, e.x), this.y = Xt(this.y, t.y, e.y), this.z = Xt(this.z, t.z, e.z), this.w = Xt(this.w, t.w, e.w), this;
        }
        clampScalar(t, e) {
          return this.x = Xt(this.x, t, e), this.y = Xt(this.y, t, e), this.z = Xt(this.z, t, e), this.w = Xt(this.w, t, e), this;
        }
        clampLength(t, e) {
          let n = this.length();
          return this.divideScalar(n || 1).multiplyScalar(Xt(n, t, e));
        }
        floor() {
          return this.x = Math.floor(this.x), this.y = Math.floor(this.y), this.z = Math.floor(this.z), this.w = Math.floor(this.w), this;
        }
        ceil() {
          return this.x = Math.ceil(this.x), this.y = Math.ceil(this.y), this.z = Math.ceil(this.z), this.w = Math.ceil(this.w), this;
        }
        round() {
          return this.x = Math.round(this.x), this.y = Math.round(this.y), this.z = Math.round(this.z), this.w = Math.round(this.w), this;
        }
        roundToZero() {
          return this.x = Math.trunc(this.x), this.y = Math.trunc(this.y), this.z = Math.trunc(this.z), this.w = Math.trunc(this.w), this;
        }
        negate() {
          return this.x = -this.x, this.y = -this.y, this.z = -this.z, this.w = -this.w, this;
        }
        dot(t) {
          return this.x * t.x + this.y * t.y + this.z * t.z + this.w * t.w;
        }
        lengthSq() {
          return this.x * this.x + this.y * this.y + this.z * this.z + this.w * this.w;
        }
        length() {
          return Math.sqrt(this.x * this.x + this.y * this.y + this.z * this.z + this.w * this.w);
        }
        manhattanLength() {
          return Math.abs(this.x) + Math.abs(this.y) + Math.abs(this.z) + Math.abs(this.w);
        }
        normalize() {
          return this.divideScalar(this.length() || 1);
        }
        setLength(t) {
          return this.normalize().multiplyScalar(t);
        }
        lerp(t, e) {
          return this.x += (t.x - this.x) * e, this.y += (t.y - this.y) * e, this.z += (t.z - this.z) * e, this.w += (t.w - this.w) * e, this;
        }
        lerpVectors(t, e, n) {
          return this.x = t.x + (e.x - t.x) * n, this.y = t.y + (e.y - t.y) * n, this.z = t.z + (e.z - t.z) * n, this.w = t.w + (e.w - t.w) * n, this;
        }
        equals(t) {
          return t.x === this.x && t.y === this.y && t.z === this.z && t.w === this.w;
        }
        fromArray(t, e = 0) {
          return this.x = t[e], this.y = t[e + 1], this.z = t[e + 2], this.w = t[e + 3], this;
        }
        toArray(t = [], e = 0) {
          return t[e] = this.x, t[e + 1] = this.y, t[e + 2] = this.z, t[e + 3] = this.w, t;
        }
        fromBufferAttribute(t, e) {
          return this.x = t.getX(e), this.y = t.getY(e), this.z = t.getZ(e), this.w = t.getW(e), this;
        }
        random() {
          return this.x = Math.random(), this.y = Math.random(), this.z = Math.random(), this.w = Math.random(), this;
        }
        *[Symbol.iterator]() {
          yield this.x, yield this.y, yield this.z, yield this.w;
        }
      }, _a5.prototype.isVector4 = true, _a5);
      ar = class extends un {
        constructor(t = 1, e = 1, n = {}) {
          super(), n = Object.assign({ generateMipmaps: false, internalFormat: null, minFilter: Ee, depthBuffer: true, stencilBuffer: false, resolveColorBuffer: true, resolveDepthBuffer: true, resolveStencilBuffer: true, storeMultisampledColorBuffer: true, storeMultisampledDepthBuffer: true, storeMultisampledStencilBuffer: true, depthTexture: null, samples: 0, count: 1, depth: 1, multiview: false, useArrayDepthTexture: false }, n), this.isRenderTarget = true, this.width = t, this.height = e, this.depth = n.depth, this.scissor = new jt(0, 0, t, e), this.scissorTest = false, this.viewport = new jt(0, 0, t, e), this.textures = [];
          let s = n.count;
          for (let r = 0; r < s; r++) this.textures[r] = new Re({ width: t, height: e, depth: n.depth }), this.textures[r].isRenderTargetTexture = true, this.textures[r].renderTarget = this;
          this._setTextureOptions(n), this.depthBuffer = n.depthBuffer, this.stencilBuffer = n.stencilBuffer, this.resolveColorBuffer = n.resolveColorBuffer, this.resolveDepthBuffer = n.resolveDepthBuffer, this.resolveStencilBuffer = n.resolveStencilBuffer, this.storeMultisampledColorBuffer = n.storeMultisampledColorBuffer, this.storeMultisampledDepthBuffer = n.storeMultisampledDepthBuffer, this.storeMultisampledStencilBuffer = n.storeMultisampledStencilBuffer, this._depthTexture = null, this.depthTexture = n.depthTexture, this.samples = n.samples, this.multiview = n.multiview, this.useArrayDepthTexture = n.useArrayDepthTexture;
        }
        _setTextureOptions(t = {}) {
          let e = { minFilter: Ee, generateMipmaps: false, flipY: false, internalFormat: null };
          t.mapping !== void 0 && (e.mapping = t.mapping), t.wrapS !== void 0 && (e.wrapS = t.wrapS), t.wrapT !== void 0 && (e.wrapT = t.wrapT), t.wrapR !== void 0 && (e.wrapR = t.wrapR), t.magFilter !== void 0 && (e.magFilter = t.magFilter), t.minFilter !== void 0 && (e.minFilter = t.minFilter), t.format !== void 0 && (e.format = t.format), t.type !== void 0 && (e.type = t.type), t.anisotropy !== void 0 && (e.anisotropy = t.anisotropy), t.colorSpace !== void 0 && (e.colorSpace = t.colorSpace), t.flipY !== void 0 && (e.flipY = t.flipY), t.generateMipmaps !== void 0 && (e.generateMipmaps = t.generateMipmaps), t.mipmapsAutoUpdate !== void 0 && (e.mipmapsAutoUpdate = t.mipmapsAutoUpdate), t.internalFormat !== void 0 && (e.internalFormat = t.internalFormat);
          for (let n = 0; n < this.textures.length; n++) this.textures[n].setValues(e);
        }
        get texture() {
          return this.textures[0];
        }
        set texture(t) {
          this.textures[0] = t;
        }
        set depthTexture(t) {
          this._depthTexture !== null && this._depthTexture.renderTarget === this && (this._depthTexture.renderTarget = null), t !== null && t.renderTarget === null && (t.renderTarget = this), this._depthTexture = t;
        }
        get depthTexture() {
          return this._depthTexture;
        }
        setSize(t, e, n = 1) {
          if (this.width !== t || this.height !== e || this.depth !== n) {
            this.width = t, this.height = e, this.depth = n;
            for (let r = 0, a = this.textures.length; r < a; r++) {
              let o = this.textures[r], l = o.images ? o.images[0] : o.image;
              l.width = t, l.height = e, l.depth = n, o.isData3DTexture !== true && (o.isArrayTexture = l.depth > 1);
            }
            let s = this._depthTexture;
            this.textures.length === 0 && s !== null && s.renderTarget === this && (s.image.width = t, s.image.height = e, s.image.depth = n), this.dispose();
          }
          this.viewport.set(0, 0, t, e), this.scissor.set(0, 0, t, e);
        }
        clone() {
          return new this.constructor().copy(this);
        }
        copy(t) {
          this.width = t.width, this.height = t.height, this.depth = t.depth, this.scissor.copy(t.scissor), this.scissorTest = t.scissorTest, this.viewport.copy(t.viewport), this.textures.length = 0;
          for (let e = 0, n = t.textures.length; e < n; e++) {
            this.textures[e] = t.textures[e].clone(), this.textures[e].isRenderTargetTexture = true, this.textures[e].renderTarget = this;
            let s = Object.assign({}, t.textures[e].image);
            this.textures[e].source = new Ti(s);
          }
          if (this.depthBuffer = t.depthBuffer, this.stencilBuffer = t.stencilBuffer, this.resolveColorBuffer = t.resolveColorBuffer, this.resolveDepthBuffer = t.resolveDepthBuffer, this.resolveStencilBuffer = t.resolveStencilBuffer, this.storeMultisampledColorBuffer = t.storeMultisampledColorBuffer, this.storeMultisampledDepthBuffer = t.storeMultisampledDepthBuffer, this.storeMultisampledStencilBuffer = t.storeMultisampledStencilBuffer, t.depthTexture !== null) if (t.depthTexture.renderTarget === t) {
            let e = t.depthTexture.clone();
            e.renderTarget = null, this.depthTexture = e;
          } else this.depthTexture = t.depthTexture;
          else this.depthTexture = null;
          return this.samples = t.samples, this.multiview = t.multiview, this.useArrayDepthTexture = t.useArrayDepthTexture, this;
        }
        dispose() {
          this.dispatchEvent({ type: "dispose" });
        }
      };
      Fe = class extends ar {
        constructor(t = 1, e = 1, n = {}) {
          super(t, e, n), this.isWebGLRenderTarget = true;
        }
      };
      Xi = class extends Re {
        constructor(t = null, e = 1, n = 1, s = 1) {
          super(null), this.isDataArrayTexture = true, this.image = { data: t, width: e, height: n, depth: s }, this.magFilter = ae, this.minFilter = ae, this.wrapR = ln, this.generateMipmaps = false, this.flipY = false, this.unpackAlignment = 1, this.layerUpdates = /* @__PURE__ */ new Set();
        }
        copy(t) {
          return super.copy(t), this.wrapR = t.wrapR, this;
        }
        addLayerUpdate(t) {
          this.layerUpdates.add(t);
        }
        clearLayerUpdates() {
          this.layerUpdates.clear();
        }
      };
      or = class extends Re {
        constructor(t = null, e = 1, n = 1, s = 1) {
          super(null), this.isData3DTexture = true, this.image = { data: t, width: e, height: n, depth: s }, this.magFilter = ae, this.minFilter = ae, this.wrapR = ln, this.generateMipmaps = false, this.flipY = false, this.unpackAlignment = 1;
        }
        copy(t) {
          return super.copy(t), this.wrapR = t.wrapR, this;
        }
      };
      $t = (_a6 = class {
        constructor(t, e, n, s, r, a, o, l, c, h, m, d, g, _, b, p) {
          this.elements = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], t !== void 0 && this.set(t, e, n, s, r, a, o, l, c, h, m, d, g, _, b, p);
        }
        set(t, e, n, s, r, a, o, l, c, h, m, d, g, _, b, p) {
          let f = this.elements;
          return f[0] = t, f[4] = e, f[8] = n, f[12] = s, f[1] = r, f[5] = a, f[9] = o, f[13] = l, f[2] = c, f[6] = h, f[10] = m, f[14] = d, f[3] = g, f[7] = _, f[11] = b, f[15] = p, this;
        }
        identity() {
          return this.set(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1), this;
        }
        clone() {
          return new _a6().fromArray(this.elements);
        }
        copy(t) {
          let e = this.elements, n = t.elements;
          return e[0] = n[0], e[1] = n[1], e[2] = n[2], e[3] = n[3], e[4] = n[4], e[5] = n[5], e[6] = n[6], e[7] = n[7], e[8] = n[8], e[9] = n[9], e[10] = n[10], e[11] = n[11], e[12] = n[12], e[13] = n[13], e[14] = n[14], e[15] = n[15], this;
        }
        copyPosition(t) {
          let e = this.elements, n = t.elements;
          return e[12] = n[12], e[13] = n[13], e[14] = n[14], this;
        }
        setFromMatrix3(t) {
          let e = t.elements;
          return this.set(e[0], e[3], e[6], 0, e[1], e[4], e[7], 0, e[2], e[5], e[8], 0, 0, 0, 0, 1), this;
        }
        extractBasis(t, e, n) {
          return this.determinantAffine() === 0 ? (t.set(1, 0, 0), e.set(0, 1, 0), n.set(0, 0, 1), this) : (t.setFromMatrixColumn(this, 0), e.setFromMatrixColumn(this, 1), n.setFromMatrixColumn(this, 2), this);
        }
        makeBasis(t, e, n) {
          return this.set(t.x, e.x, n.x, 0, t.y, e.y, n.y, 0, t.z, e.z, n.z, 0, 0, 0, 0, 1), this;
        }
        extractRotation(t) {
          if (t.determinantAffine() === 0) return this.identity();
          let e = this.elements, n = t.elements, s = 1 / oi.setFromMatrixColumn(t, 0).length(), r = 1 / oi.setFromMatrixColumn(t, 1).length(), a = 1 / oi.setFromMatrixColumn(t, 2).length();
          return e[0] = n[0] * s, e[1] = n[1] * s, e[2] = n[2] * s, e[3] = 0, e[4] = n[4] * r, e[5] = n[5] * r, e[6] = n[6] * r, e[7] = 0, e[8] = n[8] * a, e[9] = n[9] * a, e[10] = n[10] * a, e[11] = 0, e[12] = 0, e[13] = 0, e[14] = 0, e[15] = 1, this;
        }
        makeRotationFromEuler(t) {
          let e = this.elements, n = t.x, s = t.y, r = t.z, a = Math.cos(n), o = Math.sin(n), l = Math.cos(s), c = Math.sin(s), h = Math.cos(r), m = Math.sin(r);
          if (t.order === "XYZ") {
            let d = a * h, g = a * m, _ = o * h, b = o * m;
            e[0] = l * h, e[4] = -l * m, e[8] = c, e[1] = g + _ * c, e[5] = d - b * c, e[9] = -o * l, e[2] = b - d * c, e[6] = _ + g * c, e[10] = a * l;
          } else if (t.order === "YXZ") {
            let d = l * h, g = l * m, _ = c * h, b = c * m;
            e[0] = d + b * o, e[4] = _ * o - g, e[8] = a * c, e[1] = a * m, e[5] = a * h, e[9] = -o, e[2] = g * o - _, e[6] = b + d * o, e[10] = a * l;
          } else if (t.order === "ZXY") {
            let d = l * h, g = l * m, _ = c * h, b = c * m;
            e[0] = d - b * o, e[4] = -a * m, e[8] = _ + g * o, e[1] = g + _ * o, e[5] = a * h, e[9] = b - d * o, e[2] = -a * c, e[6] = o, e[10] = a * l;
          } else if (t.order === "ZYX") {
            let d = a * h, g = a * m, _ = o * h, b = o * m;
            e[0] = l * h, e[4] = _ * c - g, e[8] = d * c + b, e[1] = l * m, e[5] = b * c + d, e[9] = g * c - _, e[2] = -c, e[6] = o * l, e[10] = a * l;
          } else if (t.order === "YZX") {
            let d = a * l, g = a * c, _ = o * l, b = o * c;
            e[0] = l * h, e[4] = b - d * m, e[8] = _ * m + g, e[1] = m, e[5] = a * h, e[9] = -o * h, e[2] = -c * h, e[6] = g * m + _, e[10] = d - b * m;
          } else if (t.order === "XZY") {
            let d = a * l, g = a * c, _ = o * l, b = o * c;
            e[0] = l * h, e[4] = -m, e[8] = c * h, e[1] = d * m + b, e[5] = a * h, e[9] = g * m - _, e[2] = _ * m - g, e[6] = o * h, e[10] = b * m + d;
          }
          return e[3] = 0, e[7] = 0, e[11] = 0, e[12] = 0, e[13] = 0, e[14] = 0, e[15] = 1, this;
        }
        makeRotationFromQuaternion(t) {
          return this.compose(fh, t, ph);
        }
        lookAt(t, e, n) {
          let s = this.elements;
          return Le.subVectors(t, e), Le.lengthSq() === 0 && (Le.z = 1), Le.normalize(), Ln.crossVectors(n, Le), Ln.lengthSq() === 0 && (Math.abs(n.z) === 1 ? Le.x += 1e-4 : Le.z += 1e-4, Le.normalize(), Ln.crossVectors(n, Le)), Ln.normalize(), ys.crossVectors(Le, Ln), s[0] = Ln.x, s[4] = ys.x, s[8] = Le.x, s[1] = Ln.y, s[5] = ys.y, s[9] = Le.y, s[2] = Ln.z, s[6] = ys.z, s[10] = Le.z, this;
        }
        multiply(t) {
          return this.multiplyMatrices(this, t);
        }
        premultiply(t) {
          return this.multiplyMatrices(t, this);
        }
        multiplyMatrices(t, e) {
          let n = t.elements, s = e.elements, r = this.elements, a = n[0], o = n[4], l = n[8], c = n[12], h = n[1], m = n[5], d = n[9], g = n[13], _ = n[2], b = n[6], p = n[10], f = n[14], T = n[3], I = n[7], A = n[11], w = n[15], S = s[0], u = s[4], y = s[8], D = s[12], R = s[1], N = s[5], O = s[9], P = s[13], B = s[2], H = s[6], J = s[10], G = s[14], K = s[3], W = s[7], Q = s[11], gt = s[15];
          return r[0] = a * S + o * R + l * B + c * K, r[4] = a * u + o * N + l * H + c * W, r[8] = a * y + o * O + l * J + c * Q, r[12] = a * D + o * P + l * G + c * gt, r[1] = h * S + m * R + d * B + g * K, r[5] = h * u + m * N + d * H + g * W, r[9] = h * y + m * O + d * J + g * Q, r[13] = h * D + m * P + d * G + g * gt, r[2] = _ * S + b * R + p * B + f * K, r[6] = _ * u + b * N + p * H + f * W, r[10] = _ * y + b * O + p * J + f * Q, r[14] = _ * D + b * P + p * G + f * gt, r[3] = T * S + I * R + A * B + w * K, r[7] = T * u + I * N + A * H + w * W, r[11] = T * y + I * O + A * J + w * Q, r[15] = T * D + I * P + A * G + w * gt, this;
        }
        multiplyScalar(t) {
          let e = this.elements;
          return e[0] *= t, e[4] *= t, e[8] *= t, e[12] *= t, e[1] *= t, e[5] *= t, e[9] *= t, e[13] *= t, e[2] *= t, e[6] *= t, e[10] *= t, e[14] *= t, e[3] *= t, e[7] *= t, e[11] *= t, e[15] *= t, this;
        }
        determinant() {
          let t = this.elements, e = t[0], n = t[4], s = t[8], r = t[12], a = t[1], o = t[5], l = t[9], c = t[13], h = t[2], m = t[6], d = t[10], g = t[14], _ = t[3], b = t[7], p = t[11], f = t[15], T = l * g - c * d, I = o * g - c * m, A = o * d - l * m, w = a * g - c * h, S = a * d - l * h, u = a * m - o * h;
          return e * (b * T - p * I + f * A) - n * (_ * T - p * w + f * S) + s * (_ * I - b * w + f * u) - r * (_ * A - b * S + p * u);
        }
        determinantAffine() {
          let t = this.elements, e = t[0], n = t[4], s = t[8], r = t[1], a = t[5], o = t[9], l = t[2], c = t[6], h = t[10];
          return e * (a * h - o * c) - n * (r * h - o * l) + s * (r * c - a * l);
        }
        transpose() {
          let t = this.elements, e;
          return e = t[1], t[1] = t[4], t[4] = e, e = t[2], t[2] = t[8], t[8] = e, e = t[6], t[6] = t[9], t[9] = e, e = t[3], t[3] = t[12], t[12] = e, e = t[7], t[7] = t[13], t[13] = e, e = t[11], t[11] = t[14], t[14] = e, this;
        }
        setPosition(t, e, n) {
          let s = this.elements;
          return t.isVector3 ? (s[12] = t.x, s[13] = t.y, s[14] = t.z) : (s[12] = t, s[13] = e, s[14] = n), this;
        }
        invert() {
          let t = this.elements, e = t[0], n = t[1], s = t[2], r = t[3], a = t[4], o = t[5], l = t[6], c = t[7], h = t[8], m = t[9], d = t[10], g = t[11], _ = t[12], b = t[13], p = t[14], f = t[15], T = e * o - n * a, I = e * l - s * a, A = e * c - r * a, w = n * l - s * o, S = n * c - r * o, u = s * c - r * l, y = h * b - m * _, D = h * p - d * _, R = h * f - g * _, N = m * p - d * b, O = m * f - g * b, P = d * f - g * p, B = T * P - I * O + A * N + w * R - S * D + u * y;
          if (B === 0) return this.set(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
          let H = 1 / B;
          return t[0] = (o * P - l * O + c * N) * H, t[1] = (s * O - n * P - r * N) * H, t[2] = (b * u - p * S + f * w) * H, t[3] = (d * S - m * u - g * w) * H, t[4] = (l * R - a * P - c * D) * H, t[5] = (e * P - s * R + r * D) * H, t[6] = (p * A - _ * u - f * I) * H, t[7] = (h * u - d * A + g * I) * H, t[8] = (a * O - o * R + c * y) * H, t[9] = (n * R - e * O - r * y) * H, t[10] = (_ * S - b * A + f * T) * H, t[11] = (m * A - h * S - g * T) * H, t[12] = (o * D - a * N - l * y) * H, t[13] = (e * N - n * D + s * y) * H, t[14] = (b * I - _ * w - p * T) * H, t[15] = (h * w - m * I + d * T) * H, this;
        }
        scale(t) {
          let e = this.elements, n = t.x, s = t.y, r = t.z;
          return e[0] *= n, e[4] *= s, e[8] *= r, e[1] *= n, e[5] *= s, e[9] *= r, e[2] *= n, e[6] *= s, e[10] *= r, e[3] *= n, e[7] *= s, e[11] *= r, this;
        }
        getMaxScaleOnAxis() {
          let t = this.elements, e = t[0] * t[0] + t[1] * t[1] + t[2] * t[2], n = t[4] * t[4] + t[5] * t[5] + t[6] * t[6], s = t[8] * t[8] + t[9] * t[9] + t[10] * t[10];
          return Math.sqrt(Math.max(e, n, s));
        }
        makeTranslation(t, e, n) {
          return t.isVector3 ? this.set(1, 0, 0, t.x, 0, 1, 0, t.y, 0, 0, 1, t.z, 0, 0, 0, 1) : this.set(1, 0, 0, t, 0, 1, 0, e, 0, 0, 1, n, 0, 0, 0, 1), this;
        }
        makeRotationX(t) {
          let e = Math.cos(t), n = Math.sin(t);
          return this.set(1, 0, 0, 0, 0, e, -n, 0, 0, n, e, 0, 0, 0, 0, 1), this;
        }
        makeRotationY(t) {
          let e = Math.cos(t), n = Math.sin(t);
          return this.set(e, 0, n, 0, 0, 1, 0, 0, -n, 0, e, 0, 0, 0, 0, 1), this;
        }
        makeRotationZ(t) {
          let e = Math.cos(t), n = Math.sin(t);
          return this.set(e, -n, 0, 0, n, e, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1), this;
        }
        makeRotationAxis(t, e) {
          let n = Math.cos(e), s = Math.sin(e), r = 1 - n, a = t.x, o = t.y, l = t.z, c = r * a, h = r * o;
          return this.set(c * a + n, c * o - s * l, c * l + s * o, 0, c * o + s * l, h * o + n, h * l - s * a, 0, c * l - s * o, h * l + s * a, r * l * l + n, 0, 0, 0, 0, 1), this;
        }
        makeScale(t, e, n) {
          return this.set(t, 0, 0, 0, 0, e, 0, 0, 0, 0, n, 0, 0, 0, 0, 1), this;
        }
        makeShear(t, e, n, s, r, a) {
          return this.set(1, n, r, 0, t, 1, a, 0, e, s, 1, 0, 0, 0, 0, 1), this;
        }
        compose(t, e, n) {
          let s = this.elements, r = e._x, a = e._y, o = e._z, l = e._w, c = r + r, h = a + a, m = o + o, d = r * c, g = r * h, _ = r * m, b = a * h, p = a * m, f = o * m, T = l * c, I = l * h, A = l * m, w = n.x, S = n.y, u = n.z;
          return s[0] = (1 - (b + f)) * w, s[1] = (g + A) * w, s[2] = (_ - I) * w, s[3] = 0, s[4] = (g - A) * S, s[5] = (1 - (d + f)) * S, s[6] = (p + T) * S, s[7] = 0, s[8] = (_ + I) * u, s[9] = (p - T) * u, s[10] = (1 - (d + b)) * u, s[11] = 0, s[12] = t.x, s[13] = t.y, s[14] = t.z, s[15] = 1, this;
        }
        decompose(t, e, n) {
          let s = this.elements;
          t.x = s[12], t.y = s[13], t.z = s[14];
          let r = this.determinantAffine();
          if (r === 0) return n.set(1, 1, 1), e.identity(), this;
          let a = oi.set(s[0], s[1], s[2]).length(), o = oi.set(s[4], s[5], s[6]).length(), l = oi.set(s[8], s[9], s[10]).length();
          r < 0 && (a = -a), Je.copy(this);
          let c = 1 / a, h = 1 / o, m = 1 / l;
          return Je.elements[0] *= c, Je.elements[1] *= c, Je.elements[2] *= c, Je.elements[4] *= h, Je.elements[5] *= h, Je.elements[6] *= h, Je.elements[8] *= m, Je.elements[9] *= m, Je.elements[10] *= m, e.setFromRotationMatrix(Je), n.x = a, n.y = o, n.z = l, this;
        }
        makePerspective(t, e, n, s, r, a, o = We, l = false) {
          let c = this.elements, h = 2 * r / (e - t), m = 2 * r / (n - s), d = (e + t) / (e - t), g = (n + s) / (n - s), _, b;
          if (l) _ = r / (a - r), b = a * r / (a - r);
          else if (o === We) _ = -(a + r) / (a - r), b = -2 * a * r / (a - r);
          else if (o === Si) _ = -a / (a - r), b = -a * r / (a - r);
          else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: " + o);
          return c[0] = h, c[4] = 0, c[8] = d, c[12] = 0, c[1] = 0, c[5] = m, c[9] = g, c[13] = 0, c[2] = 0, c[6] = 0, c[10] = _, c[14] = b, c[3] = 0, c[7] = 0, c[11] = -1, c[15] = 0, this;
        }
        makeOrthographic(t, e, n, s, r, a, o = We, l = false) {
          let c = this.elements, h = 2 / (e - t), m = 2 / (n - s), d = -(e + t) / (e - t), g = -(n + s) / (n - s), _, b;
          if (l) _ = 1 / (a - r), b = a / (a - r);
          else if (o === We) _ = -2 / (a - r), b = -(a + r) / (a - r);
          else if (o === Si) _ = -1 / (a - r), b = -r / (a - r);
          else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: " + o);
          return c[0] = h, c[4] = 0, c[8] = 0, c[12] = d, c[1] = 0, c[5] = m, c[9] = 0, c[13] = g, c[2] = 0, c[6] = 0, c[10] = _, c[14] = b, c[3] = 0, c[7] = 0, c[11] = 0, c[15] = 1, this;
        }
        equals(t) {
          let e = this.elements, n = t.elements;
          for (let s = 0; s < 16; s++) if (e[s] !== n[s]) return false;
          return true;
        }
        fromArray(t, e = 0) {
          for (let n = 0; n < 16; n++) this.elements[n] = t[n + e];
          return this;
        }
        toArray(t = [], e = 0) {
          let n = this.elements;
          return t[e] = n[0], t[e + 1] = n[1], t[e + 2] = n[2], t[e + 3] = n[3], t[e + 4] = n[4], t[e + 5] = n[5], t[e + 6] = n[6], t[e + 7] = n[7], t[e + 8] = n[8], t[e + 9] = n[9], t[e + 10] = n[10], t[e + 11] = n[11], t[e + 12] = n[12], t[e + 13] = n[13], t[e + 14] = n[14], t[e + 15] = n[15], t;
        }
      }, _a6.prototype.isMatrix4 = true, _a6);
      oi = new k();
      Je = new $t();
      fh = new k(0, 0, 0);
      ph = new k(1, 1, 1);
      Ln = new k();
      ys = new k();
      Le = new k();
      hl = new $t();
      ul = new dn();
      En = class i2 {
        constructor(t = 0, e = 0, n = 0, s = i2.DEFAULT_ORDER) {
          this.isEuler = true, this._x = t, this._y = e, this._z = n, this._order = s;
        }
        get x() {
          return this._x;
        }
        set x(t) {
          this._x = t, this._onChangeCallback();
        }
        get y() {
          return this._y;
        }
        set y(t) {
          this._y = t, this._onChangeCallback();
        }
        get z() {
          return this._z;
        }
        set z(t) {
          this._z = t, this._onChangeCallback();
        }
        get order() {
          return this._order;
        }
        set order(t) {
          this._order = t, this._onChangeCallback();
        }
        set(t, e, n, s = this._order) {
          return this._x = t, this._y = e, this._z = n, this._order = s, this._onChangeCallback(), this;
        }
        clone() {
          return new this.constructor(this._x, this._y, this._z, this._order);
        }
        copy(t) {
          return this._x = t._x, this._y = t._y, this._z = t._z, this._order = t._order, this._onChangeCallback(), this;
        }
        setFromRotationMatrix(t, e = this._order, n = true) {
          let s = t.elements, r = s[0], a = s[4], o = s[8], l = s[1], c = s[5], h = s[9], m = s[2], d = s[6], g = s[10];
          switch (e) {
            case "XYZ":
              this._y = Math.asin(Xt(o, -1, 1)), Math.abs(o) < 0.9999999 ? (this._x = Math.atan2(-h, g), this._z = Math.atan2(-a, r)) : (this._x = Math.atan2(d, c), this._z = 0);
              break;
            case "YXZ":
              this._x = Math.asin(-Xt(h, -1, 1)), Math.abs(h) < 0.9999999 ? (this._y = Math.atan2(o, g), this._z = Math.atan2(l, c)) : (this._y = Math.atan2(-m, r), this._z = 0);
              break;
            case "ZXY":
              this._x = Math.asin(Xt(d, -1, 1)), Math.abs(d) < 0.9999999 ? (this._y = Math.atan2(-m, g), this._z = Math.atan2(-a, c)) : (this._y = 0, this._z = Math.atan2(l, r));
              break;
            case "ZYX":
              this._y = Math.asin(-Xt(m, -1, 1)), Math.abs(m) < 0.9999999 ? (this._x = Math.atan2(d, g), this._z = Math.atan2(l, r)) : (this._x = 0, this._z = Math.atan2(-a, c));
              break;
            case "YZX":
              this._z = Math.asin(Xt(l, -1, 1)), Math.abs(l) < 0.9999999 ? (this._x = Math.atan2(-h, c), this._y = Math.atan2(-m, r)) : (this._x = 0, this._y = Math.atan2(o, g));
              break;
            case "XZY":
              this._z = Math.asin(-Xt(a, -1, 1)), Math.abs(a) < 0.9999999 ? (this._x = Math.atan2(d, c), this._y = Math.atan2(o, r)) : (this._x = Math.atan2(-h, g), this._y = 0);
              break;
            default:
              Pt("Euler: .setFromRotationMatrix() encountered an unknown order: " + e);
          }
          return this._order = e, n === true && this._onChangeCallback(), this;
        }
        setFromQuaternion(t, e, n) {
          return hl.makeRotationFromQuaternion(t), this.setFromRotationMatrix(hl, e, n);
        }
        setFromVector3(t, e = this._order) {
          return this.set(t.x, t.y, t.z, e);
        }
        reorder(t) {
          return ul.setFromEuler(this), this.setFromQuaternion(ul, t);
        }
        equals(t) {
          return t._x === this._x && t._y === this._y && t._z === this._z && t._order === this._order;
        }
        fromArray(t) {
          return this._x = t[0], this._y = t[1], this._z = t[2], t[3] !== void 0 && (this._order = t[3]), this._onChangeCallback(), this;
        }
        toArray(t = [], e = 0) {
          return t[e] = this._x, t[e + 1] = this._y, t[e + 2] = this._z, t[e + 3] = this._order, t;
        }
        _onChange(t) {
          return this._onChangeCallback = t, this;
        }
        _onChangeCallback() {
        }
        *[Symbol.iterator]() {
          yield this._x, yield this._y, yield this._z, yield this._order;
        }
      };
      En.DEFAULT_ORDER = "XYZ";
      qi = class {
        constructor() {
          this.mask = 1;
        }
        set(t) {
          this.mask = (1 << t | 0) >>> 0;
        }
        enable(t) {
          this.mask |= 1 << t | 0;
        }
        enableAll() {
          this.mask = -1;
        }
        toggle(t) {
          this.mask ^= 1 << t | 0;
        }
        disable(t) {
          this.mask &= ~(1 << t | 0);
        }
        disableAll() {
          this.mask = 0;
        }
        test(t) {
          return (this.mask & t.mask) !== 0;
        }
        isEnabled(t) {
          return (this.mask & (1 << t | 0)) !== 0;
        }
      };
      mh = 0;
      dl = new k();
      li = new dn();
      yn = new $t();
      Ms = new k();
      Ui = new k();
      gh = new k();
      _h = new dn();
      fl = new k(1, 0, 0);
      pl = new k(0, 1, 0);
      ml = new k(0, 0, 1);
      gl = { type: "added" };
      xh = { type: "removed" };
      ci = { type: "childadded", child: null };
      Na = { type: "childremoved", child: null };
      Ua = true;
      Fa = true;
      Ce = class i3 extends un {
        constructor() {
          super(), this.isObject3D = true, Object.defineProperty(this, "id", { value: mh++ }), this.uuid = ps(), this.name = "", this.type = "Object3D", this.parent = null, this.children = [], this.up = i3.DEFAULT_UP.clone();
          let t = new k(), e = new En(), n = new dn(), s = new k(1, 1, 1);
          function r() {
            n.setFromEuler(e, false);
          }
          function a() {
            e.setFromQuaternion(n, void 0, false);
          }
          e._onChange(r), n._onChange(a), Object.defineProperties(this, { position: { configurable: true, enumerable: true, value: t }, rotation: { configurable: true, enumerable: true, value: e }, quaternion: { configurable: true, enumerable: true, value: n }, scale: { configurable: true, enumerable: true, value: s }, modelViewMatrix: { value: new $t() }, normalMatrix: { value: new Lt() } }), this.matrix = new $t(), this.matrixWorld = new $t(), this.matrixAutoUpdate = Ua, this.matrixWorldAutoUpdate = Fa, this.matrixWorldNeedsUpdate = false, this.layers = new qi(), this.visible = true, this.castShadow = false, this.receiveShadow = false, this.frustumCulled = true, this.renderOrder = 0, this.animations = [], this.customDepthMaterial = void 0, this.customDistanceMaterial = void 0, this.static = false, this.userData = {}, this.pivot = null;
        }
        onBeforeShadow() {
        }
        onAfterShadow() {
        }
        onBeforeRender() {
        }
        onAfterRender() {
        }
        applyMatrix4(t) {
          this.matrixAutoUpdate && this.updateMatrix(), this.matrix.premultiply(t), this.matrix.decompose(this.position, this.quaternion, this.scale), this.pivot !== null && this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot);
        }
        applyQuaternion(t) {
          return this.quaternion.premultiply(t), this;
        }
        setRotationFromAxisAngle(t, e) {
          this.quaternion.setFromAxisAngle(t, e);
        }
        setRotationFromEuler(t) {
          this.quaternion.setFromEuler(t, true);
        }
        setRotationFromMatrix(t) {
          this.quaternion.setFromRotationMatrix(t);
        }
        setRotationFromQuaternion(t) {
          this.quaternion.copy(t);
        }
        rotateOnAxis(t, e) {
          return li.setFromAxisAngle(t, e), this.quaternion.multiply(li), this;
        }
        rotateOnWorldAxis(t, e) {
          return li.setFromAxisAngle(t, e), this.quaternion.premultiply(li), this;
        }
        rotateX(t) {
          return this.rotateOnAxis(fl, t);
        }
        rotateY(t) {
          return this.rotateOnAxis(pl, t);
        }
        rotateZ(t) {
          return this.rotateOnAxis(ml, t);
        }
        translateOnAxis(t, e) {
          return dl.copy(t).applyQuaternion(this.quaternion), this.position.add(dl.multiplyScalar(e)), this;
        }
        translateX(t) {
          return this.translateOnAxis(fl, t);
        }
        translateY(t) {
          return this.translateOnAxis(pl, t);
        }
        translateZ(t) {
          return this.translateOnAxis(ml, t);
        }
        localToWorld(t) {
          return this.updateWorldMatrix(true, false), t.applyMatrix4(this.matrixWorld);
        }
        worldToLocal(t) {
          return this.updateWorldMatrix(true, false), t.applyMatrix4(yn.copy(this.matrixWorld).invert());
        }
        lookAt(t, e, n) {
          t.isVector3 ? Ms.copy(t) : Ms.set(t, e, n);
          let s = this.parent;
          this.updateWorldMatrix(true, false), Ui.setFromMatrixPosition(this.matrixWorld), this.isCamera || this.isLight ? yn.lookAt(Ui, Ms, this.up) : yn.lookAt(Ms, Ui, this.up), this.quaternion.setFromRotationMatrix(yn), s && (yn.extractRotation(s.matrixWorld), li.setFromRotationMatrix(yn), this.quaternion.premultiply(li.invert()));
        }
        add(t) {
          if (arguments.length > 1) {
            for (let e = 0; e < arguments.length; e++) this.add(arguments[e]);
            return this;
          }
          return t === this ? (Ct("Object3D.add: object can't be added as a child of itself.", t), this) : (t && t.isObject3D ? (t.removeFromParent(), t.parent = this, this.children.push(t), t.dispatchEvent(gl), ci.child = t, this.dispatchEvent(ci), ci.child = null) : Ct("Object3D.add: object not an instance of THREE.Object3D.", t), this);
        }
        remove(t) {
          if (arguments.length > 1) {
            for (let n = 0; n < arguments.length; n++) this.remove(arguments[n]);
            return this;
          }
          let e = this.children.indexOf(t);
          return e !== -1 && (t.parent = null, this.children.splice(e, 1), t.dispatchEvent(xh), Na.child = t, this.dispatchEvent(Na), Na.child = null), this;
        }
        removeFromParent() {
          let t = this.parent;
          return t !== null && t.remove(this), this;
        }
        clear() {
          return this.remove(...this.children);
        }
        attach(t) {
          return this.updateWorldMatrix(true, false), yn.copy(this.matrixWorld).invert(), t.parent !== null && (t.parent.updateWorldMatrix(true, false), yn.multiply(t.parent.matrixWorld)), t.applyMatrix4(yn), t.removeFromParent(), t.parent = this, this.children.push(t), t.updateWorldMatrix(false, true), t.dispatchEvent(gl), ci.child = t, this.dispatchEvent(ci), ci.child = null, this;
        }
        getObjectById(t) {
          return this.getObjectByProperty("id", t);
        }
        getObjectByName(t) {
          return this.getObjectByProperty("name", t);
        }
        getObjectByProperty(t, e) {
          if (this[t] === e) return this;
          for (let n = 0, s = this.children.length; n < s; n++) {
            let a = this.children[n].getObjectByProperty(t, e);
            if (a !== void 0) return a;
          }
        }
        getObjectsByProperty(t, e, n = []) {
          this[t] === e && n.push(this);
          let s = this.children;
          for (let r = 0, a = s.length; r < a; r++) s[r].getObjectsByProperty(t, e, n);
          return n;
        }
        getWorldPosition(t) {
          return this.updateWorldMatrix(true, false), t.setFromMatrixPosition(this.matrixWorld);
        }
        getWorldQuaternion(t) {
          return this.updateWorldMatrix(true, false), this.matrixWorld.decompose(Ui, t, gh), t;
        }
        getWorldScale(t) {
          return this.updateWorldMatrix(true, false), this.matrixWorld.decompose(Ui, _h, t), t;
        }
        getWorldDirection(t) {
          this.updateWorldMatrix(true, false);
          let e = this.matrixWorld.elements;
          return t.set(e[8], e[9], e[10]).normalize();
        }
        raycast() {
        }
        intersectsFrustum() {
          return true;
        }
        traverse(t) {
          t(this);
          let e = this.children;
          for (let n = 0, s = e.length; n < s; n++) e[n].traverse(t);
        }
        traverseVisible(t) {
          if (this.visible === false) return;
          t(this);
          let e = this.children;
          for (let n = 0, s = e.length; n < s; n++) e[n].traverseVisible(t);
        }
        traverseAncestors(t) {
          let e = this.parent;
          e !== null && (t(e), e.traverseAncestors(t));
        }
        updateMatrix() {
          this.matrix.compose(this.position, this.quaternion, this.scale);
          let t = this.pivot;
          if (t !== null) {
            let e = t.x, n = t.y, s = t.z, r = this.matrix.elements;
            r[12] += e - r[0] * e - r[4] * n - r[8] * s, r[13] += n - r[1] * e - r[5] * n - r[9] * s, r[14] += s - r[2] * e - r[6] * n - r[10] * s;
          }
          this.matrixWorldNeedsUpdate = true;
        }
        updateMatrixWorld(t) {
          this.matrixAutoUpdate && this.updateMatrix(), (this.matrixWorldNeedsUpdate || t) && (this.matrixWorldAutoUpdate === true && (this.parent === null ? this.matrixWorld.copy(this.matrix) : this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix)), this.matrixWorldNeedsUpdate = false, t = true);
          let e = this.children;
          for (let n = 0, s = e.length; n < s; n++) e[n].updateMatrixWorld(t);
        }
        updateWorldMatrix(t, e, n = false) {
          let s = this.parent;
          if (t === true && s !== null && s.updateWorldMatrix(true, false) === true && (n = true), this.matrixAutoUpdate && this.updateMatrix(), (this.matrixWorldNeedsUpdate || n) && (this.matrixWorldAutoUpdate === true && (this.parent === null ? this.matrixWorld.copy(this.matrix) : this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix)), this.matrixWorldNeedsUpdate = false, n = true), e === true) {
            let r = this.children;
            for (let a = 0, o = r.length; a < o; a++) r[a].updateWorldMatrix(false, true, n);
          }
          return n;
        }
        toJSON(t) {
          let e = t === void 0 || typeof t == "string", n = {};
          e && (t = { geometries: {}, materials: {}, textures: {}, images: {}, shapes: {}, skeletons: {}, animations: {}, nodes: {} }, n.metadata = { version: 4.7, type: "Object", generator: "Object3D.toJSON" });
          let s = {};
          s.uuid = this.uuid, s.type = this.type, s.name = this.name, s.castShadow = this.castShadow, s.receiveShadow = this.receiveShadow, s.visible = this.visible, s.frustumCulled = this.frustumCulled, s.renderOrder = this.renderOrder, s.static = this.static, s.matrixAutoUpdate = this.matrixAutoUpdate, s.matrixWorldAutoUpdate = this.matrixWorldAutoUpdate, Object.keys(this.userData).length > 0 && (s.userData = this.userData), s.layers = this.layers.mask, s.matrix = this.matrix.toArray(), s.up = this.up.toArray(), this.pivot !== null && (s.pivot = this.pivot.toArray()), this.morphTargetDictionary !== void 0 && (s.morphTargetDictionary = Object.assign({}, this.morphTargetDictionary)), this.morphTargetInfluences !== void 0 && (s.morphTargetInfluences = this.morphTargetInfluences.slice()), this.isMesh && (s.count = this.count), this.isInstancedMesh && (s.type = "InstancedMesh", s.instanceMatrix = this.instanceMatrix.toJSON(), this.instanceColor !== null && (s.instanceColor = this.instanceColor.toJSON()), this.morphTexture !== null && (s.morphTexture = this.morphTexture.toJSON(t))), this.isBatchedMesh && (s.type = "BatchedMesh", s.perObjectFrustumCulled = this.perObjectFrustumCulled, s.sortObjects = this.sortObjects, s.drawRanges = this._drawRanges, s.reservedRanges = this._reservedRanges, s.geometryInfo = this._geometryInfo.map((o) => ({ ...o, boundingBox: o.boundingBox ? o.boundingBox.toJSON() : void 0, boundingSphere: o.boundingSphere ? o.boundingSphere.toJSON() : void 0 })), s.instanceInfo = this._instanceInfo.map((o) => ({ ...o })), s.availableInstanceIds = this._availableInstanceIds.slice(), s.availableGeometryIds = this._availableGeometryIds.slice(), s.nextIndexStart = this._nextIndexStart, s.nextVertexStart = this._nextVertexStart, s.geometryCount = this._geometryCount, s.maxInstanceCount = this._maxInstanceCount, s.maxVertexCount = this._maxVertexCount, s.maxIndexCount = this._maxIndexCount, s.geometryInitialized = this._geometryInitialized, s.matricesTexture = this._matricesTexture.toJSON(t), s.indirectTexture = this._indirectTexture.toJSON(t), this._colorsTexture !== null && (s.colorsTexture = this._colorsTexture.toJSON(t)), this.boundingSphere !== null && (s.boundingSphere = this.boundingSphere.toJSON()), this.boundingBox !== null && (s.boundingBox = this.boundingBox.toJSON()));
          function r(o, l) {
            return o[l.uuid] === void 0 && (o[l.uuid] = l.toJSON(t)), l.uuid;
          }
          if (this.isScene) this.background && (this.background.isColor ? s.background = this.background.toJSON() : this.background.isTexture && (s.background = this.background.toJSON(t).uuid)), this.environment && this.environment.isTexture && this.environment.isRenderTargetTexture !== true && (s.environment = this.environment.toJSON(t).uuid);
          else if (this.isMesh || this.isLine || this.isPoints) {
            s.geometry = r(t.geometries, this.geometry);
            let o = this.geometry.parameters;
            if (o !== void 0 && o.shapes !== void 0) {
              let l = o.shapes;
              if (Array.isArray(l)) for (let c = 0, h = l.length; c < h; c++) {
                let m = l[c];
                r(t.shapes, m);
              }
              else r(t.shapes, l);
            }
          }
          if (this.isSkinnedMesh && (s.bindMode = this.bindMode, s.bindMatrix = this.bindMatrix.toArray(), this.skeleton !== void 0 && (r(t.skeletons, this.skeleton), s.skeleton = this.skeleton.uuid)), this.material !== void 0) if (Array.isArray(this.material)) {
            let o = [];
            for (let l = 0, c = this.material.length; l < c; l++) o.push(r(t.materials, this.material[l]));
            s.material = o;
          } else s.material = r(t.materials, this.material);
          if (this.children.length > 0) {
            s.children = [];
            for (let o = 0; o < this.children.length; o++) s.children.push(this.children[o].toJSON(t).object);
          }
          if (this.animations.length > 0) {
            s.animations = [];
            for (let o = 0; o < this.animations.length; o++) {
              let l = this.animations[o];
              s.animations.push(r(t.animations, l));
            }
          }
          if (e) {
            let o = a(t.geometries), l = a(t.materials), c = a(t.textures), h = a(t.images), m = a(t.shapes), d = a(t.skeletons), g = a(t.animations), _ = a(t.nodes);
            o.length > 0 && (n.geometries = o), l.length > 0 && (n.materials = l), c.length > 0 && (n.textures = c), h.length > 0 && (n.images = h), m.length > 0 && (n.shapes = m), d.length > 0 && (n.skeletons = d), g.length > 0 && (n.animations = g), _.length > 0 && (n.nodes = _);
          }
          return n.object = s, n;
          function a(o) {
            let l = [];
            for (let c in o) {
              let h = o[c];
              delete h.metadata, l.push(h);
            }
            return l;
          }
        }
        clone(t) {
          return new this.constructor().copy(this, t);
        }
        copy(t, e = true) {
          if (this.name = t.name, this.up.copy(t.up), this.position.copy(t.position), this.rotation.order = t.rotation.order, this.quaternion.copy(t.quaternion), this.scale.copy(t.scale), this.pivot = t.pivot !== null ? t.pivot.clone() : null, this.matrix.copy(t.matrix), this.matrixWorld.copy(t.matrixWorld), this.matrixAutoUpdate = t.matrixAutoUpdate, this.matrixWorldAutoUpdate = t.matrixWorldAutoUpdate, this.matrixWorldNeedsUpdate = t.matrixWorldNeedsUpdate, this.layers.mask = t.layers.mask, this.visible = t.visible, this.castShadow = t.castShadow, this.receiveShadow = t.receiveShadow, this.frustumCulled = t.frustumCulled, this.renderOrder = t.renderOrder, this.static = t.static, this.animations = t.animations.slice(), this.userData = JSON.parse(JSON.stringify(t.userData)), e === true) for (let n = 0; n < t.children.length; n++) {
            let s = t.children[n];
            this.add(s.clone());
          }
          return this;
        }
        dispose() {
          this.dispatchEvent({ type: "dispose" });
        }
        static get DEFAULT_MATRIX_AUTO_UPDATE() {
          return cn('Object3D: "DEFAULT_MATRIX_AUTO_UPDATE" has been deprecated. Set "matrixAutoUpdate" per object instead.'), Ua;
        }
        static set DEFAULT_MATRIX_AUTO_UPDATE(t) {
          cn('Object3D: "DEFAULT_MATRIX_AUTO_UPDATE" has been deprecated. Set "matrixAutoUpdate" per object instead.'), Ua = t;
        }
        static get DEFAULT_MATRIX_WORLD_AUTO_UPDATE() {
          return cn('Object3D: "DEFAULT_MATRIX_WORLD_AUTO_UPDATE" has been deprecated. Set "matrixWorldAutoUpdate" per object instead.'), Fa;
        }
        static set DEFAULT_MATRIX_WORLD_AUTO_UPDATE(t) {
          cn('Object3D: "DEFAULT_MATRIX_WORLD_AUTO_UPDATE" has been deprecated. Set "matrixWorldAutoUpdate" per object instead.'), Fa = t;
        }
      };
      Ce.DEFAULT_UP = new k(0, 1, 0);
      jn = class extends Ce {
        constructor() {
          super(), this.isGroup = true, this.type = "Group";
        }
      };
      vh = { type: "move" };
      Ai = class {
        constructor() {
          this._targetRay = null, this._grip = null, this._hand = null;
        }
        getHandSpace() {
          return this._hand === null && (this._hand = new jn(), this._hand.matrixAutoUpdate = false, this._hand.visible = false, this._hand.joints = {}, this._hand.inputState = { pinching: false }), this._hand;
        }
        getTargetRaySpace() {
          return this._targetRay === null && (this._targetRay = new jn(), this._targetRay.matrixAutoUpdate = false, this._targetRay.visible = false, this._targetRay.hasLinearVelocity = false, this._targetRay.linearVelocity = new k(), this._targetRay.hasAngularVelocity = false, this._targetRay.angularVelocity = new k()), this._targetRay;
        }
        getGripSpace() {
          return this._grip === null && (this._grip = new jn(), this._grip.matrixAutoUpdate = false, this._grip.visible = false, this._grip.hasLinearVelocity = false, this._grip.linearVelocity = new k(), this._grip.hasAngularVelocity = false, this._grip.angularVelocity = new k(), this._grip.eventsEnabled = false), this._grip;
        }
        dispatchEvent(t) {
          return this._targetRay !== null && this._targetRay.dispatchEvent(t), this._grip !== null && this._grip.dispatchEvent(t), this._hand !== null && this._hand.dispatchEvent(t), this;
        }
        connect(t) {
          if (t && t.hand) {
            let e = this._hand;
            if (e) for (let n of t.hand.values()) this._getHandJoint(e, n);
          }
          return this.dispatchEvent({ type: "connected", data: t }), this;
        }
        disconnect(t) {
          return this.dispatchEvent({ type: "disconnected", data: t }), this._targetRay !== null && (this._targetRay.visible = false), this._grip !== null && (this._grip.visible = false), this._hand !== null && (this._hand.visible = false), this;
        }
        update(t, e, n) {
          let s = null, r = null, a = null, o = this._targetRay, l = this._grip, c = this._hand;
          if (t && e.session.visibilityState !== "visible-blurred") {
            if (c && t.hand) {
              a = true;
              for (let b of t.hand.values()) {
                let p = e.getJointPose(b, n), f = this._getHandJoint(c, b);
                p !== null && (f.matrix.fromArray(p.transform.matrix), f.matrix.decompose(f.position, f.quaternion, f.scale), f.matrixWorldNeedsUpdate = true, f.jointRadius = p.radius), f.visible = p !== null;
              }
              let h = c.joints["index-finger-tip"], m = c.joints["thumb-tip"], d = h.position.distanceTo(m.position), g = 0.02, _ = 5e-3;
              c.inputState.pinching && d > g + _ ? (c.inputState.pinching = false, this.dispatchEvent({ type: "pinchend", handedness: t.handedness, target: this })) : !c.inputState.pinching && d <= g - _ && (c.inputState.pinching = true, this.dispatchEvent({ type: "pinchstart", handedness: t.handedness, target: this }));
            } else l !== null && t.gripSpace && (r = e.getPose(t.gripSpace, n), r !== null && (l.matrix.fromArray(r.transform.matrix), l.matrix.decompose(l.position, l.quaternion, l.scale), l.matrixWorldNeedsUpdate = true, r.linearVelocity ? (l.hasLinearVelocity = true, l.linearVelocity.copy(r.linearVelocity)) : l.hasLinearVelocity = false, r.angularVelocity ? (l.hasAngularVelocity = true, l.angularVelocity.copy(r.angularVelocity)) : l.hasAngularVelocity = false, l.eventsEnabled && l.dispatchEvent({ type: "gripUpdated", data: t, target: this })));
            o !== null && (s = e.getPose(t.targetRaySpace, n), s === null && r !== null && (s = r), s !== null && (o.matrix.fromArray(s.transform.matrix), o.matrix.decompose(o.position, o.quaternion, o.scale), o.matrixWorldNeedsUpdate = true, s.linearVelocity ? (o.hasLinearVelocity = true, o.linearVelocity.copy(s.linearVelocity)) : o.hasLinearVelocity = false, s.angularVelocity ? (o.hasAngularVelocity = true, o.angularVelocity.copy(s.angularVelocity)) : o.hasAngularVelocity = false, this.dispatchEvent(vh)));
          }
          return o !== null && (o.visible = s !== null), l !== null && (l.visible = r !== null), c !== null && (c.visible = a !== null), this;
        }
        _getHandJoint(t, e) {
          if (t.joints[e.jointName] === void 0) {
            let n = new jn();
            n.matrixAutoUpdate = false, n.visible = false, t.joints[e.jointName] = n, t.add(n);
          }
          return t.joints[e.jointName];
        }
      };
      _c = { aliceblue: 15792383, antiquewhite: 16444375, aqua: 65535, aquamarine: 8388564, azure: 15794175, beige: 16119260, bisque: 16770244, black: 0, blanchedalmond: 16772045, blue: 255, blueviolet: 9055202, brown: 10824234, burlywood: 14596231, cadetblue: 6266528, chartreuse: 8388352, chocolate: 13789470, coral: 16744272, cornflowerblue: 6591981, cornsilk: 16775388, crimson: 14423100, cyan: 65535, darkblue: 139, darkcyan: 35723, darkgoldenrod: 12092939, darkgray: 11119017, darkgreen: 25600, darkgrey: 11119017, darkkhaki: 12433259, darkmagenta: 9109643, darkolivegreen: 5597999, darkorange: 16747520, darkorchid: 10040012, darkred: 9109504, darksalmon: 15308410, darkseagreen: 9419919, darkslateblue: 4734347, darkslategray: 3100495, darkslategrey: 3100495, darkturquoise: 52945, darkviolet: 9699539, deeppink: 16716947, deepskyblue: 49151, dimgray: 6908265, dimgrey: 6908265, dodgerblue: 2003199, firebrick: 11674146, floralwhite: 16775920, forestgreen: 2263842, fuchsia: 16711935, gainsboro: 14474460, ghostwhite: 16316671, gold: 16766720, goldenrod: 14329120, gray: 8421504, green: 32768, greenyellow: 11403055, grey: 8421504, honeydew: 15794160, hotpink: 16738740, indianred: 13458524, indigo: 4915330, ivory: 16777200, khaki: 15787660, lavender: 15132410, lavenderblush: 16773365, lawngreen: 8190976, lemonchiffon: 16775885, lightblue: 11393254, lightcoral: 15761536, lightcyan: 14745599, lightgoldenrodyellow: 16448210, lightgray: 13882323, lightgreen: 9498256, lightgrey: 13882323, lightpink: 16758465, lightsalmon: 16752762, lightseagreen: 2142890, lightskyblue: 8900346, lightslategray: 7833753, lightslategrey: 7833753, lightsteelblue: 11584734, lightyellow: 16777184, lime: 65280, limegreen: 3329330, linen: 16445670, magenta: 16711935, maroon: 8388608, mediumaquamarine: 6737322, mediumblue: 205, mediumorchid: 12211667, mediumpurple: 9662683, mediumseagreen: 3978097, mediumslateblue: 8087790, mediumspringgreen: 64154, mediumturquoise: 4772300, mediumvioletred: 13047173, midnightblue: 1644912, mintcream: 16121850, mistyrose: 16770273, moccasin: 16770229, navajowhite: 16768685, navy: 128, oldlace: 16643558, olive: 8421376, olivedrab: 7048739, orange: 16753920, orangered: 16729344, orchid: 14315734, palegoldenrod: 15657130, palegreen: 10025880, paleturquoise: 11529966, palevioletred: 14381203, papayawhip: 16773077, peachpuff: 16767673, peru: 13468991, pink: 16761035, plum: 14524637, powderblue: 11591910, purple: 8388736, rebeccapurple: 6697881, red: 16711680, rosybrown: 12357519, royalblue: 4286945, saddlebrown: 9127187, salmon: 16416882, sandybrown: 16032864, seagreen: 3050327, seashell: 16774638, sienna: 10506797, silver: 12632256, skyblue: 8900331, slateblue: 6970061, slategray: 7372944, slategrey: 7372944, snow: 16775930, springgreen: 65407, steelblue: 4620980, tan: 13808780, teal: 32896, thistle: 14204888, tomato: 16737095, turquoise: 4251856, violet: 15631086, wheat: 16113331, white: 16777215, whitesmoke: 16119285, yellow: 16776960, yellowgreen: 10145074 };
      $e = { h: 0, s: 0, l: 0 };
      Zn = { h: 0, s: 0, l: 0 };
      kt = class {
        constructor(t, e, n) {
          return this.isColor = true, this.r = 1, this.g = 1, this.b = 1, this.set(t, e, n);
        }
        set(t, e, n) {
          if (e === void 0 && n === void 0) {
            let s = t;
            s && s.isColor ? this.copy(s) : typeof s == "number" ? this.setHex(s) : typeof s == "string" && this.setStyle(s);
          } else this.setRGB(t, e, n);
          return this;
        }
        setScalar(t) {
          return this.r = t, this.g = t, this.b = t, this;
        }
        setHex(t, e = Ne) {
          return t = Math.floor(t), this.r = (t >> 16 & 255) / 255, this.g = (t >> 8 & 255) / 255, this.b = (t & 255) / 255, Wt.colorSpaceToWorking(this, e), this;
        }
        setRGB(t, e, n, s = Wt.workingColorSpace) {
          return this.r = t, this.g = e, this.b = n, Wt.colorSpaceToWorking(this, s), this;
        }
        setHSL(t, e, n, s = Wt.workingColorSpace) {
          if (t = oh(t, 1), e = Xt(e, 0, 1), n = Xt(n, 0, 1), e === 0) this.r = this.g = this.b = n;
          else {
            let r = n <= 0.5 ? n * (1 + e) : n + e - n * e, a = 2 * n - r;
            this.r = Oa(a, r, t + 1 / 3), this.g = Oa(a, r, t), this.b = Oa(a, r, t - 1 / 3);
          }
          return Wt.colorSpaceToWorking(this, s), this;
        }
        setStyle(t, e = Ne) {
          function n(r) {
            r !== void 0 && parseFloat(r) < 1 && Pt("Color: Alpha component of " + t + " will be ignored.");
          }
          let s;
          if (s = /^(\w+)\(([^\)]*)\)/.exec(t)) {
            let r, a = s[1], o = s[2];
            switch (a) {
              case "rgb":
              case "rgba":
                if (r = /^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o)) return n(r[4]), this.setRGB(Math.min(255, parseInt(r[1], 10)) / 255, Math.min(255, parseInt(r[2], 10)) / 255, Math.min(255, parseInt(r[3], 10)) / 255, e);
                if (r = /^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o)) return n(r[4]), this.setRGB(Math.min(100, parseFloat(r[1])) / 100, Math.min(100, parseFloat(r[2])) / 100, Math.min(100, parseFloat(r[3])) / 100, e);
                break;
              case "hsl":
              case "hsla":
                if (r = /^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o)) return n(r[4]), this.setHSL(parseFloat(r[1]) / 360, parseFloat(r[2]) / 100, parseFloat(r[3]) / 100, e);
                break;
              default:
                Pt("Color: Unknown color model " + t);
            }
          } else if (s = /^\#([A-Fa-f\d]+)$/.exec(t)) {
            let r = s[1], a = r.length;
            if (a === 3) return this.setRGB(parseInt(r.charAt(0), 16) / 15, parseInt(r.charAt(1), 16) / 15, parseInt(r.charAt(2), 16) / 15, e);
            if (a === 6) return this.setHex(parseInt(r, 16), e);
            Pt("Color: Invalid hex color " + t);
          } else if (t && t.length > 0) return this.setColorName(t, e);
          return this;
        }
        setColorName(t, e = Ne) {
          let n = _c[t.toLowerCase()];
          return n !== void 0 ? this.setHex(n, e) : Pt("Color: Unknown color " + t), this;
        }
        clone() {
          return new this.constructor(this.r, this.g, this.b);
        }
        copy(t) {
          return this.r = t.r, this.g = t.g, this.b = t.b, this;
        }
        copySRGBToLinear(t) {
          return this.r = An(t.r), this.g = An(t.g), this.b = An(t.b), this;
        }
        copyLinearToSRGB(t) {
          return this.r = yi(t.r), this.g = yi(t.g), this.b = yi(t.b), this;
        }
        convertSRGBToLinear() {
          return this.copySRGBToLinear(this), this;
        }
        convertLinearToSRGB() {
          return this.copyLinearToSRGB(this), this;
        }
        getHex(t = Ne) {
          return Wt.workingToColorSpace(Se.copy(this), t), Math.round(Xt(Se.r * 255, 0, 255)) * 65536 + Math.round(Xt(Se.g * 255, 0, 255)) * 256 + Math.round(Xt(Se.b * 255, 0, 255));
        }
        getHexString(t = Ne) {
          return ("000000" + this.getHex(t).toString(16)).slice(-6);
        }
        getHSL(t, e = Wt.workingColorSpace) {
          Wt.workingToColorSpace(Se.copy(this), e);
          let n = Se.r, s = Se.g, r = Se.b, a = Math.max(n, s, r), o = Math.min(n, s, r), l, c, h = (o + a) / 2;
          if (o === a) l = 0, c = 0;
          else {
            let m = a - o;
            switch (c = h <= 0.5 ? m / (a + o) : m / (2 - a - o), a) {
              case n:
                l = (s - r) / m + (s < r ? 6 : 0);
                break;
              case s:
                l = (r - n) / m + 2;
                break;
              case r:
                l = (n - s) / m + 4;
                break;
            }
            l /= 6;
          }
          return t.h = l, t.s = c, t.l = h, t;
        }
        getRGB(t, e = Wt.workingColorSpace) {
          return Wt.workingToColorSpace(Se.copy(this), e), t.r = Se.r, t.g = Se.g, t.b = Se.b, t;
        }
        getStyle(t = Ne) {
          Wt.workingToColorSpace(Se.copy(this), t);
          let e = Se.r, n = Se.g, s = Se.b;
          return t !== Ne ? `color(${t} ${e.toFixed(3)} ${n.toFixed(3)} ${s.toFixed(3)})` : `rgb(${Math.round(e * 255)},${Math.round(n * 255)},${Math.round(s * 255)})`;
        }
        offsetHSL(t, e, n) {
          return this.getHSL($e), this.setHSL($e.h + t, $e.s + e, $e.l + n);
        }
        add(t) {
          return this.r += t.r, this.g += t.g, this.b += t.b, this;
        }
        addColors(t, e) {
          return this.r = t.r + e.r, this.g = t.g + e.g, this.b = t.b + e.b, this;
        }
        addScalar(t) {
          return this.r += t, this.g += t, this.b += t, this;
        }
        sub(t) {
          return this.r = Math.max(0, this.r - t.r), this.g = Math.max(0, this.g - t.g), this.b = Math.max(0, this.b - t.b), this;
        }
        multiply(t) {
          return this.r *= t.r, this.g *= t.g, this.b *= t.b, this;
        }
        multiplyScalar(t) {
          return this.r *= t, this.g *= t, this.b *= t, this;
        }
        lerp(t, e) {
          return this.r += (t.r - this.r) * e, this.g += (t.g - this.g) * e, this.b += (t.b - this.b) * e, this;
        }
        lerpColors(t, e, n) {
          return this.r = t.r + (e.r - t.r) * n, this.g = t.g + (e.g - t.g) * n, this.b = t.b + (e.b - t.b) * n, this;
        }
        lerpHSL(t, e) {
          this.getHSL($e), t.getHSL(Zn), $e.s === 0 && ($e.h = Zn.h), Zn.s === 0 && (Zn.h = $e.h);
          let n = Ca($e.h, Zn.h, e), s = Ca($e.s, Zn.s, e), r = Ca($e.l, Zn.l, e);
          return this.setHSL(n, s, r), this;
        }
        setFromVector3(t) {
          return this.r = t.x, this.g = t.y, this.b = t.z, this;
        }
        applyMatrix3(t) {
          let e = this.r, n = this.g, s = this.b, r = t.elements;
          return this.r = r[0] * e + r[3] * n + r[6] * s, this.g = r[1] * e + r[4] * n + r[7] * s, this.b = r[2] * e + r[5] * n + r[8] * s, this;
        }
        equals(t) {
          return t.r === this.r && t.g === this.g && t.b === this.b;
        }
        fromArray(t, e = 0) {
          return this.r = t[e], this.g = t[e + 1], this.b = t[e + 2], this;
        }
        toArray(t = [], e = 0) {
          return t[e] = this.r, t[e + 1] = this.g, t[e + 2] = this.b, t;
        }
        fromBufferAttribute(t, e) {
          return this.r = t.getX(e), this.g = t.getY(e), this.b = t.getZ(e), this;
        }
        toJSON() {
          return this.getHex();
        }
        *[Symbol.iterator]() {
          yield this.r, yield this.g, yield this.b;
        }
      };
      Se = new kt();
      kt.NAMES = _c;
      lr = class extends Ce {
        constructor() {
          super(), this.isScene = true, this.type = "Scene", this.background = null, this.environment = null, this.fog = null, this.backgroundBlurriness = 0, this.backgroundIntensity = 1, this.backgroundRotation = new En(), this.environmentIntensity = 1, this.environmentRotation = new En(), this.overrideMaterial = null, typeof __THREE_DEVTOOLS__ < "u" && __THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe", { detail: this }));
        }
        copy(t, e) {
          return super.copy(t, e), this.background = t.background !== null ? t.background.clone() : null, this.environment = t.environment !== null ? t.environment.clone() : null, this.fog = t.fog !== null ? t.fog.clone() : null, this.backgroundBlurriness = t.backgroundBlurriness, this.backgroundIntensity = t.backgroundIntensity, this.backgroundRotation.copy(t.backgroundRotation), this.environmentIntensity = t.environmentIntensity, this.environmentRotation.copy(t.environmentRotation), this.overrideMaterial = t.overrideMaterial !== null ? t.overrideMaterial.clone() : null, this.matrixAutoUpdate = t.matrixAutoUpdate, this;
        }
        toJSON(t) {
          let e = super.toJSON(t);
          return this.fog !== null && (e.object.fog = this.fog.toJSON()), e.object.backgroundBlurriness = this.backgroundBlurriness, e.object.backgroundIntensity = this.backgroundIntensity, e.object.backgroundRotation = this.backgroundRotation.toArray(), e.object.environmentIntensity = this.environmentIntensity, e.object.environmentRotation = this.environmentRotation.toArray(), e;
        }
      };
      Ke = new k();
      Mn = new k();
      Ba = new k();
      Sn = new k();
      hi = new k();
      ui = new k();
      _l = new k();
      za = new k();
      ka = new k();
      Va = new k();
      Ga = new jt();
      Ha = new jt();
      Wa = new jt();
      Yi = class i4 {
        constructor(t = new k(), e = new k(), n = new k()) {
          this.a = t, this.b = e, this.c = n;
        }
        static getNormal(t, e, n, s) {
          s.subVectors(n, e), Ke.subVectors(t, e), s.cross(Ke);
          let r = s.lengthSq();
          return r > 0 ? s.multiplyScalar(1 / Math.sqrt(r)) : s.set(0, 0, 0);
        }
        static getBarycoord(t, e, n, s, r) {
          Ke.subVectors(s, e), Mn.subVectors(n, e), Ba.subVectors(t, e);
          let a = Ke.dot(Ke), o = Ke.dot(Mn), l = Ke.dot(Ba), c = Mn.dot(Mn), h = Mn.dot(Ba), m = a * c - o * o;
          if (m === 0) return r.set(0, 0, 0), null;
          let d = 1 / m, g = (c * l - o * h) * d, _ = (a * h - o * l) * d;
          return r.set(1 - g - _, _, g);
        }
        static containsPoint(t, e, n, s) {
          return this.getBarycoord(t, e, n, s, Sn) === null ? false : Sn.x >= 0 && Sn.y >= 0 && Sn.x + Sn.y <= 1;
        }
        static getInterpolation(t, e, n, s, r, a, o, l) {
          return this.getBarycoord(t, e, n, s, Sn) === null ? (l.x = 0, l.y = 0, "z" in l && (l.z = 0), "w" in l && (l.w = 0), null) : (l.setScalar(0), l.addScaledVector(r, Sn.x), l.addScaledVector(a, Sn.y), l.addScaledVector(o, Sn.z), l);
        }
        static getInterpolatedAttribute(t, e, n, s, r, a) {
          return Ga.setScalar(0), Ha.setScalar(0), Wa.setScalar(0), Ga.fromBufferAttribute(t, e), Ha.fromBufferAttribute(t, n), Wa.fromBufferAttribute(t, s), a.setScalar(0), a.addScaledVector(Ga, r.x), a.addScaledVector(Ha, r.y), a.addScaledVector(Wa, r.z), a;
        }
        static isFrontFacing(t, e, n, s) {
          return Ke.subVectors(n, e), Mn.subVectors(t, e), Ke.cross(Mn).dot(s) < 0;
        }
        set(t, e, n) {
          return this.a.copy(t), this.b.copy(e), this.c.copy(n), this;
        }
        setFromPointsAndIndices(t, e, n, s) {
          return this.a.copy(t[e]), this.b.copy(t[n]), this.c.copy(t[s]), this;
        }
        setFromAttributeAndIndices(t, e, n, s) {
          return this.a.fromBufferAttribute(t, e), this.b.fromBufferAttribute(t, n), this.c.fromBufferAttribute(t, s), this;
        }
        clone() {
          return new this.constructor().copy(this);
        }
        copy(t) {
          return this.a.copy(t.a), this.b.copy(t.b), this.c.copy(t.c), this;
        }
        getArea() {
          return Ke.subVectors(this.c, this.b), Mn.subVectors(this.a, this.b), Ke.cross(Mn).length() * 0.5;
        }
        getMidpoint(t) {
          return t.addVectors(this.a, this.b).add(this.c).multiplyScalar(1 / 3);
        }
        getNormal(t) {
          return i4.getNormal(this.a, this.b, this.c, t);
        }
        getPlane(t) {
          return t.setFromCoplanarPoints(this.a, this.b, this.c);
        }
        getBarycoord(t, e) {
          return i4.getBarycoord(t, this.a, this.b, this.c, e);
        }
        getInterpolation(t, e, n, s, r) {
          return i4.getInterpolation(t, this.a, this.b, this.c, e, n, s, r);
        }
        containsPoint(t) {
          return i4.containsPoint(t, this.a, this.b, this.c);
        }
        isFrontFacing(t) {
          return i4.isFrontFacing(this.a, this.b, this.c, t);
        }
        intersectsBox(t) {
          return t.intersectsTriangle(this);
        }
        closestPointToPoint(t, e) {
          let n = this.a, s = this.b, r = this.c, a, o;
          hi.subVectors(s, n), ui.subVectors(r, n), za.subVectors(t, n);
          let l = hi.dot(za), c = ui.dot(za);
          if (l <= 0 && c <= 0) return e.copy(n);
          ka.subVectors(t, s);
          let h = hi.dot(ka), m = ui.dot(ka);
          if (h >= 0 && m <= h) return e.copy(s);
          let d = l * m - h * c;
          if (d <= 0 && l >= 0 && h <= 0 && l - h > 0) return a = l / (l - h), e.copy(n).addScaledVector(hi, a);
          Va.subVectors(t, r);
          let g = hi.dot(Va), _ = ui.dot(Va);
          if (_ >= 0 && g <= _) return e.copy(r);
          let b = g * c - l * _;
          if (b <= 0 && c >= 0 && _ <= 0) return o = c / (c - _), e.copy(n).addScaledVector(ui, o);
          let p = h * _ - g * m;
          if (p <= 0 && m - h >= 0 && g - _ >= 0) return _l.subVectors(r, s), o = (m - h) / (m - h + (g - _)), e.copy(s).addScaledVector(_l, o);
          let f = 1 / (p + b + d);
          return a = b * f, o = d * f, e.copy(n).addScaledVector(hi, a).addScaledVector(ui, o);
        }
        equals(t) {
          return t.a.equals(this.a) && t.b.equals(this.b) && t.c.equals(this.c);
        }
      };
      fn = class {
        constructor(t = new k(1 / 0, 1 / 0, 1 / 0), e = new k(-1 / 0, -1 / 0, -1 / 0)) {
          this.isBox3 = true, this.min = t, this.max = e;
        }
        set(t, e) {
          return this.min.copy(t), this.max.copy(e), this;
        }
        setFromArray(t) {
          this.makeEmpty();
          for (let e = 0, n = t.length; e < n; e += 3) this.expandByPoint(Qe.fromArray(t, e));
          return this;
        }
        setFromBufferAttribute(t) {
          this.makeEmpty();
          for (let e = 0, n = t.count; e < n; e++) this.expandByPoint(Qe.fromBufferAttribute(t, e));
          return this;
        }
        setFromPoints(t) {
          this.makeEmpty();
          for (let e = 0, n = t.length; e < n; e++) this.expandByPoint(t[e]);
          return this;
        }
        setFromCenterAndSize(t, e) {
          let n = Qe.copy(e).multiplyScalar(0.5);
          return this.min.copy(t).sub(n), this.max.copy(t).add(n), this;
        }
        setFromObject(t, e = false) {
          return this.makeEmpty(), this.expandByObject(t, e);
        }
        clone() {
          return new this.constructor().copy(this);
        }
        copy(t) {
          return this.min.copy(t.min), this.max.copy(t.max), this;
        }
        makeEmpty() {
          return this.min.x = this.min.y = this.min.z = 1 / 0, this.max.x = this.max.y = this.max.z = -1 / 0, this;
        }
        isEmpty() {
          return this.max.x < this.min.x || this.max.y < this.min.y || this.max.z < this.min.z;
        }
        getCenter(t) {
          return this.isEmpty() ? t.set(0, 0, 0) : t.addVectors(this.min, this.max).multiplyScalar(0.5);
        }
        getSize(t) {
          return this.isEmpty() ? t.set(0, 0, 0) : t.subVectors(this.max, this.min);
        }
        expandByPoint(t) {
          return this.min.min(t), this.max.max(t), this;
        }
        expandByVector(t) {
          return this.min.sub(t), this.max.add(t), this;
        }
        expandByScalar(t) {
          return this.min.addScalar(-t), this.max.addScalar(t), this;
        }
        expandByObject(t, e = false) {
          t.updateWorldMatrix(false, false);
          let n = t.geometry;
          if (n !== void 0) {
            let r = n.getAttribute("position");
            if (e === true && r !== void 0 && t.isInstancedMesh !== true && t.isBatchedMesh !== true) for (let a = 0, o = r.count; a < o; a++) t.isMesh === true ? t.getVertexPosition(a, Qe) : Qe.fromBufferAttribute(r, a), Qe.applyMatrix4(t.matrixWorld), this.expandByPoint(Qe);
            else t.boundingBox !== void 0 ? (t.boundingBox === null && t.computeBoundingBox(), Ss.copy(t.boundingBox)) : (n.boundingBox === null && n.computeBoundingBox(), Ss.copy(n.boundingBox)), Ss.applyMatrix4(t.matrixWorld), this.union(Ss);
          }
          let s = t.children;
          for (let r = 0, a = s.length; r < a; r++) this.expandByObject(s[r], e);
          return this;
        }
        containsPoint(t) {
          return t.x >= this.min.x && t.x <= this.max.x && t.y >= this.min.y && t.y <= this.max.y && t.z >= this.min.z && t.z <= this.max.z;
        }
        containsBox(t) {
          return this.min.x <= t.min.x && t.max.x <= this.max.x && this.min.y <= t.min.y && t.max.y <= this.max.y && this.min.z <= t.min.z && t.max.z <= this.max.z;
        }
        getParameter(t, e) {
          return e.set((t.x - this.min.x) / (this.max.x - this.min.x), (t.y - this.min.y) / (this.max.y - this.min.y), (t.z - this.min.z) / (this.max.z - this.min.z));
        }
        intersectsBox(t) {
          return t.max.x >= this.min.x && t.min.x <= this.max.x && t.max.y >= this.min.y && t.min.y <= this.max.y && t.max.z >= this.min.z && t.min.z <= this.max.z;
        }
        intersectsSphere(t) {
          return t.isEmpty() ? false : (this.clampPoint(t.center, Qe), Qe.distanceToSquared(t.center) <= t.radius * t.radius);
        }
        intersectsPlane(t) {
          let e, n;
          return t.normal.x > 0 ? (e = t.normal.x * this.min.x, n = t.normal.x * this.max.x) : (e = t.normal.x * this.max.x, n = t.normal.x * this.min.x), t.normal.y > 0 ? (e += t.normal.y * this.min.y, n += t.normal.y * this.max.y) : (e += t.normal.y * this.max.y, n += t.normal.y * this.min.y), t.normal.z > 0 ? (e += t.normal.z * this.min.z, n += t.normal.z * this.max.z) : (e += t.normal.z * this.max.z, n += t.normal.z * this.min.z), e <= -t.constant && n >= -t.constant;
        }
        intersectsTriangle(t) {
          if (this.isEmpty() || (this.getCenter(Fi), bs.subVectors(this.max, Fi), di.subVectors(t.a, Fi), fi.subVectors(t.b, Fi), pi.subVectors(t.c, Fi), !Xa(yh, di, fi, pi, bs))) return false;
          Dn.subVectors(fi, di), Nn.subVectors(pi, fi), Jn.subVectors(di, pi);
          let e = [0, -Dn.z, Dn.y, 0, -Nn.z, Nn.y, 0, -Jn.z, Jn.y, Dn.z, 0, -Dn.x, Nn.z, 0, -Nn.x, Jn.z, 0, -Jn.x, -Dn.y, Dn.x, 0, -Nn.y, Nn.x, 0, -Jn.y, Jn.x, 0];
          return Xa(e, di, fi, pi, bs) ? (Ts.crossVectors(Dn, Nn), e = [Ts.x, Ts.y, Ts.z], Xa(e, di, fi, pi, bs)) : false;
        }
        clampPoint(t, e) {
          return e.copy(t).clamp(this.min, this.max);
        }
        distanceToPoint(t) {
          return this.clampPoint(t, Qe).distanceTo(t);
        }
        getBoundingSphere(t) {
          return this.isEmpty() ? t.makeEmpty() : (this.getCenter(t.center), t.radius = this.getSize(Qe).length() * 0.5), t;
        }
        intersect(t) {
          return this.min.max(t.min), this.max.min(t.max), this.isEmpty() && this.makeEmpty(), this;
        }
        union(t) {
          return this.min.min(t.min), this.max.max(t.max), this;
        }
        applyMatrix4(t) {
          return this.isEmpty() ? this : (bn[0].set(this.min.x, this.min.y, this.min.z).applyMatrix4(t), bn[1].set(this.min.x, this.min.y, this.max.z).applyMatrix4(t), bn[2].set(this.min.x, this.max.y, this.min.z).applyMatrix4(t), bn[3].set(this.min.x, this.max.y, this.max.z).applyMatrix4(t), bn[4].set(this.max.x, this.min.y, this.min.z).applyMatrix4(t), bn[5].set(this.max.x, this.min.y, this.max.z).applyMatrix4(t), bn[6].set(this.max.x, this.max.y, this.min.z).applyMatrix4(t), bn[7].set(this.max.x, this.max.y, this.max.z).applyMatrix4(t), this.setFromPoints(bn), this);
        }
        translate(t) {
          return this.min.add(t), this.max.add(t), this;
        }
        equals(t) {
          return t.min.equals(this.min) && t.max.equals(this.max);
        }
        toJSON() {
          return { min: this.min.toArray(), max: this.max.toArray() };
        }
        fromJSON(t) {
          return this.min.fromArray(t.min), this.max.fromArray(t.max), this;
        }
      };
      bn = [new k(), new k(), new k(), new k(), new k(), new k(), new k(), new k()];
      Qe = new k();
      Ss = new fn();
      di = new k();
      fi = new k();
      pi = new k();
      Dn = new k();
      Nn = new k();
      Jn = new k();
      Fi = new k();
      bs = new k();
      Ts = new k();
      $n = new k();
      yh = [1, 0, 0, 0, 1, 0, 0, 0, 1];
      ue = new k();
      As = new Bt();
      Mh = 0;
      tn = class extends un {
        constructor(t, e, n = false) {
          if (super(), Array.isArray(t)) throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");
          this.isBufferAttribute = true, Object.defineProperty(this, "id", { value: Mh++ }), this.name = "", this.array = t, this.itemSize = e, this.count = t !== void 0 ? t.length / e : 0, this.normalized = n, this.usage = dc, this.updateRanges = [], this.gpuType = Be, this.version = 0, this._normalizationScale = t !== void 0 ? Lo(t) : void 0;
        }
        onUploadCallback() {
        }
        set needsUpdate(t) {
          t === true && this.version++;
        }
        setUsage(t) {
          return this.usage = t, this;
        }
        addUpdateRange(t, e) {
          this.updateRanges.push({ start: t, count: e });
        }
        clearUpdateRanges() {
          this.updateRanges.length = 0;
        }
        copy(t) {
          return this.name = t.name, this.array = new t.array.constructor(t.array), this.itemSize = t.itemSize, this.count = t.count, this.normalized = t.normalized, this.usage = t.usage, this.gpuType = t.gpuType, this._normalizationScale = t._normalizationScale, this;
        }
        copyAt(t, e, n) {
          t *= this.itemSize, n *= e.itemSize;
          for (let s = 0, r = this.itemSize; s < r; s++) this.array[t + s] = e.array[n + s];
          return this;
        }
        copyArray(t) {
          return this.array.set(t), this;
        }
        applyMatrix3(t) {
          if (this.itemSize === 2) for (let e = 0, n = this.count; e < n; e++) As.fromBufferAttribute(this, e), As.applyMatrix3(t), this.setXY(e, As.x, As.y);
          else if (this.itemSize === 3) for (let e = 0, n = this.count; e < n; e++) ue.fromBufferAttribute(this, e), ue.applyMatrix3(t), this.setXYZ(e, ue.x, ue.y, ue.z);
          return this;
        }
        applyMatrix4(t) {
          for (let e = 0, n = this.count; e < n; e++) ue.fromBufferAttribute(this, e), ue.applyMatrix4(t), this.setXYZ(e, ue.x, ue.y, ue.z);
          return this;
        }
        applyNormalMatrix(t) {
          for (let e = 0, n = this.count; e < n; e++) ue.fromBufferAttribute(this, e), ue.applyNormalMatrix(t), this.setXYZ(e, ue.x, ue.y, ue.z);
          return this;
        }
        transformDirection(t) {
          for (let e = 0, n = this.count; e < n; e++) ue.fromBufferAttribute(this, e), ue.transformDirection(t), this.setXYZ(e, ue.x, ue.y, ue.z);
          return this;
        }
        set(t, e = 0) {
          return this.array.set(t, e), this;
        }
        getComponent(t, e) {
          let n = this.array[t * this.itemSize + e];
          return this.normalized && (n = this._denormalize(n)), n;
        }
        setComponent(t, e, n) {
          return this.normalized && (n = this._normalize(n)), this.array[t * this.itemSize + e] = n, this;
        }
        getX(t) {
          let e = this.array[t * this.itemSize];
          return this.normalized && (e = this._denormalize(e)), e;
        }
        setX(t, e) {
          return this.normalized && (e = this._normalize(e)), this.array[t * this.itemSize] = e, this;
        }
        getY(t) {
          let e = this.array[t * this.itemSize + 1];
          return this.normalized && (e = this._denormalize(e)), e;
        }
        setY(t, e) {
          return this.normalized && (e = this._normalize(e)), this.array[t * this.itemSize + 1] = e, this;
        }
        getZ(t) {
          let e = this.array[t * this.itemSize + 2];
          return this.normalized && (e = this._denormalize(e)), e;
        }
        setZ(t, e) {
          return this.normalized && (e = this._normalize(e)), this.array[t * this.itemSize + 2] = e, this;
        }
        getW(t) {
          let e = this.array[t * this.itemSize + 3];
          return this.normalized && (e = this._denormalize(e)), e;
        }
        setW(t, e) {
          return this.normalized && (e = this._normalize(e)), this.array[t * this.itemSize + 3] = e, this;
        }
        setXY(t, e, n) {
          return t *= this.itemSize, this.normalized && (e = this._normalize(e), n = this._normalize(n)), this.array[t + 0] = e, this.array[t + 1] = n, this;
        }
        setXYZ(t, e, n, s) {
          return t *= this.itemSize, this.normalized && (e = this._normalize(e), n = this._normalize(n), s = this._normalize(s)), this.array[t + 0] = e, this.array[t + 1] = n, this.array[t + 2] = s, this;
        }
        setXYZW(t, e, n, s, r) {
          return t *= this.itemSize, this.normalized && (e = this._normalize(e), n = this._normalize(n), s = this._normalize(s), r = this._normalize(r)), this.array[t + 0] = e, this.array[t + 1] = n, this.array[t + 2] = s, this.array[t + 3] = r, this;
        }
        onUpload(t) {
          return this.onUploadCallback = t, this;
        }
        clone() {
          return new this.constructor(this.array, this.itemSize).copy(this);
        }
        toJSON() {
          let t = { itemSize: this.itemSize, type: this.array.constructor.name, array: Array.from(this.array), normalized: this.normalized };
          return t.name = this.name, t.usage = this.usage, t.gpuType = this.gpuType, t;
        }
        dispose() {
          this.dispatchEvent({ type: "dispose" });
        }
        _denormalize(t) {
          let e = this._normalizationScale;
          return e !== void 0 ? Math.max(t / e, -1) : lh(t, this.array);
        }
        _normalize(t) {
          let e = this._normalizationScale;
          return e !== void 0 ? Math.round(t * e) : ch(t, this.array);
        }
      };
      Zi = class extends tn {
        constructor(t, e, n) {
          super(new Uint16Array(t), e, n);
        }
      };
      Ji = class extends tn {
        constructor(t, e, n) {
          super(new Uint32Array(t), e, n);
        }
      };
      Ae = class extends tn {
        constructor(t, e, n) {
          super(new Float32Array(t), e, n);
        }
      };
      Sh = new fn();
      Oi = new k();
      qa = new k();
      Fn = class {
        constructor(t = new k(), e = -1) {
          this.isSphere = true, this.center = t, this.radius = e;
        }
        set(t, e) {
          return this.center.copy(t), this.radius = e, this;
        }
        setFromPoints(t, e) {
          let n = this.center;
          e !== void 0 ? n.copy(e) : Sh.setFromPoints(t).getCenter(n);
          let s = 0;
          for (let r = 0, a = t.length; r < a; r++) s = Math.max(s, n.distanceToSquared(t[r]));
          return this.radius = Math.sqrt(s), this;
        }
        copy(t) {
          return this.center.copy(t.center), this.radius = t.radius, this;
        }
        isEmpty() {
          return this.radius < 0;
        }
        makeEmpty() {
          return this.center.set(0, 0, 0), this.radius = -1, this;
        }
        containsPoint(t) {
          return this.radius >= 0 && t.distanceToSquared(this.center) <= this.radius * this.radius;
        }
        distanceToPoint(t) {
          return t.distanceTo(this.center) - this.radius;
        }
        intersectsSphere(t) {
          if (this.isEmpty() || t.isEmpty()) return false;
          let e = this.radius + t.radius;
          return t.center.distanceToSquared(this.center) <= e * e;
        }
        intersectsBox(t) {
          return t.intersectsSphere(this);
        }
        intersectsPlane(t) {
          return Math.abs(t.distanceToPoint(this.center)) <= this.radius;
        }
        clampPoint(t, e) {
          let n = this.center.distanceToSquared(t);
          return e.copy(t), n > this.radius * this.radius && (e.sub(this.center).normalize(), e.multiplyScalar(this.radius).add(this.center)), e;
        }
        getBoundingBox(t) {
          return this.isEmpty() ? (t.makeEmpty(), t) : (t.set(this.center, this.center), t.expandByScalar(this.radius), t);
        }
        applyMatrix4(t) {
          return this.center.applyMatrix4(t), this.radius = this.radius * t.getMaxScaleOnAxis(), this;
        }
        translate(t) {
          return this.center.add(t), this;
        }
        expandByPoint(t) {
          if (this.isEmpty()) return this.center.copy(t), this.radius = 0, this;
          Oi.subVectors(t, this.center);
          let e = Oi.lengthSq();
          if (e > this.radius * this.radius) {
            let n = Math.sqrt(e), s = (n - this.radius) * 0.5;
            this.center.addScaledVector(Oi, s / n), this.radius += s;
          }
          return this;
        }
        union(t) {
          return t.isEmpty() ? this : this.isEmpty() ? (this.copy(t), this) : (this.center.equals(t.center) === true ? this.radius = Math.max(this.radius, t.radius) : (qa.subVectors(t.center, this.center).setLength(t.radius), this.expandByPoint(Oi.copy(t.center).add(qa)), this.expandByPoint(Oi.copy(t.center).sub(qa))), this);
        }
        equals(t) {
          return t.center.equals(this.center) && t.radius === this.radius;
        }
        clone() {
          return new this.constructor().copy(this);
        }
        toJSON() {
          return { radius: this.radius, center: this.center.toArray() };
        }
        fromJSON(t) {
          return this.radius = t.radius, this.center.fromArray(t.center), this;
        }
      };
      bh = 0;
      He = new $t();
      Ya = new Ce();
      mi = new k();
      De = new fn();
      Bi = new fn();
      an = new k();
      Es = new k();
      ws = new k();
      wn = class i5 extends un {
        constructor() {
          super(), this.isBufferGeometry = true, Object.defineProperty(this, "id", { value: bh++ }), this.uuid = ps(), this.name = "", this.type = "BufferGeometry", this.index = null, this.indirect = null, this.indirectOffset = 0, this.attributes = {}, this.morphAttributes = {}, this.morphTargetsRelative = false, this.groups = [], this.boundingBox = null, this.boundingSphere = null, this.drawRange = { start: 0, count: 1 / 0 }, this.userData = {}, this._transformed = false;
        }
        getIndex() {
          return this.index;
        }
        setIndex(t) {
          return Array.isArray(t) ? this.index = new (sh(t) ? Ji : Zi)(t, 1) : this.index = t, this;
        }
        setIndirect(t, e = 0) {
          return this.indirect = t, this.indirectOffset = e, this;
        }
        getIndirect() {
          return this.indirect;
        }
        getAttribute(t) {
          return this.attributes[t];
        }
        setAttribute(t, e) {
          return this.attributes[t] = e, this;
        }
        deleteAttribute(t) {
          return delete this.attributes[t], this;
        }
        hasAttribute(t) {
          return this.attributes[t] !== void 0;
        }
        addGroup(t, e, n = 0) {
          this.groups.push({ start: t, count: e, materialIndex: n });
        }
        clearGroups() {
          this.groups = [];
        }
        setDrawRange(t, e) {
          this.drawRange.start = t, this.drawRange.count = e;
        }
        applyMatrix4(t) {
          let e = this.attributes.position;
          e !== void 0 && (e.applyMatrix4(t), e.needsUpdate = true);
          let n = this.attributes.normal;
          if (n !== void 0) {
            let r = new Lt().getNormalMatrix(t);
            n.applyNormalMatrix(r), n.needsUpdate = true;
          }
          let s = this.attributes.tangent;
          return s !== void 0 && (s.transformDirection(t), s.needsUpdate = true), this.boundingBox !== null && this.computeBoundingBox(), this.boundingSphere !== null && this.computeBoundingSphere(), this._transformed = true, this;
        }
        applyQuaternion(t) {
          return He.makeRotationFromQuaternion(t), this.applyMatrix4(He), this;
        }
        rotateX(t) {
          return He.makeRotationX(t), this.applyMatrix4(He), this;
        }
        rotateY(t) {
          return He.makeRotationY(t), this.applyMatrix4(He), this;
        }
        rotateZ(t) {
          return He.makeRotationZ(t), this.applyMatrix4(He), this;
        }
        translate(t, e, n) {
          return He.makeTranslation(t, e, n), this.applyMatrix4(He), this;
        }
        scale(t, e, n) {
          return He.makeScale(t, e, n), this.applyMatrix4(He), this;
        }
        lookAt(t) {
          return Ya.lookAt(t), Ya.updateMatrix(), this.applyMatrix4(Ya.matrix), this;
        }
        center() {
          return this.computeBoundingBox(), this.boundingBox.getCenter(mi).negate(), this.translate(mi.x, mi.y, mi.z), this;
        }
        setFromPoints(t) {
          let e = this.getAttribute("position");
          if (e === void 0) {
            let n = [];
            for (let s = 0, r = t.length; s < r; s++) {
              let a = t[s];
              n.push(a.x, a.y, a.z || 0);
            }
            this.setAttribute("position", new Ae(n, 3));
          } else {
            let n = Math.min(t.length, e.count);
            for (let s = 0; s < n; s++) {
              let r = t[s];
              e.setXYZ(s, r.x, r.y, r.z || 0);
            }
            t.length > e.count && Pt("BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."), e.needsUpdate = true;
          }
          return this;
        }
        computeBoundingBox() {
          this.boundingBox === null && (this.boundingBox = new fn());
          let t = this.attributes.position, e = this.morphAttributes.position;
          if (t && t.isGLBufferAttribute) {
            Ct("BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.", this), this.boundingBox.set(new k(-1 / 0, -1 / 0, -1 / 0), new k(1 / 0, 1 / 0, 1 / 0));
            return;
          }
          if (t !== void 0) {
            if (this.boundingBox.setFromBufferAttribute(t), e) for (let n = 0, s = e.length; n < s; n++) {
              let r = e[n];
              De.setFromBufferAttribute(r), this.morphTargetsRelative ? (Es.addVectors(this.boundingBox.min, De.min), ws.addVectors(this.boundingBox.max, De.max), this.boundingBox.expandByPoint(Es), this.boundingBox.expandByPoint(ws)) : (this.boundingBox.expandByPoint(De.min), this.boundingBox.expandByPoint(De.max));
            }
          } else this.boundingBox.makeEmpty();
          (isNaN(this.boundingBox.min.x) || isNaN(this.boundingBox.min.y) || isNaN(this.boundingBox.min.z)) && Ct('BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.', this);
        }
        computeBoundingSphere() {
          this.boundingSphere === null && (this.boundingSphere = new Fn());
          let t = this.attributes.position, e = this.morphAttributes.position;
          if (t && t.isGLBufferAttribute) {
            Ct("BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.", this), this.boundingSphere.set(new k(), 1 / 0);
            return;
          }
          if (t) {
            let n = this.boundingSphere.center;
            if (De.setFromBufferAttribute(t), e) for (let r = 0, a = e.length; r < a; r++) {
              let o = e[r];
              Bi.setFromBufferAttribute(o), this.morphTargetsRelative ? (Es.addVectors(De.min, Bi.min), ws.addVectors(De.max, Bi.max), De.expandByPoint(Es), De.expandByPoint(ws)) : (De.expandByPoint(Bi.min), De.expandByPoint(Bi.max));
            }
            De.getCenter(n);
            let s = 0;
            for (let r = 0, a = t.count; r < a; r++) an.fromBufferAttribute(t, r), s = Math.max(s, n.distanceToSquared(an));
            if (e) for (let r = 0, a = e.length; r < a; r++) {
              let o = e[r], l = this.morphTargetsRelative;
              for (let c = 0, h = o.count; c < h; c++) an.fromBufferAttribute(o, c), l && (mi.fromBufferAttribute(t, c), an.add(mi)), s = Math.max(s, n.distanceToSquared(an));
            }
            this.boundingSphere.radius = Math.sqrt(s), isNaN(this.boundingSphere.radius) && Ct('BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.', this);
          }
        }
        computeTangents() {
          let t = this.index, e = this.attributes;
          if (t === null || e.position === void 0 || e.normal === void 0 || e.uv === void 0) {
            Ct("BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");
            return;
          }
          let n = e.position, s = e.normal, r = e.uv, a = this.getAttribute("tangent");
          (a === void 0 || a.count !== n.count) && (a = new tn(new Float32Array(4 * n.count), 4), this.setAttribute("tangent", a));
          let o = [], l = [], c = new Uint8Array(n.count);
          for (let D = 0; D < n.count; D++) o[D] = new k(), l[D] = new k();
          let h = new k(), m = new k(), d = new k(), g = new Bt(), _ = new Bt(), b = new Bt(), p = new k(), f = new k();
          function T(D, R, N) {
            c[D] = c[R] = c[N] = 1, h.fromBufferAttribute(n, D), m.fromBufferAttribute(n, R), d.fromBufferAttribute(n, N), g.fromBufferAttribute(r, D), _.fromBufferAttribute(r, R), b.fromBufferAttribute(r, N), m.sub(h), d.sub(h), _.sub(g), b.sub(g);
            let O = 1 / (_.x * b.y - b.x * _.y);
            isFinite(O) && (p.copy(m).multiplyScalar(b.y).addScaledVector(d, -_.y).multiplyScalar(O), f.copy(d).multiplyScalar(_.x).addScaledVector(m, -b.x).multiplyScalar(O), o[D].add(p), o[R].add(p), o[N].add(p), l[D].add(f), l[R].add(f), l[N].add(f));
          }
          let I = this.groups;
          I.length === 0 && (I = [{ start: 0, count: t.count }]);
          for (let D = 0, R = I.length; D < R; ++D) {
            let N = I[D], O = N.start, P = N.count;
            for (let B = O, H = Math.min(t.count, O + P); B < H; B += 3) T(t.getX(B + 0), t.getX(B + 1), t.getX(B + 2));
          }
          let A = new k(), w = new k(), S = new k(), u = new k();
          function y(D) {
            S.fromBufferAttribute(s, D), u.copy(S);
            let R = o[D];
            A.copy(R), A.sub(S.multiplyScalar(S.dot(R))).normalize(), A.lengthSq() === 0 && (Math.abs(u.x) < 0.9 ? A.set(1, 0, 0) : A.set(0, 1, 0), A.crossVectors(u, A).normalize()), w.crossVectors(u, R);
            let O = w.dot(l[D]) < 0 ? -1 : 1;
            a.setXYZW(D, A.x, A.y, A.z, O);
          }
          for (let D = 0, R = n.count; D < R; ++D) c[D] && y(D);
          this._transformed = true;
        }
        computeVertexNormals() {
          let t = this.index, e = this.getAttribute("position");
          if (e !== void 0) {
            let n = this.getAttribute("normal");
            if (n === void 0 || n.count !== e.count) n = new tn(new Float32Array(e.count * 3), 3), this.setAttribute("normal", n);
            else for (let d = 0, g = n.count; d < g; d++) n.setXYZ(d, 0, 0, 0);
            let s = new k(), r = new k(), a = new k(), o = new k(), l = new k(), c = new k(), h = new k(), m = new k();
            if (t) for (let d = 0, g = t.count; d < g; d += 3) {
              let _ = t.getX(d + 0), b = t.getX(d + 1), p = t.getX(d + 2);
              s.fromBufferAttribute(e, _), r.fromBufferAttribute(e, b), a.fromBufferAttribute(e, p), h.subVectors(a, r), m.subVectors(s, r), h.cross(m), o.fromBufferAttribute(n, _), l.fromBufferAttribute(n, b), c.fromBufferAttribute(n, p), o.add(h), l.add(h), c.add(h), n.setXYZ(_, o.x, o.y, o.z), n.setXYZ(b, l.x, l.y, l.z), n.setXYZ(p, c.x, c.y, c.z);
            }
            else for (let d = 0, g = e.count; d < g; d += 3) s.fromBufferAttribute(e, d + 0), r.fromBufferAttribute(e, d + 1), a.fromBufferAttribute(e, d + 2), h.subVectors(a, r), m.subVectors(s, r), h.cross(m), n.setXYZ(d + 0, h.x, h.y, h.z), n.setXYZ(d + 1, h.x, h.y, h.z), n.setXYZ(d + 2, h.x, h.y, h.z);
            this.normalizeNormals(), n.needsUpdate = true;
          }
        }
        normalizeNormals() {
          let t = this.attributes.normal;
          for (let e = 0, n = t.count; e < n; e++) an.fromBufferAttribute(t, e), an.normalize(), t.setXYZ(e, an.x, an.y, an.z);
        }
        toNonIndexed() {
          function t(o, l) {
            let c = o.array, h = o.itemSize, m = o.normalized, d = new c.constructor(l.length * h), g = 0, _ = 0;
            for (let b = 0, p = l.length; b < p; b++) {
              o.isInterleavedBufferAttribute ? g = l[b] * o.data.stride + o.offset : g = l[b] * h;
              for (let f = 0; f < h; f++) d[_++] = c[g++];
            }
            return new tn(d, h, m);
          }
          if (this.index === null) return Pt("BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."), this;
          let e = new i5(), n = this.index.array, s = this.attributes;
          for (let o in s) {
            let l = s[o], c = t(l, n);
            e.setAttribute(o, c);
          }
          let r = this.morphAttributes;
          for (let o in r) {
            let l = [], c = r[o];
            for (let h = 0, m = c.length; h < m; h++) {
              let d = c[h], g = t(d, n);
              l.push(g);
            }
            e.morphAttributes[o] = l;
          }
          e.morphTargetsRelative = this.morphTargetsRelative;
          let a = this.groups;
          for (let o = 0, l = a.length; o < l; o++) {
            let c = a[o];
            e.addGroup(c.start, c.count, c.materialIndex);
          }
          return e;
        }
        toJSON() {
          let t = { metadata: { version: 4.7, type: "BufferGeometry", generator: "BufferGeometry.toJSON" } };
          if (t.uuid = this.uuid, t.type = this.parameters !== void 0 && this._transformed === true ? "BufferGeometry" : this.type, t.name = this.name, Object.keys(this.userData).length > 0 && (t.userData = this.userData), this.parameters !== void 0 && this._transformed !== true) {
            let l = this.parameters;
            for (let c in l) l[c] !== void 0 && (t[c] = l[c]);
            return t;
          }
          t.data = { attributes: {} };
          let e = this.index;
          e !== null && (t.data.index = { type: e.array.constructor.name, array: Array.prototype.slice.call(e.array) });
          let n = this.attributes;
          for (let l in n) {
            let c = n[l];
            t.data.attributes[l] = c.toJSON(t.data);
          }
          let s = {}, r = false;
          for (let l in this.morphAttributes) {
            let c = this.morphAttributes[l], h = [];
            for (let m = 0, d = c.length; m < d; m++) {
              let g = c[m];
              h.push(g.toJSON(t.data));
            }
            h.length > 0 && (s[l] = h, r = true);
          }
          r && (t.data.morphAttributes = s, t.data.morphTargetsRelative = this.morphTargetsRelative);
          let a = this.groups;
          a.length > 0 && (t.data.groups = JSON.parse(JSON.stringify(a)));
          let o = this.boundingSphere;
          return o !== null && (t.data.boundingSphere = o.toJSON()), t;
        }
        clone() {
          return new this.constructor().copy(this);
        }
        copy(t) {
          this.index = null, this.attributes = {}, this.morphAttributes = {}, this.groups = [], this.boundingBox = null, this.boundingSphere = null;
          let e = {};
          this.name = t.name;
          let n = t.index;
          n !== null && this.setIndex(n.clone());
          let s = t.attributes;
          for (let c in s) {
            let h = s[c];
            this.setAttribute(c, h.clone(e));
          }
          let r = t.morphAttributes;
          for (let c in r) {
            let h = [], m = r[c];
            for (let d = 0, g = m.length; d < g; d++) h.push(m[d].clone(e));
            this.morphAttributes[c] = h;
          }
          this.morphTargetsRelative = t.morphTargetsRelative;
          let a = t.groups;
          for (let c = 0, h = a.length; c < h; c++) {
            let m = a[c];
            this.addGroup(m.start, m.count, m.materialIndex);
          }
          let o = t.boundingBox;
          o !== null && (this.boundingBox = o.clone());
          let l = t.boundingSphere;
          return l !== null && (this.boundingSphere = l.clone()), this.drawRange.start = t.drawRange.start, this.drawRange.count = t.drawRange.count, this.userData = t.userData, this._transformed = t._transformed, this;
        }
        dispose() {
          this.dispatchEvent({ type: "dispose" });
        }
      };
      Za = new k();
      Th = new k();
      Ah = new Lt();
      je = class {
        constructor(t = new k(1, 0, 0), e = 0) {
          this.isPlane = true, this.normal = t, this.constant = e;
        }
        set(t, e) {
          return this.normal.copy(t), this.constant = e, this;
        }
        setComponents(t, e, n, s) {
          return this.normal.set(t, e, n), this.constant = s, this;
        }
        setFromNormalAndCoplanarPoint(t, e) {
          return this.normal.copy(t), this.constant = -e.dot(this.normal), this;
        }
        setFromCoplanarPoints(t, e, n) {
          let s = Za.subVectors(n, e).cross(Th.subVectors(t, e)).normalize();
          return this.setFromNormalAndCoplanarPoint(s, t), this;
        }
        copy(t) {
          return this.normal.copy(t.normal), this.constant = t.constant, this;
        }
        normalize() {
          let t = 1 / this.normal.length();
          return this.normal.multiplyScalar(t), this.constant *= t, this;
        }
        negate() {
          return this.constant *= -1, this.normal.negate(), this;
        }
        distanceToPoint(t) {
          return this.normal.dot(t) + this.constant;
        }
        distanceToSphere(t) {
          return this.distanceToPoint(t.center) - t.radius;
        }
        projectPoint(t, e) {
          return e.copy(t).addScaledVector(this.normal, -this.distanceToPoint(t));
        }
        intersectLine(t, e, n = true) {
          let s = t.delta(Za), r = this.normal.dot(s);
          if (r === 0) return this.distanceToPoint(t.start) === 0 ? e.copy(t.start) : null;
          let a = -(t.start.dot(this.normal) + this.constant) / r;
          return n === true && (a < 0 || a > 1) ? null : e.copy(t.start).addScaledVector(s, a);
        }
        intersectsLine(t) {
          let e = this.distanceToPoint(t.start), n = this.distanceToPoint(t.end);
          return e < 0 && n > 0 || n < 0 && e > 0;
        }
        intersectsBox(t) {
          return t.intersectsPlane(this);
        }
        intersectsSphere(t) {
          return t.intersectsPlane(this);
        }
        coplanarPoint(t) {
          return t.copy(this.normal).multiplyScalar(-this.constant);
        }
        applyMatrix4(t, e) {
          let n = e || Ah.getNormalMatrix(t), s = this.coplanarPoint(Za).applyMatrix4(t), r = this.normal.applyMatrix3(n).normalize();
          return this.constant = -s.dot(r), this;
        }
        translate(t) {
          return this.constant -= t.dot(this.normal), this;
        }
        equals(t) {
          return t.normal.equals(this.normal) && t.constant === this.constant;
        }
        clone() {
          return new this.constructor().copy(this);
        }
        toJSON() {
          return { normal: this.normal.toArray(), constant: this.constant };
        }
        fromJSON(t) {
          return this.normal.fromArray(t.normal), this.constant = t.constant, this;
        }
      };
      Eh = 0;
      On = class extends un {
        constructor() {
          super(), this.isMaterial = true, Object.defineProperty(this, "id", { value: Eh++ }), this.uuid = ps(), this.name = "", this.type = "Material", this.blending = Ci, this.side = Gn, this.vertexColors = false, this.opacity = 1, this.transparent = false, this.alphaHash = false, this.blendSrc = co, this.blendDst = ho, this.blendEquation = ni, this.blendSrcAlpha = null, this.blendDstAlpha = null, this.blendEquationAlpha = null, this.blendColor = new kt(0, 0, 0), this.blendAlpha = 0, this.depthFunc = Mi, this.depthTest = true, this.depthWrite = true, this.stencilWriteMask = 255, this.stencilFunc = ac, this.stencilRef = 0, this.stencilFuncMask = 255, this.stencilFail = Ys, this.stencilZFail = Ys, this.stencilZPass = Ys, this.stencilWrite = false, this.clippingPlanes = null, this.clipIntersection = false, this.clipShadows = false, this.shadowSide = null, this.colorWrite = true, this.precision = null, this.polygonOffset = false, this.polygonOffsetFactor = 0, this.polygonOffsetUnits = 0, this.dithering = false, this.alphaToCoverage = false, this.premultipliedAlpha = false, this.forceSinglePass = false, this.allowOverride = true, this.visible = true, this.toneMapped = true, this.userData = {}, this.version = 0, this._alphaTest = 0;
        }
        get alphaTest() {
          return this._alphaTest;
        }
        set alphaTest(t) {
          this._alphaTest > 0 != t > 0 && this.version++, this._alphaTest = t;
        }
        onBeforeRender() {
        }
        onBeforeCompile() {
        }
        customProgramCacheKey() {
          return this.onBeforeCompile.toString();
        }
        setValues(t) {
          if (t !== void 0) for (let e in t) {
            let n = t[e];
            if (n === void 0) {
              Pt(`Material: parameter '${e}' has value of undefined.`);
              continue;
            }
            let s = this[e];
            if (s === void 0) {
              Pt(`Material: '${e}' is not a property of THREE.${this.type}.`);
              continue;
            }
            s && s.isColor ? s.set(n) : s && s.isVector2 && n && n.isVector2 || s && s.isEuler && n && n.isEuler || s && s.isVector3 && n && n.isVector3 ? s.copy(n) : this[e] = n;
          }
        }
        toJSON(t) {
          let e = t === void 0 || typeof t == "string";
          e && (t = { textures: {}, images: {} });
          let n = { metadata: { version: 4.7, type: "Material", generator: "Material.toJSON" } };
          n.uuid = this.uuid, n.type = this.type, n.blending = this.blending, n.side = this.side, n.shadowSide = this.shadowSide, n.vertexColors = this.vertexColors, n.opacity = this.opacity, n.transparent = this.transparent, n.blendSrc = this.blendSrc, n.blendDst = this.blendDst, n.blendEquation = this.blendEquation, n.blendSrcAlpha = this.blendSrcAlpha, n.blendDstAlpha = this.blendDstAlpha, n.blendEquationAlpha = this.blendEquationAlpha, n.blendColor = this.blendColor.getHex(), n.blendAlpha = this.blendAlpha, n.depthFunc = this.depthFunc, n.depthTest = this.depthTest, n.depthWrite = this.depthWrite, n.colorWrite = this.colorWrite, n.clipIntersection = this.clipIntersection, n.clipShadows = this.clipShadows, n.stencilWriteMask = this.stencilWriteMask, n.stencilFunc = this.stencilFunc, n.stencilRef = this.stencilRef, n.stencilFuncMask = this.stencilFuncMask, n.stencilFail = this.stencilFail, n.stencilZFail = this.stencilZFail, n.stencilZPass = this.stencilZPass, n.stencilWrite = this.stencilWrite, n.polygonOffset = this.polygonOffset, n.polygonOffsetFactor = this.polygonOffsetFactor, n.polygonOffsetUnits = this.polygonOffsetUnits, n.dithering = this.dithering, n.alphaTest = this.alphaTest, n.alphaHash = this.alphaHash, n.alphaToCoverage = this.alphaToCoverage, n.premultipliedAlpha = this.premultipliedAlpha, n.forceSinglePass = this.forceSinglePass, n.allowOverride = this.allowOverride, n.visible = this.visible, n.toneMapped = this.toneMapped, n.name = this.name, this.color && this.color.isColor && (n.color = this.color.getHex()), this.roughness !== void 0 && (n.roughness = this.roughness), this.metalness !== void 0 && (n.metalness = this.metalness), this.sheen !== void 0 && (n.sheen = this.sheen), this.sheenColor && this.sheenColor.isColor && (n.sheenColor = this.sheenColor.getHex()), this.sheenRoughness !== void 0 && (n.sheenRoughness = this.sheenRoughness), this.emissive && this.emissive.isColor && (n.emissive = this.emissive.getHex()), this.emissiveIntensity !== void 0 && (n.emissiveIntensity = this.emissiveIntensity), this.specular && this.specular.isColor && (n.specular = this.specular.getHex()), this.specularIntensity !== void 0 && (n.specularIntensity = this.specularIntensity), this.specularColor && this.specularColor.isColor && (n.specularColor = this.specularColor.getHex()), this.shininess !== void 0 && (n.shininess = this.shininess), this.clearcoat !== void 0 && (n.clearcoat = this.clearcoat), this.clearcoatRoughness !== void 0 && (n.clearcoatRoughness = this.clearcoatRoughness), this.diffuseRoughness !== void 0 && (n.diffuseRoughness = this.diffuseRoughness), this.diffuseRoughnessMap && this.diffuseRoughnessMap.isTexture && (n.diffuseRoughnessMap = this.diffuseRoughnessMap.toJSON(t).uuid), this.clearcoatMap && this.clearcoatMap.isTexture && (n.clearcoatMap = this.clearcoatMap.toJSON(t).uuid), this.clearcoatRoughnessMap && this.clearcoatRoughnessMap.isTexture && (n.clearcoatRoughnessMap = this.clearcoatRoughnessMap.toJSON(t).uuid), this.clearcoatNormalMap && this.clearcoatNormalMap.isTexture && (n.clearcoatNormalMap = this.clearcoatNormalMap.toJSON(t).uuid, n.clearcoatNormalScale = this.clearcoatNormalScale.toArray()), this.sheenColorMap && this.sheenColorMap.isTexture && (n.sheenColorMap = this.sheenColorMap.toJSON(t).uuid), this.sheenRoughnessMap && this.sheenRoughnessMap.isTexture && (n.sheenRoughnessMap = this.sheenRoughnessMap.toJSON(t).uuid), this.dispersion !== void 0 && (n.dispersion = this.dispersion), this.retroreflectivity !== void 0 && (n.retroreflectivity = this.retroreflectivity), this.iridescence !== void 0 && (n.iridescence = this.iridescence), this.iridescenceIOR !== void 0 && (n.iridescenceIOR = this.iridescenceIOR), this.iridescenceThicknessMinimum !== void 0 && (n.iridescenceThicknessMinimum = this.iridescenceThicknessMinimum), this.iridescenceThicknessMaximum !== void 0 && (n.iridescenceThicknessMaximum = this.iridescenceThicknessMaximum), this.iridescenceMap && this.iridescenceMap.isTexture && (n.iridescenceMap = this.iridescenceMap.toJSON(t).uuid), this.iridescenceThicknessMap && this.iridescenceThicknessMap.isTexture && (n.iridescenceThicknessMap = this.iridescenceThicknessMap.toJSON(t).uuid), this.anisotropy !== void 0 && (n.anisotropy = this.anisotropy), this.anisotropyRotation !== void 0 && (n.anisotropyRotation = this.anisotropyRotation), this.anisotropyMap && this.anisotropyMap.isTexture && (n.anisotropyMap = this.anisotropyMap.toJSON(t).uuid), this.map && this.map.isTexture && (n.map = this.map.toJSON(t).uuid), this.matcap && this.matcap.isTexture && (n.matcap = this.matcap.toJSON(t).uuid), this.alphaMap && this.alphaMap.isTexture && (n.alphaMap = this.alphaMap.toJSON(t).uuid), this.lightMap && this.lightMap.isTexture && (n.lightMap = this.lightMap.toJSON(t).uuid, n.lightMapIntensity = this.lightMapIntensity), this.aoMap && this.aoMap.isTexture && (n.aoMap = this.aoMap.toJSON(t).uuid, n.aoMapIntensity = this.aoMapIntensity), this.bumpMap && this.bumpMap.isTexture && (n.bumpMap = this.bumpMap.toJSON(t).uuid, n.bumpScale = this.bumpScale), this.normalMap && this.normalMap.isTexture && (n.normalMap = this.normalMap.toJSON(t).uuid, n.normalMapType = this.normalMapType, n.normalScale = this.normalScale.toArray()), this.displacementMap && this.displacementMap.isTexture && (n.displacementMap = this.displacementMap.toJSON(t).uuid, n.displacementScale = this.displacementScale, n.displacementBias = this.displacementBias), this.roughnessMap && this.roughnessMap.isTexture && (n.roughnessMap = this.roughnessMap.toJSON(t).uuid), this.metalnessMap && this.metalnessMap.isTexture && (n.metalnessMap = this.metalnessMap.toJSON(t).uuid), this.emissiveMap && this.emissiveMap.isTexture && (n.emissiveMap = this.emissiveMap.toJSON(t).uuid), this.specularMap && this.specularMap.isTexture && (n.specularMap = this.specularMap.toJSON(t).uuid), this.specularIntensityMap && this.specularIntensityMap.isTexture && (n.specularIntensityMap = this.specularIntensityMap.toJSON(t).uuid), this.specularColorMap && this.specularColorMap.isTexture && (n.specularColorMap = this.specularColorMap.toJSON(t).uuid), this.envMap && this.envMap.isTexture && (n.envMap = this.envMap.toJSON(t).uuid, this.combine !== void 0 && (n.combine = this.combine)), this.envMapRotation !== void 0 && (n.envMapRotation = this.envMapRotation.toArray()), this.envMapIntensity !== void 0 && (n.envMapIntensity = this.envMapIntensity), this.reflectivity !== void 0 && (n.reflectivity = this.reflectivity), this.refractionRatio !== void 0 && (n.refractionRatio = this.refractionRatio), this.gradientMap && this.gradientMap.isTexture && (n.gradientMap = this.gradientMap.toJSON(t).uuid), this.transmission !== void 0 && (n.transmission = this.transmission), this.transmissionMap && this.transmissionMap.isTexture && (n.transmissionMap = this.transmissionMap.toJSON(t).uuid), this.thickness !== void 0 && (n.thickness = this.thickness), this.thicknessMap && this.thicknessMap.isTexture && (n.thicknessMap = this.thicknessMap.toJSON(t).uuid), this.attenuationDistance !== void 0 && (n.attenuationDistance = this.attenuationDistance), this.attenuationColor !== void 0 && (n.attenuationColor = this.attenuationColor.getHex()), this.size !== void 0 && (n.size = this.size), this.sizeAttenuation !== void 0 && (n.sizeAttenuation = this.sizeAttenuation), Array.isArray(this.clippingPlanes) && this.clippingPlanes.length > 0 && (n.clippingPlanes = this.clippingPlanes.map((r) => r.toJSON())), this.rotation !== void 0 && (n.rotation = this.rotation), this.depthPacking !== void 0 && (n.depthPacking = this.depthPacking), this.linewidth !== void 0 && (n.linewidth = this.linewidth), this.linecap !== void 0 && (n.linecap = this.linecap), this.linejoin !== void 0 && (n.linejoin = this.linejoin), this.dashSize !== void 0 && (n.dashSize = this.dashSize), this.gapSize !== void 0 && (n.gapSize = this.gapSize), this.scale !== void 0 && (n.scale = this.scale), this.wireframe !== void 0 && (n.wireframe = this.wireframe), this.wireframeLinewidth !== void 0 && (n.wireframeLinewidth = this.wireframeLinewidth), this.wireframeLinecap !== void 0 && (n.wireframeLinecap = this.wireframeLinecap), this.wireframeLinejoin !== void 0 && (n.wireframeLinejoin = this.wireframeLinejoin), this.flatShading !== void 0 && (n.flatShading = this.flatShading), this.fog !== void 0 && (n.fog = this.fog), Object.keys(this.userData).length > 0 && (n.userData = this.userData);
          function s(r) {
            let a = [];
            for (let o in r) {
              let l = r[o];
              delete l.metadata, a.push(l);
            }
            return a;
          }
          if (e) {
            let r = s(t.textures), a = s(t.images);
            r.length > 0 && (n.textures = r), a.length > 0 && (n.images = a);
          }
          return n;
        }
        fromJSON(t, e) {
          if (t.uuid !== void 0 && (this.uuid = t.uuid), t.name !== void 0 && (this.name = t.name), t.color !== void 0 && this.color !== void 0 && this.color.setHex(t.color), t.roughness !== void 0 && (this.roughness = t.roughness), t.metalness !== void 0 && (this.metalness = t.metalness), t.sheen !== void 0 && (this.sheen = t.sheen), t.sheenColor !== void 0 && (this.sheenColor = new kt().setHex(t.sheenColor)), t.sheenRoughness !== void 0 && (this.sheenRoughness = t.sheenRoughness), t.emissive !== void 0 && this.emissive !== void 0 && this.emissive.setHex(t.emissive), t.specular !== void 0 && this.specular !== void 0 && this.specular.setHex(t.specular), t.specularIntensity !== void 0 && (this.specularIntensity = t.specularIntensity), t.specularColor !== void 0 && this.specularColor !== void 0 && this.specularColor.setHex(t.specularColor), t.shininess !== void 0 && (this.shininess = t.shininess), t.clearcoat !== void 0 && (this.clearcoat = t.clearcoat), t.clearcoatRoughness !== void 0 && (this.clearcoatRoughness = t.clearcoatRoughness), t.diffuseRoughness !== void 0 && (this.diffuseRoughness = t.diffuseRoughness), t.dispersion !== void 0 && (this.dispersion = t.dispersion), t.retroreflectivity !== void 0 && (this.retroreflectivity = t.retroreflectivity), t.iridescence !== void 0 && (this.iridescence = t.iridescence), t.iridescenceIOR !== void 0 && (this.iridescenceIOR = t.iridescenceIOR), t.iridescenceThicknessMinimum !== void 0 && (this.iridescenceThicknessMinimum = t.iridescenceThicknessMinimum), t.iridescenceThicknessMaximum !== void 0 && (this.iridescenceThicknessMaximum = t.iridescenceThicknessMaximum), t.iridescenceThicknessRange !== void 0 && (this.iridescenceThicknessMinimum = t.iridescenceThicknessRange[0], this.iridescenceThicknessMaximum = t.iridescenceThicknessRange[1]), t.transmission !== void 0 && (this.transmission = t.transmission), t.thickness !== void 0 && (this.thickness = t.thickness), t.attenuationDistance !== void 0 && (this.attenuationDistance = t.attenuationDistance === null ? 1 / 0 : t.attenuationDistance), t.attenuationColor !== void 0 && this.attenuationColor !== void 0 && this.attenuationColor.setHex(t.attenuationColor), t.anisotropy !== void 0 && (this.anisotropy = t.anisotropy), t.anisotropyRotation !== void 0 && (this.anisotropyRotation = t.anisotropyRotation), t.fog !== void 0 && (this.fog = t.fog), t.flatShading !== void 0 && (this.flatShading = t.flatShading), t.blending !== void 0 && (this.blending = t.blending), t.combine !== void 0 && (this.combine = t.combine), t.side !== void 0 && (this.side = t.side), t.shadowSide !== void 0 && (this.shadowSide = t.shadowSide), t.opacity !== void 0 && (this.opacity = t.opacity), t.transparent !== void 0 && (this.transparent = t.transparent), t.alphaTest !== void 0 && (this.alphaTest = t.alphaTest), t.alphaHash !== void 0 && (this.alphaHash = t.alphaHash), t.depthFunc !== void 0 && (this.depthFunc = t.depthFunc), t.depthTest !== void 0 && (this.depthTest = t.depthTest), t.depthWrite !== void 0 && (this.depthWrite = t.depthWrite), t.colorWrite !== void 0 && (this.colorWrite = t.colorWrite), t.clippingPlanes !== void 0 && (this.clippingPlanes = t.clippingPlanes.map((n) => new je().fromJSON(n))), t.clipIntersection !== void 0 && (this.clipIntersection = t.clipIntersection), t.clipShadows !== void 0 && (this.clipShadows = t.clipShadows), t.depthPacking !== void 0 && (this.depthPacking = t.depthPacking), t.blendSrc !== void 0 && (this.blendSrc = t.blendSrc), t.blendDst !== void 0 && (this.blendDst = t.blendDst), t.blendEquation !== void 0 && (this.blendEquation = t.blendEquation), t.blendSrcAlpha !== void 0 && (this.blendSrcAlpha = t.blendSrcAlpha), t.blendDstAlpha !== void 0 && (this.blendDstAlpha = t.blendDstAlpha), t.blendEquationAlpha !== void 0 && (this.blendEquationAlpha = t.blendEquationAlpha), t.blendColor !== void 0 && this.blendColor !== void 0 && this.blendColor.setHex(t.blendColor), t.blendAlpha !== void 0 && (this.blendAlpha = t.blendAlpha), t.stencilWriteMask !== void 0 && (this.stencilWriteMask = t.stencilWriteMask), t.stencilFunc !== void 0 && (this.stencilFunc = t.stencilFunc), t.stencilRef !== void 0 && (this.stencilRef = t.stencilRef), t.stencilFuncMask !== void 0 && (this.stencilFuncMask = t.stencilFuncMask), t.stencilFail !== void 0 && (this.stencilFail = t.stencilFail), t.stencilZFail !== void 0 && (this.stencilZFail = t.stencilZFail), t.stencilZPass !== void 0 && (this.stencilZPass = t.stencilZPass), t.stencilWrite !== void 0 && (this.stencilWrite = t.stencilWrite), t.wireframe !== void 0 && (this.wireframe = t.wireframe), t.wireframeLinewidth !== void 0 && (this.wireframeLinewidth = t.wireframeLinewidth), t.wireframeLinecap !== void 0 && (this.wireframeLinecap = t.wireframeLinecap), t.wireframeLinejoin !== void 0 && (this.wireframeLinejoin = t.wireframeLinejoin), t.rotation !== void 0 && (this.rotation = t.rotation), t.linewidth !== void 0 && (this.linewidth = t.linewidth), t.linecap !== void 0 && (this.linecap = t.linecap), t.linejoin !== void 0 && (this.linejoin = t.linejoin), t.dashSize !== void 0 && (this.dashSize = t.dashSize), t.gapSize !== void 0 && (this.gapSize = t.gapSize), t.scale !== void 0 && (this.scale = t.scale), t.polygonOffset !== void 0 && (this.polygonOffset = t.polygonOffset), t.polygonOffsetFactor !== void 0 && (this.polygonOffsetFactor = t.polygonOffsetFactor), t.polygonOffsetUnits !== void 0 && (this.polygonOffsetUnits = t.polygonOffsetUnits), t.dithering !== void 0 && (this.dithering = t.dithering), t.alphaToCoverage !== void 0 && (this.alphaToCoverage = t.alphaToCoverage), t.premultipliedAlpha !== void 0 && (this.premultipliedAlpha = t.premultipliedAlpha), t.forceSinglePass !== void 0 && (this.forceSinglePass = t.forceSinglePass), t.allowOverride !== void 0 && (this.allowOverride = t.allowOverride), t.visible !== void 0 && (this.visible = t.visible), t.toneMapped !== void 0 && (this.toneMapped = t.toneMapped), t.userData !== void 0 && (this.userData = t.userData), t.vertexColors !== void 0 && (typeof t.vertexColors == "number" ? this.vertexColors = t.vertexColors > 0 : this.vertexColors = t.vertexColors), t.size !== void 0 && (this.size = t.size), t.sizeAttenuation !== void 0 && (this.sizeAttenuation = t.sizeAttenuation), t.map !== void 0 && (this.map = e[t.map] || null), t.matcap !== void 0 && (this.matcap = e[t.matcap] || null), t.alphaMap !== void 0 && (this.alphaMap = e[t.alphaMap] || null), t.bumpMap !== void 0 && (this.bumpMap = e[t.bumpMap] || null), t.bumpScale !== void 0 && (this.bumpScale = t.bumpScale), t.normalMap !== void 0 && (this.normalMap = e[t.normalMap] || null), t.normalMapType !== void 0 && (this.normalMapType = t.normalMapType), t.normalScale !== void 0) {
            let n = t.normalScale;
            Array.isArray(n) === false && (n = [n, n]), this.normalScale = new Bt().fromArray(n);
          }
          return t.displacementMap !== void 0 && (this.displacementMap = e[t.displacementMap] || null), t.displacementScale !== void 0 && (this.displacementScale = t.displacementScale), t.displacementBias !== void 0 && (this.displacementBias = t.displacementBias), t.roughnessMap !== void 0 && (this.roughnessMap = e[t.roughnessMap] || null), t.metalnessMap !== void 0 && (this.metalnessMap = e[t.metalnessMap] || null), t.emissiveMap !== void 0 && (this.emissiveMap = e[t.emissiveMap] || null), t.emissiveIntensity !== void 0 && (this.emissiveIntensity = t.emissiveIntensity), t.specularMap !== void 0 && (this.specularMap = e[t.specularMap] || null), t.specularIntensityMap !== void 0 && (this.specularIntensityMap = e[t.specularIntensityMap] || null), t.specularColorMap !== void 0 && (this.specularColorMap = e[t.specularColorMap] || null), t.envMap !== void 0 && (this.envMap = e[t.envMap] || null), t.envMapRotation !== void 0 && this.envMapRotation.fromArray(t.envMapRotation), t.envMapIntensity !== void 0 && (this.envMapIntensity = t.envMapIntensity), t.reflectivity !== void 0 && (this.reflectivity = t.reflectivity), t.refractionRatio !== void 0 && (this.refractionRatio = t.refractionRatio), t.lightMap !== void 0 && (this.lightMap = e[t.lightMap] || null), t.lightMapIntensity !== void 0 && (this.lightMapIntensity = t.lightMapIntensity), t.aoMap !== void 0 && (this.aoMap = e[t.aoMap] || null), t.aoMapIntensity !== void 0 && (this.aoMapIntensity = t.aoMapIntensity), t.gradientMap !== void 0 && (this.gradientMap = e[t.gradientMap] || null), t.clearcoatMap !== void 0 && (this.clearcoatMap = e[t.clearcoatMap] || null), t.clearcoatRoughnessMap !== void 0 && (this.clearcoatRoughnessMap = e[t.clearcoatRoughnessMap] || null), t.clearcoatNormalMap !== void 0 && (this.clearcoatNormalMap = e[t.clearcoatNormalMap] || null), t.clearcoatNormalScale !== void 0 && (this.clearcoatNormalScale = new Bt().fromArray(t.clearcoatNormalScale)), t.diffuseRoughnessMap !== void 0 && (this.diffuseRoughnessMap = e[t.diffuseRoughnessMap] || null), t.iridescenceMap !== void 0 && (this.iridescenceMap = e[t.iridescenceMap] || null), t.iridescenceThicknessMap !== void 0 && (this.iridescenceThicknessMap = e[t.iridescenceThicknessMap] || null), t.transmissionMap !== void 0 && (this.transmissionMap = e[t.transmissionMap] || null), t.thicknessMap !== void 0 && (this.thicknessMap = e[t.thicknessMap] || null), t.anisotropyMap !== void 0 && (this.anisotropyMap = e[t.anisotropyMap] || null), t.sheenColorMap !== void 0 && (this.sheenColorMap = e[t.sheenColorMap] || null), t.sheenRoughnessMap !== void 0 && (this.sheenRoughnessMap = e[t.sheenRoughnessMap] || null), this;
        }
        clone() {
          return new this.constructor().copy(this);
        }
        copy(t) {
          this.name = t.name, this.blending = t.blending, this.side = t.side, this.vertexColors = t.vertexColors, this.opacity = t.opacity, this.transparent = t.transparent, this.blendSrc = t.blendSrc, this.blendDst = t.blendDst, this.blendEquation = t.blendEquation, this.blendSrcAlpha = t.blendSrcAlpha, this.blendDstAlpha = t.blendDstAlpha, this.blendEquationAlpha = t.blendEquationAlpha, this.blendColor.copy(t.blendColor), this.blendAlpha = t.blendAlpha, this.depthFunc = t.depthFunc, this.depthTest = t.depthTest, this.depthWrite = t.depthWrite, this.stencilWriteMask = t.stencilWriteMask, this.stencilFunc = t.stencilFunc, this.stencilRef = t.stencilRef, this.stencilFuncMask = t.stencilFuncMask, this.stencilFail = t.stencilFail, this.stencilZFail = t.stencilZFail, this.stencilZPass = t.stencilZPass, this.stencilWrite = t.stencilWrite;
          let e = t.clippingPlanes, n = null;
          if (e !== null) {
            let s = e.length;
            n = new Array(s);
            for (let r = 0; r !== s; ++r) n[r] = e[r].clone();
          }
          return this.clippingPlanes = n, this.clipIntersection = t.clipIntersection, this.clipShadows = t.clipShadows, this.shadowSide = t.shadowSide, this.colorWrite = t.colorWrite, this.precision = t.precision, this.polygonOffset = t.polygonOffset, this.polygonOffsetFactor = t.polygonOffsetFactor, this.polygonOffsetUnits = t.polygonOffsetUnits, this.dithering = t.dithering, this.alphaTest = t.alphaTest, this.alphaHash = t.alphaHash, this.alphaToCoverage = t.alphaToCoverage, this.premultipliedAlpha = t.premultipliedAlpha, this.forceSinglePass = t.forceSinglePass, this.allowOverride = t.allowOverride, this.visible = t.visible, this.toneMapped = t.toneMapped, this.userData = JSON.parse(JSON.stringify(t.userData)), this;
        }
        dispose() {
          this.dispatchEvent({ type: "dispose" });
        }
        set needsUpdate(t) {
          t === true && this.version++;
        }
      };
      Tn = new k();
      Ja = new k();
      Rs = new k();
      Cs = new k();
      cr = class {
        constructor(t = new k(), e = new k(0, 0, -1)) {
          this.origin = t, this.direction = e;
        }
        set(t, e) {
          return this.origin.copy(t), this.direction.copy(e), this;
        }
        copy(t) {
          return this.origin.copy(t.origin), this.direction.copy(t.direction), this;
        }
        at(t, e) {
          return e.copy(this.origin).addScaledVector(this.direction, t);
        }
        lookAt(t) {
          return this.direction.copy(t).sub(this.origin).normalize(), this;
        }
        recast(t) {
          return this.origin.copy(this.at(t, Tn)), this;
        }
        closestPointToPoint(t, e) {
          e.subVectors(t, this.origin);
          let n = e.dot(this.direction);
          return n < 0 ? e.copy(this.origin) : e.copy(this.origin).addScaledVector(this.direction, n);
        }
        distanceToPoint(t) {
          return Math.sqrt(this.distanceSqToPoint(t));
        }
        distanceSqToPoint(t) {
          let e = Tn.subVectors(t, this.origin).dot(this.direction);
          return e < 0 ? this.origin.distanceToSquared(t) : (Tn.copy(this.origin).addScaledVector(this.direction, e), Tn.distanceToSquared(t));
        }
        distanceSqToSegment(t, e, n, s) {
          Ja.copy(t).add(e).multiplyScalar(0.5), Rs.copy(e).sub(t).normalize(), Cs.copy(this.origin).sub(Ja);
          let r = t.distanceTo(e) * 0.5, a = -this.direction.dot(Rs), o = Cs.dot(this.direction), l = -Cs.dot(Rs), c = Cs.lengthSq(), h = Math.abs(1 - a * a), m, d, g, _;
          if (h > 0) if (m = a * l - o, d = a * o - l, _ = r * h, m >= 0) if (d >= -_) if (d <= _) {
            let b = 1 / h;
            m *= b, d *= b, g = m * (m + a * d + 2 * o) + d * (a * m + d + 2 * l) + c;
          } else d = r, m = Math.max(0, -(a * d + o)), g = -m * m + d * (d + 2 * l) + c;
          else d = -r, m = Math.max(0, -(a * d + o)), g = -m * m + d * (d + 2 * l) + c;
          else d <= -_ ? (m = Math.max(0, -(-a * r + o)), d = m > 0 ? -r : Math.min(Math.max(-r, -l), r), g = -m * m + d * (d + 2 * l) + c) : d <= _ ? (m = 0, d = Math.min(Math.max(-r, -l), r), g = d * (d + 2 * l) + c) : (m = Math.max(0, -(a * r + o)), d = m > 0 ? r : Math.min(Math.max(-r, -l), r), g = -m * m + d * (d + 2 * l) + c);
          else d = a > 0 ? -r : r, m = Math.max(0, -(a * d + o)), g = -m * m + d * (d + 2 * l) + c;
          return n && n.copy(this.origin).addScaledVector(this.direction, m), s && s.copy(Ja).addScaledVector(Rs, d), g;
        }
        intersectSphere(t, e) {
          if (t.radius < 0) return null;
          Tn.subVectors(t.center, this.origin);
          let n = Tn.dot(this.direction), s = Tn.dot(Tn) - n * n, r = t.radius * t.radius;
          if (s > r) return null;
          let a = Math.sqrt(r - s), o = n - a, l = n + a;
          return l < 0 ? null : o < 0 ? this.at(l, e) : this.at(o, e);
        }
        intersectsSphere(t) {
          return t.radius < 0 ? false : this.distanceSqToPoint(t.center) <= t.radius * t.radius;
        }
        distanceToPlane(t) {
          let e = t.normal.dot(this.direction);
          if (e === 0) return t.distanceToPoint(this.origin) === 0 ? 0 : null;
          let n = -(this.origin.dot(t.normal) + t.constant) / e;
          return n >= 0 ? n : null;
        }
        intersectPlane(t, e) {
          let n = this.distanceToPlane(t);
          return n === null ? null : this.at(n, e);
        }
        intersectsPlane(t) {
          let e = t.distanceToPoint(this.origin);
          return e === 0 || t.normal.dot(this.direction) * e < 0;
        }
        intersectBox(t, e) {
          let n, s, r, a, o, l, c = 1 / this.direction.x, h = 1 / this.direction.y, m = 1 / this.direction.z, d = this.origin;
          return c >= 0 ? (n = (t.min.x - d.x) * c, s = (t.max.x - d.x) * c) : (n = (t.max.x - d.x) * c, s = (t.min.x - d.x) * c), h >= 0 ? (r = (t.min.y - d.y) * h, a = (t.max.y - d.y) * h) : (r = (t.max.y - d.y) * h, a = (t.min.y - d.y) * h), n > a || r > s || ((r > n || isNaN(n)) && (n = r), (a < s || isNaN(s)) && (s = a), m >= 0 ? (o = (t.min.z - d.z) * m, l = (t.max.z - d.z) * m) : (o = (t.max.z - d.z) * m, l = (t.min.z - d.z) * m), n > l || o > s) || ((o > n || n !== n) && (n = o), (l < s || s !== s) && (s = l), s < 0) ? null : this.at(n >= 0 ? n : s, e);
        }
        intersectsBox(t) {
          return this.intersectBox(t, Tn) !== null;
        }
        intersectTriangle(t, e, n, s, r) {
          let a = this.origin, o = this.direction, l = o.x, c = o.y, h = o.z, m = t.x - a.x, d = t.y - a.y, g = t.z - a.z, _ = e.x - a.x, b = e.y - a.y, p = e.z - a.z, f = n.x - a.x, T = n.y - a.y, I = n.z - a.z, A = Math.abs(l), w = Math.abs(c), S = Math.abs(h), u, y, D, R, N, O, P, B, H, J, G, K;
          if (A >= w && A >= S ? (D = l, O = m, H = _, K = f, l >= 0 ? (u = c, y = h, R = d, N = g, P = b, B = p, J = T, G = I) : (u = h, y = c, R = g, N = d, P = p, B = b, J = I, G = T)) : w >= S ? (D = c, O = d, H = b, K = T, c >= 0 ? (u = h, y = l, R = g, N = m, P = p, B = _, J = I, G = f) : (u = l, y = h, R = m, N = g, P = _, B = p, J = f, G = I)) : (D = h, O = g, H = p, K = I, h >= 0 ? (u = l, y = c, R = m, N = d, P = _, B = b, J = f, G = T) : (u = c, y = l, R = d, N = m, P = b, B = _, J = T, G = f)), D === 0) return null;
          let W = u / D, Q = y / D, gt = 1 / D, _t = R - W * O, Vt = N - Q * O, Z = P - W * H, ft = B - Q * H, vt = J - W * K, At = G - Q * K, pt = vt * ft - At * Z, Nt = _t * At - Vt * vt, ce = Z * Vt - ft * _t;
          if (s) {
            if (pt < 0 || Nt < 0 || ce < 0) return null;
          } else if ((pt < 0 || Nt < 0 || ce < 0) && (pt > 0 || Nt > 0 || ce > 0)) return null;
          let Et = pt + Nt + ce;
          if (Et === 0) return null;
          let Jt = gt * (pt * O + Nt * H + ce * K);
          return (Et > 0 ? Jt < 0 : Jt > 0) ? null : this.at(Jt / Et, r);
        }
        applyMatrix4(t) {
          return this.origin.applyMatrix4(t), this.direction.transformDirection(t), this;
        }
        equals(t) {
          return t.origin.equals(this.origin) && t.direction.equals(this.direction);
        }
        clone() {
          return new this.constructor().copy(this);
        }
      };
      hr = class extends On {
        constructor(t) {
          super(), this.isMeshBasicMaterial = true, this.type = "MeshBasicMaterial", this.color = new kt(16777215), this.map = null, this.lightMap = null, this.lightMapIntensity = 1, this.aoMap = null, this.aoMapIntensity = 1, this.specularMap = null, this.alphaMap = null, this.envMap = null, this.envMapRotation = new En(), this.combine = Lr, this.reflectivity = 1, this.refractionRatio = 0.98, this.wireframe = false, this.wireframeLinewidth = 1, this.wireframeLinecap = "round", this.wireframeLinejoin = "round", this.fog = true, this.setValues(t);
        }
        copy(t) {
          return super.copy(t), this.color.copy(t.color), this.map = t.map, this.lightMap = t.lightMap, this.lightMapIntensity = t.lightMapIntensity, this.aoMap = t.aoMap, this.aoMapIntensity = t.aoMapIntensity, this.specularMap = t.specularMap, this.alphaMap = t.alphaMap, this.envMap = t.envMap, this.envMapRotation.copy(t.envMapRotation), this.combine = t.combine, this.reflectivity = t.reflectivity, this.refractionRatio = t.refractionRatio, this.wireframe = t.wireframe, this.wireframeLinewidth = t.wireframeLinewidth, this.wireframeLinecap = t.wireframeLinecap, this.wireframeLinejoin = t.wireframeLinejoin, this.fog = t.fog, this;
        }
      };
      xl = new $t();
      Kn = new cr();
      Is = new Fn();
      vl = new k();
      Ps = new k();
      Ls = new k();
      Ds = new k();
      yl = new k();
      Ml = new k();
      Sl = new k();
      Ns = new Bt();
      Us = new Bt();
      Fs = new Bt();
      $a = new jt();
      Os = new jt();
      bl = new k();
      Bs = new k();
      Xe = class extends Ce {
        constructor(t = new wn(), e = new hr()) {
          super(), this.isMesh = true, this.type = "Mesh", this.geometry = t, this.material = e, this.morphTargetDictionary = void 0, this.morphTargetInfluences = void 0, this.count = 1, this.updateMorphTargets();
        }
        copy(t, e) {
          return super.copy(t, e), t.morphTargetInfluences !== void 0 ? this.morphTargetInfluences = t.morphTargetInfluences.slice() : this.morphTargetInfluences = void 0, t.morphTargetDictionary !== void 0 ? this.morphTargetDictionary = Object.assign({}, t.morphTargetDictionary) : this.morphTargetDictionary = void 0, this.material = Array.isArray(t.material) ? t.material.slice() : t.material, this.geometry = t.geometry, this.count = t.count, this;
        }
        updateMorphTargets() {
          let e = this.geometry.morphAttributes, n = Object.keys(e);
          if (n.length > 0) {
            let s = e[n[0]];
            if (s !== void 0) {
              this.morphTargetInfluences = [], this.morphTargetDictionary = {};
              for (let r = 0, a = s.length; r < a; r++) {
                let o = s[r].name || String(r);
                this.morphTargetInfluences.push(0), this.morphTargetDictionary[o] = r;
              }
            }
          }
        }
        getVertexPosition(t, e) {
          return this.getVertexAttribute("position", t, e);
        }
        getVertexAttribute(t, e, n) {
          let s = this.geometry, r = s.attributes[t], a = s.morphAttributes[t], o = s.morphTargetsRelative;
          n.fromBufferAttribute(r, e);
          let l = this.morphTargetInfluences;
          if (a && l) {
            Os.setScalar(0);
            for (let c = 0, h = a.length; c < h; c++) {
              let m = l[c];
              m !== 0 && ($a.fromBufferAttribute(a[c], e), o ? Os.addScaledVector($a, m) : Os.addScaledVector($a.sub(n), m));
            }
            n.add(Os);
          }
          return n;
        }
        intersectsFrustum(t) {
          return t.intersectsObject(this);
        }
        raycast(t, e) {
          let n = this.geometry, s = this.material, r = this.matrixWorld;
          s !== void 0 && (n.boundingSphere === null && n.computeBoundingSphere(), Is.copy(n.boundingSphere), Is.applyMatrix4(r), Kn.copy(t.ray).recast(t.near), !(Is.containsPoint(Kn.origin) === false && (Kn.intersectSphere(Is, vl) === null || Kn.origin.distanceToSquared(vl) > (t.far - t.near) ** 2)) && (xl.copy(r).invert(), Kn.copy(t.ray).applyMatrix4(xl), !(n.boundingBox !== null && Kn.intersectsBox(n.boundingBox) === false) && this._computeIntersections(t, e, Kn)));
        }
        _computeIntersections(t, e, n) {
          let s, r = this.geometry, a = this.material, o = r.index, l = r.attributes.position, c = r.attributes.uv, h = r.attributes.uv1, m = r.attributes.normal, d = r.groups, g = r.drawRange;
          if (o !== null) if (Array.isArray(a)) for (let _ = 0, b = d.length; _ < b; _++) {
            let p = d[_], f = a[p.materialIndex], T = Math.max(p.start, g.start), I = Math.min(o.count, Math.min(p.start + p.count, g.start + g.count));
            for (let A = T, w = I; A < w; A += 3) {
              let S = o.getX(A), u = o.getX(A + 1), y = o.getX(A + 2);
              s = zs(this, f, t, n, c, h, m, S, u, y), s && (s.faceIndex = Math.floor(A / 3), s.face.materialIndex = p.materialIndex, e.push(s));
            }
          }
          else {
            let _ = Math.max(0, g.start), b = Math.min(o.count, g.start + g.count);
            for (let p = _, f = b; p < f; p += 3) {
              let T = o.getX(p), I = o.getX(p + 1), A = o.getX(p + 2);
              s = zs(this, a, t, n, c, h, m, T, I, A), s && (s.faceIndex = Math.floor(p / 3), e.push(s));
            }
          }
          else if (l !== void 0) if (Array.isArray(a)) for (let _ = 0, b = d.length; _ < b; _++) {
            let p = d[_], f = a[p.materialIndex], T = Math.max(p.start, g.start), I = Math.min(l.count, Math.min(p.start + p.count, g.start + g.count));
            for (let A = T, w = I; A < w; A += 3) {
              let S = A, u = A + 1, y = A + 2;
              s = zs(this, f, t, n, c, h, m, S, u, y), s && (s.faceIndex = Math.floor(A / 3), s.face.materialIndex = p.materialIndex, e.push(s));
            }
          }
          else {
            let _ = Math.max(0, g.start), b = Math.min(l.count, g.start + g.count);
            for (let p = _, f = b; p < f; p += 3) {
              let T = p, I = p + 1, A = p + 2;
              s = zs(this, a, t, n, c, h, m, T, I, A), s && (s.faceIndex = Math.floor(p / 3), e.push(s));
            }
          }
        }
      };
      $i = class extends Re {
        constructor(t = null, e = 1, n = 1, s, r, a, o, l, c = ae, h = ae, m, d) {
          super(null, a, o, l, c, h, s, r, m, d), this.isDataTexture = true, this.image = { data: t, width: e, height: n }, this.generateMipmaps = false, this.flipY = false, this.unpackAlignment = 1;
        }
      };
      Ki = class extends tn {
        constructor(t, e, n, s = 1) {
          super(t, e, n), this.isInstancedBufferAttribute = true, this.meshPerAttribute = s;
        }
        copy(t) {
          return super.copy(t), this.meshPerAttribute = t.meshPerAttribute, this;
        }
        toJSON() {
          let t = super.toJSON();
          return t.meshPerAttribute = this.meshPerAttribute, t.isInstancedBufferAttribute = true, t;
        }
      };
      gi = new $t();
      Tl = new $t();
      ks = [];
      Al = new fn();
      Rh = new $t();
      zi = new Xe();
      ki = new Fn();
      ur = class extends Xe {
        constructor(t, e, n) {
          super(t, e), this.isInstancedMesh = true, this.instanceMatrix = new Ki(new Float32Array(n * 16), 16), this.instanceColor = null, this.morphTexture = null, this.previousMorphTexture = null, this.count = n, this.boundingBox = null, this.boundingSphere = null;
          for (let s = 0; s < n; s++) this.setMatrixAt(s, Rh);
        }
        computeBoundingBox() {
          let t = this.geometry, e = this.count;
          this.boundingBox === null && (this.boundingBox = new fn()), t.boundingBox === null && t.computeBoundingBox(), this.boundingBox.makeEmpty();
          for (let n = 0; n < e; n++) this.getMatrixAt(n, gi), Al.copy(t.boundingBox).applyMatrix4(gi), this.boundingBox.union(Al);
        }
        computeBoundingSphere() {
          let t = this.geometry, e = this.count;
          this.boundingSphere === null && (this.boundingSphere = new Fn()), t.boundingSphere === null && t.computeBoundingSphere(), this.boundingSphere.makeEmpty();
          for (let n = 0; n < e; n++) this.getMatrixAt(n, gi), ki.copy(t.boundingSphere).applyMatrix4(gi), this.boundingSphere.union(ki);
        }
        copy(t, e) {
          return super.copy(t, e), this.instanceMatrix.copy(t.instanceMatrix), this.morphTexture = t.morphTexture !== null ? t.morphTexture.clone() : null, this.instanceColor = t.instanceColor !== null ? t.instanceColor.clone() : null, this.count = t.count, this.boundingBox = t.boundingBox !== null ? t.boundingBox.clone() : null, this.boundingSphere = t.boundingSphere !== null ? t.boundingSphere.clone() : null, this;
        }
        getColorAt(t, e) {
          return this.instanceColor === null ? e.setRGB(1, 1, 1) : e.fromArray(this.instanceColor.array, t * 3);
        }
        getMatrixAt(t, e) {
          return e.fromArray(this.instanceMatrix.array, t * 16);
        }
        getMorphAt(t, e) {
          let n = e.morphTargetInfluences, s = this.morphTexture.source.data.data, r = n.length + 1, a = t * r + 1;
          for (let o = 0; o < n.length; o++) n[o] = s[a + o];
        }
        raycast(t, e) {
          let n = this.matrixWorld, s = this.count;
          if (zi.geometry = this.geometry, zi.material = this.material, zi.material !== void 0 && (this.boundingSphere === null && this.computeBoundingSphere(), ki.copy(this.boundingSphere), ki.applyMatrix4(n), t.ray.intersectsSphere(ki) !== false)) for (let r = 0; r < s; r++) {
            this.getMatrixAt(r, gi), Tl.multiplyMatrices(n, gi), zi.matrixWorld = Tl, zi.raycast(t, ks);
            for (let a = 0, o = ks.length; a < o; a++) {
              let l = ks[a];
              l.instanceId = r, l.object = this, e.push(l);
            }
            ks.length = 0;
          }
        }
        setColorAt(t, e) {
          return this.instanceColor === null && (this.instanceColor = new Ki(new Float32Array(this.instanceMatrix.count * 3).fill(1), 3)), e.toArray(this.instanceColor.array, t * 3), this;
        }
        setMatrixAt(t, e) {
          return e.toArray(this.instanceMatrix.array, t * 16), this;
        }
        setMorphAt(t, e) {
          let n = e.morphTargetInfluences, s = n.length + 1;
          this.morphTexture === null && (this.morphTexture = new $i(new Float32Array(s * this.count), s, this.count, Or, Be));
          let r = this.morphTexture.source.data.data, a = 0;
          for (let c = 0; c < n.length; c++) a += n[c];
          let o = this.geometry.morphTargetsRelative ? 1 : 1 - a, l = s * t;
          return r[l] = o, r.set(n, l + 1), this;
        }
        updateMorphTargets() {
        }
        dispose() {
          super.dispose(), this.instanceMatrix.dispose(), this.instanceColor !== null && this.instanceColor.dispose(), this.morphTexture !== null && (this.morphTexture.dispose(), this.morphTexture = null), this.previousMorphTexture !== null && (this.previousMorphTexture.dispose(), this.previousMorphTexture = null);
        }
      };
      Qn = new Fn();
      Ch = new Bt(0.5, 0.5);
      Vs = new k();
      Bn = class {
        constructor(t = new je(), e = new je(), n = new je(), s = new je(), r = new je(), a = new je()) {
          this.planes = [t, e, n, s, r, a];
        }
        set(t, e, n, s, r, a) {
          let o = this.planes;
          return o[0].copy(t), o[1].copy(e), o[2].copy(n), o[3].copy(s), o[4].copy(r), o[5].copy(a), this;
        }
        copy(t) {
          let e = this.planes;
          for (let n = 0; n < 6; n++) e[n].copy(t.planes[n]);
          return this;
        }
        setFromProjectionMatrix(t, e = We, n = false) {
          let s = this.planes, r = t.elements, a = r[0], o = r[1], l = r[2], c = r[3], h = r[4], m = r[5], d = r[6], g = r[7], _ = r[8], b = r[9], p = r[10], f = r[11], T = r[12], I = r[13], A = r[14], w = r[15];
          if (s[0].setComponents(c - a, g - h, f - _, w - T).normalize(), s[1].setComponents(c + a, g + h, f + _, w + T).normalize(), s[2].setComponents(c + o, g + m, f + b, w + I).normalize(), s[3].setComponents(c - o, g - m, f - b, w - I).normalize(), n) s[4].setComponents(l, d, p, A).normalize(), s[5].setComponents(c - l, g - d, f - p, w - A).normalize();
          else if (s[4].setComponents(c - l, g - d, f - p, w - A).normalize(), e === We) s[5].setComponents(c + l, g + d, f + p, w + A).normalize();
          else if (e === Si) s[5].setComponents(l, d, p, A).normalize();
          else throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: " + e);
          return this;
        }
        intersectsObject(t) {
          if (t.boundingSphere !== void 0) t.boundingSphere === null && t.computeBoundingSphere(), Qn.copy(t.boundingSphere).applyMatrix4(t.matrixWorld);
          else {
            let e = t.geometry;
            e.boundingSphere === null && e.computeBoundingSphere(), Qn.copy(e.boundingSphere).applyMatrix4(t.matrixWorld);
          }
          return this.intersectsSphere(Qn);
        }
        intersectsSprite(t) {
          Qn.center.set(0, 0, 0);
          let e = Ch.distanceTo(t.center);
          return Qn.radius = 0.7071067811865476 + e, Qn.applyMatrix4(t.matrixWorld), this.intersectsSphere(Qn);
        }
        intersectsSphere(t) {
          let e = this.planes, n = t.center, s = -t.radius;
          for (let r = 0; r < 6; r++) if (e[r].distanceToPoint(n) < s) return false;
          return true;
        }
        intersectsBox(t) {
          let e = this.planes;
          for (let n = 0; n < 6; n++) {
            let s = e[n];
            if (Vs.x = s.normal.x > 0 ? t.max.x : t.min.x, Vs.y = s.normal.y > 0 ? t.max.y : t.min.y, Vs.z = s.normal.z > 0 ? t.max.z : t.min.z, s.distanceToPoint(Vs) < 0) return false;
          }
          return true;
        }
        containsPoint(t) {
          let e = this.planes;
          for (let n = 0; n < 6; n++) if (e[n].distanceToPoint(t) < 0) return false;
          return true;
        }
        clone() {
          return new this.constructor().copy(this);
        }
      };
      El = new $t();
      dr = class i6 {
        constructor() {
          this.coordinateSystem = We, this._frustums = [], this._count = 0;
        }
        setFromArrayCamera(t) {
          let e = t.cameras, n = this._frustums;
          for (let s = 0; s < e.length; s++) {
            let r = e[s];
            El.multiplyMatrices(r.projectionMatrix, r.matrixWorldInverse), n[s] === void 0 && (n[s] = new Bn()), n[s].setFromProjectionMatrix(El, r.coordinateSystem, r.reversedDepth);
          }
          return this._count = e.length, this;
        }
        getFrustum(t) {
          return this._frustums[t];
        }
        intersectsObject(t) {
          let e = this._frustums;
          for (let n = 0; n < this._count; n++) if (e[n].intersectsObject(t)) return true;
          return false;
        }
        intersectsSprite(t) {
          let e = this._frustums;
          for (let n = 0; n < this._count; n++) if (e[n].intersectsSprite(t)) return true;
          return false;
        }
        intersectsSphere(t) {
          let e = this._frustums;
          for (let n = 0; n < this._count; n++) if (e[n].intersectsSphere(t)) return true;
          return false;
        }
        intersectsBox(t) {
          let e = this._frustums;
          for (let n = 0; n < this._count; n++) if (e[n].intersectsBox(t)) return true;
          return false;
        }
        containsPoint(t) {
          let e = this._frustums;
          for (let n = 0; n < this._count; n++) if (e[n].containsPoint(t)) return true;
          return false;
        }
        copy(t) {
          this.coordinateSystem = t.coordinateSystem;
          let e = this._frustums, n = t._frustums;
          for (let s = 0; s < t._count; s++) e[s] === void 0 && (e[s] = new Bn()), e[s].copy(n[s]);
          return this._count = t._count, this;
        }
        clone() {
          return new i6().copy(this);
        }
      };
      Qi = class extends Re {
        constructor(t = [], e = Cn, n, s, r, a, o, l, c, h) {
          super(t, e, n, s, r, a, o, l, c, h), this.isCubeTexture = true, this.flipY = false;
        }
        get images() {
          return this.image;
        }
        set images(t) {
          this.image = t;
        }
      };
      Rn = class extends Re {
        constructor(t, e, n = en, s, r, a, o = ae, l = ae, c, h = hn, m = 1) {
          if (h !== hn && h !== _n) throw new Error("THREE.DepthTexture: format must be either THREE.DepthFormat or THREE.DepthStencilFormat");
          let d = { width: t, height: e, depth: m };
          super(d, s, r, a, o, l, h, n, c), this.isDepthTexture = true, this.flipY = false, this.generateMipmaps = false, this.compareFunction = null;
        }
        copy(t) {
          return super.copy(t), this.source = new Ti(Object.assign({}, t.image)), this.compareFunction = t.compareFunction, this;
        }
        toJSON(t) {
          let e = super.toJSON(t);
          return e.compareFunction = this.compareFunction, e;
        }
      };
      ji = class extends Rn {
        constructor(t, e = en, n = Cn, s, r, a = ae, o = ae, l, c = hn) {
          let h = { width: t, height: t, depth: 1 }, m = [h, h, h, h, h, h];
          super(t, t, e, n, s, r, a, o, l, c), this.image = m, this.isCubeDepthTexture = true, this.isCubeTexture = true;
        }
        get images() {
          return this.image;
        }
        set images(t) {
          this.image = t;
        }
      };
      ts = class extends Re {
        constructor(t = null) {
          super(), this.sourceTexture = t, this.isExternalTexture = true;
        }
        copy(t) {
          return super.copy(t), this.sourceTexture = t.sourceTexture, this;
        }
      };
      ti = class i7 extends wn {
        constructor(t = 1, e = 1, n = 1, s = 1, r = 1, a = 1) {
          super(), this.type = "BoxGeometry", this.parameters = { width: t, height: e, depth: n, widthSegments: s, heightSegments: r, depthSegments: a };
          let o = this;
          s = Math.floor(s), r = Math.floor(r), a = Math.floor(a);
          let l = [], c = [], h = [], m = [], d = 0, g = 0;
          _("z", "y", "x", -1, -1, n, e, t, a, r, 0), _("z", "y", "x", 1, -1, n, e, -t, a, r, 1), _("x", "z", "y", 1, 1, t, n, e, s, a, 2), _("x", "z", "y", 1, -1, t, n, -e, s, a, 3), _("x", "y", "z", 1, -1, t, e, n, s, r, 4), _("x", "y", "z", -1, -1, t, e, -n, s, r, 5), this.setIndex(l), this.setAttribute("position", new Ae(c, 3)), this.setAttribute("normal", new Ae(h, 3)), this.setAttribute("uv", new Ae(m, 2));
          function _(b, p, f, T, I, A, w, S, u, y, D) {
            let R = A / u, N = w / y, O = A / 2, P = w / 2, B = S / 2, H = u + 1, J = y + 1, G = 0, K = 0, W = new k();
            for (let Q = 0; Q < J; Q++) {
              let gt = Q * N - P;
              for (let _t = 0; _t < H; _t++) {
                let Vt = _t * R - O;
                W[b] = Vt * T, W[p] = gt * I, W[f] = B, c.push(W.x, W.y, W.z), W[b] = 0, W[p] = 0, W[f] = S > 0 ? 1 : -1, h.push(W.x, W.y, W.z), m.push(_t / u), m.push(1 - Q / y), G += 1;
              }
            }
            for (let Q = 0; Q < y; Q++) for (let gt = 0; gt < u; gt++) {
              let _t = d + gt + H * Q, Vt = d + gt + H * (Q + 1), Z = d + (gt + 1) + H * (Q + 1), ft = d + (gt + 1) + H * Q;
              l.push(_t, Vt, ft), l.push(Vt, Z, ft), K += 6;
            }
            o.addGroup(g, K, D), g += K, d += G;
          }
        }
        copy(t) {
          return super.copy(t), this.parameters = Object.assign({}, t.parameters), this;
        }
        static fromJSON(t) {
          return new i7(t.width, t.height, t.depth, t.widthSegments, t.heightSegments, t.depthSegments);
        }
      };
      fr = class i8 extends wn {
        constructor(t = 1, e = 1, n = 1, s = 32, r = 1, a = false, o = 0, l = Math.PI * 2) {
          super(), this.type = "CylinderGeometry", this.parameters = { radiusTop: t, radiusBottom: e, height: n, radialSegments: s, heightSegments: r, openEnded: a, thetaStart: o, thetaLength: l };
          let c = this;
          s = Math.floor(s), r = Math.floor(r);
          let h = [], m = [], d = [], g = [], _ = 0, b = [], p = n / 2, f = 0;
          T(), a === false && (t > 0 && I(true), e > 0 && I(false)), this.setIndex(h), this.setAttribute("position", new Ae(m, 3)), this.setAttribute("normal", new Ae(d, 3)), this.setAttribute("uv", new Ae(g, 2));
          function T() {
            let A = new k(), w = new k(), S = 0, u = (e - t) / n;
            for (let y = 0; y <= r; y++) {
              let D = [], R = y / r, N = R * (e - t) + t;
              for (let O = 0; O <= s; O++) {
                let P = O / s, B = P * l + o, H = Math.sin(B), J = Math.cos(B);
                w.x = N * H, w.y = -R * n + p, w.z = N * J, m.push(w.x, w.y, w.z), A.set(H, u, J).normalize(), d.push(A.x, A.y, A.z), g.push(P, 1 - R), D.push(_++);
              }
              b.push(D);
            }
            for (let y = 0; y < s; y++) for (let D = 0; D < r; D++) {
              let R = b[D][y], N = b[D + 1][y], O = b[D + 1][y + 1], P = b[D][y + 1];
              (t > 0 || D !== 0) && (h.push(R, N, P), S += 3), (e > 0 || D !== r - 1) && (h.push(N, O, P), S += 3);
            }
            c.addGroup(f, S, 0), f += S;
          }
          function I(A) {
            let w = _, S = new Bt(), u = new k(), y = 0, D = A === true ? t : e, R = A === true ? 1 : -1;
            for (let O = 1; O <= s; O++) m.push(0, p * R, 0), d.push(0, R, 0), g.push(0.5, 0.5), _++;
            let N = _;
            for (let O = 0; O <= s; O++) {
              let B = O / s * l + o, H = Math.cos(B), J = Math.sin(B);
              u.x = D * J, u.y = p * R, u.z = D * H, m.push(u.x, u.y, u.z), d.push(0, R, 0), S.x = H * 0.5 + 0.5, S.y = J * 0.5 * R + 0.5, g.push(S.x, S.y), _++;
            }
            for (let O = 0; O < s; O++) {
              let P = w + O, B = N + O;
              A === true ? h.push(B, B + 1, P) : h.push(B + 1, B, P), y += 3;
            }
            c.addGroup(f, y, A === true ? 1 : 2), f += y;
          }
        }
        copy(t) {
          return super.copy(t), this.parameters = Object.assign({}, t.parameters), this;
        }
        static fromJSON(t) {
          return new i8(t.radiusTop, t.radiusBottom, t.height, t.radialSegments, t.heightSegments, t.openEnded, t.thetaStart, t.thetaLength);
        }
      };
      es = class i9 extends wn {
        constructor(t = 1, e = 1, n = 1, s = 1) {
          super(), this.type = "PlaneGeometry", this.parameters = { width: t, height: e, widthSegments: n, heightSegments: s };
          let r = t / 2, a = e / 2, o = Math.floor(n), l = Math.floor(s), c = o + 1, h = l + 1, m = t / o, d = e / l, g = [], _ = [], b = [], p = [];
          for (let f = 0; f < h; f++) {
            let T = f * d - a;
            for (let I = 0; I < c; I++) {
              let A = I * m - r;
              _.push(A, -T, 0), b.push(0, 0, 1), p.push(I / o), p.push(1 - f / l);
            }
          }
          for (let f = 0; f < l; f++) for (let T = 0; T < o; T++) {
            let I = T + c * f, A = T + c * (f + 1), w = T + 1 + c * (f + 1), S = T + 1 + c * f;
            g.push(I, A, S), g.push(A, w, S);
          }
          this.setIndex(g), this.setAttribute("position", new Ae(_, 3)), this.setAttribute("normal", new Ae(b, 3)), this.setAttribute("uv", new Ae(p, 2));
        }
        copy(t) {
          return super.copy(t), this.parameters = Object.assign({}, t.parameters), this;
        }
        static fromJSON(t) {
          return new i9(t.width, t.height, t.widthSegments, t.heightSegments);
        }
      };
      xc = { clone: ri, merge: be };
      Ph = `void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`;
      Lh = `void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`;
      pn = class extends On {
        constructor(t) {
          super(), this.isShaderMaterial = true, this.type = "ShaderMaterial", this.defines = {}, this.uniforms = {}, this.uniformsGroups = [], this.vertexShader = Ph, this.fragmentShader = Lh, this.linewidth = 1, this.wireframe = false, this.wireframeLinewidth = 1, this.fog = false, this.lights = false, this.clipping = false, this.forceSinglePass = true, this.extensions = { clipCullDistance: false, multiDraw: false }, this.defaultAttributeValues = { color: [1, 1, 1], uv: [0, 0], uv1: [0, 0] }, this.index0AttributeName = void 0, this.uniformsNeedUpdate = false, this.glslVersion = null, t !== void 0 && this.setValues(t);
        }
        copy(t) {
          return super.copy(t), this.fragmentShader = t.fragmentShader, this.vertexShader = t.vertexShader, this.uniforms = ri(t.uniforms), this.uniformsGroups = Ih(t.uniformsGroups), this.defines = Object.assign({}, t.defines), this.linewidth = t.linewidth, this.wireframe = t.wireframe, this.wireframeLinewidth = t.wireframeLinewidth, this.fog = t.fog, this.lights = t.lights, this.clipping = t.clipping, this.extensions = Object.assign({}, t.extensions), this.glslVersion = t.glslVersion, this.defaultAttributeValues = Object.assign({}, t.defaultAttributeValues), this.index0AttributeName = t.index0AttributeName, this.uniformsNeedUpdate = t.uniformsNeedUpdate, this;
        }
        toJSON(t) {
          let e = super.toJSON(t);
          e.glslVersion = this.glslVersion, e.uniforms = {};
          for (let s in this.uniforms) {
            let a = this.uniforms[s].value;
            a && a.isTexture ? e.uniforms[s] = { type: "t", value: a.toJSON(t).uuid } : a && a.isColor ? e.uniforms[s] = { type: "c", value: a.getHex() } : a && a.isVector2 ? e.uniforms[s] = { type: "v2", value: a.toArray() } : a && a.isVector3 ? e.uniforms[s] = { type: "v3", value: a.toArray() } : a && a.isVector4 ? e.uniforms[s] = { type: "v4", value: a.toArray() } : a && a.isMatrix3 ? e.uniforms[s] = { type: "m3", value: a.toArray() } : a && a.isMatrix4 ? e.uniforms[s] = { type: "m4", value: a.toArray() } : e.uniforms[s] = { value: a };
          }
          Object.keys(this.defines).length > 0 && (e.defines = this.defines), e.vertexShader = this.vertexShader, e.fragmentShader = this.fragmentShader, e.lights = this.lights, e.clipping = this.clipping;
          let n = {};
          for (let s in this.extensions) this.extensions[s] === true && (n[s] = true);
          return Object.keys(n).length > 0 && (e.extensions = n), e;
        }
        fromJSON(t, e) {
          if (super.fromJSON(t, e), t.uniforms !== void 0) for (let n in t.uniforms) {
            let s = t.uniforms[n];
            switch (this.uniforms[n] = {}, s.type) {
              case "t":
                this.uniforms[n].value = e[s.value] || null;
                break;
              case "c":
                this.uniforms[n].value = new kt().setHex(s.value);
                break;
              case "v2":
                this.uniforms[n].value = new Bt().fromArray(s.value);
                break;
              case "v3":
                this.uniforms[n].value = new k().fromArray(s.value);
                break;
              case "v4":
                this.uniforms[n].value = new jt().fromArray(s.value);
                break;
              case "m3":
                this.uniforms[n].value = new Lt().fromArray(s.value);
                break;
              case "m4":
                this.uniforms[n].value = new $t().fromArray(s.value);
                break;
              default:
                this.uniforms[n].value = s.value;
            }
          }
          if (t.defines !== void 0 && (this.defines = t.defines), t.vertexShader !== void 0 && (this.vertexShader = t.vertexShader), t.fragmentShader !== void 0 && (this.fragmentShader = t.fragmentShader), t.glslVersion !== void 0 && (this.glslVersion = t.glslVersion), t.extensions !== void 0) for (let n in t.extensions) this.extensions[n] = t.extensions[n];
          return t.lights !== void 0 && (this.lights = t.lights), t.clipping !== void 0 && (this.clipping = t.clipping), this;
        }
      };
      pr = class extends pn {
        constructor(t) {
          super(t), this.isRawShaderMaterial = true, this.type = "RawShaderMaterial";
        }
      };
      mr = class extends On {
        constructor(t) {
          super(), this.isMeshLambertMaterial = true, this.type = "MeshLambertMaterial", this.color = new kt(16777215), this.map = null, this.lightMap = null, this.lightMapIntensity = 1, this.aoMap = null, this.aoMapIntensity = 1, this.emissive = new kt(0), this.emissiveIntensity = 1, this.emissiveMap = null, this.bumpMap = null, this.bumpScale = 1, this.normalMap = null, this.normalMapType = _a, this.normalScale = new Bt(1, 1), this.displacementMap = null, this.displacementScale = 1, this.displacementBias = 0, this.specularMap = null, this.alphaMap = null, this.envMap = null, this.envMapRotation = new En(), this.combine = Lr, this.reflectivity = 1, this.envMapIntensity = 1, this.refractionRatio = 0.98, this.wireframe = false, this.wireframeLinewidth = 1, this.wireframeLinecap = "round", this.wireframeLinejoin = "round", this.flatShading = false, this.fog = true, this.setValues(t);
        }
        copy(t) {
          return super.copy(t), this.color.copy(t.color), this.map = t.map, this.lightMap = t.lightMap, this.lightMapIntensity = t.lightMapIntensity, this.aoMap = t.aoMap, this.aoMapIntensity = t.aoMapIntensity, this.emissive.copy(t.emissive), this.emissiveMap = t.emissiveMap, this.emissiveIntensity = t.emissiveIntensity, this.bumpMap = t.bumpMap, this.bumpScale = t.bumpScale, this.normalMap = t.normalMap, this.normalMapType = t.normalMapType, this.normalScale.copy(t.normalScale), this.displacementMap = t.displacementMap, this.displacementScale = t.displacementScale, this.displacementBias = t.displacementBias, this.specularMap = t.specularMap, this.alphaMap = t.alphaMap, this.envMap = t.envMap, this.envMapRotation.copy(t.envMapRotation), this.combine = t.combine, this.reflectivity = t.reflectivity, this.envMapIntensity = t.envMapIntensity, this.refractionRatio = t.refractionRatio, this.wireframe = t.wireframe, this.wireframeLinewidth = t.wireframeLinewidth, this.wireframeLinecap = t.wireframeLinecap, this.wireframeLinejoin = t.wireframeLinejoin, this.flatShading = t.flatShading, this.fog = t.fog, this;
        }
      };
      gr = class extends On {
        constructor(t) {
          super(), this.isMeshDepthMaterial = true, this.type = "MeshDepthMaterial", this.depthPacking = sc, this.map = null, this.alphaMap = null, this.displacementMap = null, this.displacementScale = 1, this.displacementBias = 0, this.wireframe = false, this.wireframeLinewidth = 1, this.setValues(t);
        }
        copy(t) {
          return super.copy(t), this.depthPacking = t.depthPacking, this.map = t.map, this.alphaMap = t.alphaMap, this.displacementMap = t.displacementMap, this.displacementScale = t.displacementScale, this.displacementBias = t.displacementBias, this.wireframe = t.wireframe, this.wireframeLinewidth = t.wireframeLinewidth, this;
        }
      };
      _r = class extends On {
        constructor(t) {
          super(), this.isMeshDistanceMaterial = true, this.type = "MeshDistanceMaterial", this.map = null, this.alphaMap = null, this.displacementMap = null, this.displacementScale = 1, this.displacementBias = 0, this.setValues(t);
        }
        copy(t) {
          return super.copy(t), this.map = t.map, this.alphaMap = t.alphaMap, this.displacementMap = t.displacementMap, this.displacementScale = t.displacementScale, this.displacementBias = t.displacementBias, this;
        }
      };
      zn = class {
        constructor(t, e, n, s) {
          this.parameterPositions = t, this._cachedIndex = 0, this.resultBuffer = s !== void 0 ? s : new e.constructor(n), this.sampleValues = e, this.valueSize = n, this.settings = null, this.DefaultSettings_ = {};
        }
        evaluate(t) {
          let e = this.parameterPositions, n = this._cachedIndex, s = e[n], r = e[n - 1];
          n: {
            t: {
              let a;
              e: {
                i: if (!(t < s)) {
                  for (let o = n + 2; ; ) {
                    if (s === void 0) {
                      if (t < r) break i;
                      return n = e.length, this._cachedIndex = n, this.copySampleValue_(n - 1);
                    }
                    if (n === o) break;
                    if (r = s, s = e[++n], t < s) break t;
                  }
                  a = e.length;
                  break e;
                }
                if (!(t >= r)) {
                  let o = e[1];
                  t < o && (n = 2, r = o);
                  for (let l = n - 2; ; ) {
                    if (r === void 0) return this._cachedIndex = 0, this.copySampleValue_(0);
                    if (n === l) break;
                    if (s = r, r = e[--n - 1], t >= r) break t;
                  }
                  a = n, n = 0;
                  break e;
                }
                break n;
              }
              for (; n < a; ) {
                let o = n + a >>> 1;
                t < e[o] ? a = o : n = o + 1;
              }
              if (s = e[n], r = e[n - 1], r === void 0) return this._cachedIndex = 0, this.copySampleValue_(0);
              if (s === void 0) return n = e.length, this._cachedIndex = n, this.copySampleValue_(n - 1);
            }
            this._cachedIndex = n, this.intervalChanged_(n, r, s);
          }
          return this.interpolate_(n, r, t, s);
        }
        getSettings_() {
          return this.settings || this.DefaultSettings_;
        }
        copySampleValue_(t) {
          let e = this.resultBuffer, n = this.sampleValues, s = this.valueSize, r = t * s;
          for (let a = 0; a !== s; ++a) e[a] = n[r + a];
          return e;
        }
        interpolate_() {
          throw new Error("THREE.Interpolant: Call to abstract method.");
        }
        intervalChanged_() {
        }
      };
      xr = class extends zn {
        constructor(t, e, n, s) {
          super(t, e, n, s), this._weightPrev = -0, this._offsetPrev = -0, this._weightNext = -0, this._offsetNext = -0, this.DefaultSettings_ = { endingStart: ja, endingEnd: ja };
        }
        intervalChanged_(t, e, n) {
          let s = this.parameterPositions, r = t - 2, a = t + 1, o = s[r], l = s[a];
          if (o === void 0) switch (this.getSettings_().endingStart) {
            case to:
              r = t, o = 2 * e - n;
              break;
            case eo:
              r = s.length - 2, o = e + s[r] - s[r + 1];
              break;
            default:
              r = t, o = n;
          }
          if (l === void 0) switch (this.getSettings_().endingEnd) {
            case to:
              a = t, l = 2 * n - e;
              break;
            case eo:
              a = 1, l = n + s[1] - s[0];
              break;
            default:
              a = t - 1, l = e;
          }
          let c = (n - e) * 0.5, h = this.valueSize;
          this._weightPrev = c / (e - o), this._weightNext = c / (l - n), this._offsetPrev = r * h, this._offsetNext = a * h;
        }
        interpolate_(t, e, n, s) {
          let r = this.resultBuffer, a = this.sampleValues, o = this.valueSize, l = t * o, c = l - o, h = this._offsetPrev, m = this._offsetNext, d = this._weightPrev, g = this._weightNext, _ = (n - e) / (s - e), b = _ * _, p = b * _, f = -d * p + 2 * d * b - d * _, T = (1 + d) * p + (-1.5 - 2 * d) * b + (-0.5 + d) * _ + 1, I = (-1 - g) * p + (1.5 + g) * b + 0.5 * _, A = g * p - g * b;
          for (let w = 0; w !== o; ++w) r[w] = f * a[h + w] + T * a[c + w] + I * a[l + w] + A * a[m + w];
          return r;
        }
      };
      vr = class extends zn {
        constructor(t, e, n, s) {
          super(t, e, n, s);
        }
        interpolate_(t, e, n, s) {
          let r = this.resultBuffer, a = this.sampleValues, o = this.valueSize, l = t * o, c = l - o, h = (n - e) / (s - e), m = 1 - h;
          for (let d = 0; d !== o; ++d) r[d] = a[c + d] * m + a[l + d] * h;
          return r;
        }
      };
      yr = class extends zn {
        constructor(t, e, n, s) {
          super(t, e, n, s);
        }
        interpolate_(t) {
          return this.copySampleValue_(t - 1);
        }
      };
      Mr = class extends zn {
        interpolate_(t, e, n, s) {
          let r = this.resultBuffer, a = this.sampleValues, o = this.valueSize, l = t * o, c = l - o, h = this.inTangents, m = this.outTangents;
          if (!h || !m) {
            let _ = (n - e) / (s - e), b = 1 - _;
            for (let p = 0; p !== o; ++p) r[p] = a[c + p] * b + a[l + p] * _;
            return r;
          }
          let d = o * 2, g = t - 1;
          for (let _ = 0; _ !== o; ++_) {
            let b = a[c + _], p = a[l + _], f = g * d + _ * 2, T = m[f], I = m[f + 1], A = t * d + _ * 2, w = h[A], S = h[A + 1], u = Nh(n, e, T, w, s);
            r[_] = vc(u, b, I, S, p);
          }
          return r;
        }
      };
      Oe = class {
        constructor(t, e, n, s) {
          if (t === void 0) throw new Error("THREE.KeyframeTrack: track name is undefined");
          if (e === void 0 || e.length === 0) throw new Error("THREE.KeyframeTrack: no keyframes in track named " + t);
          this.name = t, this.times = _i(e, this.TimeBufferType), this.values = _i(n, this.ValueBufferType), this.setInterpolation(s || this.DefaultInterpolation);
        }
        static toJSON(t) {
          let e = t.constructor, n;
          if (e.toJSON !== this.toJSON) n = e.toJSON(t);
          else {
            n = { name: t.name, times: _i(t.times, Array), values: _i(t.values, Array) };
            let s = t.getInterpolation();
            s !== t.DefaultInterpolation && (n.interpolation = s), Gs(t.settings) && (n.settings = { inTangents: _i(t.settings.inTangents, Array), outTangents: _i(t.settings.outTangents, Array) });
          }
          return n.type = t.ValueTypeName, n;
        }
        InterpolantFactoryMethodDiscrete(t) {
          return new yr(this.times, this.values, this.getValueSize(), t);
        }
        InterpolantFactoryMethodLinear(t) {
          return new vr(this.times, this.values, this.getValueSize(), t);
        }
        InterpolantFactoryMethodSmooth(t) {
          return new xr(this.times, this.values, this.getValueSize(), t);
        }
        InterpolantFactoryMethodBezier(t) {
          let e = new Mr(this.times, this.values, this.getValueSize(), t);
          return this.settings && (e.inTangents = this.settings.inTangents, e.outTangents = this.settings.outTangents), e;
        }
        setInterpolation(t) {
          let e;
          switch (t) {
            case Vi:
              e = this.InterpolantFactoryMethodDiscrete;
              break;
            case ir:
              e = this.InterpolantFactoryMethodLinear;
              break;
            case qs:
              e = this.InterpolantFactoryMethodSmooth;
              break;
            case Qa:
              e = this.InterpolantFactoryMethodBezier;
              break;
          }
          if (e === void 0) {
            let n = "unsupported interpolation for " + this.ValueTypeName + " keyframe track named " + this.name;
            if (this.createInterpolant === void 0) if (t !== this.DefaultInterpolation) this.setInterpolation(this.DefaultInterpolation);
            else throw new Error(n);
            return Pt("KeyframeTrack:", n), this;
          }
          return this.createInterpolant = e, this;
        }
        getInterpolation() {
          switch (this.createInterpolant) {
            case this.InterpolantFactoryMethodDiscrete:
              return Vi;
            case this.InterpolantFactoryMethodLinear:
              return ir;
            case this.InterpolantFactoryMethodSmooth:
              return qs;
            case this.InterpolantFactoryMethodBezier:
              return Qa;
          }
        }
        getValueSize() {
          return this.values.length / this.times.length;
        }
        shift(t) {
          if (t !== 0) {
            let e = this.times;
            for (let n = 0, s = e.length; n !== s; ++n) e[n] += t;
            Gs(this.settings) && (Rl(this.settings.inTangents, t), Rl(this.settings.outTangents, t));
          }
          return this;
        }
        scale(t) {
          if (t !== 1) {
            let e = this.times;
            for (let n = 0, s = e.length; n !== s; ++n) e[n] *= t;
            Gs(this.settings) && (Cl(this.settings.inTangents, t), Cl(this.settings.outTangents, t));
          }
          return this;
        }
        trim(t, e) {
          let n = this.times, s = n.length, r = 0, a = s - 1;
          for (; r !== s && n[r] < t; ) ++r;
          for (; a !== -1 && n[a] > e; ) --a;
          if (++a, r !== 0 || a !== s) {
            r >= a && (a = Math.max(a, 1), r = a - 1);
            let o = this.getValueSize();
            this.times = n.slice(r, a), this.values = this.values.slice(r * o, a * o);
          }
          return this;
        }
        validate() {
          let t = true, e = this.getValueSize();
          e - Math.floor(e) !== 0 && (Ct("KeyframeTrack: Invalid value size in track.", this), t = false);
          let n = this.times, s = this.values, r = n.length;
          r === 0 && (Ct("KeyframeTrack: Track is empty.", this), t = false);
          let a = null;
          for (let o = 0; o !== r; o++) {
            let l = n[o];
            if (typeof l == "number" && isNaN(l)) {
              Ct("KeyframeTrack: Time is not a valid number.", this, o, l), t = false;
              break;
            }
            if (a !== null && a > l) {
              Ct("KeyframeTrack: Out of order keys.", this, o, l, a), t = false;
              break;
            }
            a = l;
          }
          if (s !== void 0 && ah(s)) for (let o = 0, l = s.length; o !== l; ++o) {
            let c = s[o];
            if (isNaN(c)) {
              Ct("KeyframeTrack: Value is not a valid number.", this, o, c), t = false;
              break;
            }
          }
          return t;
        }
        optimize() {
          let t = this.times.slice(), e = this.values.slice(), n = this.getValueSize(), s = this.getInterpolation() === qs, r = t.length - 1, a = 1;
          for (let o = 1; o < r; ++o) {
            let l = false, c = t[o], h = t[o + 1];
            if (c !== h && (o !== 1 || c !== t[0])) if (s) l = true;
            else {
              let m = o * n, d = m - n, g = m + n;
              for (let _ = 0; _ !== n; ++_) {
                let b = e[m + _];
                if (b !== e[d + _] || b !== e[g + _]) {
                  l = true;
                  break;
                }
              }
            }
            if (l) {
              if (o !== a) {
                t[a] = t[o];
                let m = o * n, d = a * n;
                for (let g = 0; g !== n; ++g) e[d + g] = e[m + g];
              }
              ++a;
            }
          }
          if (r > 0) {
            t[a] = t[r];
            for (let o = r * n, l = a * n, c = 0; c !== n; ++c) e[l + c] = e[o + c];
            ++a;
          }
          return a !== t.length ? (this.times = t.slice(0, a), this.values = e.slice(0, a * n)) : (this.times = t, this.values = e), this;
        }
        clone() {
          let t = this.times.slice(), e = this.values.slice(), n = this.constructor, s = new n(this.name, t, e);
          return s.createInterpolant = this.createInterpolant, Gs(this.settings) && (s.settings = { inTangents: this.settings.inTangents.slice(), outTangents: this.settings.outTangents.slice() }), s;
        }
      };
      Oe.prototype.ValueTypeName = "";
      Oe.prototype.TimeBufferType = Float32Array;
      Oe.prototype.ValueBufferType = Float32Array;
      Oe.prototype.DefaultInterpolation = ir;
      kn = class extends Oe {
        constructor(t, e, n) {
          super(t, e, n);
        }
      };
      kn.prototype.ValueTypeName = "bool";
      kn.prototype.ValueBufferType = Array;
      kn.prototype.DefaultInterpolation = Vi;
      kn.prototype.InterpolantFactoryMethodLinear = void 0;
      kn.prototype.InterpolantFactoryMethodSmooth = void 0;
      Sr = class extends Oe {
        constructor(t, e, n, s) {
          super(t, e, n, s);
        }
      };
      Sr.prototype.ValueTypeName = "color";
      br = class extends Oe {
        constructor(t, e, n, s) {
          super(t, e, n, s);
        }
      };
      br.prototype.ValueTypeName = "number";
      Tr = class extends zn {
        constructor(t, e, n, s) {
          super(t, e, n, s);
        }
        interpolate_(t, e, n, s) {
          let r = this.resultBuffer, a = this.sampleValues, o = this.valueSize, l = (n - e) / (s - e), c = t * o;
          for (let h = c + o; c !== h; c += 4) dn.slerpFlat(r, 0, a, c - o, a, c, l);
          return r;
        }
      };
      ns = class extends Oe {
        constructor(t, e, n, s) {
          super(t, e, n, s);
        }
        InterpolantFactoryMethodLinear(t) {
          return new Tr(this.times, this.values, this.getValueSize(), t);
        }
      };
      ns.prototype.ValueTypeName = "quaternion";
      ns.prototype.InterpolantFactoryMethodSmooth = void 0;
      Vn = class extends Oe {
        constructor(t, e, n) {
          super(t, e, n);
        }
      };
      Vn.prototype.ValueTypeName = "string";
      Vn.prototype.ValueBufferType = Array;
      Vn.prototype.DefaultInterpolation = Vi;
      Vn.prototype.InterpolantFactoryMethodLinear = void 0;
      Vn.prototype.InterpolantFactoryMethodSmooth = void 0;
      Ar = class extends Oe {
        constructor(t, e, n, s) {
          super(t, e, n, s);
        }
      };
      Ar.prototype.ValueTypeName = "vector";
      Er = class {
        constructor(t, e, n) {
          let s = this, r = false, a = 0, o = 0, l, c = [];
          this.onStart = void 0, this.onLoad = t, this.onProgress = e, this.onError = n, this._abortController = null, this.itemStart = function(h) {
            o++, r === false && s.onStart !== void 0 && s.onStart(h, a, o), r = true;
          }, this.itemEnd = function(h) {
            a++, s.onProgress !== void 0 && s.onProgress(h, a, o), a === o && (r = false, s.onLoad !== void 0 && s.onLoad());
          }, this.itemError = function(h) {
            s.onError !== void 0 && s.onError(h);
          }, this.resolveURL = function(h) {
            return h = h.normalize("NFC"), l ? l(h) : h;
          }, this.setURLModifier = function(h) {
            return l = h, this;
          }, this.addHandler = function(h, m) {
            return c.push(h, m), this;
          }, this.removeHandler = function(h) {
            let m = c.indexOf(h);
            return m !== -1 && c.splice(m, 2), this;
          }, this.getHandler = function(h) {
            for (let m = 0, d = c.length; m < d; m += 2) {
              let g = c[m], _ = c[m + 1];
              if (g.global && (g.lastIndex = 0), g.test(h)) return _;
            }
            return null;
          }, this.abort = function() {
            return this.abortController.abort(), this._abortController = null, this;
          };
        }
        get abortController() {
          return this._abortController || (this._abortController = new AbortController()), this._abortController;
        }
      };
      yc = new Er();
      wr = class {
        constructor(t) {
          this.manager = t !== void 0 ? t : yc, this.crossOrigin = "anonymous", this.withCredentials = false, this.path = "", this.resourcePath = "", this.requestHeader = {}, this.priority = "auto", this.cache = "default", typeof __THREE_DEVTOOLS__ < "u" && __THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe", { detail: this }));
        }
        load() {
        }
        loadAsync(t, e) {
          let n = this;
          return new Promise(function(s, r) {
            n.load(t, s, e, r);
          });
        }
        parse() {
        }
        setCrossOrigin(t) {
          return this.crossOrigin = t, this;
        }
        setWithCredentials(t) {
          return this.withCredentials = t, this;
        }
        setPath(t) {
          return this.path = t, this;
        }
        setResourcePath(t) {
          return this.resourcePath = t, this;
        }
        setRequestHeader(t) {
          return this.requestHeader = t, this;
        }
        setPriority(t) {
          return this.priority = t, this;
        }
        setCache(t) {
          return this.cache = t, this;
        }
        abort() {
          return this;
        }
      };
      wr.DEFAULT_MATERIAL_NAME = "__DEFAULT";
      is = class extends Ce {
        static registerNode(t) {
          this.prototype._lightNode = t;
        }
        constructor(t, e = 1) {
          super(), this.isLight = true, this.type = "Light", this.color = new kt(t), this.intensity = e;
        }
        copy(t, e) {
          return super.copy(t, e), this.color.copy(t.color), this.intensity = t.intensity, this;
        }
        toJSON(t) {
          let e = super.toJSON(t);
          return e.object.color = this.color.getHex(), e.object.intensity = this.intensity, e;
        }
      };
      Rr = class extends is {
        constructor(t, e, n) {
          super(t, n), this.isHemisphereLight = true, this.type = "HemisphereLight", this.position.copy(Ce.DEFAULT_UP), this.updateMatrix(), this.groundColor = new kt(e);
        }
        copy(t, e) {
          return super.copy(t, e), this.groundColor.copy(t.groundColor), this;
        }
        toJSON(t) {
          let e = super.toJSON(t);
          return e.object.groundColor = this.groundColor.getHex(), e;
        }
      };
      Ka = new $t();
      Il = new k();
      Pl = new k();
      Cr = class {
        constructor(t) {
          this.camera = t, this.intensity = 1, this.bias = 0, this.biasNode = null, this.filterNode = null, this.shadowNode = null, this.normalBias = 0, this.radius = 1, this.blurSamples = 8, this.mapSize = new Bt(512, 512), this.mapType = Ie, this.map = null, this.mapPass = null, this.matrix = new $t(), this.autoUpdate = true, this.needsUpdate = false, this._frustum = new Bn(), this._frameExtents = new Bt(1, 1), this._viewportCount = 1, this._viewports = [new jt(0, 0, 1, 1)];
        }
        getViewportCount() {
          return this._viewportCount;
        }
        getCamera() {
          return this.camera;
        }
        getFrustum() {
          return this._frustum;
        }
        updateMatrices(t) {
          let e = this.camera;
          Il.setFromMatrixPosition(t.matrixWorld), e.position.copy(Il), Pl.setFromMatrixPosition(t.target.matrixWorld), e.lookAt(Pl), e.updateMatrixWorld(), this._updateMatrix(e, this.matrix, this._frustum);
        }
        _updateMatrix(t, e, n, s) {
          Ka.multiplyMatrices(t.projectionMatrix, t.matrixWorldInverse), n.setFromProjectionMatrix(Ka, t.coordinateSystem, t.reversedDepth);
          let r = this._frameExtents, a = s ? s.z / r.x : 1, o = s ? s.w / r.y : 1, l = s ? s.x / r.x : 0, c = s ? s.y / r.y : 0;
          t.coordinateSystem === Si || t.reversedDepth ? e.set(0.5 * a, 0, 0, 0.5 * a + l, 0, 0.5 * o, 0, 0.5 * o + c, 0, 0, 1, 0, 0, 0, 0, 1) : e.set(0.5 * a, 0, 0, 0.5 * a + l, 0, 0.5 * o, 0, 0.5 * o + c, 0, 0, 0.5, 0.5, 0, 0, 0, 1), e.multiply(Ka);
        }
        getViewport(t) {
          return this._viewports[t];
        }
        getFrameExtents() {
          return this._frameExtents;
        }
        dispose() {
          this.map && this.map.dispose(), this.mapPass && this.mapPass.dispose();
        }
        copy(t) {
          return this.camera = t.camera.clone(), this.intensity = t.intensity, this.bias = t.bias, this.radius = t.radius, this.autoUpdate = t.autoUpdate, this.needsUpdate = t.needsUpdate, this.normalBias = t.normalBias, this.blurSamples = t.blurSamples, this.mapSize.copy(t.mapSize), this.mapType = t.mapType, this.biasNode = t.biasNode, this.filterNode = t.filterNode, this;
        }
        clone() {
          return new this.constructor().copy(this);
        }
        toJSON() {
          let t = {};
          return t.intensity = this.intensity, t.bias = this.bias, t.normalBias = this.normalBias, t.radius = this.radius, t.autoUpdate = this.autoUpdate, t.blurSamples = this.blurSamples, t.mapSize = this.mapSize.toArray(), t.mapType = this.mapType, t.camera = this.camera.toJSON(false).object, delete t.camera.matrix, t;
        }
      };
      Hs = new k();
      Ws = new dn();
      on = new k();
      ss = class extends Ce {
        constructor() {
          super(), this.isCamera = true, this.type = "Camera", this.matrixWorldInverse = new $t(), this.projectionMatrix = new $t(), this.projectionMatrixInverse = new $t(), this.coordinateSystem = We, this._reversedDepth = false;
        }
        get reversedDepth() {
          return this._reversedDepth;
        }
        copy(t, e) {
          return super.copy(t, e), this.matrixWorldInverse.copy(t.matrixWorldInverse), this.projectionMatrix.copy(t.projectionMatrix), this.projectionMatrixInverse.copy(t.projectionMatrixInverse), this.coordinateSystem = t.coordinateSystem, this;
        }
        getWorldDirection(t) {
          return super.getWorldDirection(t).negate();
        }
        updateMatrixWorld(t) {
          super.updateMatrixWorld(t), this.matrixWorld.decompose(Hs, Ws, on), on.x === 1 && on.y === 1 && on.z === 1 ? this.matrixWorldInverse.copy(this.matrixWorld).invert() : this.matrixWorldInverse.compose(Hs, Ws, on.set(1, 1, 1)).invert();
        }
        updateWorldMatrix(t, e, n = false) {
          let s = super.updateWorldMatrix(t, e, n);
          return this.matrixWorld.decompose(Hs, Ws, on), on.x === 1 && on.y === 1 && on.z === 1 ? this.matrixWorldInverse.copy(this.matrixWorld).invert() : this.matrixWorldInverse.compose(Hs, Ws, on.set(1, 1, 1)).invert(), s;
        }
        clone() {
          return new this.constructor().copy(this);
        }
      };
      Un = new k();
      Ll = new Bt();
      Dl = new Bt();
      Ue = class extends ss {
        constructor(t = 50, e = 1, n = 0.1, s = 2e3) {
          super(), this.isPerspectiveCamera = true, this.type = "PerspectiveCamera", this.fov = t, this.zoom = 1, this.near = n, this.far = s, this.focus = 10, this.aspect = e, this.view = null, this.filmGauge = 35, this.filmOffset = 0, this.updateProjectionMatrix();
        }
        copy(t, e) {
          return super.copy(t, e), this.fov = t.fov, this.zoom = t.zoom, this.near = t.near, this.far = t.far, this.focus = t.focus, this.aspect = t.aspect, this.view = t.view === null ? null : Object.assign({}, t.view), this.filmGauge = t.filmGauge, this.filmOffset = t.filmOffset, this;
        }
        setFocalLength(t) {
          let e = 0.5 * this.getFilmHeight() / t;
          this.fov = sr * 2 * Math.atan(e), this.updateProjectionMatrix();
        }
        getFocalLength() {
          let t = Math.tan(Ra * 0.5 * this.fov);
          return 0.5 * this.getFilmHeight() / t;
        }
        getEffectiveFOV() {
          return sr * 2 * Math.atan(Math.tan(Ra * 0.5 * this.fov) / this.zoom);
        }
        getFilmWidth() {
          return this.filmGauge * Math.min(this.aspect, 1);
        }
        getFilmHeight() {
          return this.filmGauge / Math.max(this.aspect, 1);
        }
        getViewBounds(t, e, n) {
          Un.set(-1, -1, 0.5).applyMatrix4(this.projectionMatrixInverse), e.set(Un.x, Un.y).multiplyScalar(-t / Un.z), Un.set(1, 1, 0.5).applyMatrix4(this.projectionMatrixInverse), n.set(Un.x, Un.y).multiplyScalar(-t / Un.z);
        }
        getViewSize(t, e) {
          return this.getViewBounds(t, Ll, Dl), e.subVectors(Dl, Ll);
        }
        setViewOffset(t, e, n, s, r, a) {
          this.aspect = t / e, this.view === null && (this.view = { enabled: true, fullWidth: 1, fullHeight: 1, offsetX: 0, offsetY: 0, width: 1, height: 1 }), this.view.enabled = true, this.view.fullWidth = t, this.view.fullHeight = e, this.view.offsetX = n, this.view.offsetY = s, this.view.width = r, this.view.height = a, this.updateProjectionMatrix();
        }
        clearViewOffset() {
          this.view !== null && (this.view.enabled = false), this.updateProjectionMatrix();
        }
        updateProjectionMatrix() {
          let t = this.near, e = t * Math.tan(Ra * 0.5 * this.fov) / this.zoom, n = 2 * e, s = this.aspect * n, r = -0.5 * s, a = this.view;
          if (this.view !== null && this.view.enabled) {
            let l = a.fullWidth, c = a.fullHeight;
            r += a.offsetX * s / l, e -= a.offsetY * n / c, s *= a.width / l, n *= a.height / c;
          }
          let o = this.filmOffset;
          o !== 0 && (r += t * o / this.getFilmWidth()), this.projectionMatrix.makePerspective(r, r + s, e, e - n, t, this.far, this.coordinateSystem, this.reversedDepth), this.projectionMatrixInverse.copy(this.projectionMatrix).invert();
        }
        toJSON(t) {
          let e = super.toJSON(t);
          return e.object.fov = this.fov, e.object.zoom = this.zoom, e.object.near = this.near, e.object.far = this.far, e.object.focus = this.focus, e.object.aspect = this.aspect, this.view !== null && (e.object.view = Object.assign({}, this.view)), e.object.filmGauge = this.filmGauge, e.object.filmOffset = this.filmOffset, e;
        }
      };
      Ei = class extends ss {
        constructor(t = -1, e = 1, n = 1, s = -1, r = 0.1, a = 2e3) {
          super(), this.isOrthographicCamera = true, this.type = "OrthographicCamera", this.zoom = 1, this.view = null, this.left = t, this.right = e, this.top = n, this.bottom = s, this.near = r, this.far = a, this.updateProjectionMatrix();
        }
        copy(t, e) {
          return super.copy(t, e), this.left = t.left, this.right = t.right, this.top = t.top, this.bottom = t.bottom, this.near = t.near, this.far = t.far, this.zoom = t.zoom, this.view = t.view === null ? null : Object.assign({}, t.view), this;
        }
        setViewOffset(t, e, n, s, r, a) {
          this.view === null && (this.view = { enabled: true, fullWidth: 1, fullHeight: 1, offsetX: 0, offsetY: 0, width: 1, height: 1 }), this.view.enabled = true, this.view.fullWidth = t, this.view.fullHeight = e, this.view.offsetX = n, this.view.offsetY = s, this.view.width = r, this.view.height = a, this.updateProjectionMatrix();
        }
        clearViewOffset() {
          this.view !== null && (this.view.enabled = false), this.updateProjectionMatrix();
        }
        updateProjectionMatrix() {
          let t = (this.right - this.left) / (2 * this.zoom), e = (this.top - this.bottom) / (2 * this.zoom), n = (this.right + this.left) / 2, s = (this.top + this.bottom) / 2, r = n - t, a = n + t, o = s + e, l = s - e;
          if (this.view !== null && this.view.enabled) {
            let c = (this.right - this.left) / this.view.fullWidth / this.zoom, h = (this.top - this.bottom) / this.view.fullHeight / this.zoom;
            r += c * this.view.offsetX, a = r + c * this.view.width, o -= h * this.view.offsetY, l = o - h * this.view.height;
          }
          this.projectionMatrix.makeOrthographic(r, a, o, l, this.near, this.far, this.coordinateSystem, this.reversedDepth), this.projectionMatrixInverse.copy(this.projectionMatrix).invert();
        }
        toJSON(t) {
          let e = super.toJSON(t);
          return e.object.zoom = this.zoom, e.object.left = this.left, e.object.right = this.right, e.object.top = this.top, e.object.bottom = this.bottom, e.object.near = this.near, e.object.far = this.far, this.view !== null && (e.object.view = Object.assign({}, this.view)), e;
        }
      };
      no = class extends Cr {
        constructor() {
          super(new Ei(-5, 5, 5, -5, 0.5, 500)), this.isDirectionalLightShadow = true;
        }
      };
      Ir = class extends is {
        constructor(t, e) {
          super(t, e), this.isDirectionalLight = true, this.type = "DirectionalLight", this.position.copy(Ce.DEFAULT_UP), this.updateMatrix(), this.target = new Ce(), this.shadow = new no();
        }
        dispose() {
          super.dispose(), this.shadow.dispose();
        }
        copy(t, e) {
          return super.copy(t, e), this.target = t.target.clone(), this.shadow = t.shadow.clone(), this;
        }
        toJSON(t) {
          let e = super.toJSON(t);
          return e.object.shadow = this.shadow.toJSON(), e.object.target = this.target.uuid, e;
        }
      };
      xi = -90;
      vi = 1;
      wi = class extends Ce {
        constructor(t, e, n) {
          super(), this.type = "CubeCamera", this.renderTarget = n, this.coordinateSystem = null, this.activeMipmapLevel = 0;
          let s = new Ue(xi, vi, t, e);
          s.layers = this.layers, this.add(s);
          let r = new Ue(xi, vi, t, e);
          r.layers = this.layers, this.add(r);
          let a = new Ue(xi, vi, t, e);
          a.layers = this.layers, this.add(a);
          let o = new Ue(xi, vi, t, e);
          o.layers = this.layers, this.add(o);
          let l = new Ue(xi, vi, t, e);
          l.layers = this.layers, this.add(l);
          let c = new Ue(xi, vi, t, e);
          c.layers = this.layers, this.add(c);
        }
        updateCoordinateSystem() {
          let t = this.coordinateSystem, e = this.children.concat(), [n, s, r, a, o, l] = e;
          for (let c of e) this.remove(c);
          if (t === We) n.up.set(0, 1, 0), n.lookAt(1, 0, 0), s.up.set(0, 1, 0), s.lookAt(-1, 0, 0), r.up.set(0, 0, -1), r.lookAt(0, 1, 0), a.up.set(0, 0, 1), a.lookAt(0, -1, 0), o.up.set(0, 1, 0), o.lookAt(0, 0, 1), l.up.set(0, 1, 0), l.lookAt(0, 0, -1);
          else if (t === Si) n.up.set(0, -1, 0), n.lookAt(-1, 0, 0), s.up.set(0, -1, 0), s.lookAt(1, 0, 0), r.up.set(0, 0, 1), r.lookAt(0, 1, 0), a.up.set(0, 0, -1), a.lookAt(0, -1, 0), o.up.set(0, -1, 0), o.lookAt(0, 0, 1), l.up.set(0, -1, 0), l.lookAt(0, 0, -1);
          else throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: " + t);
          for (let c of e) this.add(c), c.updateMatrixWorld();
        }
        update(t, e) {
          this.parent === null && this.updateMatrixWorld();
          let { renderTarget: n, activeMipmapLevel: s } = this;
          this.coordinateSystem !== t.coordinateSystem && (this.coordinateSystem = t.coordinateSystem, this.updateCoordinateSystem());
          let [r, a, o, l, c, h] = this.children, m = t.getRenderTarget(), d = t.getActiveCubeFace(), g = t.getActiveMipmapLevel(), _ = t.xr.enabled;
          t.xr.enabled = false;
          let b = n.texture.mipmapsAutoUpdate;
          n.texture.mipmapsAutoUpdate = false;
          let p = false;
          t.isWebGLRenderer === true ? p = t.state.buffers.depth.getReversed() : p = t.reversedDepthBuffer, t.setRenderTarget(n, 0, s), p && t.autoClear === false && t.clearDepth(), t.render(e, r), t.setRenderTarget(n, 1, s), p && t.autoClear === false && t.clearDepth(), t.render(e, a), t.setRenderTarget(n, 2, s), p && t.autoClear === false && t.clearDepth(), t.render(e, o), t.setRenderTarget(n, 3, s), p && t.autoClear === false && t.clearDepth(), t.render(e, l), t.setRenderTarget(n, 4, s), p && t.autoClear === false && t.clearDepth(), t.render(e, c), n.texture.mipmapsAutoUpdate = b, t.setRenderTarget(n, 5, s), p && t.autoClear === false && t.clearDepth(), t.render(e, h), t.setRenderTarget(m, d, g), t.xr.enabled = _, n.texture.needsPMREMUpdate = true;
        }
      };
      Pr = class extends Ue {
        constructor(t = []) {
          super(), this.isArrayCamera = true, this.isMultiViewCamera = false, this.cameras = t, this.perCameraFrustumCulled = false;
        }
      };
      No = "\\[\\]\\.:\\/";
      Uh = new RegExp("[" + No + "]", "g");
      Uo = "[^" + No + "]";
      Fh = "[^" + No.replace("\\.", "") + "]";
      Oh = /((?:WC+[\/:])*)/.source.replace("WC", Uo);
      Bh = /(WCOD+)?/.source.replace("WCOD", Fh);
      zh = /(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC", Uo);
      kh = /\.(WC+)(?:\[(.+)\])?/.source.replace("WC", Uo);
      Vh = new RegExp("^" + Oh + Bh + zh + kh + "$");
      Gh = ["material", "materials", "bones", "map"];
      Xs = ["__proto__", "constructor", "prototype"];
      io = class {
        constructor(t, e, n) {
          let s = n || ee.parseTrackName(e);
          this._targetGroup = t, this._bindings = t.subscribe_(e, s);
        }
        getValue(t, e) {
          this.bind();
          let n = this._targetGroup.nCachedObjects_, s = this._bindings[n];
          s !== void 0 && s.getValue(t, e);
        }
        setValue(t, e) {
          let n = this._bindings;
          for (let s = this._targetGroup.nCachedObjects_, r = n.length; s !== r; ++s) n[s].setValue(t, e);
        }
        bind() {
          let t = this._bindings;
          for (let e = this._targetGroup.nCachedObjects_, n = t.length; e !== n; ++e) t[e].bind();
        }
        unbind() {
          let t = this._bindings;
          for (let e = this._targetGroup.nCachedObjects_, n = t.length; e !== n; ++e) t[e].unbind();
        }
      };
      ee = class i10 {
        constructor(t, e, n) {
          this.path = e, this.parsedPath = n || i10.parseTrackName(e), this.node = i10.findNode(t, this.parsedPath.nodeName), this.rootNode = t, this.getValue = this._getValue_unbound, this.setValue = this._setValue_unbound;
        }
        static create(t, e, n) {
          return t && t.isAnimationObjectGroup ? new i10.Composite(t, e, n) : new i10(t, e, n);
        }
        static sanitizeNodeName(t) {
          return t.replace(/\s/g, "_").replace(Uh, "");
        }
        static parseTrackName(t) {
          let e = Vh.exec(t);
          if (e === null) throw new Error("THREE.PropertyBinding: Cannot parse trackName: " + t);
          let n = { nodeName: e[2], objectName: e[3], objectIndex: e[4], propertyName: e[5], propertyIndex: e[6] }, s = n.nodeName && n.nodeName.lastIndexOf(".");
          if (s !== void 0 && s !== -1) {
            let r = n.nodeName.substring(s + 1);
            Gh.indexOf(r) !== -1 && (n.nodeName = n.nodeName.substring(0, s), n.objectName = r);
          }
          if (n.propertyName === null || n.propertyName.length === 0) throw new Error("THREE.PropertyBinding: can not parse propertyName from trackName: " + t);
          return n;
        }
        static findNode(t, e) {
          if (e === void 0 || e === "" || e === "." || e === -1 || e === t.name || e === t.uuid) return t;
          if (t.skeleton) {
            let n = t.skeleton.getBoneByName(e);
            if (n !== void 0) return n;
          }
          if (t.children) {
            let n = function(r) {
              for (let a = 0; a < r.length; a++) {
                let o = r[a];
                if (o.name === e || o.uuid === e) return o;
                let l = n(o.children);
                if (l) return l;
              }
              return null;
            }, s = n(t.children);
            if (s) return s;
          }
          return null;
        }
        _getValue_unavailable() {
        }
        _setValue_unavailable() {
        }
        _getValue_direct(t, e) {
          t[e] = this.targetObject[this.propertyName];
        }
        _getValue_array(t, e) {
          let n = this.resolvedProperty;
          for (let s = 0, r = n.length; s !== r; ++s) t[e++] = n[s];
        }
        _getValue_arrayElement(t, e) {
          t[e] = this.resolvedProperty[this.propertyIndex];
        }
        _getValue_toArray(t, e) {
          this.resolvedProperty.toArray(t, e);
        }
        _setValue_direct(t, e) {
          this.targetObject[this.propertyName] = t[e];
        }
        _setValue_direct_setNeedsUpdate(t, e) {
          this.targetObject[this.propertyName] = t[e], this.targetObject.needsUpdate = true;
        }
        _setValue_direct_setMatrixWorldNeedsUpdate(t, e) {
          this.targetObject[this.propertyName] = t[e], this.targetObject.matrixWorldNeedsUpdate = true;
        }
        _setValue_array(t, e) {
          let n = this.resolvedProperty;
          for (let s = 0, r = n.length; s !== r; ++s) n[s] = t[e++];
        }
        _setValue_array_setNeedsUpdate(t, e) {
          let n = this.resolvedProperty;
          for (let s = 0, r = n.length; s !== r; ++s) n[s] = t[e++];
          this.targetObject.needsUpdate = true;
        }
        _setValue_array_setMatrixWorldNeedsUpdate(t, e) {
          let n = this.resolvedProperty;
          for (let s = 0, r = n.length; s !== r; ++s) n[s] = t[e++];
          this.targetObject.matrixWorldNeedsUpdate = true;
        }
        _setValue_arrayElement(t, e) {
          this.resolvedProperty[this.propertyIndex] = t[e];
        }
        _setValue_arrayElement_setNeedsUpdate(t, e) {
          this.resolvedProperty[this.propertyIndex] = t[e], this.targetObject.needsUpdate = true;
        }
        _setValue_arrayElement_setMatrixWorldNeedsUpdate(t, e) {
          this.resolvedProperty[this.propertyIndex] = t[e], this.targetObject.matrixWorldNeedsUpdate = true;
        }
        _setValue_fromArray(t, e) {
          this.resolvedProperty.fromArray(t, e);
        }
        _setValue_fromArray_setNeedsUpdate(t, e) {
          this.resolvedProperty.fromArray(t, e), this.targetObject.needsUpdate = true;
        }
        _setValue_fromArray_setMatrixWorldNeedsUpdate(t, e) {
          this.resolvedProperty.fromArray(t, e), this.targetObject.matrixWorldNeedsUpdate = true;
        }
        _getValue_unbound(t, e) {
          this.bind(), this.getValue(t, e);
        }
        _setValue_unbound(t, e) {
          this.bind(), this.setValue(t, e);
        }
        bind() {
          let t = this.node, e = this.parsedPath, n = e.objectName, s = e.propertyName, r = e.propertyIndex;
          if (t || (t = i10.findNode(this.rootNode, e.nodeName), this.node = t), this.getValue = this._getValue_unavailable, this.setValue = this._setValue_unavailable, !t) {
            Pt("PropertyBinding: No target node found for track: " + this.path + ".");
            return;
          }
          if (Xs.includes(n) || Xs.includes(e.objectIndex) || Xs.includes(s) || Xs.includes(r)) {
            Ct("PropertyBinding: Can not bind to unsafe property for track: " + this.path + ".");
            return;
          }
          if (n) {
            let c = e.objectIndex;
            switch (n) {
              case "materials":
                if (!t.material) {
                  Ct("PropertyBinding: Can not bind to material as node does not have a material.", this);
                  return;
                }
                if (!t.material.materials) {
                  Ct("PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.", this);
                  return;
                }
                t = t.material.materials;
                break;
              case "bones":
                if (!t.skeleton) {
                  Ct("PropertyBinding: Can not bind to bones as node does not have a skeleton.", this);
                  return;
                }
                t = t.skeleton.bones;
                for (let h = 0; h < t.length; h++) if (t[h].name === c) {
                  c = h;
                  break;
                }
                break;
              case "map":
                if ("map" in t) {
                  t = t.map;
                  break;
                }
                if (!t.material) {
                  Ct("PropertyBinding: Can not bind to material as node does not have a material.", this);
                  return;
                }
                if (!t.material.map) {
                  Ct("PropertyBinding: Can not bind to material.map as node.material does not have a map.", this);
                  return;
                }
                t = t.material.map;
                break;
              default:
                if (t[n] === void 0) {
                  Ct("PropertyBinding: Can not bind to objectName of node undefined.", this);
                  return;
                }
                t = t[n];
            }
            if (c !== void 0) {
              if (t[c] === void 0) {
                Ct("PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.", this, t);
                return;
              }
              t = t[c];
            }
          }
          let a = t[s];
          if (a === void 0) {
            let c = e.nodeName;
            Ct("PropertyBinding: Trying to update property for track: " + c + "." + s + " but it wasn't found.", t);
            return;
          }
          let o = this.Versioning.None;
          this.targetObject = t, t.isMaterial === true ? o = this.Versioning.NeedsUpdate : t.isObject3D === true && (o = this.Versioning.MatrixWorldNeedsUpdate);
          let l = this.BindingType.Direct;
          if (r !== void 0) {
            if (s === "morphTargetInfluences") {
              if (!t.geometry) {
                Ct("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.", this);
                return;
              }
              if (!t.geometry.morphAttributes) {
                Ct("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.", this);
                return;
              }
              t.morphTargetDictionary[r] !== void 0 && (r = t.morphTargetDictionary[r]);
            }
            if (a[r] === void 0) {
              Ct("PropertyBinding: Trying to update property index for track: " + this.path + " but it wasn't found.", t);
              return;
            }
            l = this.BindingType.ArrayElement, this.resolvedProperty = a, this.propertyIndex = r;
          } else a.fromArray !== void 0 && a.toArray !== void 0 ? (l = this.BindingType.HasFromToArray, this.resolvedProperty = a) : Array.isArray(a) ? (l = this.BindingType.EntireArray, this.resolvedProperty = a) : this.propertyName = s;
          this.getValue = this.GetterByBindingType[l], this.setValue = this.SetterByBindingTypeAndVersioning[l][o];
        }
        unbind() {
          this.node = null, this.getValue = this._getValue_unbound, this.setValue = this._setValue_unbound;
        }
      };
      ee.Composite = io;
      ee.prototype.BindingType = { Direct: 0, EntireArray: 1, ArrayElement: 2, HasFromToArray: 3 };
      ee.prototype.Versioning = { None: 0, NeedsUpdate: 1, MatrixWorldNeedsUpdate: 2 };
      ee.prototype.GetterByBindingType = [ee.prototype._getValue_direct, ee.prototype._getValue_array, ee.prototype._getValue_arrayElement, ee.prototype._getValue_toArray];
      ee.prototype.SetterByBindingTypeAndVersioning = [[ee.prototype._setValue_direct, ee.prototype._setValue_direct_setNeedsUpdate, ee.prototype._setValue_direct_setMatrixWorldNeedsUpdate], [ee.prototype._setValue_array, ee.prototype._setValue_array_setNeedsUpdate, ee.prototype._setValue_array_setMatrixWorldNeedsUpdate], [ee.prototype._setValue_arrayElement, ee.prototype._setValue_arrayElement_setNeedsUpdate, ee.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate], [ee.prototype._setValue_fromArray, ee.prototype._setValue_fromArray_setNeedsUpdate, ee.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];
      Nm = new Float32Array(1);
      so = (_a7 = class {
        constructor(t, e, n, s) {
          this.elements = [1, 0, 0, 1], t !== void 0 && this.set(t, e, n, s);
        }
        identity() {
          return this.set(1, 0, 0, 1), this;
        }
        fromArray(t, e = 0) {
          for (let n = 0; n < 4; n++) this.elements[n] = t[n + e];
          return this;
        }
        set(t, e, n, s) {
          let r = this.elements;
          return r[0] = t, r[2] = e, r[1] = n, r[3] = s, this;
        }
      }, _a7.prototype.isMatrix2 = true, _a7);
      typeof __THREE_DEVTOOLS__ < "u" && __THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register", { detail: { revision: "188" } }));
      typeof window < "u" && (window.__THREE__ ? Pt("WARNING: Multiple instances of Three.js being imported.") : window.__THREE__ = "188");
      qh = `#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`;
      Yh = `#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`;
      Zh = `#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`;
      Jh = `#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`;
      $h = `#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`;
      Kh = `#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`;
      Qh = `#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	#if defined( STANDARD )
		reflectedLight.indirectDiffuse *= computeMultiBounceOcclusion( ambientOcclusion, material.diffuseContribution );
	#else
		reflectedLight.indirectDiffuse *= ambientOcclusion;
	#endif
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= computeSpecularOcclusion( saturate( dot( geometryClearcoatNormal, geometryViewDir ) ), ambientOcclusion, material.clearcoatRoughness );
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		float specularOcclusion = computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
		reflectedLight.indirectSpecular *= computeMultiBounceOcclusion( specularOcclusion, material.specularColorBlended );
	#endif
#endif`;
      jh = `#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`;
      tu = `#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec4 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 );
	}
#endif`;
      eu = `#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`;
      nu = `vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`;
      iu = `vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`;
      su = `float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`;
      ru = `#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`;
      au = `#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`;
      ou = `#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`;
      lu = `#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`;
      cu = `#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`;
      hu = `#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`;
      uu = `#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`;
      du = `#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`;
      fu = `#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`;
      pu = `#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec4( 1.0 );
#endif
#ifdef USE_COLOR_ALPHA
	vColor *= color;
#elif defined( USE_COLOR )
	vColor.rgb *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.rgb *= instanceColor.rgb;
#endif
#ifdef USE_BATCHING_COLOR
	vColor *= getBatchingColor( getIndirectIndex( gl_DrawID ) );
#endif`;
      mu = `#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
#define inverseTransformDirection transformDirectionByInverseViewMatrix
vec3 transformNormalByInverseViewMatrix( in vec3 normal, in mat4 viewMatrix ) {
	return normalize( ( vec4( normal, 0.0 ) * viewMatrix ).xyz );
}
vec3 transformDirectionByInverseViewMatrix( in vec3 dir, in mat4 viewMatrix ) {
	return normalize( ( vec4( dir, 0.0 ) * viewMatrix ).xyz );
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`;
      gu = `vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
#endif`;
      _u = `#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`;
      xu = `#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`;
      vu = `#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`;
      yu = `#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`;
      Mu = "gl_FragColor = linearToOutputTexel( gl_FragColor );";
      Su = `vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`;
      bu = `#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * reflectVec );
		#ifdef ENVMAP_BLENDING_MULTIPLY
			outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_MIX )
			outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_ADD )
			outgoingLight += envColor.xyz * specularStrength * reflectivity;
		#endif
	#endif
#endif`;
      Tu = `#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	uniform samplerCube envMap;
	#ifdef ENVMAP_TYPE_PMREM
		float roughnessToMip( const in float roughness ) {
			float r = clamp( roughness, 0.0, 1.0 );
			return ENVMAP_MAX_LOD * r * ( 2.0 - r );
		}
	#endif
#endif`;
      Au = `#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`;
      Eu = `#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`;
      wu = `#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`;
      Ru = `#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`;
      Cu = `#ifdef USE_FOG
	varying float vFogDepth;
#endif`;
      Iu = `#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`;
      Pu = `#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`;
      Lu = `#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( textureLod( gradientMap, coord, 0.0 ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`;
      Du = `#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`;
      Nu = `LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`;
      Uu = `varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`;
      Fu = `uniform bool receiveShadow;
uniform vec3 ambientLightColor;
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_SUN_LIGHTS > 0
	struct SunLight {
		vec3 direction;
		vec3 color;
	};
	uniform SunLight sunLights[ NUM_SUN_LIGHTS ];
	void getSunLightInfo( const in SunLight sunLight, out IncidentLight light ) {
		light.color = sunLight.color;
		light.direction = sunLight.direction;
		light.visible = true;
	}
#endif
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
	vec3 getHemisphereLightRadiance( const in HemisphereLight hemiLight, const in vec3 radianceVec, const in float roughness ) {
		float alpha = pow2( roughness );
		float t = 2.0 * alpha / ( 1.0 + alpha );
		float dotRL = dot( radianceVec, hemiLight.direction );
		float pixelHalfWidth = 0.5 * length( vec2( dFdx( dotRL ), dFdy( dotRL ) ) );
		float lobeWidth2 = pow2( t ) * ( 1.0 - pow2( dotRL ) );
		float upper = sqrt( pow2( dotRL + pixelHalfWidth ) + lobeWidth2 );
		float lower = sqrt( pow2( dotRL - pixelHalfWidth ) + lobeWidth2 );
		float hemiSpecularWeight = saturate( dotRL / max( upper + lower, 2e-4 ) + 0.5 );
		return mix( hemiLight.groundColor, hemiLight.skyColor, hemiSpecularWeight ) * RECIPROCAL_PI;
	}
#endif
vec3 getIndirectLightRadiance( const in vec3 lookupVec, const in vec3 lookupNormal, const in float roughness ) {
	vec3 radiance = getAmbientLightIrradiance( ambientLightColor ) * RECIPROCAL_PI;
	#if ( NUM_HEMI_LIGHTS > 0 )
		vec3 radianceVec = normalize( mix( lookupVec, lookupNormal, pow4( roughness ) ) );
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			radiance += getHemisphereLightRadiance( hemisphereLights[ i ], radianceVec, roughness );
		}
		#pragma unroll_loop_end
	#endif
	return radiance;
}
#include <lightprobes_pars_fragment>`;
      Ou = `#ifdef USE_ANISOTROPY
	vec3 getAnisotropyBentNormal( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
		vec3 bentNormal = cross( bitangent, viewDir );
		bentNormal = normalize( cross( bentNormal, bitangent ) );
		return normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
	}
#endif
#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * worldNormal, ENVMAP_MAX_LOD );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, pow4( roughness ) ) );
			reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_RETROREFLECTION
		vec3 getIBLRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
			#ifdef ENVMAP_TYPE_PMREM
				vec3 retroVec = normalize( mix( viewDir, normal, pow4( roughness ) ) );
				retroVec = transformDirectionByInverseViewMatrix( retroVec, viewMatrix );
				vec4 envMapColor = textureLod( envMap, envMapRotation * retroVec, roughnessToMip( roughness ) );
				return envMapColor.rgb * envMapIntensity;
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_PMREM
				return getIBLRadiance( viewDir, getAnisotropyBentNormal( viewDir, normal, roughness, bitangent, anisotropy ), roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
		#ifdef USE_RETROREFLECTION
			vec3 getIBLAnisotropyRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
				#ifdef ENVMAP_TYPE_PMREM
					return getIBLRetroRadiance( viewDir, getAnisotropyBentNormal( viewDir, normal, roughness, bitangent, anisotropy ), roughness );
				#else
					return vec3( 0.0 );
				#endif
			}
		#endif
	#endif
#endif`;
      Bu = `ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`;
      zu = `varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`;
      ku = `BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`;
      Vu = `varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`;
      Gu = `PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.diffuseContribution = diffuseColor.rgb * ( 1.0 - metalnessFactor );
material.metalness = metalnessFactor;
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.045 );
material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef USE_DIFFUSE_ROUGHNESS
	float diffuseRoughnessFactor = diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		diffuseRoughnessFactor *= texture2D( diffuseRoughnessMap, vDiffuseRoughnessMapUv ).r;
	#endif
	material.diffuseRoughness = saturate( diffuseRoughnessFactor );
#endif
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor;
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = vec3( 0.04 );
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.045 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_RETROREFLECTION
	material.retroreflectivity = retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.0001, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`;
      Hu = `uniform sampler2D dfgLUT;
struct PhysicalMaterial {
	vec3 diffuseColor;
	vec3 diffuseContribution;
	vec3 specularColor;
	vec3 specularColorBlended;
	float roughness;
	float metalness;
	float specularF90;
	float dispersion;
	vec2 dfg;
	vec3 multiScatteringCompensation;
	#ifdef USE_DIFFUSE_ROUGHNESS
		float diffuseRoughness;
	#endif
	#ifdef USE_RETROREFLECTION
		float retroreflectivity;
	#endif
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0Dielectric;
		vec3 iridescenceF0Metallic;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
#ifdef USE_DIFFUSE_ROUGHNESS
	const float EON_EPSILON = 1e-7;
	float FON_DirectionalAlbedo( const in float mu, const in float roughness, const in float A ) {
		float muComp = 1.0 - mu;
		float gOverPi = muComp * ( 0.0571085289 + muComp * ( 0.491881867 + muComp * ( - 0.332181442 + muComp * 0.0714429953 ) ) );
		return A * ( 1.0 + roughness * gOverPi );
	}
	vec3 BRDF_EON( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 diffuseColor, const in float roughness ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return BRDF_Lambert( rho );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float s = dot( lightDir, viewDir ) - dotNL * dotNV;
		float sOverT = ( s > 0.0 ) ? s / max( max( dotNL, dotNV ), EON_EPSILON ) : s;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		vec3 singleScatter = rho * RECIPROCAL_PI * A * ( 1.0 + roughness * sOverT );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		float albedoV = FON_DirectionalAlbedo( dotNV, roughness, A );
		float albedoL = FON_DirectionalAlbedo( dotNL, roughness, A );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		vec3 multiScatter = rhoMultiScatter * RECIPROCAL_PI
			* max( EON_EPSILON, 1.0 - albedoV )
			* max( EON_EPSILON, 1.0 - albedoL )
			/ max( EON_EPSILON, 1.0 - averageAlbedo );
		return singleScatter + multiScatter;
	}
	vec3 EON_DirectionalAlbedo( const in vec3 diffuseColor, const in float roughness, const in float dotNV ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return rho;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		float directionalAlbedo = FON_DirectionalAlbedo( dotNV, roughness, A );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		return rho * directionalAlbedo + rhoMultiScatter * ( 1.0 - directionalAlbedo );
	}
#endif
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		return 0.5 / max( gv + gl, EPSILON );
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = max( material.clearcoatRoughness, 0.045 );
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColorBlended;
	float f90 = material.specularF90;
	float roughness = max( material.roughness, 0.045 );
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float alphaT = max( material.alphaT, alpha );
		float V = V_GGX_SmithCorrelated_Anisotropic( alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transpose( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float rInv = 1.0 / ( roughness + 0.1 );
	float a = -1.9362 + 1.0678 * roughness + 0.4573 * r2 - 0.8469 * rInv;
	float b = -0.6014 + 0.5538 * roughness - 0.4670 * r2 - 0.1255 * rInv;
	float DG = exp( a * dotNV + b );
	return saturate( DG );
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	vec2 fab = textureLod( dfgLUT, vec2( roughness, dotNV ), 0.0 ).rg;
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec2 fab, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec2 fab, const in vec3 specularColor, const in float specularF90, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = textureLod( ltc_1, uv, 0.0 );
		vec4 t2 = textureLod( ltc_2, uv, 0.0 );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColorBlended * t2.x + ( material.specularF90 - material.specularColorBlended ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseContribution * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
		#ifdef USE_CLEARCOAT
			vec3 Ncc = geometryClearcoatNormal;
			vec2 uvClearcoat = LTC_Uv( Ncc, viewDir, material.clearcoatRoughness );
			vec4 t1Clearcoat = textureLod( ltc_1, uvClearcoat, 0.0 );
			vec4 t2Clearcoat = textureLod( ltc_2, uvClearcoat, 0.0 );
			mat3 mInvClearcoat = mat3(
				vec3( t1Clearcoat.x, 0, t1Clearcoat.y ),
				vec3(             0, 1,             0 ),
				vec3( t1Clearcoat.z, 0, t1Clearcoat.w )
			);
			vec3 fresnelClearcoat = material.clearcoatF0 * t2Clearcoat.x + ( material.clearcoatF90 - material.clearcoatF0 ) * t2Clearcoat.y;
			clearcoatSpecularDirect += lightColor * fresnelClearcoat * LTC_Evaluate( Ncc, viewDir, position, mInvClearcoat, rectCoords );
		#endif
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
 
 		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
 
 		float sheenAlbedoV = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
 		float sheenAlbedoL = IBLSheenBRDF( geometryNormal, directLight.direction, material.sheenRoughness );
 
 		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * max( sheenAlbedoV, sheenAlbedoL );
 
 		irradiance *= sheenEnergyComp;
 
 	#endif
	vec3 specularBRDF = BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	#ifdef USE_RETROREFLECTION
		vec3 retroViewDir = reflect( - geometryViewDir, geometryNormal );
		vec3 retroSpecularBRDF = BRDF_GGX( directLight.direction, retroViewDir, geometryNormal, material );
		specularBRDF = mix( specularBRDF, retroSpecularBRDF, saturate( material.retroreflectivity ) );
	#endif
	reflectedLight.directSpecular += irradiance * specularBRDF * material.multiScatteringCompensation;
	vec3 halfDir = normalize( directLight.direction + geometryViewDir );
	float dotVH = saturate( dot( geometryViewDir, halfDir ) );
	vec3 F = F_Schlick( material.specularColor, material.specularF90, dotVH );
	#ifdef USE_RETROREFLECTION
		vec3 retroHalfDir = normalize( directLight.direction + retroViewDir );
		float dotRetroVH = saturate( dot( retroViewDir, retroHalfDir ) );
		vec3 retroF = F_Schlick( material.specularColor, material.specularF90, dotRetroVH );
		F = mix( F, retroF, saturate( material.retroreflectivity ) );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		vec3 diffuseBRDF = BRDF_EON( directLight.direction, geometryViewDir, geometryNormal, material.diffuseColor, material.diffuseRoughness ) * ( 1.0 - material.metalness );
	#else
		vec3 diffuseBRDF = BRDF_Lambert( material.diffuseContribution );
	#endif
	reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScattering, multiScattering );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScattering, multiScattering );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		vec3 diffuseAlbedo = EON_DirectionalAlbedo( material.diffuseColor, material.diffuseRoughness, dotNV ) * ( 1.0 - material.metalness );
		vec3 diffuse = irradiance * RECIPROCAL_PI * diffuseAlbedo * ( 1.0 - singleScattering - multiScattering );
	#else
		vec3 diffuse = irradiance * BRDF_Lambert( material.diffuseContribution ) * ( 1.0 - singleScattering - multiScattering );
	#endif
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		sheenSpecularIndirect += irradiance * material.sheenColor * sheenAlbedo * RECIPROCAL_PI;
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		diffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectDiffuse += diffuse;
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	vec3 singleScatteringDielectric = vec3( 0.0 );
	vec3 multiScatteringDielectric = vec3( 0.0 );
	vec3 singleScatteringMetallic = vec3( 0.0 );
	vec3 multiScatteringMetallic = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscatteringIridescence( material.dfg, material.diffuseColor, material.specularF90, material.iridescence, material.iridescenceF0Metallic, singleScatteringMetallic, multiScatteringMetallic );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscattering( material.dfg, material.diffuseColor, material.specularF90, singleScatteringMetallic, multiScatteringMetallic );
	#endif
	vec3 singleScattering = mix( singleScatteringDielectric, singleScatteringMetallic, material.metalness );
	vec3 multiScattering = mix( multiScatteringDielectric, multiScatteringMetallic, material.metalness );
	vec3 indirectSpecular = radiance * ( singleScattering + multiScattering );
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		indirectSpecular *= sheenEnergyComp;
	#endif
	reflectedLight.indirectSpecular += indirectSpecular;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}
vec3 computeMultiBounceOcclusion( const in float visibility, const in vec3 albedo ) {
	vec3 a = 2.0404 * albedo - 0.3324;
	vec3 b = - 4.7951 * albedo + 0.6417;
	vec3 c = 2.7552 * albedo + 0.6903;
	return max( vec3( visibility ), ( ( visibility * a + b ) * visibility + c ) * visibility );
}`;
      Wu = `
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		vec3 iridescenceFresnelDielectric = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		vec3 iridescenceFresnelMetallic = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.diffuseColor );
		material.iridescenceFresnel = mix( iridescenceFresnelDielectric, iridescenceFresnelMetallic, material.metalness );
		material.iridescenceF0Dielectric = Schlick_to_F0( iridescenceFresnelDielectric, 1.0, dotNVi );
		material.iridescenceF0Metallic = Schlick_to_F0( iridescenceFresnelMetallic, 1.0, dotNVi );
	}
#endif
#ifdef STANDARD
	float dotNVms = saturate( dot( geometryNormal, geometryViewDir ) );
	material.dfg = textureLod( dfgLUT, vec2( material.roughness, dotNVms ), 0.0 ).rg;
	#if ( NUM_SUN_LIGHTS > 0 || NUM_DIR_LIGHTS > 0 || NUM_POINT_LIGHTS > 0 || NUM_SPOT_LIGHTS > 0 )
		float EssMs = material.dfg.x + material.dfg.y;
		material.multiScatteringCompensation = 1.0 + material.specularColorBlended * ( 1.0 / EssMs - 1.0 );
	#endif
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS ) && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SUN_LIGHTS > 0 ) && defined( RE_Direct )
	SunLight sunLight;
	#if defined( USE_SHADOWMAP ) && NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHTS; i ++ ) {
		sunLight = sunLights[ i ];
		getSunLightInfo( sunLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SUN_LIGHT_SHADOWS )
		sunLightShadow = sunLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getSunShadow( sunShadowMap[ i ], sunLightShadow, UNROLLED_LOOP_INDEX ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_LIGHT_PROBE_GRIDS > 0
		vec3 probeWorldPos = ( ( vec4( geometryPosition, 1.0 ) - viewMatrix[ 3 ] ) * viewMatrix ).xyz;
		vec3 probeWorldNormal = transformNormalByInverseViewMatrix( geometryNormal, viewMatrix );
		int probeGrid = - 1;
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( isInsideLightProbeGrid( probeWorldPos, probeWorldNormal, probesMin[ i ], probesMax[ i ], probesResolution[ i ] ) ) probeGrid = UNROLLED_LOOP_INDEX;
		}
		#pragma unroll_loop_end
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( probeGrid == UNROLLED_LOOP_INDEX ) irradiance += getLightProbeGridIrradiance( probesSH[ i ], probesMin[ i ], probesMax[ i ], probesResolution[ i ], probeWorldPos, probeWorldNormal ) * probesIntensity[ i ];
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		vec3 radianceNormal = getAnisotropyBentNormal( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		vec3 radianceNormal = geometryNormal;
	#endif
	vec3 radiance = getIndirectLightRadiance( reflect( - geometryViewDir, radianceNormal ), radianceNormal, material.roughness );
	#ifdef USE_RETROREFLECTION
		radiance = mix( radiance, getIndirectLightRadiance( geometryViewDir, radianceNormal, material.roughness ), saturate( material.retroreflectivity ) );
	#endif
	vec3 clearcoatRadiance = vec3( 0.0 );
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIndirectLightRadiance( reflect( - geometryViewDir, geometryClearcoatNormal ), geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`;
      Xu = `#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM )
		#if defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG )
			irradiance += getIBLIrradiance( geometryNormal );
		#endif
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		vec3 iblRadiance = getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		vec3 iblRadiance = getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_RETROREFLECTION
		#ifdef USE_ANISOTROPY
			vec3 retroIBLRadiance = getIBLAnisotropyRetroRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
		#else
			vec3 retroIBLRadiance = getIBLRetroRadiance( geometryViewDir, geometryNormal, material.roughness );
		#endif
		iblRadiance = mix( iblRadiance, retroIBLRadiance, saturate( material.retroreflectivity ) );
	#endif
	radiance += iblRadiance;
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`;
      qu = `#if defined( RE_IndirectDiffuse )
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`;
      Yu = `#if NUM_LIGHT_PROBE_GRIDS > 0
uniform highp sampler3D probesSH[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMin[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMax[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesResolution[ NUM_LIGHT_PROBE_GRIDS ];
uniform float probesIntensity[ NUM_LIGHT_PROBE_GRIDS ];
bool isInsideLightProbeGrid( vec3 worldPos, vec3 worldNormal, vec3 probesMin, vec3 probesMax, vec3 probesResolution ) {
	vec3 spacing = ( probesMax - probesMin ) / probesResolution;
	vec3 samplePos = worldPos + worldNormal * spacing * 0.5 * step( 1.5, probesResolution );
	vec3 margin = spacing * 0.01;
	return all( greaterThanEqual( samplePos, probesMin - margin ) ) && all( lessThanEqual( samplePos, probesMax + margin ) );
}
vec3 getLightProbeGridIrradiance( highp sampler3D probesSH, vec3 probesMin, vec3 probesMax, vec3 probesResolution, vec3 worldPos, vec3 worldNormal ) {
	vec3 res = probesResolution;
	vec3 gridRange = probesMax - probesMin;
	vec3 probeSpacing = gridRange / res;
	vec3 samplePos = worldPos + worldNormal * probeSpacing * 0.5;
	vec3 uvw = clamp( ( samplePos - probesMin ) / gridRange, 0.5 / res, 1.0 - 0.5 / res );
	float nz          = res.z;
	float paddedSlices = nz + 2.0;
	float atlasDepth  = 7.0 * paddedSlices;
	float uvZBase     = uvw.z * nz + 1.0;
	vec4 s0 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase                       ) / atlasDepth ), 0.0 );
	vec4 s1 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase +       paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s2 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 2.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s3 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 3.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s4 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 4.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s5 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 5.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s6 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 6.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec3 c0 = s0.xyz;
	vec3 c1 = vec3( s0.w, s1.xy );
	vec3 c2 = vec3( s1.zw, s2.x );
	vec3 c3 = s2.yzw;
	vec3 c4 = s3.xyz;
	vec3 c5 = vec3( s3.w, s4.xy );
	vec3 c6 = vec3( s4.zw, s5.x );
	vec3 c7 = s5.yzw;
	vec3 c8 = s6.xyz;
	float x = worldNormal.x, y = worldNormal.y, z = worldNormal.z;
	vec3 result = c0 * 0.886227;
	result += c1 * 2.0 * 0.511664 * y;
	result += c2 * 2.0 * 0.511664 * z;
	result += c3 * 2.0 * 0.511664 * x;
	result += c4 * 2.0 * 0.429043 * x * y;
	result += c5 * 2.0 * 0.429043 * y * z;
	result += c6 * ( 0.743125 * z * z - 0.247708 );
	result += c7 * 2.0 * 0.429043 * x * z;
	result += c8 * 0.429043 * ( x * x - y * y );
	return max( result, vec3( 0.0 ) );
}
#endif`;
      Zu = `#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`;
      Ju = `#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`;
      $u = `#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`;
      Ku = `#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`;
      Qu = `#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`;
      ju = `#ifdef USE_MAP
	uniform sampler2D map;
#endif`;
      td = `#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`;
      ed = `#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`;
      nd = `float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`;
      id = `#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`;
      sd = `#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`;
      rd = `#if defined( USE_MORPHCOLORS )
	#if defined( USE_COLOR_ALPHA )
		vColor *= morphTargetBaseInfluence;
	#elif defined( USE_COLOR )
		vColor.rgb *= morphTargetBaseInfluence;
	#endif
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor.rgb += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`;
      ad = `#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`;
      od = `#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`;
      ld = `#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`;
      cd = `float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#ifdef DOUBLE_SIDED
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#ifdef DOUBLE_SIDED
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`;
      hd = `#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#if defined( USE_PACKED_NORMALMAP )
		mapN = vec3( mapN.xy, sqrt( saturate( 1.0 - dot( mapN.xy, mapN.xy ) ) ) );
	#endif
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`;
      ud = `#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`;
      dd = `#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`;
      fd = `#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`;
      pd = `#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`;
      md = `#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`;
      gd = `#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`;
      _d = `#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`;
      xd = `#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`;
      vd = `#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`;
      yd = `vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	#ifdef USE_REVERSED_DEPTH_BUFFER
	
		return depth * ( far - near ) - far;
	#else
		return depth * ( near - far ) - near;
	#endif
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	
	#ifdef USE_REVERSED_DEPTH_BUFFER
		return ( near * far ) / ( ( near - far ) * depth - near );
	#else
		return ( near * far ) / ( ( far - near ) * depth - far );
	#endif
}`;
      Md = `#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`;
      Sd = `vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`;
      bd = `#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`;
      Td = `#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`;
      Ad = `float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`;
      Ed = `#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`;
      wd = `#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		#define SUN_LIGHT_CASCADES 2
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#else
			uniform sampler2D sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#endif
		uniform mat4 sunShadowMatrix[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		uniform vec4 sunShadowCascade[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
		struct SunLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SunLightShadow sunLightShadows[ NUM_SUN_LIGHT_SHADOWS ];
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#else
			uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#endif
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#else
			uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#endif
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform samplerCubeShadow pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#elif defined( SHADOWMAP_TYPE_BASIC )
			uniform samplerCube pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#endif
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float interleavedGradientNoise( vec2 position ) {
			return fract( 52.9829189 * fract( dot( position, vec2( 0.06711056, 0.00583715 ) ) ) );
		}
		vec2 vogelDiskSample( int sampleIndex, int samplesCount, float phi ) {
			const float goldenAngle = 2.399963229728653;
			float r = sqrt( ( float( sampleIndex ) + 0.5 ) / float( samplesCount ) );
			float theta = float( sampleIndex ) * goldenAngle + phi;
			return vec2( cos( theta ), sin( theta ) ) * r;
		}
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float getShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
				vec2 radius = shadowRadius * texelSize;
				float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
				shadow = (
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 0, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 1, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 2, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 3, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 4, 5, phi ) * radius, shadowCoord.z ) )
				) * 0.2;
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#elif defined( SHADOWMAP_TYPE_VSM )
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 distribution = textureLod( shadowMap, shadowCoord.xy, 0.0 ).rg;
				float mean = distribution.x;
				float variance = distribution.y * distribution.y;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					float hard_shadow = step( mean, shadowCoord.z );
				#else
					float hard_shadow = step( shadowCoord.z, mean );
				#endif
				
				if ( hard_shadow == 1.0 ) {
					shadow = 1.0;
				} else {
					variance = max( variance, 0.0000001 );
					float d = shadowCoord.z - mean;
					float p_max = variance / ( variance + d * d );
					p_max = clamp( ( p_max - 0.3 ) / 0.65, 0.0, 1.0 );
					shadow = max( hard_shadow, p_max );
				}
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#else
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				float depth = textureLod( shadowMap, shadowCoord.xy, 0.0 ).r;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					shadow = step( depth, shadowCoord.z );
				#else
					shadow = step( shadowCoord.z, depth );
				#endif
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#endif
	#if NUM_SUN_LIGHT_SHADOWS > 0
		float getSunShadow(
			#if defined( SHADOWMAP_TYPE_PCF )
				sampler2DShadow shadowMap,
			#else
				sampler2D shadowMap,
			#endif
			SunLightShadow sunLightShadow,
			int shadowIndex
		) {
			vec4 shadowWorldPosition = vec4( vSunShadowWorldPosition.xyz + vSunShadowWorldNormal * sunLightShadow.shadowNormalBias, 1.0 );
			float viewDepth = vSunShadowWorldPosition.w;
			int cascadeOffset = shadowIndex * SUN_LIGHT_CASCADES;
			float shadow = 1.0;
			for ( int i = SUN_LIGHT_CASCADES - 1; i >= 0; i -- ) {
				vec4 cascade = sunShadowCascade[ cascadeOffset + i ];
				if ( viewDepth >= cascade.x && viewDepth < cascade.y ) {
					float cascadeShadow = getShadow(
						shadowMap,
						sunLightShadow.shadowMapSize,
						sunLightShadow.shadowIntensity,
						sunLightShadow.shadowBias,
						sunLightShadow.shadowRadius,
						sunShadowMatrix[ cascadeOffset + i ] * shadowWorldPosition
					);
					shadow = mix( cascadeShadow, shadow, smoothstep( cascade.z, cascade.y, viewDepth ) );
				}
			}
			return shadow;
		}
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	#if defined( SHADOWMAP_TYPE_PCF )
	float getPointShadow( samplerCubeShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 bd3D = normalize( lightToPosition );
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float lightDistance = length( lightToPosition );
			float depthRange = shadowCameraFar - shadowCameraNear;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				float depthA = - shadowCameraNear / depthRange - shadowBias;
				float depthB = shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#else
				float depthA = shadowCameraFar / depthRange + shadowBias;
				float depthB = - shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#endif
			float texelSize = shadowRadius / shadowMapSize.x;
			vec3 absDir = abs( bd3D );
			vec3 tangent = absDir.x > absDir.z ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 );
			tangent = normalize( cross( bd3D, tangent ) );
			vec3 bitangent = cross( bd3D, tangent );
			float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
			shadow = 0.0;
			for ( int i = 0; i < 5; i ++ ) {
				vec2 offset = vogelDiskSample( i, 5, phi );
				vec3 direction = bd3D + ( tangent * offset.x + bitangent * offset.y ) * texelSize;
				vec3 absDirection = abs( direction );
				float dp = depthA + depthB / max( max( absDirection.x, absDirection.y ), absDirection.z );
				shadow += texture( shadowMap, vec4( direction, dp ) );
			}
			shadow *= 0.2;
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#elif defined( SHADOWMAP_TYPE_BASIC )
	float getPointShadow( samplerCube shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float dp = ( shadowCameraFar * ( viewSpaceZ - shadowCameraNear ) ) / ( viewSpaceZ * ( shadowCameraFar - shadowCameraNear ) );
			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			float depth = textureLod( shadowMap, bd3D, 0.0 ).r;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				depth = 1.0 - depth;
			#endif
			shadow = step( dp, depth );
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#endif
	#endif
#endif`;
      Rd = `#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`;
      Cd = `#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	#ifdef HAS_NORMAL
		vec3 shadowWorldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
	#else
		vec3 shadowWorldNormal = vec3( 0.0 );
	#endif
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_SUN_LIGHT_SHADOWS > 0
		vSunShadowWorldPosition = vec4( worldPosition.xyz, - mvPosition.z );
		vSunShadowWorldNormal = shadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`;
      Id = `float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHT_SHADOWS; i ++ ) {
		sunLight = sunLightShadows[ i ];
		shadow *= receiveShadow ? getSunShadow( sunShadowMap[ i ], sunLight, UNROLLED_LOOP_INDEX ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0 && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`;
      Pd = `#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`;
      Ld = `#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`;
      Dd = `#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`;
      Nd = `#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`;
      Ud = `float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`;
      Fd = `#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`;
      Od = `#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`;
      Bd = `#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`;
      zd = `#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseContribution, material.specularColorBlended, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`;
      kd = `#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		#else
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`;
      Vd = `#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`;
      Gd = `#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	uniform mat3 diffuseRoughnessMapTransform;
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`;
      Hd = `#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	vDiffuseRoughnessMapUv = ( diffuseRoughnessMapTransform * vec3( DIFFUSE_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`;
      Wd = `#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`;
      Xd = `varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`;
      qd = `uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`;
      Yd = `varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`;
      Zd = `uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <envmap_common_pars_fragment>
#ifndef ENVMAP_TYPE_PMREM
vec3 cubeDirection( int axis, float side, vec2 uv ) {
	vec3 d = vec3( 2.0 * uv - 1.0, side );
	return axis == 0 ? d.zxy : axis == 1 ? d.yzx : d;
}
vec4 sampleBlurred( vec3 direction ) {
	vec3 a = abs( direction );
	int axis = a.x > a.z && a.x > a.y ? 0 : a.z > a.y ? 2 : 1;
	vec3 d = direction / max( max( a.x, a.y ), a.z );
	float side = d[ axis ];
	vec2 uv = 0.5 * ( axis == 0 ? d.yz : axis == 1 ? d.zx : d.xy ) + 0.5;
	float size = float( textureSize( envMap, 0 ).x );
	vec2 p = uv * size - 0.5;
	vec2 i = floor( p );
	vec2 f = p - i;
	vec2 s1 = ( 1.0 + f * ( 3.0 + f * ( 3.0 - 2.0 * f ) ) ) / 6.0;
	vec2 s0 = 1.0 - s1;
	vec2 q = 1.0 - f;
	vec2 t0 = ( i + 0.5 - q * q * q / ( 6.0 * s0 ) ) / size;
	vec2 t1 = ( i + 1.5 + f * f * f / ( 6.0 * s1 ) ) / size;
	return mix(
		mix( textureCube( envMap, cubeDirection( axis, side, t0 ) ), textureCube( envMap, cubeDirection( axis, side, vec2( t1.x, t0.y ) ) ), s1.x ),
		mix( textureCube( envMap, cubeDirection( axis, side, vec2( t0.x, t1.y ) ) ), textureCube( envMap, cubeDirection( axis, side, t1 ) ), s1.x ),
		s1.y
	);
}
#endif
void main() {
	#ifdef ENVMAP_TYPE_PMREM
		vec4 texColor = textureLod( envMap, backgroundRotation * vWorldDirection, roughnessToMip( backgroundBlurriness ) );
	#else
		vec3 direction = backgroundRotation * vWorldDirection;
		vec4 texColor;
		if ( backgroundBlurriness > 0.0 ) {
			texColor = sampleBlurred( direction );
		} else {
			texColor = textureCube( envMap, direction );
		}
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`;
      Jd = `varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`;
      $d = `uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`;
      Kd = `#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`;
      Qd = `#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	#ifdef USE_REVERSED_DEPTH_BUFFER
		float fragCoordZ = vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ];
	#else
		float fragCoordZ = 0.5 * vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ] + 0.5;
	#endif
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`;
      jd = `#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`;
      tf = `#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = vec4( dist, 0.0, 0.0, 1.0 );
}`;
      ef = `varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`;
      nf = `uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`;
      sf = `uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`;
      rf = `uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`;
      af = `#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`;
      of = `uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`;
      lf = `#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`;
      cf = `#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`;
      hf = `#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`;
      uf = `#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`;
      df = `#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`;
      ff = `#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( normalize( normal ) * 0.5 + 0.5, diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`;
      pf = `#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`;
      mf = `#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`;
      gf = `#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`;
      _f = `#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DIFFUSE_ROUGHNESS
	uniform float diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		uniform sampler2D diffuseRoughnessMap;
	#endif
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_RETROREFLECTION
	uniform float retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
 
		outgoingLight = outgoingLight + sheenSpecularDirect + sheenSpecularIndirect;
 
 	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`;
      xf = `#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`;
      vf = `#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`;
      yf = `uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`;
      Mf = `uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`;
      Sf = `#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`;
      bf = `uniform vec3 color;
uniform float opacity;
#include <common>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`;
      Tf = `uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`;
      Af = `uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`;
      Ot = { alphahash_fragment: qh, alphahash_pars_fragment: Yh, alphamap_fragment: Zh, alphamap_pars_fragment: Jh, alphatest_fragment: $h, alphatest_pars_fragment: Kh, aomap_fragment: Qh, aomap_pars_fragment: jh, batching_pars_vertex: tu, batching_vertex: eu, begin_vertex: nu, beginnormal_vertex: iu, bsdfs: su, iridescence_fragment: ru, bumpmap_pars_fragment: au, clipping_planes_fragment: ou, clipping_planes_pars_fragment: lu, clipping_planes_pars_vertex: cu, clipping_planes_vertex: hu, color_fragment: uu, color_pars_fragment: du, color_pars_vertex: fu, color_vertex: pu, common: mu, defaultnormal_vertex: gu, displacementmap_pars_vertex: _u, displacementmap_vertex: xu, emissivemap_fragment: vu, emissivemap_pars_fragment: yu, colorspace_fragment: Mu, colorspace_pars_fragment: Su, envmap_fragment: bu, envmap_common_pars_fragment: Tu, envmap_pars_fragment: Au, envmap_pars_vertex: Eu, envmap_physical_pars_fragment: Ou, envmap_vertex: wu, fog_vertex: Ru, fog_pars_vertex: Cu, fog_fragment: Iu, fog_pars_fragment: Pu, gradientmap_pars_fragment: Lu, lightmap_pars_fragment: Du, lights_lambert_fragment: Nu, lights_lambert_pars_fragment: Uu, lights_pars_begin: Fu, lights_toon_fragment: Bu, lights_toon_pars_fragment: zu, lights_phong_fragment: ku, lights_phong_pars_fragment: Vu, lights_physical_fragment: Gu, lights_physical_pars_fragment: Hu, lights_fragment_begin: Wu, lights_fragment_maps: Xu, lights_fragment_end: qu, lightprobes_pars_fragment: Yu, logdepthbuf_fragment: Zu, logdepthbuf_pars_fragment: Ju, logdepthbuf_pars_vertex: $u, logdepthbuf_vertex: Ku, map_fragment: Qu, map_pars_fragment: ju, map_particle_fragment: td, map_particle_pars_fragment: ed, metalnessmap_fragment: nd, metalnessmap_pars_fragment: id, morphinstance_vertex: sd, morphcolor_vertex: rd, morphnormal_vertex: ad, morphtarget_pars_vertex: od, morphtarget_vertex: ld, normal_fragment_begin: cd, normal_fragment_maps: hd, normal_pars_fragment: ud, normal_pars_vertex: dd, normal_vertex: fd, normalmap_pars_fragment: pd, clearcoat_normal_fragment_begin: md, clearcoat_normal_fragment_maps: gd, clearcoat_pars_fragment: _d, iridescence_pars_fragment: xd, opaque_fragment: vd, packing: yd, premultiplied_alpha_fragment: Md, project_vertex: Sd, dithering_fragment: bd, dithering_pars_fragment: Td, roughnessmap_fragment: Ad, roughnessmap_pars_fragment: Ed, shadowmap_pars_fragment: wd, shadowmap_pars_vertex: Rd, shadowmap_vertex: Cd, shadowmask_pars_fragment: Id, skinbase_vertex: Pd, skinning_pars_vertex: Ld, skinning_vertex: Dd, skinnormal_vertex: Nd, specularmap_fragment: Ud, specularmap_pars_fragment: Fd, tonemapping_fragment: Od, tonemapping_pars_fragment: Bd, transmission_fragment: zd, transmission_pars_fragment: kd, uv_pars_fragment: Vd, uv_pars_vertex: Gd, uv_vertex: Hd, worldpos_vertex: Wd, background_vert: Xd, background_frag: qd, backgroundCube_vert: Yd, backgroundCube_frag: Zd, cube_vert: Jd, cube_frag: $d, depth_vert: Kd, depth_frag: Qd, distance_vert: jd, distance_frag: tf, equirect_vert: ef, equirect_frag: nf, linedashed_vert: sf, linedashed_frag: rf, meshbasic_vert: af, meshbasic_frag: of, meshlambert_vert: lf, meshlambert_frag: cf, meshmatcap_vert: hf, meshmatcap_frag: uf, meshnormal_vert: df, meshnormal_frag: ff, meshphong_vert: pf, meshphong_frag: mf, meshphysical_vert: gf, meshphysical_frag: _f, meshtoon_vert: xf, meshtoon_frag: vf, points_vert: yf, points_frag: Mf, shadow_vert: Sf, shadow_frag: bf, sprite_vert: Tf, sprite_frag: Af };
      _s = class extends Fe {
        constructor(t = 1, e = {}) {
          super(t, t, e), this.isWebGLCubeRenderTarget = true;
          let n = { width: t, height: t, depth: 1 }, s = [n, n, n, n, n, n];
          this.texture = new Qi(s), this._setTextureOptions(e), this.texture.isRenderTargetTexture = true;
        }
        fromEquirectangularTexture(t, e) {
          this.texture.type = e.type, this.texture.colorSpace = e.colorSpace, this.texture.generateMipmaps = e.generateMipmaps, this.texture.minFilter = e.minFilter, this.texture.magFilter = e.magFilter;
          let n = { uniforms: { tEquirect: { value: null } }, vertexShader: `

				varying vec3 vWorldDirection;

				vec3 transformDirection( in vec3 dir, in mat4 matrix ) {

					return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );

				}

				void main() {

					vWorldDirection = transformDirection( position, modelMatrix );

					#include <begin_vertex>
					#include <project_vertex>

				}
			`, fragmentShader: `

				uniform sampler2D tEquirect;

				varying vec3 vWorldDirection;

				#include <common>

				void main() {

					vec3 direction = normalize( vWorldDirection );

					vec2 sampleUV = equirectUv( direction );

					gl_FragColor = texture2D( tEquirect, sampleUV );

				}
			` }, s = new ti(5, 5, 5), r = new pn({ name: "CubemapFromEquirect", uniforms: ri(n.uniforms), vertexShader: n.vertexShader, fragmentShader: n.fragmentShader, side: we, blending: ei });
          r.uniforms.tEquirect.value = e;
          let a = new Xe(s, r), o = e.minFilter;
          return e.minFilter === ii && (e.minFilter = Ee), new wi(1, 10, this).update(t, a), e.minFilter = o, a.geometry.dispose(), a.material.dispose(), this;
        }
        clear(t, e = true, n = true, s = true) {
          let r = t.getRenderTarget();
          for (let a = 0; a < 6; a++) t.setRenderTarget(this, a), t.clear(e, n, s);
          t.setRenderTarget(r);
        }
      };
      Ma = class {
        constructor(t, e) {
          this._renderer = t, this._name = e, this._cubeCamera = new wi(1, 10, null), this._boxMesh = new Xe(new ti(5, 5, 5), null), this._cubemapMaterial = null, this._equirectMaterial = null;
        }
        fromTexture(t, e) {
          let n;
          return t.mapping === Cn || t.mapping === Hn ? (this._cubemapMaterial === null && (this._cubemapMaterial = Sc(this._name)), n = this._cubemapMaterial, n.uniforms.flipEnvMap.value = t.isRenderTargetTexture === false ? -1 : 1) : (this._equirectMaterial === null && (this._equirectMaterial = Mc(this._name)), n = this._equirectMaterial), n.uniforms.envMap.value = t, this.render(e, 0, n), e;
        }
        render(t, e, n) {
          let s = this._boxMesh, r = this._cubeCamera;
          s.material = n, r.renderTarget = t, r.activeMipmapLevel = e;
          let a = t.width >> e;
          t.viewport.set(0, 0, a, a), r.update(this._renderer, s), t.viewport.set(0, 0, t.width, t.height);
        }
        compileCubemapShader() {
          this._cubemapMaterial === null && (this._cubemapMaterial = Sc(this._name), this._compileMaterial(this._cubemapMaterial));
        }
        compileEquirectangularShader() {
          this._equirectMaterial === null && (this._equirectMaterial = Mc(this._name), this._compileMaterial(this._equirectMaterial));
        }
        dispose() {
          this._cubemapMaterial !== null && this._cubemapMaterial.dispose(), this._equirectMaterial !== null && this._equirectMaterial.dispose(), this._boxMesh.geometry.dispose();
        }
        _compileMaterial(t) {
          this._boxMesh.material = t, this._renderer.compile(this._boxMesh, this._cubeCamera.children[0]);
        }
      };
      Ef = 256;
      bc = 256;
      wf = 512;
      zo = class {
        constructor(t) {
          this._cubeMapGenerator = new Ma(t, "BackgroundBlur"), this._sourceTarget = null, this._blurMaterial = null;
        }
        fromTexture(t, e, n = null) {
          let s = e * 9 - 1, r = (s < 0 ? Math.max(s + 1, 0) : Math.pow(2, s)) / 64, a = Math.min(Math.max(xa(6 / r), 16), Ef), o = Math.min(2 * a, bc), l = 2 / o, c = 2 / a, h = Math.max(Math.sqrt(Math.max(r * r - c * c / 3 - l * l / 6, 0)), 0.25 * c);
          n !== null && n.width !== a && (n.dispose(), n = null), n === null && (n = Sa(a, false, false), n.texture.minFilter = Ee);
          let m = this._getSourceTarget(t);
          this._blurMaterial === null && (this._blurMaterial = Rf());
          let d = this._blurMaterial.uniforms;
          return d.envMap.value = m.texture, d.falloff.value = -0.5 / (h * h), d.level.value = Math.log2(m.width / o), d.sourceSize.value = o, d.radius.value = a > 16 ? Math.ceil(4 * h / l) : 0, this._cubeMapGenerator.render(n, 0, this._blurMaterial), n;
        }
        dispose() {
          this._sourceTarget !== null && this._sourceTarget.dispose(), this._blurMaterial !== null && this._blurMaterial.dispose(), this._cubeMapGenerator.dispose();
        }
        _getSourceTarget(t) {
          let e = t.image, s = t.mapping === Cn || t.mapping === Hn ? e[0].width || e[0].image.width : e.width / 8, r = Math.min(Math.max(xa(s), bc), wf);
          return this._sourceTarget !== null && this._sourceTarget.width !== r && (this._sourceTarget.dispose(), this._sourceTarget = null), this._sourceTarget === null && (this._sourceTarget = Sa(r, true, false)), this._cubeMapGenerator.fromTexture(t, this._sourceTarget), this._sourceTarget;
        }
      };
      dt = { common: { diffuse: { value: new kt(16777215) }, opacity: { value: 1 }, map: { value: null }, mapTransform: { value: new Lt() }, alphaMap: { value: null }, alphaMapTransform: { value: new Lt() }, alphaTest: { value: 0 } }, specularmap: { specularMap: { value: null }, specularMapTransform: { value: new Lt() } }, envmap: { envMap: { value: null }, envMapRotation: { value: new Lt() }, reflectivity: { value: 1 }, ior: { value: 1.5 }, refractionRatio: { value: 0.98 }, dfgLUT: { value: null } }, aomap: { aoMap: { value: null }, aoMapIntensity: { value: 1 }, aoMapTransform: { value: new Lt() } }, lightmap: { lightMap: { value: null }, lightMapIntensity: { value: 1 }, lightMapTransform: { value: new Lt() } }, bumpmap: { bumpMap: { value: null }, bumpMapTransform: { value: new Lt() }, bumpScale: { value: 1 } }, normalmap: { normalMap: { value: null }, normalMapTransform: { value: new Lt() }, normalScale: { value: new Bt(1, 1) } }, displacementmap: { displacementMap: { value: null }, displacementMapTransform: { value: new Lt() }, displacementScale: { value: 1 }, displacementBias: { value: 0 } }, emissivemap: { emissiveMap: { value: null }, emissiveMapTransform: { value: new Lt() } }, metalnessmap: { metalnessMap: { value: null }, metalnessMapTransform: { value: new Lt() } }, roughnessmap: { roughnessMap: { value: null }, roughnessMapTransform: { value: new Lt() } }, gradientmap: { gradientMap: { value: null } }, fog: { fogDensity: { value: 25e-5 }, fogNear: { value: 1 }, fogFar: { value: 2e3 }, fogColor: { value: new kt(16777215) } }, lights: { ambientLightColor: { value: [] }, sunLights: { value: [], properties: { direction: {}, color: {} } }, sunLightShadows: { value: [], properties: { shadowIntensity: 1, shadowBias: {}, shadowNormalBias: {}, shadowRadius: {}, shadowMapSize: {} } }, sunShadowMatrix: { value: [] }, sunShadowCascade: { value: [] }, directionalLights: { value: [], properties: { direction: {}, color: {} } }, directionalLightShadows: { value: [], properties: { shadowIntensity: 1, shadowBias: {}, shadowNormalBias: {}, shadowRadius: {}, shadowMapSize: {} } }, directionalShadowMatrix: { value: [] }, spotLights: { value: [], properties: { color: {}, position: {}, direction: {}, distance: {}, coneCos: {}, penumbraCos: {}, decay: {} } }, spotLightShadows: { value: [], properties: { shadowIntensity: 1, shadowBias: {}, shadowNormalBias: {}, shadowRadius: {}, shadowMapSize: {} } }, spotLightMap: { value: [] }, spotLightMatrix: { value: [] }, pointLights: { value: [], properties: { color: {}, position: {}, decay: {}, distance: {} } }, pointLightShadows: { value: [], properties: { shadowIntensity: 1, shadowBias: {}, shadowNormalBias: {}, shadowRadius: {}, shadowMapSize: {}, shadowCameraNear: {}, shadowCameraFar: {} } }, pointShadowMatrix: { value: [] }, hemisphereLights: { value: [], properties: { direction: {}, skyColor: {}, groundColor: {} } }, rectAreaLights: { value: [], properties: { color: {}, position: {}, width: {}, height: {} } }, ltc_1: { value: null }, ltc_2: { value: null }, probesSH: { value: [] }, probesMin: { value: [] }, probesMax: { value: [] }, probesResolution: { value: [] }, probesIntensity: { value: [] } }, points: { diffuse: { value: new kt(16777215) }, opacity: { value: 1 }, size: { value: 1 }, scale: { value: 1 }, map: { value: null }, alphaMap: { value: null }, alphaMapTransform: { value: new Lt() }, alphaTest: { value: 0 }, uvTransform: { value: new Lt() } }, sprite: { diffuse: { value: new kt(16777215) }, opacity: { value: 1 }, center: { value: new Bt(0.5, 0.5) }, rotation: { value: 0 }, map: { value: null }, mapTransform: { value: new Lt() }, alphaMap: { value: null }, alphaMapTransform: { value: new Lt() }, alphaTest: { value: 0 } } };
      vn = { basic: { uniforms: be([dt.common, dt.specularmap, dt.envmap, dt.aomap, dt.lightmap, dt.fog]), vertexShader: Ot.meshbasic_vert, fragmentShader: Ot.meshbasic_frag }, lambert: { uniforms: be([dt.common, dt.specularmap, dt.envmap, dt.aomap, dt.lightmap, dt.emissivemap, dt.bumpmap, dt.normalmap, dt.displacementmap, dt.fog, dt.lights, { emissive: { value: new kt(0) }, envMapIntensity: { value: 1 } }]), vertexShader: Ot.meshlambert_vert, fragmentShader: Ot.meshlambert_frag }, phong: { uniforms: be([dt.common, dt.specularmap, dt.envmap, dt.aomap, dt.lightmap, dt.emissivemap, dt.bumpmap, dt.normalmap, dt.displacementmap, dt.fog, dt.lights, { emissive: { value: new kt(0) }, specular: { value: new kt(1118481) }, shininess: { value: 30 }, envMapIntensity: { value: 1 } }]), vertexShader: Ot.meshphong_vert, fragmentShader: Ot.meshphong_frag }, standard: { uniforms: be([dt.common, dt.envmap, dt.aomap, dt.lightmap, dt.emissivemap, dt.bumpmap, dt.normalmap, dt.displacementmap, dt.roughnessmap, dt.metalnessmap, dt.fog, dt.lights, { emissive: { value: new kt(0) }, roughness: { value: 1 }, metalness: { value: 0 }, envMapIntensity: { value: 1 } }]), vertexShader: Ot.meshphysical_vert, fragmentShader: Ot.meshphysical_frag }, toon: { uniforms: be([dt.common, dt.aomap, dt.lightmap, dt.emissivemap, dt.bumpmap, dt.normalmap, dt.displacementmap, dt.gradientmap, dt.fog, dt.lights, { emissive: { value: new kt(0) } }]), vertexShader: Ot.meshtoon_vert, fragmentShader: Ot.meshtoon_frag }, matcap: { uniforms: be([dt.common, dt.bumpmap, dt.normalmap, dt.displacementmap, dt.fog, { matcap: { value: null } }]), vertexShader: Ot.meshmatcap_vert, fragmentShader: Ot.meshmatcap_frag }, points: { uniforms: be([dt.points, dt.fog]), vertexShader: Ot.points_vert, fragmentShader: Ot.points_frag }, dashed: { uniforms: be([dt.common, dt.fog, { scale: { value: 1 }, dashSize: { value: 1 }, totalSize: { value: 2 } }]), vertexShader: Ot.linedashed_vert, fragmentShader: Ot.linedashed_frag }, depth: { uniforms: be([dt.common, dt.displacementmap]), vertexShader: Ot.depth_vert, fragmentShader: Ot.depth_frag }, normal: { uniforms: be([dt.common, dt.bumpmap, dt.normalmap, dt.displacementmap, { opacity: { value: 1 } }]), vertexShader: Ot.meshnormal_vert, fragmentShader: Ot.meshnormal_frag }, sprite: { uniforms: be([dt.sprite, dt.fog]), vertexShader: Ot.sprite_vert, fragmentShader: Ot.sprite_frag }, background: { uniforms: { uvTransform: { value: new Lt() }, t2D: { value: null }, backgroundIntensity: { value: 1 } }, vertexShader: Ot.background_vert, fragmentShader: Ot.background_frag }, backgroundCube: { uniforms: { envMap: { value: null }, backgroundBlurriness: { value: 0 }, backgroundIntensity: { value: 1 }, backgroundRotation: { value: new Lt() } }, vertexShader: Ot.backgroundCube_vert, fragmentShader: Ot.backgroundCube_frag }, cube: { uniforms: { tCube: { value: null }, tFlip: { value: -1 }, opacity: { value: 1 } }, vertexShader: Ot.cube_vert, fragmentShader: Ot.cube_frag }, equirect: { uniforms: { tEquirect: { value: null } }, vertexShader: Ot.equirect_vert, fragmentShader: Ot.equirect_frag }, distance: { uniforms: be([dt.common, dt.displacementmap, { referencePosition: { value: new k() }, nearDistance: { value: 1 }, farDistance: { value: 1e3 } }]), vertexShader: Ot.distance_vert, fragmentShader: Ot.distance_frag }, shadow: { uniforms: be([dt.lights, dt.fog, { color: { value: new kt(0) }, opacity: { value: 1 } }]), vertexShader: Ot.shadow_vert, fragmentShader: Ot.shadow_frag } };
      vn.physical = { uniforms: be([vn.standard.uniforms, { clearcoat: { value: 0 }, clearcoatMap: { value: null }, clearcoatMapTransform: { value: new Lt() }, clearcoatNormalMap: { value: null }, clearcoatNormalMapTransform: { value: new Lt() }, clearcoatNormalScale: { value: new Bt(1, 1) }, clearcoatRoughness: { value: 0 }, clearcoatRoughnessMap: { value: null }, clearcoatRoughnessMapTransform: { value: new Lt() }, diffuseRoughness: { value: 0 }, diffuseRoughnessMap: { value: null }, diffuseRoughnessMapTransform: { value: new Lt() }, dispersion: { value: 0 }, retroreflectivity: { value: 0 }, iridescence: { value: 0 }, iridescenceMap: { value: null }, iridescenceMapTransform: { value: new Lt() }, iridescenceIOR: { value: 1.3 }, iridescenceThicknessMinimum: { value: 100 }, iridescenceThicknessMaximum: { value: 400 }, iridescenceThicknessMap: { value: null }, iridescenceThicknessMapTransform: { value: new Lt() }, sheen: { value: 0 }, sheenColor: { value: new kt(0) }, sheenColorMap: { value: null }, sheenColorMapTransform: { value: new Lt() }, sheenRoughness: { value: 1 }, sheenRoughnessMap: { value: null }, sheenRoughnessMapTransform: { value: new Lt() }, transmission: { value: 0 }, transmissionMap: { value: null }, transmissionMapTransform: { value: new Lt() }, transmissionSamplerSize: { value: new Bt() }, transmissionSamplerMap: { value: null }, thickness: { value: 0 }, thicknessMap: { value: null }, thicknessMapTransform: { value: new Lt() }, attenuationDistance: { value: 0 }, attenuationColor: { value: new kt(0) }, specularColor: { value: new kt(1, 1, 1) }, specularColorMap: { value: null }, specularColorMapTransform: { value: new Lt() }, specularIntensity: { value: 1 }, specularIntensityMap: { value: null }, specularIntensityMapTransform: { value: new Lt() }, anisotropyVector: { value: new Bt() }, anisotropyMap: { value: null }, anisotropyMapTransform: { value: new Lt() } }]), vertexShader: Ot.meshphysical_vert, fragmentShader: Ot.meshphysical_frag };
      va = { r: 0, b: 0, g: 0 };
      Cf = new $t();
      Hc = new Lt();
      Hc.set(-1, 0, 0, 0, 1, 0, 0, 0, 1);
      Tc = 256;
      Uf = 3;
      Ff = 20;
      Wc = 256;
      Xc = 16;
      Of = 3;
      Bf = new k();
      zf = new kt();
      ba = class i11 {
        constructor(t) {
          this._renderer = t, this._cubeSize = 0, this._sourceTarget = null, this._cubeMapGenerator = new Ma(t, "PMREM"), this._blurMaterial = null, this._ggxMaterial = null, this._integrationMaterial = null;
        }
        fromScene(t, e = 0, n = 0.1, s = 100, r = {}) {
          let { size: a = 256, position: o = Bf } = r, l = this._renderer;
          this._setSize(a);
          let c = this._allocateTarget(), h = this._getSourceTarget(true);
          e > 0 && (h.texture.mipmapsAutoUpdate = false);
          let m = l.autoClear, d = l.autoClearColor, g = l.autoClearDepth, _ = l.autoClearStencil, b = t.background;
          l.autoClear = true, l.autoClearColor = true, l.autoClearDepth = true, l.autoClearStencil = true, b === null && (t.background = l.getClearColor(zf));
          let p = new wi(n, s, h);
          return p.position.copy(o), p.update(l, t), l.autoClear = m, l.autoClearColor = d, l.autoClearDepth = g, l.autoClearStencil = _, t.background = b, e > 0 && (h.texture.mipmapsAutoUpdate = true, this._blur(c, e)), this._applyPMREM(c), c;
        }
        fromEquirectangular(t, e = null) {
          return this._fromTexture(t, e);
        }
        fromCubemap(t, e = null) {
          return this._fromTexture(t, e);
        }
        compileCubemapShader() {
          this._cubeMapGenerator.compileCubemapShader();
        }
        compileEquirectangularShader() {
          this._cubeMapGenerator.compileEquirectangularShader();
        }
        dispose() {
          this._sourceTarget !== null && this._sourceTarget.dispose(), this._blurMaterial !== null && this._blurMaterial.dispose(), this._ggxMaterial !== null && this._ggxMaterial.dispose(), this._integrationMaterial !== null && this._integrationMaterial.dispose(), this._cubeMapGenerator.dispose();
        }
        static lodToRoughness(t, e) {
          return e > 0 ? 1 - Math.sqrt(1 - t / e) : 0;
        }
        _setSize(t) {
          this._cubeSize = Math.max(Tc, xa(t));
        }
        _fromTexture(t, e) {
          t.mapping === Cn || t.mapping === Hn ? this._setSize(t.image.length === 0 ? Tc : t.image[0].width || t.image[0].image.width) : this._setSize(t.image.width / 4);
          let n = e || this._allocateTarget();
          return this._cubeMapGenerator.fromTexture(t, this._getSourceTarget()), this._applyPMREM(n), n;
        }
        _allocateTarget() {
          let t = this._cubeSize, e = Sa(t, false, false), n = Math.log2(t) - Uf;
          for (let s = 0; s <= n; s++) e.texture.mipmaps.push({ width: t >> s, height: t >> s });
          return e.texture.name = "PMREM", e.texture.isPMREMTexture = true, e;
        }
        _getSourceTarget(t = false) {
          let e = this._cubeSize, n = this._sourceTarget;
          return (n === null || n.width !== e || t && n.depthBuffer === false) && (n !== null && n.dispose(), this._sourceTarget = Sa(e, true, t)), this._sourceTarget;
        }
        _applyPMREM(t) {
          this._ggxMaterial === null && (this._ggxMaterial = kf(), this._integrationMaterial = Vf());
          let e = this._cubeSize, n = t.texture.mipmaps.length - 1, s = this._ggxMaterial.uniforms;
          s.envMap.value = this._sourceTarget.texture;
          let r = this._integrationMaterial.uniforms;
          r.envMap.value = this._sourceTarget.texture, r.sourceLod.value = Math.log2(e / Xc);
          for (let a = 0; a <= n; a++) {
            let o = i11.lodToRoughness(a, n);
            if (a > n - Of) r.roughness.value = o, this._cubeMapGenerator.render(t, a, this._integrationMaterial);
            else {
              let l = o > 0 ? Math.log2(e) + 0.5 * Math.log2(6 / (Wc * Math.pow(o, 4))) + 0.5 : 0;
              s.roughness.value = o, s.lodBias.value = l, this._cubeMapGenerator.render(t, a, this._ggxMaterial);
            }
          }
        }
        _blur(t, e) {
          this._blurMaterial === null && (this._blurMaterial = Gf());
          let n = this._blurMaterial, s = n.uniforms, r = this._sourceTarget;
          s.sigma.value = Math.min(e, Math.PI) / Math.SQRT2, s.envMap.value = r.texture, this._cubeMapGenerator.render(t, 0, n), s.envMap.value = t.texture, this._cubeMapGenerator.render(r, 0, n);
        }
      };
      $f = { [uo]: "LINEAR_TONE_MAPPING", [fo]: "REINHARD_TONE_MAPPING", [po]: "CINEON_TONE_MAPPING", [mo]: "ACES_FILMIC_TONE_MAPPING", [_o]: "AGX_TONE_MAPPING", [xo]: "NEUTRAL_TONE_MAPPING", [go]: "CUSTOM_TONE_MAPPING" };
      qc = new Re();
      Yc = new Rn(1, 1);
      Zc = new ji(1);
      Jc = new Xi();
      $c = new or();
      Kc = new Qi();
      Ac = [];
      Ec = [];
      wc = new Float32Array(16);
      Rc = new Float32Array(9);
      Cc = new Float32Array(4);
      ko = class {
        constructor(t, e, n) {
          this.id = t, this.addr = n, this.cache = [], this.type = e.type, this.setValue = _p(e.type);
        }
      };
      Vo = class {
        constructor(t, e, n) {
          this.id = t, this.addr = n, this.cache = [], this.type = e.type, this.size = e.size, this.setValue = Op(e.type);
        }
      };
      Go = class {
        constructor(t) {
          this.id = t, this.seq = [], this.map = {};
        }
        setValue(t, e, n) {
          let s = this.seq;
          for (let r = 0, a = s.length; r !== a; ++r) {
            let o = s[r];
            o.setValue(t, e[o.id], n);
          }
        }
      };
      Oo = /(\w+)(\])?(\[|\.)?/g;
      Pi = class {
        constructor(t, e) {
          this.seq = [], this.map = {};
          let n = t.getProgramParameter(e, t.ACTIVE_UNIFORMS);
          for (let a = 0; a < n; ++a) {
            let o = t.getActiveUniform(e, a), l = t.getUniformLocation(e, o.name);
            Bp(o, l, this);
          }
          let s = [], r = [];
          for (let a of this.seq) a.type === t.SAMPLER_2D_SHADOW || a.type === t.SAMPLER_CUBE_SHADOW || a.type === t.SAMPLER_2D_ARRAY_SHADOW ? s.push(a) : r.push(a);
          s.length > 0 && (this.seq = s.concat(r));
        }
        setValue(t, e, n, s) {
          let r = this.map[e];
          r !== void 0 && r.setValue(t, n, s);
        }
        setOptional(t, e, n) {
          let s = e[n];
          s !== void 0 && this.setValue(t, n, s);
        }
        static upload(t, e, n, s) {
          for (let r = 0, a = e.length; r !== a; ++r) {
            let o = e[r], l = n[o.id];
            l.needsUpdate !== false && o.setValue(t, l.value, s);
          }
        }
        static seqWithValue(t, e) {
          let n = [];
          for (let s = 0, r = t.length; s !== r; ++s) {
            let a = t[s];
            a.id in e && n.push(a);
          }
          return n;
        }
      };
      zp = 37297;
      kp = 0;
      Lc = new Lt();
      Wp = { [uo]: "Linear", [fo]: "Reinhard", [po]: "Cineon", [mo]: "ACESFilmic", [_o]: "AgX", [xo]: "Neutral", [go]: "Custom" };
      ya = new k();
      $p = /^[ \t]*#include +<([\w\d./]+)>/gm;
      Qp = /#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;
      tm = { [rs]: "SHADOWMAP_TYPE_PCF", [Ri]: "SHADOWMAP_TYPE_VSM" };
      nm = { [Hn]: "ENVMAP_MODE_REFRACTION" };
      sm = { [Lr]: "ENVMAP_BLENDING_MULTIPLY", [ec]: "ENVMAP_BLENDING_MIX", [nc]: "ENVMAP_BLENDING_ADD" };
      om = 0;
      Wo = class {
        constructor() {
          this.shaderCache = /* @__PURE__ */ new Map(), this.materialCache = /* @__PURE__ */ new Map();
        }
        update(t, e, n) {
          let s = this._getShaderCacheForMaterial(t);
          return s.has(e) === false && (s.add(e), e.usedTimes++), s.has(n) === false && (s.add(n), n.usedTimes++), this;
        }
        remove(t) {
          let e = this.materialCache.get(t);
          for (let n of e) n.usedTimes--, n.usedTimes === 0 && this.shaderCache.delete(n.code);
          return this.materialCache.delete(t), this;
        }
        getVertexShaderStage(t) {
          return this._getShaderStage(t.vertexShader);
        }
        getFragmentShaderStage(t) {
          return this._getShaderStage(t.fragmentShader);
        }
        dispose() {
          this.shaderCache.clear(), this.materialCache.clear();
        }
        _getShaderCacheForMaterial(t) {
          let e = this.materialCache, n = e.get(t);
          return n === void 0 && (n = /* @__PURE__ */ new Set(), e.set(t, n)), n;
        }
        _getShaderStage(t) {
          let e = this.shaderCache, n = e.get(t);
          return n === void 0 && (n = new Xo(t), e.set(t, n)), n;
        }
      };
      Xo = class {
        constructor(t) {
          this.id = om++, this.code = t, this.usedTimes = 0;
        }
      };
      mm = 0;
      vm = `void main() {
	gl_Position = vec4( position, 1.0 );
}`;
      ym = `uniform sampler2D shadow_pass;
uniform vec2 resolution;
uniform float radius;
void main() {
	const float samples = float( VSM_SAMPLES );
	float mean = 0.0;
	float squared_mean = 0.0;
	float uvStride = samples <= 1.0 ? 0.0 : 2.0 / ( samples - 1.0 );
	float uvStart = samples <= 1.0 ? 0.0 : - 1.0;
	for ( float i = 0.0; i < samples; i ++ ) {
		float uvOffset = uvStart + i * uvStride;
		#ifdef HORIZONTAL_PASS
			vec2 distribution = textureLod( shadow_pass, ( gl_FragCoord.xy + vec2( uvOffset, 0.0 ) * radius ) / resolution, 0.0 ).rg;
			mean += distribution.x;
			squared_mean += distribution.y * distribution.y + distribution.x * distribution.x;
		#else
			float depth = textureLod( shadow_pass, ( gl_FragCoord.xy + vec2( 0.0, uvOffset ) * radius ) / resolution, 0.0 ).r;
			mean += depth;
			squared_mean += depth * depth;
		#endif
	}
	mean = mean / samples;
	squared_mean = squared_mean / samples;
	float std_dev = sqrt( max( 0.0, squared_mean - mean * mean ) );
	gl_FragColor = vec4( mean, std_dev, 0.0, 1.0 );
}`;
      Mm = [new k(1, 0, 0), new k(-1, 0, 0), new k(0, 1, 0), new k(0, -1, 0), new k(0, 0, 1), new k(0, 0, -1)];
      Sm = [new k(0, -1, 0), new k(0, -1, 0), new k(0, 0, 1), new k(0, 0, -1), new k(0, -1, 0), new k(0, -1, 0)];
      Vc = new $t();
      ms = new k();
      Bo = new k();
      wm = `
void main() {

	gl_Position = vec4( position, 1.0 );

}`;
      Rm = `
uniform sampler2DArray depthColor;
uniform float depthWidth;
uniform float depthHeight;

void main() {

	vec2 coord = vec2( gl_FragCoord.x / depthWidth, gl_FragCoord.y / depthHeight );

	if ( coord.x >= 1.0 ) {

		gl_FragDepth = texture( depthColor, vec3( coord.x - 1.0, coord.y, 1 ) ).r;

	} else {

		gl_FragDepth = texture( depthColor, vec3( coord.x, coord.y, 0 ) ).r;

	}

}`;
      qo = class {
        constructor() {
          this.texture = null, this.mesh = null, this.depthNear = 0, this.depthFar = 0;
        }
        init(t, e) {
          if (this.texture === null) {
            let n = new ts(t.texture);
            (t.depthNear !== e.depthNear || t.depthFar !== e.depthFar) && (this.depthNear = t.depthNear, this.depthFar = t.depthFar), this.texture = n;
          }
        }
        getMesh(t) {
          if (this.texture !== null && this.mesh === null) {
            let e = t.cameras[0].viewport, n = new pn({ vertexShader: wm, fragmentShader: Rm, uniforms: { depthColor: { value: this.texture }, depthWidth: { value: e.z }, depthHeight: { value: e.w } } });
            this.mesh = new Xe(new es(20, 20), n);
          }
          return this.mesh;
        }
        reset() {
          this.texture = null, this.mesh = null;
        }
        getDepthTexture() {
          return this.texture;
        }
      };
      Yo = class extends un {
        constructor(t, e) {
          super();
          let n = this, s = null, r = 1, a = null, o = "local-floor", l = 1, c = null, h = null, m = null, d = null, g = null, _ = null, b = typeof XRWebGLBinding < "u", p = new qo(), f = {}, T = e.getContextAttributes(), I = null, A = null, w = [], S = [], u = new Bt(), y = null, D = null, R = new Ue();
          R.viewport = new jt();
          let N = new Ue();
          N.viewport = new jt();
          let O = [R, N], P = new Pr(), B = null, H = null;
          this.cameraAutoUpdate = true, this.enabled = false, this.isPresenting = false, this.getController = function(Z) {
            let ft = w[Z];
            return ft === void 0 && (ft = new Ai(), w[Z] = ft), ft.getTargetRaySpace();
          }, this.getControllerGrip = function(Z) {
            let ft = w[Z];
            return ft === void 0 && (ft = new Ai(), w[Z] = ft), ft.getGripSpace();
          }, this.getHand = function(Z) {
            let ft = w[Z];
            return ft === void 0 && (ft = new Ai(), w[Z] = ft), ft.getHandSpace();
          };
          function J(Z) {
            let ft = S.indexOf(Z.inputSource);
            if (ft === -1) return;
            let vt = w[ft];
            vt !== void 0 && (vt.update(Z.inputSource, Z.frame, c || a), vt.dispatchEvent({ type: Z.type, data: Z.inputSource }));
          }
          function G() {
            s.removeEventListener("select", J), s.removeEventListener("selectstart", J), s.removeEventListener("selectend", J), s.removeEventListener("squeeze", J), s.removeEventListener("squeezestart", J), s.removeEventListener("squeezeend", J), s.removeEventListener("end", G), s.removeEventListener("inputsourceschange", K);
            for (let Z = 0; Z < w.length; Z++) {
              let ft = S[Z];
              ft !== null && (S[Z] = null, w[Z].disconnect(ft));
            }
            B = null, H = null, p.reset();
            for (let Z in f) delete f[Z];
            if (t.setRenderTarget(I), g = null, d = null, m = null, s = null, A = null, Vt.stop(), n.isPresenting = false, t.setPixelRatio(y), t.setSize(u.width, u.height, false), D !== null) {
              let Z = D.camera;
              Z.fov = D.fov, Z.zoom = D.zoom, Z.updateProjectionMatrix(), D = null;
            }
            n.dispatchEvent({ type: "sessionend" });
          }
          this.setFramebufferScaleFactor = function(Z) {
            r = Z, n.isPresenting === true && Pt("WebXRManager: Cannot change framebuffer scale while presenting.");
          }, this.setReferenceSpaceType = function(Z) {
            o = Z, n.isPresenting === true && Pt("WebXRManager: Cannot change reference space type while presenting.");
          }, this.getReferenceSpace = function() {
            return c || a;
          }, this.setReferenceSpace = function(Z) {
            c = Z;
          }, this.getBaseLayer = function() {
            return d !== null ? d : g;
          }, this.getBinding = function() {
            return m === null && b && (m = new XRWebGLBinding(s, e)), m;
          }, this.getFrame = function() {
            return _;
          }, this.getSession = function() {
            return s;
          }, this.setSession = async function(Z) {
            if (s = Z, s !== null) {
              if (I = t.getRenderTarget(), s.addEventListener("select", J), s.addEventListener("selectstart", J), s.addEventListener("selectend", J), s.addEventListener("squeeze", J), s.addEventListener("squeezestart", J), s.addEventListener("squeezeend", J), s.addEventListener("end", G), s.addEventListener("inputsourceschange", K), T.xrCompatible !== true && await e.makeXRCompatible(), y = t.getPixelRatio(), t.getSize(u), b && "createProjectionLayer" in XRWebGLBinding.prototype) {
                let vt = null, At = null, pt = null;
                T.depth && (pt = T.stencil ? e.DEPTH24_STENCIL8 : e.DEPTH_COMPONENT24, vt = T.stencil ? _n : hn, At = T.stencil ? si : en);
                let Nt = { colorFormat: e.RGBA8, depthFormat: pt, scaleFactor: r };
                m = this.getBinding(), d = m.createProjectionLayer(Nt), s.updateRenderState({ layers: [d] }), t.setPixelRatio(1), t.setSize(d.textureWidth, d.textureHeight, false), A = new Fe(d.textureWidth, d.textureHeight, { format: sn, type: Ie, depthTexture: new Rn(d.textureWidth, d.textureHeight, At, void 0, void 0, void 0, void 0, void 0, void 0, vt), stencilBuffer: T.stencil, colorSpace: t.outputColorSpace, samples: T.antialias ? 4 : 0, resolveDepthBuffer: d.ignoreDepthValues === false, resolveStencilBuffer: d.ignoreDepthValues === false, storeMultisampledDepthBuffer: d.ignoreDepthValues === false, storeMultisampledStencilBuffer: d.ignoreDepthValues === false });
              } else {
                let vt = { antialias: T.antialias, alpha: true, depth: T.depth, stencil: T.stencil, framebufferScaleFactor: r };
                g = new XRWebGLLayer(s, e, vt), s.updateRenderState({ baseLayer: g }), t.setPixelRatio(1), t.setSize(g.framebufferWidth, g.framebufferHeight, false), A = new Fe(g.framebufferWidth, g.framebufferHeight, { format: sn, type: Ie, colorSpace: t.outputColorSpace, stencilBuffer: T.stencil, resolveDepthBuffer: g.ignoreDepthValues === false, resolveStencilBuffer: g.ignoreDepthValues === false, storeMultisampledDepthBuffer: g.ignoreDepthValues === false, storeMultisampledStencilBuffer: g.ignoreDepthValues === false });
              }
              A.isXRRenderTarget = true, this.setFoveation(l), c = null, a = await s.requestReferenceSpace(o), Vt.setContext(s), Vt.start(), n.isPresenting = true, n.dispatchEvent({ type: "sessionstart" });
            }
          }, this.getEnvironmentBlendMode = function() {
            if (s !== null) return s.environmentBlendMode;
          }, this.getDepthTexture = function() {
            return p.getDepthTexture();
          };
          function K(Z) {
            for (let ft = 0; ft < Z.removed.length; ft++) {
              let vt = Z.removed[ft], At = S.indexOf(vt);
              At >= 0 && (S[At] = null, w[At].disconnect(vt));
            }
            for (let ft = 0; ft < Z.added.length; ft++) {
              let vt = Z.added[ft], At = S.indexOf(vt);
              if (At === -1) {
                for (let Nt = 0; Nt < w.length; Nt++) if (Nt >= S.length) {
                  S.push(vt), At = Nt;
                  break;
                } else if (S[Nt] === null) {
                  S[Nt] = vt, At = Nt;
                  break;
                }
                if (At === -1) break;
              }
              let pt = w[At];
              pt && pt.connect(vt);
            }
          }
          function W(Z, ft) {
            ft === null ? Z.matrixWorld.copy(Z.matrix) : Z.matrixWorld.multiplyMatrices(ft.matrixWorld, Z.matrix), Z.matrixWorldInverse.copy(Z.matrixWorld).invert();
          }
          this.updateCamera = function(Z) {
            if (s === null) return;
            let ft = Z.near, vt = Z.far;
            p.texture !== null && (p.depthNear > 0 && (ft = p.depthNear), p.depthFar > 0 && (vt = p.depthFar)), P.near = N.near = R.near = ft, P.far = N.far = R.far = vt, (B !== P.near || H !== P.far) && (s.updateRenderState({ depthNear: P.near, depthFar: P.far }), B = P.near, H = P.far), P.layers.mask = Z.layers.mask | 6, R.layers.mask = P.layers.mask & -5, N.layers.mask = P.layers.mask & -3;
            let At = Z.parent, pt = P.cameras;
            W(P, At);
            for (let Nt = 0; Nt < pt.length; Nt++) W(pt[Nt], At);
            P.projectionMatrix.copy(R.projectionMatrix), P.projectionMatrixInverse.copy(R.projectionMatrixInverse), D === null && Z.isPerspectiveCamera && (D = { camera: Z, fov: Z.fov, zoom: Z.zoom }), Q(Z, P, At);
          };
          function Q(Z, ft, vt) {
            vt === null ? Z.matrix.copy(ft.matrixWorld) : (Z.matrix.copy(vt.matrixWorld), Z.matrix.invert(), Z.matrix.multiply(ft.matrixWorld)), Z.matrix.decompose(Z.position, Z.quaternion, Z.scale), Z.updateMatrixWorld(true), Z.projectionMatrix.copy(ft.projectionMatrix), Z.projectionMatrixInverse.copy(ft.projectionMatrixInverse), Z.isPerspectiveCamera && (Z.fov = sr * 2 * Math.atan(1 / Z.projectionMatrix.elements[5]), Z.zoom = 1);
          }
          this.getCamera = function() {
            return P;
          }, this.getFoveation = function() {
            if (!(d === null && g === null)) return l;
          }, this.setFoveation = function(Z) {
            l = Z, d !== null && (d.fixedFoveation = Z), g !== null && g.fixedFoveation !== void 0 && (g.fixedFoveation = Z);
          }, this.hasDepthSensing = function() {
            return p.texture !== null;
          }, this.getDepthSensingMesh = function() {
            return p.getMesh(P);
          }, this.getCameraTexture = function(Z) {
            return f[Z];
          };
          let gt = null;
          function _t(Z, ft) {
            if (h = ft.getViewerPose(c || a), _ = ft, h !== null) {
              let vt = h.views;
              g !== null && (t.setRenderTargetFramebuffer(A, g.framebuffer), t.setRenderTarget(A));
              let At = false;
              vt.length !== P.cameras.length && (P.cameras.length = 0, At = true);
              for (let Et = 0; Et < vt.length; Et++) {
                let Jt = vt[Et], ne = null;
                if (g !== null) ne = g.getViewport(Jt);
                else {
                  let _e = m.getViewSubImage(d, Jt);
                  ne = _e.viewport, Et === 0 && (t.setRenderTargetTextures(A, _e.colorTexture, _e.depthStencilTexture), t.setRenderTarget(A));
                }
                let Gt = O[Et];
                Gt === void 0 && (Gt = new Ue(), Gt.layers.enable(Et), Gt.viewport = new jt(), O[Et] = Gt), Gt.matrix.fromArray(Jt.transform.matrix), Gt.matrix.decompose(Gt.position, Gt.quaternion, Gt.scale), Gt.projectionMatrix.fromArray(Jt.projectionMatrix), Gt.projectionMatrixInverse.copy(Gt.projectionMatrix).invert(), Gt.viewport.set(ne.x, ne.y, ne.width, ne.height), Et === 0 && (P.matrix.copy(Gt.matrix), P.matrix.decompose(P.position, P.quaternion, P.scale)), At === true && P.cameras.push(Gt);
              }
              let pt = s.enabledFeatures;
              if (pt && pt.includes("depth-sensing") && s.depthUsage == "gpu-optimized" && b) {
                m = n.getBinding();
                let Et = m.getDepthInformation(vt[0]);
                Et && Et.isValid && Et.texture && p.init(Et, s.renderState);
              }
              if (pt && pt.includes("camera-access") && b) {
                t.state.unbindTexture(), m = n.getBinding();
                for (let Et = 0; Et < vt.length; Et++) {
                  let Jt = vt[Et].camera;
                  if (Jt) {
                    let ne = f[Jt];
                    ne || (ne = new ts(), f[Jt] = ne);
                    let Gt = m.getCameraImage(Jt);
                    ne.sourceTexture = Gt;
                  }
                }
              }
            }
            for (let vt = 0; vt < w.length; vt++) {
              let At = S[vt], pt = w[vt];
              At !== null && pt !== void 0 && pt.update(At, ft, c || a);
            }
            gt && gt(Z, ft), ft.detectedPlanes && n.dispatchEvent({ type: "planesdetected", data: ft }), _ = null;
          }
          let Vt = new Gc();
          Vt.setAnimationLoop(_t), this.setAnimationLoop = function(Z) {
            gt = Z;
          }, this.dispose = function() {
          };
        }
      };
      Cm = new $t();
      Qc = new Lt();
      Qc.set(-1, 0, 0, 0, 1, 0, 0, 0, 1);
      Lm = new Uint16Array([12469, 15057, 12620, 14925, 13266, 14620, 13807, 14376, 14323, 13990, 14545, 13625, 14713, 13328, 14840, 12882, 14931, 12528, 14996, 12233, 15039, 11829, 15066, 11525, 15080, 11295, 15085, 10976, 15082, 10705, 15073, 10495, 13880, 14564, 13898, 14542, 13977, 14430, 14158, 14124, 14393, 13732, 14556, 13410, 14702, 12996, 14814, 12596, 14891, 12291, 14937, 11834, 14957, 11489, 14958, 11194, 14943, 10803, 14921, 10506, 14893, 10278, 14858, 9960, 14484, 14039, 14487, 14025, 14499, 13941, 14524, 13740, 14574, 13468, 14654, 13106, 14743, 12678, 14818, 12344, 14867, 11893, 14889, 11509, 14893, 11180, 14881, 10751, 14852, 10428, 14812, 10128, 14765, 9754, 14712, 9466, 14764, 13480, 14764, 13475, 14766, 13440, 14766, 13347, 14769, 13070, 14786, 12713, 14816, 12387, 14844, 11957, 14860, 11549, 14868, 11215, 14855, 10751, 14825, 10403, 14782, 10044, 14729, 9651, 14666, 9352, 14599, 9029, 14967, 12835, 14966, 12831, 14963, 12804, 14954, 12723, 14936, 12564, 14917, 12347, 14900, 11958, 14886, 11569, 14878, 11247, 14859, 10765, 14828, 10401, 14784, 10011, 14727, 9600, 14660, 9289, 14586, 8893, 14508, 8533, 15111, 12234, 15110, 12234, 15104, 12216, 15092, 12156, 15067, 12010, 15028, 11776, 14981, 11500, 14942, 11205, 14902, 10752, 14861, 10393, 14812, 9991, 14752, 9570, 14682, 9252, 14603, 8808, 14519, 8445, 14431, 8145, 15209, 11449, 15208, 11451, 15202, 11451, 15190, 11438, 15163, 11384, 15117, 11274, 15055, 10979, 14994, 10648, 14932, 10343, 14871, 9936, 14803, 9532, 14729, 9218, 14645, 8742, 14556, 8381, 14461, 8020, 14365, 7603, 15273, 10603, 15272, 10607, 15267, 10619, 15256, 10631, 15231, 10614, 15182, 10535, 15118, 10389, 15042, 10167, 14963, 9787, 14883, 9447, 14800, 9115, 14710, 8665, 14615, 8318, 14514, 7911, 14411, 7507, 14279, 7198, 15314, 9675, 15313, 9683, 15309, 9712, 15298, 9759, 15277, 9797, 15229, 9773, 15166, 9668, 15084, 9487, 14995, 9274, 14898, 8910, 14800, 8539, 14697, 8234, 14590, 7790, 14479, 7409, 14367, 7067, 14178, 6621, 15337, 8619, 15337, 8631, 15333, 8677, 15325, 8769, 15305, 8871, 15264, 8940, 15202, 8909, 15119, 8775, 15022, 8565, 14916, 8328, 14804, 8009, 14688, 7614, 14569, 7287, 14448, 6888, 14321, 6483, 14088, 6171, 15350, 7402, 15350, 7419, 15347, 7480, 15340, 7613, 15322, 7804, 15287, 7973, 15229, 8057, 15148, 8012, 15046, 7846, 14933, 7611, 14810, 7357, 14682, 7069, 14552, 6656, 14421, 6316, 14251, 5948, 14007, 5528, 15356, 5942, 15356, 5977, 15353, 6119, 15348, 6294, 15332, 6551, 15302, 6824, 15249, 7044, 15171, 7122, 15070, 7050, 14949, 6861, 14818, 6611, 14679, 6349, 14538, 6067, 14398, 5651, 14189, 5311, 13935, 4958, 15359, 4123, 15359, 4153, 15356, 4296, 15353, 4646, 15338, 5160, 15311, 5508, 15263, 5829, 15188, 6042, 15088, 6094, 14966, 6001, 14826, 5796, 14678, 5543, 14527, 5287, 14377, 4985, 14133, 4586, 13869, 4257, 15360, 1563, 15360, 1642, 15358, 2076, 15354, 2636, 15341, 3350, 15317, 4019, 15273, 4429, 15203, 4732, 15105, 4911, 14981, 4932, 14836, 4818, 14679, 4621, 14517, 4386, 14359, 4156, 14083, 3795, 13808, 3437, 15360, 122, 15360, 137, 15358, 285, 15355, 636, 15344, 1274, 15322, 2177, 15281, 2765, 15215, 3223, 15120, 3451, 14995, 3569, 14846, 3567, 14681, 3466, 14511, 3305, 14344, 3121, 14037, 2800, 13753, 2467, 15360, 0, 15360, 1, 15359, 21, 15355, 89, 15346, 253, 15325, 479, 15287, 796, 15225, 1148, 15133, 1492, 15008, 1749, 14856, 1882, 14685, 1886, 14506, 1783, 14324, 1608, 13996, 1398, 13702, 1183]);
      xn = null;
      Zo = class {
        constructor(t = {}) {
          let { canvas: e = fc(), context: n = null, depth: s = true, stencil: r = false, alpha: a = false, antialias: o = false, premultipliedAlpha: l = true, preserveDrawingBuffer: c = false, powerPreference: h = "default", failIfMajorPerformanceCaveat: m = false, reversedDepthBuffer: d = false, outputBufferType: g = Ie } = t;
          this.isWebGLRenderer = true;
          let _;
          if (n !== null) {
            if (typeof WebGLRenderingContext < "u" && n instanceof WebGLRenderingContext) throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");
            _ = n.getContextAttributes().alpha;
          } else _ = a;
          let b = g, p = /* @__PURE__ */ new Set([kr, zr, Br]), f = /* @__PURE__ */ new Set([Ie, en, Ii, si, Ur, Fr]), T = new Uint32Array(4), I = new Int32Array(4), A = { textures: [], min: [], max: [], resolution: [], intensity: [] }, w = null, S = null, u = [], y = [], D = null;
          this.domElement = e, this.debug = { checkShaderErrors: true, diagnostics: { keywords: false }, onShaderError: null }, this.autoClear = true, this.autoClearColor = true, this.autoClearDepth = true, this.autoClearStencil = true, this.sortObjects = true, this.clippingPlanes = [], this.localClippingEnabled = false, this.toneMapping = gn, this.toneMappingExposure = 1, this.transmissionResolutionScale = 1;
          let R = this, N = false, O = null, P = null, B = null, H = null;
          this._outputColorSpace = Ne;
          let J = 0, G = 0, K = null, W = -1, Q = null, gt = new jt(), _t = new jt(), Vt = null, Z = new kt(0), ft = 0, vt = e.width, At = e.height, pt = 1, Nt = null, ce = null, Et = new jt(0, 0, vt, At), Jt = new jt(0, 0, vt, At), ne = false, Gt = new Bn(), _e = new dr(), oe = false, ze = false, ie = new $t(), qe = new k(), xe = new jt(), Pe = { background: null, fog: null, environment: null, overrideMaterial: null, isScene: true }, ke = false;
          function Ve() {
            return K === null ? pt : 1;
          }
          let L = n;
          function Ge(v, C) {
            return e.getContext(v, C);
          }
          let se, re, rt, de, wt, Dt, M, x, U, j, $, it, at, q, Y, st, xt, E, X, tt, nt, ct, ht;
          try {
            let v = { alpha: true, depth: s, stencil: r, antialias: o, premultipliedAlpha: l, preserveDrawingBuffer: c, powerPreference: h, failIfMajorPerformanceCaveat: m };
            if ("setAttribute" in e && e.setAttribute("data-engine", `three.js r${"188"}`), e.addEventListener("webglcontextlost", Ut, false), e.addEventListener("webglcontextrestored", bt, false), e.addEventListener("webglcontextcreationerror", ut, false), L === null) {
              let C = "webgl2";
              if (L = Ge(C, v), L === null) throw Ge(C) ? new Error("THREE.WebGLRenderer: Error creating WebGL context with your selected attributes.") : new Error("THREE.WebGLRenderer: Error creating WebGL context.");
            }
            Rt();
          } catch (v) {
            throw e.removeEventListener("webglcontextlost", Ut, false), e.removeEventListener("webglcontextrestored", bt, false), e.removeEventListener("webglcontextcreationerror", ut, false), Ct("WebGLRenderer: " + v.message), v;
          }
          function Rt() {
            se = new Wf(L), se.init(), nt = new Em(L, se), re = new Df(L, se, t, nt), rt = new Tm(L, se), re.reversedDepthBuffer && d && rt.buffers.depth.setReversed(true), P = L.createFramebuffer(), B = L.createFramebuffer(), H = L.createFramebuffer(), de = new Yf(L), wt = new hm(), Dt = new Am(L, se, rt, wt, re, nt, de), M = new Hf(R), x = new Xh(L), ct = new Pf(L, x), U = new Xf(L, x, de, ct), j = new Jf(L, U, x, ct, de), E = new Zf(L, re, Dt), Y = new Nf(wt), $ = new cm(R, M, se, re, ct, Y), it = new Im(R, wt), at = new dm(), q = new xm(se), xt = new If(R, M, rt, j, _, l), st = new bm(R, j, re), ht = new Pm(L, de, re, rt), X = new Lf(L, se, de), tt = new qf(L, se, de), de.programs = $.programs, R.capabilities = re, R.extensions = se, R.properties = wt, R.renderLists = at, R.shadowMap = st, R.state = rt, R.info = de;
          }
          b !== Ie && (D = new Kf(b, e.width, e.height, o, s, r));
          let et = new Yo(R, L);
          this.xr = et, this.getContext = function() {
            return L;
          }, this.getContextAttributes = function() {
            return L.getContextAttributes();
          }, this.forceContextLoss = function() {
            let v = se.get("WEBGL_lose_context");
            v && v.loseContext();
          }, this.forceContextRestore = function() {
            let v = se.get("WEBGL_lose_context");
            v && v.restoreContext();
          }, this.getPixelRatio = function() {
            return pt;
          }, this.setPixelRatio = function(v) {
            v === void 0 || v === pt || (pt = v, this.setSize(vt, At, false));
          }, this.getSize = function(v) {
            return v.set(vt, At);
          }, this.setSize = function(v, C, V = true) {
            if (et.isPresenting) {
              Pt("WebGLRenderer: Can't change size while VR device is presenting.");
              return;
            }
            vt = v, At = C, e.width = Math.floor(v * pt), e.height = Math.floor(C * pt), V === true && (e.style.width = v + "px", e.style.height = C + "px"), D !== null && D.setSize(e.width, e.height), this.setViewport(0, 0, v, C);
          }, this.getDrawingBufferSize = function(v) {
            return v.set(vt * pt, At * pt).floor();
          }, this.setDrawingBufferSize = function(v, C, V) {
            vt = v, At = C, pt = V, e.width = Math.floor(v * V), e.height = Math.floor(C * V), D !== null && D.setSize(e.width, e.height), this.setViewport(0, 0, v, C);
          }, this.setEffects = function(v) {
            if (b === Ie) {
              Ct("WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.");
              return;
            }
            if (v) {
              for (let C = 0; C < v.length; C++) if (v[C].isOutputPass === true) {
                Pt("WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.");
                break;
              }
            }
            D.setEffects(v || []);
          }, this.getCurrentViewport = function(v) {
            return v.copy(gt);
          }, this.getViewport = function(v) {
            return v.copy(Et);
          }, this.setViewport = function(v, C, V, F) {
            v.isVector4 ? Et.set(v.x, v.y, v.z, v.w) : Et.set(v, C, V, F), rt.viewport(gt.copy(Et).multiplyScalar(Ve()).round());
          }, this.getScissor = function(v) {
            return v.copy(Jt);
          }, this.setScissor = function(v, C, V, F) {
            v.isVector4 ? Jt.set(v.x, v.y, v.z, v.w) : Jt.set(v, C, V, F), rt.scissor(_t.copy(Jt).multiplyScalar(Ve()).round());
          }, this.getScissorTest = function() {
            return ne;
          }, this.setScissorTest = function(v) {
            rt.setScissorTest(ne = v);
          }, this.setOpaqueSort = function(v) {
            Nt = v;
          }, this.setTransparentSort = function(v) {
            ce = v;
          }, this.getClearColor = function(v) {
            return v.copy(xt.getClearColor());
          }, this.setClearColor = function() {
            xt.setClearColor(...arguments);
          }, this.getClearAlpha = function() {
            return xt.getClearAlpha();
          }, this.setClearAlpha = function() {
            xt.setClearAlpha(...arguments);
          }, this.clear = function(v = true, C = true, V = true) {
            let F = 0;
            if (v) {
              let z = false;
              if (K !== null) {
                let ot = K.texture.format;
                z = p.has(ot);
              }
              if (z) {
                let ot = K.texture.type, yt = f.has(ot), lt = xt.getClearColor(), mt = xt.getClearAlpha(), Tt = lt.r, It = lt.g, Ht = lt.b;
                yt ? (T[0] = Tt, T[1] = It, T[2] = Ht, T[3] = mt, L.clearBufferuiv(L.COLOR, 0, T)) : (I[0] = Tt, I[1] = It, I[2] = Ht, I[3] = mt, L.clearBufferiv(L.COLOR, 0, I));
              } else F |= L.COLOR_BUFFER_BIT;
            }
            C && (F |= L.DEPTH_BUFFER_BIT, this.state.buffers.depth.setMask(true)), V && (F |= L.STENCIL_BUFFER_BIT, this.state.buffers.stencil.setMask(4294967295)), F !== 0 && L.clear(F);
          }, this.clearColor = function() {
            this.clear(true, false, false);
          }, this.clearDepth = function() {
            this.clear(false, true, false);
          }, this.clearStencil = function() {
            this.clear(false, false, true);
          }, this.setNodesHandler = function(v) {
            v.setRenderer(this), O = v;
          }, this.dispose = function() {
            e.removeEventListener("webglcontextlost", Ut, false), e.removeEventListener("webglcontextrestored", bt, false), e.removeEventListener("webglcontextcreationerror", ut, false), D !== null && D.dispose(), xt.dispose(), at.dispose(), q.dispose(), Dt.dispose(), wt.dispose(), M.dispose(), j.dispose(), U.dispose(), ct.dispose(), ht.dispose(), $.dispose(), et.dispose(), et.removeEventListener("sessionstart", $o), et.removeEventListener("sessionend", Ko), Xn.stop();
          };
          function Ut(v) {
            v.preventDefault(), Po("WebGLRenderer: Context Lost."), N = true;
          }
          function bt() {
            Po("WebGLRenderer: Context Restored."), N = false;
            let v = de.autoReset, C = st.enabled, V = st.autoUpdate, F = st.needsUpdate, z = st.type;
            Rt(), de.autoReset = v, st.enabled = C, st.autoUpdate = V, st.needsUpdate = F, st.type = z;
          }
          function ut(v) {
            Ct("WebGLRenderer: A WebGL context could not be created. Reason: ", v.statusMessage);
          }
          function Ft(v) {
            let C = v.target;
            C.removeEventListener("dispose", Ft), he(C);
          }
          function he(v) {
            Ye(v), wt.remove(v);
          }
          function Ye(v) {
            let C = wt.get(v).programs;
            C !== void 0 && (C.forEach(function(V) {
              $.releaseProgram(V);
            }), (v.isShaderMaterial || v.isNodeMaterial) && $.releaseShaderCache(v));
          }
          this.renderBufferDirect = function(v, C, V, F, z, ot) {
            C === null && (C = Pe);
            let yt = z.isMesh && z.matrixWorld.determinantAffine() < 0, lt = eh(v, C, V, F, z);
            rt.setMaterial(F, yt);
            let mt = V.index, Tt = 1;
            if (F.wireframe === true) {
              if (mt = U.getWireframeAttribute(V), mt === void 0) return;
              Tt = 2;
            }
            let It = V.drawRange, Ht = V.attributes.position, St = It.start * Tt, zt = (It.start + It.count) * Tt;
            ot !== null && (St = Math.max(St, ot.start * Tt), zt = Math.min(zt, (ot.start + ot.count) * Tt)), mt !== null ? (St = Math.max(St, 0), zt = Math.min(zt, mt.count)) : Ht != null && (St = Math.max(St, 0), zt = Math.min(zt, Ht.count));
            let le = zt - St;
            if (le < 0 || le === 1 / 0) return;
            ct.setup(z, F, lt, V, mt);
            let Qt, Kt = X;
            if (mt !== null && (Qt = x.get(mt), Kt = tt, Kt.setIndex(Qt)), z.isMesh) F.wireframe === true ? (rt.setLineWidth(F.wireframeLinewidth * Ve()), Kt.setMode(L.LINES)) : Kt.setMode(L.TRIANGLES);
            else if (z.isLine) {
              let ve = F.linewidth;
              ve === void 0 && (ve = 1), rt.setLineWidth(ve * Ve()), z.isLineSegments ? Kt.setMode(L.LINES) : z.isLineLoop ? Kt.setMode(L.LINE_LOOP) : Kt.setMode(L.LINE_STRIP);
            } else z.isPoints ? Kt.setMode(L.POINTS) : z.isSprite && Kt.setMode(L.TRIANGLES);
            if (z.isBatchedMesh) if (se.get("WEBGL_multi_draw")) Kt.renderMultiDraw(z._multiDrawStarts, z._multiDrawCounts, z._multiDrawCount);
            else {
              let ve = z._multiDrawStarts, Mt = z._multiDrawCounts, Te = z._multiDrawCount, Yt = mt ? x.get(mt).bytesPerElement : 1, qn = wt.get(F).currentProgram.getUniforms();
              for (let ye = 0; ye < Te; ye++) qn.setValue(L, "_gl_DrawID", ye), Kt.render(ve[ye] / Yt, Mt[ye]);
            }
            else if (z.isInstancedMesh) Kt.renderInstances(St, le, z.count);
            else if (V.isInstancedBufferGeometry) {
              let ve = V._maxInstanceCount !== void 0 ? V._maxInstanceCount : 1 / 0, Mt = Math.min(V.instanceCount, ve);
              Kt.renderInstances(St, le, Mt);
            } else Kt.render(St, le);
          };
          function Jo(v, C, V, F) {
            O !== null && v.isNodeMaterial && O.setObject(F, v), oe === true && Y.setState(v, V, false), v.transparent === true && v.side === mn && v.forceSinglePass === false ? (v.side = we, v.needsUpdate = true, Ni(v, C, F), v.side = Gn, v.needsUpdate = true, Ni(v, C, F), v.side = mn) : Ni(v, C, F);
          }
          this.compile = function(v, C, V = null) {
            V === null && (V = v), O !== null && O.renderStart(v, C, V), S = q.get(V), S.init(C), y.push(S), V.traverseVisible(function(z) {
              z.isLight && z.layers.test(C.layers) && (S.pushLight(z), z.castShadow && S.pushShadow(z));
            }), v !== V && v.traverseVisible(function(z) {
              z.isLight && z.layers.test(C.layers) && (S.pushLight(z), z.castShadow && S.pushShadow(z));
            }), S.setupLights(), O !== null && O.updateLights(S.state.lightsArray), ze = this.localClippingEnabled, oe = Y.init(this.clippingPlanes, ze), oe === true && Y.setGlobalState(this.clippingPlanes, C), O !== null && st.render(S.state.shadowsArray, V, C);
            let F = /* @__PURE__ */ new Set();
            return v.traverse(function(z) {
              if (!(z.isMesh || z.isPoints || z.isLine || z.isSprite)) return;
              let ot = z.material;
              if (ot) if (Array.isArray(ot)) for (let yt = 0; yt < ot.length; yt++) {
                let lt = ot[yt];
                Jo(lt, V, C, z), F.add(lt);
              }
              else Jo(ot, V, C, z), F.add(ot);
            }), S = y.pop(), O !== null && O.renderEnd(), F;
          }, this.compileAsync = function(v, C, V = null) {
            let F = this.compile(v, C, V);
            return new Promise((z) => {
              function ot() {
                if (F.forEach(function(yt) {
                  let mt = wt.get(yt).currentProgram;
                  (mt === void 0 || mt.isReady()) && F.delete(yt);
                }), F.size === 0) {
                  z(v);
                  return;
                }
                setTimeout(ot, 10);
              }
              se.get("KHR_parallel_shader_compile") !== null ? ot() : setTimeout(ot, 10);
            });
          };
          let Ea = null;
          function jc(v) {
            Ea && Ea(v);
          }
          function $o() {
            Xn.stop();
          }
          function Ko() {
            Xn.start();
          }
          let Xn = new Gc();
          Xn.setAnimationLoop(jc), typeof self < "u" && Xn.setContext(self), this.setAnimationLoop = function(v) {
            Ea = v, et.setAnimationLoop(v), v === null ? Xn.stop() : Xn.start();
          }, et.addEventListener("sessionstart", $o), et.addEventListener("sessionend", Ko), this.render = function(v, C) {
            if (C !== void 0 && C.isCamera !== true) {
              Ct("WebGLRenderer.render: camera is not an instance of THREE.Camera.");
              return;
            }
            if (N === true) return;
            O !== null && O.renderStart(v, C);
            let V = et.enabled === true && et.isPresenting === true, F = D !== null && (K === null || V) && D.begin(R, K);
            if (v.matrixWorldAutoUpdate === true && v.updateMatrixWorld(), C.parent === null && C.matrixWorldAutoUpdate === true && C.updateMatrixWorld(), et.enabled === true && et.isPresenting === true && (D === null || D.isCompositing() === false) && (et.cameraAutoUpdate === true && et.updateCamera(C), C = et.getCamera()), v.isScene === true && v.onBeforeRender(R, v, C, K), S = q.get(v, y.length), S.init(C), S.state.textureUnits = Dt.getTextureUnits(), y.push(S), ie.multiplyMatrices(C.projectionMatrix, C.matrixWorldInverse), C.isArrayCamera ? _e.setFromArrayCamera(C) : Gt.setFromProjectionMatrix(ie, We, C.reversedDepth), ze = this.localClippingEnabled, oe = Y.init(this.clippingPlanes, ze), w = at.get(v, u.length), w.init(), u.push(w), this.info.render.frame++, et.enabled === true && et.isPresenting === true) {
              let yt = R.xr.getDepthSensingMesh();
              yt !== null && wa(yt, C, -1 / 0, R.sortObjects);
            }
            wa(v, C, 0, R.sortObjects), w.finish(), O !== null && O.updateLights(S.state.lightsArray), R.sortObjects === true && w.sort(Nt, ce), ke = et.enabled === false || et.isPresenting === false || et.hasDepthSensing() === false, ke && xt.addToRenderList(w, v), this.info.autoReset === true && this.info.reset(), oe === true && Y.beginShadows();
            let z = S.state.shadowsArray;
            if (st.render(z, v, C), oe === true && Y.endShadows(), (F && D.hasRenderPass()) === false) {
              let yt = w.opaque, lt = w.transmissive;
              if (S.setupLights(), C.isArrayCamera) {
                let mt = C.cameras;
                if (lt.length > 0) for (let Tt = 0, It = mt.length; Tt < It; Tt++) {
                  let Ht = mt[Tt];
                  jo(yt, lt, v, Ht);
                }
                ke && xt.render(v);
                for (let Tt = 0, It = mt.length; Tt < It; Tt++) {
                  let Ht = mt[Tt];
                  Qo(w, v, Ht, Ht.viewport);
                }
              } else lt.length > 0 && jo(yt, lt, v, C), ke && xt.render(v), Qo(w, v, C);
            }
            K !== null && G === 0 && (Dt.updateMultisampleRenderTarget(K), Dt.updateRenderTargetMipmap(K)), F && D.end(R), v.isScene === true && v.onAfterRender(R, v, C), ct.resetDefaultState(), W = -1, Q = null, y.pop(), y.length > 0 ? (S = y[y.length - 1], Dt.setTextureUnits(S.state.textureUnits), oe === true && Y.setGlobalState(R.clippingPlanes, S.state.camera)) : S = null, u.pop(), u.length > 0 ? w = u[u.length - 1] : w = null, O !== null && O.renderEnd();
          };
          function wa(v, C, V, F) {
            if (v.visible === false) return;
            if (v.layers.test(C.layers)) {
              if (v.isGroup) V = v.renderOrder;
              else if (v.isLOD) v.autoUpdate === true && v.update(C);
              else if (v.isLight) S.pushLight(v), v.castShadow && S.pushShadow(v);
              else if (v.isSprite) {
                let yt = C.isArrayCamera ? _e : Gt;
                if (!v.frustumCulled || v.intersectsFrustum(yt)) {
                  F && xe.setFromMatrixPosition(v.matrixWorld).applyMatrix4(ie);
                  let lt = j.update(v), mt = v.material;
                  mt.visible && w.push(v, lt, mt, V, xe.z, null, C);
                }
              } else if (v.isMesh || v.isLine || v.isPoints) {
                let yt = C.isArrayCamera ? _e : Gt;
                if (!v.frustumCulled || v.intersectsFrustum(yt)) {
                  let lt = j.update(v), mt = v.material;
                  if (F && (v.boundingSphere !== void 0 ? (v.boundingSphere === null && v.computeBoundingSphere(), xe.copy(v.boundingSphere.center)) : (lt.boundingSphere === null && lt.computeBoundingSphere(), xe.copy(lt.boundingSphere.center)), xe.applyMatrix4(v.matrixWorld).applyMatrix4(ie)), Array.isArray(mt)) {
                    let Tt = lt.groups;
                    for (let It = 0, Ht = Tt.length; It < Ht; It++) {
                      let St = Tt[It], zt = mt[St.materialIndex];
                      zt && zt.visible && w.push(v, lt, zt, V, xe.z, St, C);
                    }
                  } else mt.visible && w.push(v, lt, mt, V, xe.z, null, C);
                }
              }
            }
            let ot = v.children;
            for (let yt = 0, lt = ot.length; yt < lt; yt++) wa(ot[yt], C, V, F);
          }
          function Qo(v, C, V, F) {
            let { opaque: z, transmissive: ot, transparent: yt } = v;
            S.setupLightsView(V), oe === true && Y.setGlobalState(R.clippingPlanes, V), F && rt.viewport(gt.copy(F)), z.length > 0 && xs(z, C, V), ot.length > 0 && xs(ot, C, V), yt.length > 0 && xs(yt, C, V), rt.buffers.depth.setTest(true), rt.buffers.depth.setMask(true), rt.buffers.color.setMask(true), rt.setPolygonOffset(false);
          }
          function jo(v, C, V, F) {
            if ((V.isScene === true ? V.overrideMaterial : null) !== null) return;
            if (S.state.transmissionRenderTarget[F.id] === void 0) {
              let St = se.has("EXT_color_buffer_half_float") || se.has("EXT_color_buffer_float");
              S.state.transmissionRenderTarget[F.id] = new Fe(1, 1, { generateMipmaps: true, type: St ? nn : Ie, minFilter: ii, samples: Math.max(4, re.samples), stencilBuffer: r, resolveDepthBuffer: false, resolveStencilBuffer: false, storeMultisampledDepthBuffer: false, storeMultisampledStencilBuffer: false, colorSpace: Wt.workingColorSpace });
            }
            let ot = S.state.transmissionRenderTarget[F.id], yt = F.viewport || gt;
            ot.setSize(yt.z * R.transmissionResolutionScale, yt.w * R.transmissionResolutionScale);
            let lt = R.getRenderTarget(), mt = R.getActiveCubeFace(), Tt = R.getActiveMipmapLevel();
            R.setRenderTarget(ot), R.getClearColor(Z), ft = R.getClearAlpha(), ft < 1 && R.setClearColor(16777215, 0.5), R.clear(), ke && xt.render(V);
            let It = R.toneMapping;
            R.toneMapping = gn;
            let Ht = F.viewport;
            if (F.viewport !== void 0 && (F.viewport = void 0), S.setupLightsView(F), oe === true && Y.setGlobalState(R.clippingPlanes, F), xs(v, V, F), Dt.updateMultisampleRenderTarget(ot), Dt.updateRenderTargetMipmap(ot), se.has("WEBGL_multisampled_render_to_texture") === false) {
              let St = false;
              for (let zt = 0, le = C.length; zt < le; zt++) {
                let Qt = C[zt], { object: Kt, geometry: ve, material: Mt, group: Te } = Qt;
                if (Mt.side === mn && Kt.layers.test(F.layers)) {
                  let Yt = Mt.side;
                  Mt.side = we, Mt.needsUpdate = true, tl(Kt, V, F, ve, Mt, Te), Mt.side = Yt, Mt.needsUpdate = true, St = true;
                }
              }
              St === true && (Dt.updateMultisampleRenderTarget(ot), Dt.updateRenderTargetMipmap(ot));
            }
            R.setRenderTarget(lt, mt, Tt), R.setClearColor(Z, ft), Ht !== void 0 && (F.viewport = Ht), R.toneMapping = It;
          }
          function xs(v, C, V) {
            let F = C.isScene === true ? C.overrideMaterial : null;
            for (let z = 0, ot = v.length; z < ot; z++) {
              let yt = v[z], { object: lt, geometry: mt, group: Tt } = yt, It = yt.material;
              It.allowOverride === true && F !== null && (It = F), lt.layers.test(V.layers) && tl(lt, C, V, mt, It, Tt);
            }
          }
          function tl(v, C, V, F, z, ot) {
            O !== null && z.isNodeMaterial && O.setObject(v, z), v.onBeforeRender(R, C, V, F, z, ot), v.modelViewMatrix.multiplyMatrices(V.matrixWorldInverse, v.matrixWorld), v.normalMatrix.getNormalMatrix(v.modelViewMatrix), z.onBeforeRender(R, C, V, F, v, ot), z.transparent === true && z.side === mn && z.forceSinglePass === false ? (z.side = we, z.needsUpdate = true, R.renderBufferDirect(V, C, F, z, v, ot), z.side = Gn, z.needsUpdate = true, R.renderBufferDirect(V, C, F, z, v, ot), z.side = mn) : R.renderBufferDirect(V, C, F, z, v, ot), v.onAfterRender(R, C, V, F, z, ot);
          }
          function el(v) {
            let C = 0;
            for (let V of v) V.texture !== null && C++;
            return C;
          }
          function Ni(v, C, V) {
            C.isScene !== true && (C = Pe);
            let F = wt.get(v), z = S.state.lights, ot = S.state.shadowsArray, yt = z.state.version, lt = $.getParameters(v, z.state, ot, C, V, S.state.lightProbeGridArray), mt = $.getProgramCacheKey(lt), Tt = F.programs;
            F.environment = v.isMeshStandardMaterial || v.isMeshLambertMaterial || v.isMeshPhongMaterial ? C.environment : null, F.fog = C.fog;
            let It = v.isMeshStandardMaterial || v.isMeshLambertMaterial && !v.envMap || v.isMeshPhongMaterial && !v.envMap;
            F.envMap = M.get(v.envMap || F.environment, It), F.envMapRotation = F.environment !== null && v.envMap === null ? C.environmentRotation : v.envMapRotation, Tt === void 0 && (v.addEventListener("dispose", Ft), Tt = /* @__PURE__ */ new Map(), F.programs = Tt, F.programVariants = /* @__PURE__ */ new Map());
            let Ht = Tt.get(mt);
            if (Ht !== void 0) {
              if (F.currentProgram === Ht && F.lightsStateVersion === yt) return il(v, lt), Ht;
            } else lt.uniforms = $.getUniforms(v), O !== null && v.isNodeMaterial && O.build(v, V, lt), v.onBeforeCompile(lt, R), Ht = $.acquireProgram(lt, mt), Tt.set(mt, Ht), F.uniforms = lt.uniforms;
            let St = F.uniforms;
            return (!v.isShaderMaterial && !v.isRawShaderMaterial || v.clipping === true) && (St.clippingPlanes = Y.uniform), il(v, lt), F.needsLights = ih(v), F.lightsStateVersion = yt, F.needsLights && (St.ambientLightColor.value = z.state.ambient, St.sunLights.value = z.state.sun, St.sunLightShadows.value = z.state.sunShadow, St.directionalLights.value = z.state.directional, St.directionalLightShadows.value = z.state.directionalShadow, St.spotLights.value = z.state.spot, St.spotLightShadows.value = z.state.spotShadow, St.rectAreaLights.value = z.state.rectArea, St.ltc_1.value = z.state.rectAreaLTC1, St.ltc_2.value = z.state.rectAreaLTC2, St.pointLights.value = z.state.point, St.pointLightShadows.value = z.state.pointShadow, St.hemisphereLights.value = z.state.hemi, St.sunShadowMatrix.value = z.state.sunShadowMatrix, St.sunShadowCascade.value = z.state.sunShadowCascade, St.directionalShadowMatrix.value = z.state.directionalShadowMatrix, St.spotLightMatrix.value = z.state.spotLightMatrix, St.spotLightMap.value = z.state.spotLightMap, St.pointShadowMatrix.value = z.state.pointShadowMatrix), F.numLightProbeGrids = el(S.state.lightProbeGridArray), F.currentProgram = Ht, F.uniformsList = null, Ht;
          }
          function th(v, C, V, F, z) {
            let ot = wt.get(v), yt = ot.currentProgram.id + "," + F + "," + z, lt = ot.programVariants.get(yt);
            return lt === void 0 ? (lt = Ni(v, C, V), ot.programVariants.set(yt, lt)) : (ot.currentProgram = lt, ot.uniformsList = null, ot.outputColorSpace = F, ot.toneMapping = z), lt;
          }
          function nl(v) {
            if (v.uniformsList === null) {
              let C = v.currentProgram.getUniforms();
              v.uniformsList = Pi.seqWithValue(C.seq, v.uniforms);
            }
            return v.uniformsList;
          }
          function il(v, C) {
            let V = wt.get(v);
            V.outputColorSpace = C.outputColorSpace, V.batching = C.batching, V.batchingColor = C.batchingColor, V.instancing = C.instancing, V.instancingColor = C.instancingColor, V.instancingMorph = C.instancingMorph, V.skinning = C.skinning, V.morphTargets = C.morphTargets, V.morphNormals = C.morphNormals, V.morphColors = C.morphColors, V.morphTargetsCount = C.morphTargetsCount, V.numClippingPlanes = C.numClippingPlanes, V.numIntersection = C.numClipIntersection, V.vertexAlphas = C.vertexAlphas, V.vertexTangents = C.vertexTangents, V.toneMapping = C.toneMapping;
          }
          function eh(v, C, V, F, z) {
            C.isScene !== true && (C = Pe), Dt.resetTextureUnits();
            let ot = C.fog, yt = F.isMeshStandardMaterial || F.isMeshLambertMaterial || F.isMeshPhongMaterial ? C.environment : null, lt = K === null ? R.outputColorSpace : K.isXRRenderTarget === true ? K.texture.colorSpace : Wt.workingColorSpace, mt = F.isMeshStandardMaterial || F.isMeshLambertMaterial && !F.envMap || F.isMeshPhongMaterial && !F.envMap, Tt = M.get(F.envMap || yt, mt), It = F.vertexColors === true && !!V.attributes.color && V.attributes.color.itemSize === 4, Ht = !!V.attributes.tangent && (!!F.normalMap || F.anisotropy > 0), St = !!V.morphAttributes.position, zt = !!V.morphAttributes.normal, le = !!V.morphAttributes.color, Qt = gn;
            F.toneMapped && (K === null || K.isXRRenderTarget === true) && (Qt = R.toneMapping);
            let Kt = V.morphAttributes.position || V.morphAttributes.normal || V.morphAttributes.color, ve = Kt !== void 0 ? Kt.length : 0, Mt = wt.get(F), Te = S.state.lights;
            if (oe === true && (ze === true || v !== Q)) {
              let te = v === Q && F.id === W;
              Y.setState(F, v, te);
            }
            let Yt = false, qn = false;
            F.version === Mt.__version ? Mt.needsLights && Mt.lightsStateVersion !== Te.state.version || z.isBatchedMesh && Mt.batching === false || !z.isBatchedMesh && Mt.batching === true || z.isBatchedMesh && Mt.batchingColor === true && z._colorsTexture === null || z.isBatchedMesh && Mt.batchingColor === false && z._colorsTexture !== null || z.isInstancedMesh && Mt.instancing === false || !z.isInstancedMesh && Mt.instancing === true || z.isSkinnedMesh && Mt.skinning === false || !z.isSkinnedMesh && Mt.skinning === true || z.isInstancedMesh && Mt.instancingColor === true && z.instanceColor === null || z.isInstancedMesh && Mt.instancingColor === false && z.instanceColor !== null || z.isInstancedMesh && Mt.instancingMorph === true && z.morphTexture === null || z.isInstancedMesh && Mt.instancingMorph === false && z.morphTexture !== null || Mt.envMap !== Tt || F.fog === true && Mt.fog !== ot || Mt.numClippingPlanes !== void 0 && (Mt.numClippingPlanes !== Y.numPlanes || Mt.numIntersection !== Y.numIntersection) || Mt.vertexAlphas !== It || Mt.vertexTangents !== Ht || Mt.morphTargets !== St || Mt.morphNormals !== zt || Mt.morphColors !== le || Mt.morphTargetsCount !== ve || Mt.numLightProbeGrids !== el(S.state.lightProbeGridArray) ? Yt = true : (Mt.outputColorSpace !== lt || Mt.toneMapping !== Qt) && (qn = true) : (Yt = true, Mt.__version = F.version);
            let ye = Mt.currentProgram;
            (Yt === true || qn === true) && (ye = qn === true ? th(F, C, z, lt, Qt) : Ni(F, C, z), O && F.isNodeMaterial && O.onUpdateProgram(F, ye, Mt));
            let vs = false, Pn = false, Yn = false, qt = ye.getUniforms(), ge = Mt.uniforms;
            if (rt.useProgram(ye.program) && (vs = true, Pn = true, Yn = true), F.id !== W && (W = F.id, Pn = true), vs || Q !== v) {
              rt.buffers.depth.getReversed() && v.reversedDepth !== true && (v._reversedDepth = true, v.updateProjectionMatrix()), qt.setValue(L, "projectionMatrix", v.projectionMatrix), qt.setValue(L, "viewMatrix", v.matrixWorldInverse);
              let fe = qt.map.cameraPosition;
              fe !== void 0 && fe.setValue(L, qe.setFromMatrixPosition(v.matrixWorld)), re.logarithmicDepthBuffer && qt.setValue(L, "logDepthBufFC", 2 / (Math.log(v.far + 1) / Math.LN2)), (F.isMeshPhongMaterial || F.isMeshToonMaterial || F.isMeshLambertMaterial || F.isMeshBasicMaterial || F.isMeshStandardMaterial || F.isShaderMaterial) && qt.setValue(L, "isOrthographic", v.isOrthographicCamera === true), Q !== v && (Q = v, Pn = true, Yn = true);
            }
            if (Mt.needsLights && (Te.state.sunShadowMap.length > 0 && qt.setValue(L, "sunShadowMap", Te.state.sunShadowMap, Dt), Te.state.directionalShadowMap.length > 0 && qt.setValue(L, "directionalShadowMap", Te.state.directionalShadowMap, Dt), Te.state.spotShadowMap.length > 0 && qt.setValue(L, "spotShadowMap", Te.state.spotShadowMap, Dt), Te.state.pointShadowMap.length > 0 && qt.setValue(L, "pointShadowMap", Te.state.pointShadowMap, Dt)), z.isSkinnedMesh) {
              qt.setOptional(L, z, "bindMatrix"), qt.setOptional(L, z, "bindMatrixInverse");
              let te = z.skeleton;
              te && (te.boneTexture === null && te.computeBoneTexture(), qt.setValue(L, "boneTexture", te.boneTexture, Dt));
            }
            z.isBatchedMesh && (qt.setOptional(L, z, "batchingTexture"), qt.setValue(L, "batchingTexture", z._matricesTexture, Dt), qt.setOptional(L, z, "batchingIdTexture"), qt.setValue(L, "batchingIdTexture", z._indirectTexture, Dt), qt.setOptional(L, z, "batchingColorTexture"), z._colorsTexture !== null && qt.setValue(L, "batchingColorTexture", z._colorsTexture, Dt));
            let Ze = V.morphAttributes;
            if ((Ze.position !== void 0 || Ze.normal !== void 0 || Ze.color !== void 0) && E.update(z, V, ye), (Pn || Mt.receiveShadow !== z.receiveShadow) && (Mt.receiveShadow = z.receiveShadow, qt.setValue(L, "receiveShadow", z.receiveShadow)), (F.isMeshStandardMaterial || F.isMeshLambertMaterial || F.isMeshPhongMaterial) && F.envMap === null && C.environment !== null && (ge.envMapIntensity.value = C.environmentIntensity), ge.dfgLUT !== void 0 && (ge.dfgLUT.value = Dm()), Pn) {
              if (qt.setValue(L, "toneMappingExposure", R.toneMappingExposure), Mt.needsLights && nh(ge, Yn), ot && F.fog === true && it.refreshFogUniforms(ge, ot), it.refreshMaterialUniforms(ge, F, pt, At, S.state.transmissionRenderTarget[v.id]), Mt.needsLights && Mt.numLightProbeGrids > 0) {
                let te = A, fe = 0;
                for (let rn of S.state.lightProbeGridArray) rn.texture !== null && (te.textures[fe] = rn.texture, te.min[fe] = rn.boundingBox.min, te.max[fe] = rn.boundingBox.max, te.resolution[fe] = rn.resolution, te.intensity[fe] = rn.intensity, fe++);
                for (let rn in te) te[rn].length = fe;
                ge.probesSH.value = te.textures, ge.probesMin.value = te.min, ge.probesMax.value = te.max, ge.probesResolution.value = te.resolution, ge.probesIntensity.value = te.intensity;
              }
              Pi.upload(L, nl(Mt), ge, Dt);
            }
            if (F.isShaderMaterial && F.uniformsNeedUpdate === true && (Pi.upload(L, nl(Mt), ge, Dt), F.uniformsNeedUpdate = false), F.isSpriteMaterial && qt.setValue(L, "center", z.center), qt.setValue(L, "modelViewMatrix", z.modelViewMatrix), qt.setValue(L, "normalMatrix", z.normalMatrix), qt.setValue(L, "modelMatrix", z.matrixWorld), F.uniformsGroups !== void 0) {
              let te = F.uniformsGroups;
              for (let fe = 0, rn = te.length; fe < rn; fe++) {
                let rl = te[fe];
                ht.update(rl, ye), ht.bind(rl, ye);
              }
            }
            return ye;
          }
          function nh(v, C) {
            v.ambientLightColor.needsUpdate = C, v.sunLights.needsUpdate = C, v.sunLightShadows.needsUpdate = C, v.directionalLights.needsUpdate = C, v.directionalLightShadows.needsUpdate = C, v.pointLights.needsUpdate = C, v.pointLightShadows.needsUpdate = C, v.spotLights.needsUpdate = C, v.spotLightShadows.needsUpdate = C, v.rectAreaLights.needsUpdate = C, v.hemisphereLights.needsUpdate = C;
          }
          function ih(v) {
            return v.isMeshLambertMaterial || v.isMeshToonMaterial || v.isMeshPhongMaterial || v.isMeshStandardMaterial || v.isShadowMaterial || v.isShaderMaterial && v.lights === true;
          }
          this.getActiveCubeFace = function() {
            return J;
          }, this.getActiveMipmapLevel = function() {
            return G;
          }, this.getRenderTarget = function() {
            return K;
          }, this.setRenderTargetTextures = function(v, C, V) {
            let F = wt.get(v);
            F.__autoAllocateDepthBuffer = v.resolveDepthBuffer === false, F.__autoAllocateDepthBuffer === false && (F.__useRenderToTexture = false), wt.get(v.texture).__webglTexture = C, wt.get(v.depthTexture).__webglTexture = F.__autoAllocateDepthBuffer ? void 0 : V, F.__hasExternalTextures = true;
          }, this.setRenderTargetFramebuffer = function(v, C) {
            let V = wt.get(v);
            V.__webglFramebuffer = C, V.__useDefaultFramebuffer = C === void 0;
          }, this.setRenderTarget = function(v, C = 0, V = 0) {
            K = v, J = C, G = V;
            let F = null, z = false, ot = false;
            if (v) {
              let lt = wt.get(v);
              if (lt.__useDefaultFramebuffer !== void 0) {
                rt.bindFramebuffer(L.FRAMEBUFFER, lt.__webglFramebuffer), gt.copy(v.viewport), _t.copy(v.scissor), Vt = v.scissorTest, rt.viewport(gt), rt.scissor(_t), rt.setScissorTest(Vt), W = -1;
                return;
              } else if (lt.__webglFramebuffer === void 0) Dt.setupRenderTarget(v);
              else if (lt.__hasExternalTextures) Dt.rebindTextures(v, wt.get(v.texture).__webglTexture, wt.get(v.depthTexture).__webglTexture);
              else if (v.depthBuffer) {
                let It = v.depthTexture;
                if (lt.__boundDepthTexture !== It) {
                  if (It !== null && wt.has(It) && (v.width !== It.image.width || v.height !== It.image.height)) throw new Error("THREE.WebGLRenderer: Attached DepthTexture is initialized to the incorrect size.");
                  Dt.setupDepthRenderbuffer(v);
                }
              }
              let mt = v.texture;
              (mt.isData3DTexture || mt.isDataArrayTexture || mt.isCompressedArrayTexture) && (ot = true);
              let Tt = wt.get(v).__webglFramebuffer;
              v.isWebGLCubeRenderTarget ? (Array.isArray(Tt[C]) ? F = Tt[C][V] : F = Tt[C], z = true) : v.samples > 0 && Dt.useMultisampledRTT(v) === false ? F = wt.get(v).__webglMultisampledFramebuffer : Array.isArray(Tt) ? F = Tt[V] : F = Tt, gt.copy(v.viewport), _t.copy(v.scissor), Vt = v.scissorTest;
            } else gt.copy(Et).multiplyScalar(pt).round(), _t.copy(Jt).multiplyScalar(pt).round(), Vt = ne;
            if (V !== 0 && (F = P), rt.bindFramebuffer(L.FRAMEBUFFER, F) && rt.drawBuffers(v, F), rt.viewport(gt), rt.scissor(_t), rt.setScissorTest(Vt), z) {
              let lt = wt.get(v.texture);
              L.framebufferTexture2D(L.FRAMEBUFFER, L.COLOR_ATTACHMENT0, L.TEXTURE_CUBE_MAP_POSITIVE_X + C, lt.__webglTexture, V);
            } else if (ot) {
              let lt = C;
              for (let mt = 0; mt < v.textures.length; mt++) {
                let Tt = wt.get(v.textures[mt]);
                L.framebufferTextureLayer(L.FRAMEBUFFER, L.COLOR_ATTACHMENT0 + mt, Tt.__webglTexture, V, lt);
              }
            } else if (v !== null && V !== 0) {
              let lt = wt.get(v.texture);
              L.framebufferTexture2D(L.FRAMEBUFFER, L.COLOR_ATTACHMENT0, L.TEXTURE_2D, lt.__webglTexture, V);
            }
            W = -1;
          };
          function sl(v) {
            let C = wt.get(v);
            return (C.__readFormat !== v.format || C.__readType !== v.type) && (C.__readFormat = v.format, C.__readType = v.type, C.__formatReadable = re.textureFormatReadable(v.format), C.__typeReadable = re.textureTypeReadable(v.type)), C;
          }
          this.readRenderTargetPixels = function(v, C, V, F, z, ot, yt, lt = 0) {
            if (!(v && v.isWebGLRenderTarget)) {
              Ct("WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");
              return;
            }
            let mt = wt.get(v).__webglFramebuffer;
            if (v.isWebGLCubeRenderTarget && yt !== void 0 && (mt = mt[yt]), Array.isArray(mt) && (mt = mt[0]), mt) {
              let Tt = rt.getBoundFramebuffer(L.READ_FRAMEBUFFER);
              rt.bindFramebuffer(L.READ_FRAMEBUFFER, mt);
              try {
                let It = v.textures[lt], Ht = It.format, St = It.type;
                v.textures.length > 1 && L.readBuffer(L.COLOR_ATTACHMENT0 + lt);
                let zt = sl(It);
                if (zt.__formatReadable === false) {
                  Ct("WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");
                  return;
                }
                if (zt.__typeReadable === false) {
                  Ct("WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");
                  return;
                }
                C >= 0 && C <= v.width - F && V >= 0 && V <= v.height - z && L.readPixels(C, V, F, z, nt.convert(Ht), nt.convert(St), ot);
              } finally {
                rt.bindFramebuffer(L.READ_FRAMEBUFFER, Tt);
              }
            }
          }, this.readRenderTargetPixelsAsync = async function(v, C, V, F, z, ot, yt, lt = 0) {
            if (!(v && v.isWebGLRenderTarget)) throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");
            let mt = wt.get(v).__webglFramebuffer;
            if (v.isWebGLCubeRenderTarget && yt !== void 0 && (mt = mt[yt]), Array.isArray(mt) && (mt = mt[0]), mt) if (C >= 0 && C <= v.width - F && V >= 0 && V <= v.height - z) {
              let Tt = rt.getBoundFramebuffer(L.READ_FRAMEBUFFER);
              rt.bindFramebuffer(L.READ_FRAMEBUFFER, mt);
              let It = v.textures[lt], Ht = It.format, St = It.type;
              v.textures.length > 1 && L.readBuffer(L.COLOR_ATTACHMENT0 + lt);
              let zt = sl(It);
              if (zt.__formatReadable === false) throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");
              if (zt.__typeReadable === false) throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");
              let le = L.createBuffer();
              L.bindBuffer(L.PIXEL_PACK_BUFFER, le), L.bufferData(L.PIXEL_PACK_BUFFER, ot.byteLength, L.STREAM_READ), L.readPixels(C, V, F, z, nt.convert(Ht), nt.convert(St), 0), L.bindBuffer(L.PIXEL_PACK_BUFFER, null), rt.bindFramebuffer(L.READ_FRAMEBUFFER, Tt);
              let Qt = L.fenceSync(L.SYNC_GPU_COMMANDS_COMPLETE, 0);
              return L.flush(), await mc(L, Qt, 4), L.bindBuffer(L.PIXEL_PACK_BUFFER, le), L.getBufferSubData(L.PIXEL_PACK_BUFFER, 0, ot), L.bindBuffer(L.PIXEL_PACK_BUFFER, null), L.deleteBuffer(le), L.deleteSync(Qt), ot;
            } else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.");
          }, this.copyFramebufferToTexture = function(v, C = null, V = 0) {
            let F = Math.pow(2, -V), z = Math.floor(v.image.width * F), ot = Math.floor(v.image.height * F), yt = C !== null ? C.x : 0, lt = C !== null ? C.y : 0;
            Dt.setTexture2D(v, 0), rt.activeTexture(L.TEXTURE0), L.copyTexSubImage2D(L.TEXTURE_2D, V, 0, 0, yt, lt, z, ot), rt.unbindTexture();
          }, this.copyTextureToTexture = function(v, C, V = null, F = null, z = 0, ot = 0) {
            let yt, lt, mt, Tt, It, Ht, St, zt, le, Qt = v.isCompressedTexture ? v.mipmaps[ot] : v.image;
            if (V !== null) yt = V.max.x - V.min.x, lt = V.max.y - V.min.y, mt = V.isBox3 ? V.max.z - V.min.z : 1, Tt = V.min.x, It = V.min.y, Ht = V.isBox3 ? V.min.z : 0;
            else {
              let qt = Math.pow(2, -z);
              yt = Math.floor(v.width * qt), lt = Math.floor(v.height * qt), v.isDataArrayTexture ? mt = Qt.depth : v.isData3DTexture ? mt = Math.floor(Qt.depth * qt) : mt = 1, Tt = 0, It = 0, Ht = 0;
            }
            F !== null ? (St = F.x, zt = F.y, le = F.z) : (St = 0, zt = 0, le = 0);
            let Kt = nt.convert(C.format), ve = nt.convert(C.type), Mt;
            C.isData3DTexture ? (Dt.setTexture3D(C, 0), Mt = L.TEXTURE_3D) : C.isDataArrayTexture || C.isCompressedArrayTexture ? (Dt.setTexture2DArray(C, 0), Mt = L.TEXTURE_2D_ARRAY) : (Dt.setTexture2D(C, 0), Mt = L.TEXTURE_2D), rt.activeTexture(L.TEXTURE0), rt.pixelStorei(L.UNPACK_FLIP_Y_WEBGL, C.flipY), rt.pixelStorei(L.UNPACK_PREMULTIPLY_ALPHA_WEBGL, C.premultiplyAlpha), rt.pixelStorei(L.UNPACK_ALIGNMENT, C.unpackAlignment);
            let Te = rt.getParameter(L.UNPACK_ROW_LENGTH), Yt = rt.getParameter(L.UNPACK_IMAGE_HEIGHT), qn = rt.getParameter(L.UNPACK_SKIP_PIXELS), ye = rt.getParameter(L.UNPACK_SKIP_ROWS), vs = rt.getParameter(L.UNPACK_SKIP_IMAGES);
            rt.pixelStorei(L.UNPACK_ROW_LENGTH, Qt.width), rt.pixelStorei(L.UNPACK_IMAGE_HEIGHT, Qt.height), rt.pixelStorei(L.UNPACK_SKIP_PIXELS, Tt), rt.pixelStorei(L.UNPACK_SKIP_ROWS, It), rt.pixelStorei(L.UNPACK_SKIP_IMAGES, Ht);
            let Pn = v.isDataArrayTexture || v.isData3DTexture, Yn = C.isDataArrayTexture || C.isData3DTexture;
            if (v.isDepthTexture) {
              let qt = wt.get(v), ge = wt.get(C), Ze = wt.get(qt.__renderTarget), te = wt.get(ge.__renderTarget);
              rt.bindFramebuffer(L.READ_FRAMEBUFFER, Ze.__webglFramebuffer), rt.bindFramebuffer(L.DRAW_FRAMEBUFFER, te.__webglFramebuffer);
              for (let fe = 0; fe < mt; fe++) Pn && (L.framebufferTextureLayer(L.READ_FRAMEBUFFER, L.COLOR_ATTACHMENT0, wt.get(v).__webglTexture, z, Ht + fe), L.framebufferTextureLayer(L.DRAW_FRAMEBUFFER, L.COLOR_ATTACHMENT0, wt.get(C).__webglTexture, ot, le + fe)), L.blitFramebuffer(Tt, It, Tt + yt, It + lt, St, zt, St + yt, zt + lt, L.DEPTH_BUFFER_BIT, L.NEAREST);
              rt.bindFramebuffer(L.READ_FRAMEBUFFER, null), rt.bindFramebuffer(L.DRAW_FRAMEBUFFER, null);
            } else if (z !== 0 || v.isRenderTargetTexture || wt.has(v)) {
              let qt = wt.get(v), ge = wt.get(C);
              rt.bindFramebuffer(L.READ_FRAMEBUFFER, B), rt.bindFramebuffer(L.DRAW_FRAMEBUFFER, H);
              for (let Ze = 0; Ze < mt; Ze++) Pn ? L.framebufferTextureLayer(L.READ_FRAMEBUFFER, L.COLOR_ATTACHMENT0, qt.__webglTexture, z, Ht + Ze) : L.framebufferTexture2D(L.READ_FRAMEBUFFER, L.COLOR_ATTACHMENT0, L.TEXTURE_2D, qt.__webglTexture, z), Yn ? L.framebufferTextureLayer(L.DRAW_FRAMEBUFFER, L.COLOR_ATTACHMENT0, ge.__webglTexture, ot, le + Ze) : L.framebufferTexture2D(L.DRAW_FRAMEBUFFER, L.COLOR_ATTACHMENT0, L.TEXTURE_2D, ge.__webglTexture, ot), z !== 0 ? L.blitFramebuffer(Tt, It, Tt + yt, It + lt, St, zt, St + yt, zt + lt, L.COLOR_BUFFER_BIT, L.NEAREST) : Yn ? L.copyTexSubImage3D(Mt, ot, St, zt, le + Ze, Tt, It, yt, lt) : L.copyTexSubImage2D(Mt, ot, St, zt, Tt, It, yt, lt);
              rt.bindFramebuffer(L.READ_FRAMEBUFFER, null), rt.bindFramebuffer(L.DRAW_FRAMEBUFFER, null);
            } else Yn ? v.isDataTexture || v.isData3DTexture ? L.texSubImage3D(Mt, ot, St, zt, le, yt, lt, mt, Kt, ve, Qt.data) : C.isCompressedArrayTexture ? L.compressedTexSubImage3D(Mt, ot, St, zt, le, Qt.width, Qt.height, mt, Kt, Qt.data) : L.texSubImage3D(Mt, ot, St, zt, le, yt, lt, mt, Kt, ve, Qt) : v.isDataTexture ? L.texSubImage2D(L.TEXTURE_2D, ot, St, zt, yt, lt, Kt, ve, Qt.data) : v.isCompressedTexture ? L.compressedTexSubImage2D(L.TEXTURE_2D, ot, St, zt, Qt.width, Qt.height, Kt, Qt.data) : L.texSubImage2D(L.TEXTURE_2D, ot, St, zt, yt, lt, Kt, ve, Qt);
            rt.pixelStorei(L.UNPACK_ROW_LENGTH, Te), rt.pixelStorei(L.UNPACK_IMAGE_HEIGHT, Yt), rt.pixelStorei(L.UNPACK_SKIP_PIXELS, qn), rt.pixelStorei(L.UNPACK_SKIP_ROWS, ye), rt.pixelStorei(L.UNPACK_SKIP_IMAGES, vs), ot === 0 && C.generateMipmaps === true && C.mipmapsAutoUpdate === true && L.generateMipmap(Mt), rt.unbindTexture();
          }, this.initRenderTarget = function(v) {
            wt.get(v).__webglFramebuffer === void 0 && Dt.setupRenderTarget(v);
          }, this.initTexture = function(v) {
            v.isCubeTexture ? Dt.setTextureCube(v, 0) : v.isData3DTexture ? Dt.setTexture3D(v, 0) : v.isDataArrayTexture || v.isCompressedArrayTexture ? Dt.setTexture2DArray(v, 0) : Dt.setTexture2D(v, 0), rt.unbindTexture();
          }, this.resetState = function() {
            J = 0, G = 0, K = null, rt.reset(), ct.reset();
          }, typeof __THREE_DEVTOOLS__ < "u" && __THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe", { detail: this }));
        }
        get coordinateSystem() {
          return We;
        }
        get outputColorSpace() {
          return this._outputColorSpace;
        }
        set outputColorSpace(t) {
          this._outputColorSpace = t;
          let e = this.getContext();
          e.drawingBufferColorSpace = Wt._getDrawingBufferColorSpace(t), e.unpackColorSpace = Wt._getUnpackColorSpace();
        }
      };
    }
  });

  // safety-dashboard/site-scene.js
  var site_scene_exports = {};
  __export(site_scene_exports, {
    createPark: () => createPark
  });
  function buildPark(scene) {
    const blocks = [];
    const cylinders = [];
    const trees = [];
    function place(group, x, z, base, width, depth, height, color) {
      const matrix = new $t().makeScale(width, height, depth);
      matrix.setPosition(x - 500, base + height / 2, (z - 500) * DEPTH / 1e3);
      group.push({ matrix, color });
    }
    const box = (...args) => place(blocks, ...args);
    const drum = (x, z, base, width, height, color) => place(cylinders, x, z, base, width, width, height, color);
    const edge = 5294060;
    const road = 1650755;
    const trim = 8961757;
    const pad = 3165795;
    const steel = 5534862;
    const dark = 1254970;
    box(500, 500, -32, 914, 662, 12, 860214);
    box(500, 500, -20, 912, 660, 2, edge);
    box(500, 500, -18, 910, 658, 14, 2312036);
    box(500, 500, -4, 904, 652, 2, trim);
    box(500, 500, -2, 900, 648, 2, road);
    for (const z of [170, 480, 810]) {
      for (let x = 112; x < 890; x += 20) box(x, z, 0, 10, 1.5, 0.4, trim);
    }
    for (const x of [115, 345, 580, 885]) {
      for (let z = 185; z < 810; z += 25) box(x, z, 0, 1.5, 10, 0.5, trim);
    }
    for (const [x, width] of [[230, 190], [462, 193], [732, 263]]) {
      for (const z of [325, 645]) {
        box(x, z, 0, width, 202, 1.5, 6784923);
        box(x, z, 1.5, width - 4, 198, 0.7, pad);
      }
    }
    for (let i12 = 0; i12 < 43; i12++) {
      const height = 12 + i12 * 31 % 12;
      for (const z of [121, 872]) {
        if (i12 % 11 === 0) continue;
        place(trees, 85 + i12 * 20, z, 0, 14, 14, height, i12 % 3 ? 2389369 : 3379341);
      }
      if (i12 % 2 === 0) box(86 + i12 * 20, 902, -14, 14, 1, 4, edge);
    }
    for (let z = 160; z < 865; z += 24) {
      for (const x of [75, 925]) place(trees, x, z, 0, 15, 15, 18, 2588286);
    }
    function hall(x, z, width, depth, h, roof) {
      box(x + 6, z + 6, 2.2, width + 8, depth + 8, 0.5, dark);
      box(x, z, 2.7, width, depth, h, steel);
      for (let y = 10; y < h - 3; y += 13) {
        box(x, z, y, width + 1, depth + 1, 6, dark);
        for (let i12 = 8; i12 < width - 5; i12 += 14) {
          box(x - width / 2 + i12, z + depth / 1.6, y + 1, 9, 2, 3, i12 % 3 ? edge : trim);
        }
        box(x + width / 2, z, y + 1, 2, depth - 9, 3, 3577531);
      }
      box(x, z, h + 3, width + 4, depth + 4, 3, trim);
      box(x, z, h + 6, width, depth, 1, roof);
      for (let i12 = 6; i12 < width; i12 += 12) {
        box(x - width / 2 + i12, z, h + 7, 1.5, depth - 3, 1.2, steel);
      }
      for (const offset of [-1, 1]) {
        box(x, z + offset * depth / 3.6, h + 8, width * 0.81, 7, 3, dark);
        box(x, z + offset * depth / 3.6, h + 11, width * 0.81, 5, 0.5, trim);
      }
      for (let i12 = 15; i12 < width - 8; i12 += 24) {
        box(x - width / 2 + i12, z, h + 8, 15, 14, 4, pad);
        drum(x - width / 2 + i12, z, h + 12, 10, 2, 10468556);
        drum(x - width / 2 + i12, z, h + 14, 7, 1, dark);
      }
    }
    hall(246, 307, 123, 128, 48, 7115959);
    hall(182, 670, 57, 119, 35, 4352913);
    hall(285, 660, 54, 135, 43, 6919347);
    hall(458, 265, 155, 56, 35, 4165812);
    hall(774, 284, 155, 96, 51, 5602462);
    hall(783, 408, 141, 44, 30, 6327212);
    hall(414, 638, 48, 85, 30, 5342892);
    hall(655, 670, 80, 108, 28, 5473189);
    function tank(x, z, d, height) {
      drum(x, z, 2, d + 7, 4, dark);
      drum(x, z, 6, d, height, 9020860);
      for (const y of [9, height * 0.55, height + 3]) drum(x, z, y, d + 1.5, 2, 3302276);
      drum(x, z, height + 6, d + 1, 2, trim);
      drum(x, z, height + 8, d - 5, 1, 6521757);
      drum(x, z, height + 9, d / 4, 3, 12245483);
      box(x, z + d / 3.2, 6, 3, d / 2, height + 5, 9944273);
    }
    for (const x of [404, 466, 528]) tank(x, 384, 48, 40);
    for (const x of [764, 830]) {
      for (const z of [583, 678]) tank(x, z, 53, 34);
    }
    for (const x of [483, 526, 633, 668]) {
      const z = x > 600 ? 285 : 651;
      const h = x > 600 ? 90 : 65;
      drum(x, z, 2, 24, 12, dark);
      drum(x, z, 14, 14, h, 9678533);
      for (let y = h - 22; y < h + 14; y += 14) drum(x, z, y, 15, 6, 14123607);
      drum(x, z, h + 14, 11, 1, dark);
      for (let i12 = 0; i12 < 3; i12++) box(x + i12 * 6 - 6, z + 42, 2, 4, 61, 12, trim);
    }
    for (const z of [433, 735]) {
      for (let x = 380; x < 697; x += 40) box(x, z, 2, 4, 14, 13, dark);
      for (let i12 = 0; i12 < 3; i12++) box(535, z + i12 * 6 - 6, 15, 318, 3, 3, i12 === 0 ? 13675115 : trim);
    }
    const material = new mr();
    const batches = [];
    function batch(geometry, items) {
      const mesh = new ur(geometry, material, items.length);
      items.forEach(({ matrix, color }, index) => {
        mesh.setMatrixAt(index, matrix);
        mesh.setColorAt(index, new kt(color));
      });
      scene.add(mesh);
      batches.push(mesh);
    }
    batch(new ti(), blocks);
    batch(new fr(0.5, 0.5, 1, 20), cylinders);
    batch(new fr(0.08, 0.5, 1, 6), trees);
    return () => {
      for (const mesh of batches) {
        mesh.geometry.dispose();
        mesh.dispose();
      }
      material.dispose();
    };
  }
  function createPark(canvas, context) {
    const renderer = new Zo({ canvas, context });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    const camera = new Ei(-1, 1, 1, -1, 1, 4200);
    function setCamera(yaw, elevation) {
      const horizontal = Math.cos(elevation) * 1400;
      camera.position.set(Math.sin(yaw) * horizontal, Math.sin(elevation) * 1400, Math.cos(yaw) * horizontal);
      camera.lookAt(0, 0, 0);
    }
    setCamera(YAW, ELEVATION);
    const scene = new lr();
    const sun = new Ir(14544127, 2.4);
    sun.position.set(-4, 7, 3);
    scene.add(new Rr(14217727, 6720952, 1.55), sun);
    const release = buildPark(scene);
    return {
      render({ width, height, cx, cy, scale, yaw = YAW, elevation = ELEVATION }) {
        if (canvas.clientWidth !== width || canvas.clientHeight !== height || !canvas.dataset.sized) {
          renderer.setSize(width, height);
          canvas.dataset.sized = "true";
        }
        setCamera(yaw, elevation);
        camera.left = -cx / scale;
        camera.right = (width - cx) / scale;
        camera.top = cy / scale;
        camera.bottom = (cy - height) / scale;
        camera.updateProjectionMatrix();
        renderer.render(scene, camera);
      },
      dispose() {
        release();
        renderer.dispose();
      }
    };
  }
  var init_site_scene = __esm({
    "safety-dashboard/site-scene.js"() {
      init_three();
      init_site_model();
    }
  });

  // safety-dashboard/site-map.js
  init_site_model();
  var MIN_TILT = 20 * Math.PI / 180;
  var MAX_TILT = 78 * Math.PI / 180;
  var iconPaths = {
    robot: '<rect x="3" y="6" width="18" height="12" rx="4"/><path d="M12 3v3M8 11v2m8-2v2M1 10v4m22-4v4M7 18v2m10-2v2"/>',
    work: '<path d="M12 2 3 6v6q1 7 9 10 8-3 9-10V6Z M8 12l3 3 5-6"/>',
    dock: '<path d="M14 2 4 14h7l-1 8 10-13h-7z" fill="currentColor"/>',
    alert: '<path d="M12 2 1 21h22Z" fill="currentColor"/><path stroke="#35161a" d="M12 9v4m0 4v.1"/>',
    ap: '<path d="M2 9a15 15 0 0 1 20 0M5 13a10 10 0 0 1 14 0M9 17a5 5 0 0 1 6 0M12 20v.1"/>',
    point: '<circle cx="12" cy="12" r="7" fill="currentColor" stroke="white" stroke-width="3"/>'
  };
  var layerNames = { robot: "\u673A\u5668\u4EBA", dock: "\u5145\u7535\u623F", point: "\u5DE1\u68C0\u70B9", ap: "AP \u8BBE\u5907", work: "\u4F5C\u4E1A\u770B\u62A4", alert: "\u544A\u8B66" };
  var byId = (id2) => document.getElementById(id2);
  var clamp = (value, min, max) => Math.max(min, Math.min(value, max));
  function makePin(item, labels) {
    const pin = document.createElement("button");
    pin.type = "button";
    pin.className = `site-pin pin-${item.kind}`;
    pin.dataset.feature = item.id;
    pin.dataset.status = item.state || item.status;
    pin.title = [layerNames[item.kind], item.id, item.name, item.label, item.kind === "work" && item.status].filter(Boolean).join(" \xB7 ");
    pin.setAttribute("aria-label", pin.title);
    pin.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${iconPaths[item.kind]}</svg>`;
    if (labels && ["robot", "work"].includes(item.kind)) {
      const name = document.createElement("span");
      name.textContent = item.kind === "work" ? item.name : item.id;
      pin.append(name);
    }
    return pin;
  }
  function addShape(group, type, className, points, id2) {
    const shape = document.createElementNS("http://www.w3.org/2000/svg", type);
    shape.setAttribute("points", points.map((p) => `${p.x},${p.y}`).join(" "));
    shape.setAttribute("class", className);
    if (id2) shape.dataset.feature = id2;
    group.append(shape);
  }
  function placePins(pins, project, width, height) {
    const leaders = byId("map-leaders");
    leaders.replaceChildren();
    const used = [];
    for (const { pin, item, w, h } of pins) {
      const anchor = project(item.coords);
      pin.hidden = !anchor || anchor.x < 0 || anchor.x > width || anchor.y < 0 || anchor.y > height;
      if (pin.hidden) continue;
      const above = item.kind === "work" ? 64 : item.kind === "robot" ? 30 : 0;
      let x, y;
      const offsets = [[0, 0], [0, -30], [0, 30], [32, 0], [-32, 0], [40, -34], [-40, -34], [0, -60], [0, 60], [72, 0], [-72, 0]];
      for (const [dx, dy] of offsets) {
        x = clamp(anchor.x + dx, w / 2 + 3, width - w / 2 - 3);
        y = clamp(anchor.y - above + dy, h / 2 + 3, height - h / 2 - 3);
        if (!used.some((b) => Math.abs(x - b.x) < (w + b.w) / 2 + 3 && Math.abs(y - b.y) < (h + b.h) / 2 + 3)) break;
      }
      used.push({ x, y, w, h });
      pin.style.left = `${x}px`;
      pin.style.top = `${y}px`;
      if (Math.hypot(anchor.x - x, anchor.y - y) > 10) {
        addShape(leaders, "polyline", `leader lead-${item.kind}`, [anchor, { x, y }]);
      }
    }
  }
  function renderBoard(items, layers) {
    const board = byId("task-board");
    if (!board) return;
    board.replaceChildren();
    for (const kind of ["route", "work"]) {
      const patrol = kind === "route";
      if (patrol ? !layers.route : !layers.work && !layers.zones) continue;
      const tasks = items.filter((i12) => i12.kind === kind);
      const row = document.createElement("div");
      row.className = `task-row row-${kind}`;
      const title = document.createElement("strong");
      title.textContent = patrol ? "\u5DE1\u68C0\u8DEF\u7EBF" : "\u4F5C\u4E1A\u770B\u62A4";
      row.append(title);
      if (!tasks.length) row.append("\u6682\u65E0\u7B26\u5408\u6761\u4EF6\u7684\u4EFB\u52A1");
      for (const task of tasks) {
        const button = document.createElement("button");
        button.dataset.feature = task.id;
        button.dataset.status = task.state;
        button.title = [task.id, task.name, task.status, task.robot || task.bot].join(" \xB7 ");
        const name = document.createElement("span");
        name.textContent = patrol ? `${task.bot} \xB7 ${task.name}` : task.name;
        const status = document.createElement("b");
        status.textContent = patrol ? task.prog : task.status;
        button.append(name, status);
        row.append(button);
      }
      board.append(row);
    }
  }
  function createSiteMap({ onSelect, onMove, onEmpty, onOrbit }) {
    const root = byId("map");
    const canvas = byId("site-scene");
    const aerial = byId("site-image");
    const plane = byId("btn-plane");
    const notice = byId("map-notice");
    const pinLayer = byId("site-pins");
    const paths = byId("patrol-paths");
    const regions = byId("map-regions");
    const controller = new AbortController();
    const { signal } = controller;
    let park, frame, drag, layers, selected;
    let width = root.clientWidth, height = root.clientHeight;
    let zoom = 1, panX = 0, panY = 0;
    let flat = false;
    let dirty = true;
    let pins = [], features = [];
    let orbit = { yaw: 0, elevation: ELEVATION };
    function scale() {
      const y = flat ? orbit.yaw : YAW + orbit.yaw;
      const c = Math.abs(Math.cos(y)), s = Math.abs(Math.sin(y));
      const depth = flat ? FLAT_DEPTH : 800;
      const e = flat ? 1 : Math.sin(orbit.elevation);
      const refY = flat ? 0 : YAW;
      const refE = flat ? 1 : Math.sin(ELEVATION);
      const refC = Math.abs(Math.cos(refY)), refS = Math.abs(Math.sin(refY));
      const w = 1e3 * c + depth * s;
      const h = (1e3 * s + depth * c) * e;
      const refW = 1e3 * refC + depth * refS;
      const refH = (1e3 * refS + depth * refC) * refE;
      const fitW = (flat ? 1010 : 1140) * w / refW;
      const fitH = (flat ? 590 : 705) * h / refH;
      return zoom * Math.min(width / fitW, height / fitH);
    }
    function project(coords) {
      const point = projectSite(coords, flat, orbit);
      if (!point) return null;
      return { x: width / 2 + panX + point.x * scale(), y: height / 2 + panY + point.y * scale() };
    }
    function compassAngle() {
      if (flat) return orbit.yaw;
      const angleOf = (yaw, elevation) => Math.atan2(Math.sin(yaw), Math.cos(yaw) * Math.sin(elevation));
      return angleOf(YAW + orbit.yaw, orbit.elevation) - angleOf(YAW, ELEVATION);
    }
    function paintCompass() {
      const compass = document.querySelector(".map-compass");
      if (compass) compass.style.transform = `rotate(${compassAngle()}rad)`;
    }
    function paint() {
      frame = 0;
      if (document.hidden || !width || !height) return;
      if (dirty) {
        const cx = width / 2 + panX;
        const cy = height / 2 + panY;
        if (flat) {
          aerial.style.width = `${1e3 * scale()}px`;
          aerial.style.left = `${cx}px`;
          aerial.style.top = `${cy}px`;
          aerial.style.transform = `translate(-50%, -50%) rotate(${orbit.yaw}rad)`;
        } else if (park) {
          park.render({ width, height, cx, cy, scale: scale(), yaw: YAW + orbit.yaw, elevation: orbit.elevation });
        }
        paintCompass();
        dirty = false;
      }
      paths.replaceChildren();
      regions.replaceChildren();
      for (const item of features) {
        if (item.kind === "work" && layers.zones) {
          const polygon = item.guardZone.map(project);
          if (polygon.length < 3 || polygon.includes(null)) continue;
          addShape(regions, "polygon", `guard-zone ${item.state}`, polygon, item.id);
          addShape(regions, "polygon", "zone-hatch", polygon);
        }
        if (item.kind === "route") {
          for (const [part, coords] of [["past", item.path], ["next", item.futurePath]]) {
            const line = coords?.map(project);
            if (!line || line.length < 2 || line.includes(null)) continue;
            addShape(paths, "polyline", "route-bed", line, item.id);
            addShape(paths, "polyline", `route-line ${part}`, line, item.id);
          }
        }
      }
      placePins(pins, project, width, height);
      onMove();
    }
    function invalidate(viewChanged = true) {
      if (viewChanged) dirty = true;
      if (!frame && !signal.aborted && !document.hidden) frame = requestAnimationFrame(paint);
    }
    function setView(value, x, y) {
      zoom = clamp(value, 0.7, 4);
      panX = clamp(x, -500 * scale(), 500 * scale());
      panY = clamp(y, -350 * scale(), 350 * scale());
      byId("zoom-in").disabled = zoom >= 4;
      byId("zoom-out").disabled = zoom <= 0.7;
      invalidate();
    }
    function changeZoom(factor, x = 0, y = 0) {
      const ratio = clamp(zoom * factor, 0.7, 4) / zoom;
      setView(zoom * ratio, x + (panX - x) * ratio, y + (panY - y) * ratio);
    }
    function focus(coords, level = 1.85) {
      const point = projectSite(coords, flat, orbit);
      if (!point) return;
      const nextScale = scale() * level / zoom;
      setView(level, -point.x * nextScale, -point.y * nextScale);
    }
    function rotateBy(delta) {
      orbit.yaw = ((orbit.yaw + delta + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
      invalidate();
      onOrbit?.();
    }
    function tiltBy(delta) {
      orbit.elevation = clamp(orbit.elevation + delta, MIN_TILT, MAX_TILT);
      invalidate();
      onOrbit?.();
    }
    function resetOrbit() {
      orbit = { yaw: 0, elevation: ELEVATION };
      dirty = true;
    }
    function getOrbit() {
      return {
        yaw: orbit.yaw,
        elevation: orbit.elevation,
        yawDeg: Math.round(orbit.yaw * 180 / Math.PI),
        elevationDeg: Math.round(orbit.elevation * 180 / Math.PI)
      };
    }
    function switchPlane(isFlat, message = "") {
      flat = isFlat;
      root.classList.toggle("is-flat", flat);
      notice.textContent = message;
      canvas.hidden = flat;
      aerial.hidden = !flat;
      if (flat && !aerial.src) aerial.src = "safety-dashboard/assets/site-map-2d.jpg";
      plane.textContent = flat ? "3D" : "2D";
      plane.title = flat ? "\u5207\u6362\u4E09\u7EF4\u573A\u7AD9" : "\u5207\u6362\u4FEF\u89C6\u5E73\u9762\u56FE";
      plane.setAttribute("aria-label", plane.title);
      setView(1, 0, 0);
    }
    async function initScene() {
      plane.disabled = true;
      try {
        const gl2 = canvas.getContext("webgl2", { alpha: true, antialias: true, powerPreference: "low-power" });
        if (!gl2) throw new Error("WebGL2");
        const { createPark: createPark2 } = await Promise.resolve().then(() => (init_site_scene(), site_scene_exports));
        if (signal.aborted) return;
        park = createPark2(canvas, gl2);
        plane.disabled = false;
        invalidate();
      } catch {
        switchPlane(true, "\u4E09\u7EF4\u573A\u666F\u4E0D\u53EF\u7528\uFF0C\u5DF2\u5207\u6362\u81F3\u5E73\u9762\u56FE");
      }
    }
    canvas.addEventListener("webglcontextlost", (event) => {
      event.preventDefault();
      plane.disabled = true;
      switchPlane(true, "\u4E09\u7EF4\u6E32\u67D3\u4E2D\u65AD\uFF0C\u5DF2\u5207\u6362\u81F3\u5E73\u9762\u56FE");
    }, { signal });
    canvas.addEventListener("webglcontextrestored", () => {
      plane.disabled = !park;
      notice.textContent = "\u4E09\u7EF4\u573A\u666F\u5DF2\u6062\u590D\uFF0C\u53EF\u5207\u6362\u81F3 3D";
    }, { signal });
    aerial.onerror = () => {
      notice.textContent = "\u5E73\u9762\u56FE\u52A0\u8F7D\u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5\u672C\u5730\u5E95\u56FE\u6587\u4EF6";
    };
    plane.addEventListener("click", () => switchPlane(!flat), { signal });
    byId("zoom-in").addEventListener("click", () => changeZoom(1.3), { signal });
    byId("zoom-out").addEventListener("click", () => changeZoom(1 / 1.3), { signal });
    root.addEventListener("wheel", (event) => {
      event.preventDefault();
      const bounds = root.getBoundingClientRect();
      const kx = bounds.width ? width / bounds.width : 1;
      const ky = bounds.height ? height / bounds.height : 1;
      changeZoom(event.deltaY > 0 ? 0.9 : 1.1, (event.clientX - bounds.left) * kx - width / 2, (event.clientY - bounds.top) * ky - height / 2);
    }, { signal, passive: false });
    root.addEventListener("contextmenu", (event) => event.preventDefault(), { signal });
    root.addEventListener("pointerdown", (event) => {
      if (event.button !== 0 && event.button !== 2 || !event.isPrimary) return;
      if (event.button === 2 || event.shiftKey) {
        drag = { orbit: true, left: event.clientX, top: event.clientY, yaw: orbit.yaw, elevation: orbit.elevation };
      } else {
        drag = { left: event.clientX, top: event.clientY, panX, panY };
      }
    }, { signal });
    root.addEventListener("pointermove", (event) => {
      if (!drag || !event.isPrimary || !event.buttons) return;
      const dx = event.clientX - drag.left;
      const dy = event.clientY - drag.top;
      const bounds = root.getBoundingClientRect();
      const kx = bounds.width ? width / bounds.width : 1;
      const ky = bounds.height ? height / bounds.height : 1;
      if (drag.orbit) {
        if (!drag.moved && Math.hypot(dx, dy) < 4) return;
        drag.moved = true;
        orbit.yaw = drag.yaw + dx * kx * 6e-3;
        if (!flat) orbit.elevation = clamp(drag.elevation - dy * ky * 3e-3, MIN_TILT, MAX_TILT);
        invalidate();
        onOrbit?.();
        return;
      }
      if (!drag.moved && Math.hypot(dx, dy) < 4) return;
      drag.moved = true;
      root.setPointerCapture(event.pointerId);
      setView(zoom, drag.panX + dx * kx, drag.panY + dy * ky);
    }, { signal });
    root.addEventListener("pointercancel", () => {
      drag = null;
    }, { signal });
    function select(event) {
      const target = event.target.closest("[data-feature]");
      if (target) onSelect(target.dataset.feature);
      else if (root.contains(event.target)) onEmpty();
    }
    root.addEventListener("click", (event) => {
      if (!drag?.moved || !event.detail) select(event);
      drag = null;
    }, { signal });
    const board = byId("task-board");
    if (board) board.addEventListener("click", select, { signal });
    const observer = new ResizeObserver(() => {
      const before = scale();
      width = root.clientWidth;
      height = root.clientHeight;
      const ratio = before ? scale() / before : 1;
      setView(zoom, panX * ratio, panY * ratio);
    });
    observer.observe(root);
    document.addEventListener("visibilitychange", () => invalidate(), { signal });
    window.addEventListener("pagehide", (event) => {
      if (event.persisted) return;
      controller.abort();
      observer.disconnect();
      cancelAnimationFrame(frame);
      park?.dispose();
    }, { signal });
    initScene();
    return {
      project,
      focus,
      reset: () => {
        resetOrbit();
        setView(1, 0, 0);
        onOrbit?.();
      },
      rotateBy,
      tiltBy,
      getOrbit,
      update(items, ui2, focusId) {
        layers = getLayers(ui2);
        features = visibleFeatures(items, ui2);
        selected = focusId;
        renderBoard(features, layers);
        pins = features.filter((item) => item.kind !== "route" && (item.kind !== "work" || layers.work)).map((item) => ({ item, pin: makePin(item, layers.labels) }));
        pinLayer.replaceChildren(...pins.map(({ pin }) => pin));
        for (const entry of pins) {
          entry.w = entry.pin.offsetWidth;
          entry.h = entry.pin.offsetHeight;
          entry.pin.classList.toggle("selected", entry.item.id === selected);
        }
        invalidate(false);
      }
    };
  }

  // safety-dashboard/app.js
  init_site_model();
  var defaultLayers = () => ({
    mode: "all",
    labels: true,
    robots: true,
    points: true,
    docks: true,
    route: true,
    work: true,
    zones: true,
    workStatus: "all",
    alerts: true,
    aps: false,
    pointAreas: { A: true, B: true, C: true, E: true }
  });
  var robotFilter = "all";
  window.robotFilter = robotFilter;
  var state = {
    currentRobotId: "R-07",
    currentTaskId: "T-01",
    viewMode: "global",
    selectedRobotIds: ["R-07", "R-12", "R-02", "R-11", "R-05"],
    currentAlertId: null,
    currentDockId: null,
    currentEvidenceMode: "normal",
    pointAlertDecision: {},
    autoplayEnabled: true,
    autoplayIndex: 0,
    lastClick: { type: null, id: null },
    taskFilter: "all",
    currentInspectionPointId: null,
    currentMonitorPointId: null,
    currentMetricKey: null,
    lastAlertAction: null,
    alertPanelVisible: false,
    envMetricPopupKey: "O2",
    envHistoryRange: 7,
    envFocusPointIndex: 0,
    currentControlRobotId: null,
    mapUi: defaultLayers(),
    autoRotate: false,
    alertCarouselPage: 0,
    alertCarouselPauseUntil: 0,
    alertCarouselHover: false
  };
  var envRealtimeTicker = null;
  var alertCarouselTimer = null;
  var ROBOT_MILEAGE_KM = {
    "R-07": 4820,
    "R-12": 3960,
    "R-02": 2740,
    "R-11": 3210,
    "R-05": 3920
  };
  var ENV_METRIC_DEFS = {
    O2: { label: "\u6C27\u6C14 O2", unit: "\u6B21" },
    CH4: { label: "\u53EF\u71C3\u6C14\u4F53 CH4", unit: "\u6B21" },
    CO: { label: "\u4E00\u6C27\u5316\u78B3 CO", unit: "\u6B21" },
    H2S: { label: "\u786B\u5316\u6C22 H2S", unit: "\u6B21" }
  };
  var ATTACHMENT_SUMMARY_BASE = {
    gasSensors: { total: 24, normal: 22, offline: 2 },
    gimbals: { total: 10, normal: 9, offline: 1 }
  };
  var WEATHER_SNAPSHOT = { condition: "\u6674", temp: 26, wind: "\u4E1C\u5357\u98CE2\u7EA7", humidity: 58 };
  var popupAnchor = null;
  var getRobotBizStatus = (robot) => {
    if (!robot) return "standby";
    if (robot.status === "charging") return "charging";
    if ((robot.label || "").includes("\u8FD4\u822A")) return "returning";
    if (robot.status === "danger" || robot.status === "warn") return "returning";
    if (robot.taskId) return "executing";
    return "executing";
  };
  var setAlertPanelVisible = (visible) => {
    state.alertPanelVisible = visible;
    const panel = document.getElementById("alert-center");
    if (panel) panel.style.display = visible ? "flex" : "none";
  };
  var setTimelineVisible = (visible) => {
    const tl = document.getElementById("map-popup-timeline");
    if (!tl) return;
    tl.style.display = visible ? "flex" : "none";
  };
  var closeMapPopup = () => {
    const el = document.getElementById("map-popup-body");
    if (el) el.style.display = "none";
    popupAnchor = null;
    setTimelineVisible(false);
  };
  var getPointVisitStats = (pointId) => {
    const point = getAllInspectionPoints().find((p) => p.id === pointId);
    const base = point?.status === "pending" ? 0 : point?.status === "running" ? 2 : 3;
    const normal = 2 + base;
    const temporary = point?.status === "warn" || point?.status === "danger" ? 2 : 1;
    return { total: normal + temporary, normal, temporary };
  };
  var getDockQueueStats = (dock) => {
    const charging = dock.status === "charging" ? 1 : 0;
    const parked = dock.status === "safe" ? 1 : 0;
    const fullNotLeave = dock.fullNotLeave ?? (dock.status === "safe" ? 1 : 0);
    const queue = dock.queueCount ?? (dock.status === "charging" ? 1 : 0);
    return { charging, parked, fullNotLeave, queue };
  };
  var openEvidenceModal = ({
    image,
    device = "\u5DE1\u68C0\u5F71\u50CF",
    meta = "",
    title = "",
    thumbs = []
  } = {}) => {
    const modal = document.getElementById("evi-modal");
    const content = document.getElementById("evi-modal-content");
    if (!modal || !content) return;
    modal.style.display = "flex";
    content.style.backgroundImage = `url('${image || ""}')`;
    document.getElementById("modal-device").innerText = device;
    document.getElementById("modal-meta").innerText = meta;
    const titleEl = document.getElementById("evi-modal-title");
    if (titleEl) titleEl.innerText = title || `${device}${meta ? ` | ${meta}` : ""}`;
    const thumbsEl = document.getElementById("evi-modal-thumbs");
    if (thumbsEl) {
      thumbsEl.innerHTML = (thumbs || []).map((t, idx) => `
          <button class="evi-thumb ${idx === 0 ? "active" : ""}" data-img="${t.img}" data-label="${t.label || ""}">
            <span class="evi-thumb-img" style="background-image:url('${t.img}')"></span>
            <span class="evi-thumb-label">${t.label || "\u68C0\u6D4B\u9879"}</span>
          </button>
        `).join("");
      thumbsEl.querySelectorAll(".evi-thumb").forEach((btn) => {
        btn.onclick = (e) => {
          e.stopPropagation();
          thumbsEl.querySelectorAll(".evi-thumb").forEach((x) => x.classList.remove("active"));
          btn.classList.add("active");
          content.style.backgroundImage = `url('${btn.dataset.img}')`;
        };
      });
    }
  };
  var positionPopupAtFeature = (coords) => {
    popupAnchor = coords;
    const el = document.getElementById("map-popup-body");
    const point = map.project(coords);
    if (!point || !el) return;
    const screen = document.getElementById("screen");
    const screenRect = screen.getBoundingClientRect();
    const designW = screen.clientWidth || 1920;
    const designH = screen.clientHeight || 1080;
    const kx = screenRect.width / designW || 1;
    const ky = screenRect.height / designH || 1;
    const rect = document.getElementById("map").getBoundingClientRect();
    const mapLeft = (rect.left - screenRect.left) / kx;
    const mapTop = (rect.top - screenRect.top) / ky;
    const w = el.offsetWidth;
    const x = mapLeft + point.x;
    const left = x + w + 26 > designW ? x - w - 26 : x + 26;
    const top = mapTop + point.y - el.offsetHeight / 2;
    el.style.left = `${Math.max(8, Math.min(left, designW - w - 8))}px`;
    el.style.top = `${Math.max(8, Math.min(top, designH - el.offsetHeight - 10))}px`;
  };
  var showRobotPopup = (robotId) => {
    try {
      closeMapPopup();
      const r = DATA.robots.find((x) => x.id === robotId);
      if (!r) {
        console.warn("[Popup] Robot not found:", robotId);
        return;
      }
      const t = DATA.tasks[r.taskId] || {};
      const activeNode = t.timeline?.nodes?.find((n) => n.status === "active") || t.timeline?.nodes?.[0];
      const totalMileage = ROBOT_MILEAGE_KM[r.id] || 0;
      const todayMileage = Math.max(18, Math.round(r.battery / 100 * 42));
      const remainMileage = Math.round(r.battery / 100 * 120);
      const bc2 = r.battery > 50 ? "high" : r.battery > 20 ? "mid" : "low";
      const sm2 = { safe: "\u6267\u884C\u4E2D", warn: "\u6CE8\u610F", danger: "\u5F02\u5E38", charging: "\u5145\u7535\u4E2D" };
      const sc2 = { safe: "#22C55E", warn: "#F59E0B", danger: "#EF4444", charging: "#3B82F6" };
      const bgImg = t.bgImg || makeMockImg("Live", "#152338", "#2f4866");
      const now = /* @__PURE__ */ new Date();
      const ts2 = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}:${String(now.getSeconds()).padStart(2, "0")}`;
      const taskPoints = DATA.taskHierarchy[r.taskId]?.inspectionPoints || [];
      const selectedPoint = taskPoints.find((p) => p.id === state.currentInspectionPointId) || taskPoints[0];
      const attachmentMetrics = selectedPoint?.monitorPoints?.[0]?.metrics || {};
      const attachmentCardsHtml = buildAttachmentRealtimeCardsHtml(attachmentMetrics);
      const html = `
        <div class="map-popup">
            <div class="popup-header">
                <span class="popup-title">${r.id} \u5B9E\u65F6\u72B6\u6001</span>
                <span class="tag gold">${r.label}</span>
                <span class="popup-close-btn" onclick="closeMapPopup()">\u2715</span>
            </div>
            <div class="popup-body">
                <div class="popup-stats">
                    <div class="popup-stat">
                        <span class="popup-stat-label">\u8FD0\u884C\u72B6\u6001</span>
                        <span class="popup-stat-value" style="color:${sc2[r.status] || "#94A3B8"}">${sm2[r.status] || r.label}</span>
                    </div>
                    <div class="popup-stat">
                        <span class="popup-stat-label">\u5F53\u524D\u4EFB\u52A1</span>
                        <span class="popup-stat-value">${t.taskName || r.task || "\u65E0\u4EFB\u52A1"}</span>
                    </div>
                    <div class="popup-stat">
                        <span class="popup-stat-label">\u673A\u5668\u4EBA\u7C7B\u578B</span>
                        <span class="popup-stat-value">${r.robotType || "\u56DB\u8F6E"}</span>
                    </div>
                    <div class="popup-stat" style="grid-column:span 2">
                        <span class="popup-stat-label">\u5269\u4F59\u7535\u91CF / \u5269\u4F59\u91CC\u7A0B</span>
                        <div class="popup-battery">
                            <span class="popup-stat-value" style="min-width:86px">${r.battery}% / ${remainMileage}km</span>
                            <div class="battery-bar"><div class="battery-fill ${bc2}" style="width:${r.battery}%"></div></div>
                        </div>
                    </div>
                    <div class="popup-stat">
                        <span class="popup-stat-label">\u5F53\u524D\u5DE1\u68C0\u70B9</span>
                        <span class="popup-stat-value highlight">${activeNode?.name || "\u5F85\u547D"}</span>
                    </div>
                    <div class="popup-stat">
                        <span class="popup-stat-label">\u5269\u4F59\u91CC\u7A0B</span>
                        <span class="popup-stat-value">${remainMileage}km</span>
                    </div>
                    <div class="popup-stat">
                        <span class="popup-stat-label">\u4ECA\u65E5\u91CC\u7A0B</span>
                        <span class="popup-stat-value">${todayMileage}km</span>
                    </div>
                    <div class="popup-stat">
                        <span class="popup-stat-label">\u603B\u91CC\u7A0B</span>
                        <span class="popup-stat-value">${totalMileage}km</span>
                    </div>
                </div>
                <div class="popup-ptz">
                    <div class="ptz-header">
                        <span>\u2630 \u4E91\u53F0\u5B9E\u65F6\u89C6\u89D2</span>
                        <span class="ptz-live">\u25CF LIVE</span>
                    </div>
                    <div class="ptz-view" style="background-image:url('${bgImg}')">
                        <div class="ptz-crosshair"></div>
                        <div class="ptz-overlay-text">${r.id} | CAM-01 | ${ts2}</div>
                    </div>
                    <div class="ptz-action">
                        <button class="ptz-control-entry" onclick="goDispatchCenter('${r.id}')">\u524D\u5F80\u8C03\u5EA6\u53F0</button>
                    </div>
                </div>
                <div class="popup-metrics-section">
                    <div class="popup-metrics-title">\u6302\u4EF6\u68C0\u6D4B</div>
                    <div class="summary-grid two-columns env-realtime-grid slide-in">${attachmentCardsHtml}</div>
                </div>
            </div>
        </div>`;
      const el = document.getElementById("map-popup-body");
      if (el) {
        el.innerHTML = html;
        el.style.display = "block";
        el.style.transform = "";
      }
      positionPopupAtFeature(r.coords);
      setTimelineVisible(true);
      renderTimeline();
      console.log("[Popup] Robot popup shown for:", robotId);
    } catch (err) {
      console.error("[Popup] Error showing robot popup:", err);
    }
  };
  window.showRobotPopup = showRobotPopup;
  var openControlModal = (robotId) => {
    state.currentControlRobotId = robotId || state.currentRobotId || "--";
    const idEl = document.getElementById("control-robot-id");
    if (idEl) idEl.innerText = state.currentControlRobotId;
    const feedback2 = document.getElementById("control-feedback");
    if (feedback2) feedback2.innerText = "\u5C31\u7EEA\uFF0C\u7B49\u5F85\u63A7\u5236\u6307\u4EE4\u3002";
    const selectedRobot = DATA.robots.find((r) => r.id === state.currentControlRobotId);
    const taskData = selectedRobot?.taskId ? DATA.tasks[selectedRobot.taskId] : null;
    const viewScreen = document.getElementById("control-view-screen");
    if (viewScreen) {
      viewScreen.style.backgroundImage = `url('${taskData?.bgImg || makeMockImg("Control", "#152338", "#2f4866")}')`;
      viewScreen.style.filter = "grayscale(10%)";
    }
    state.currentEvidenceMode = "normal";
    document.querySelectorAll(".control-view-tab").forEach((tab) => {
      tab.classList.toggle("active", tab.dataset.view === "optical");
    });
    const meta = document.getElementById("control-view-meta");
    if (meta) meta.innerText = `${state.currentControlRobotId} | CAM-01 | OPTICAL`;
    const modal = document.getElementById("control-modal");
    if (modal) modal.style.display = "flex";
  };
  window.openControlModal = openControlModal;
  var goDispatchCenter = (robotId = "") => {
    const ctx = robotId ? `\u8C03\u5EA6\u5165\u53E3: ${robotId}` : "\u8C03\u5EA6\u5165\u53E3";
    document.getElementById("top-context").innerText = `${ctx}\uFF08\u9996\u9875\u4EC5\u8DF3\u8F6C\uFF0C\u4E0D\u6267\u884C\uFF09`;
  };
  var goCockpit = () => {
    document.getElementById("top-context").innerText = "\u9A7E\u9A76\u8231\u5165\u53E3\uFF08\u9996\u9875\u4EC5\u8DF3\u8F6C\uFF09";
  };
  window.goDispatchCenter = goDispatchCenter;
  window.goCockpit = goCockpit;
  var showInspectionPointPopup = (pointId) => {
    try {
      closeMapPopup();
      let point = null, taskId = null, taskData = null;
      for (const tk of Object.keys(DATA.taskHierarchy)) {
        const found = DATA.taskHierarchy[tk].inspectionPoints?.find((p) => p.id === pointId);
        if (found) {
          point = found;
          taskId = tk;
          taskData = DATA.tasks[tk];
          break;
        }
      }
      if (!point) {
        console.warn("[Popup] Inspection point not found:", pointId);
        return;
      }
      const coords = INSPECTION_POINT_COORDS[pointId];
      if (!coords) {
        console.warn("[Popup] No coords for:", pointId);
        return;
      }
      const stMap = { running: "\u5DE1\u68C0\u4E2D", pending: "\u5F85\u5DE1\u68C0", completed: "\u5DF2\u5B8C\u6210", warn: "\u6709\u544A\u8B66", danger: "\u4E25\u91CD\u544A\u8B66" };
      const stTag = { running: "gold", pending: "smog", completed: "safe", warn: "warn" };
      const monitor = point.monitorPoints?.[0];
      const metrics = monitor?.metrics || {};
      const timelineNodes = taskData?.timeline?.nodes || [];
      const matchIdx = timelineNodes.findIndex((n) => {
        if (!Array.isArray(n.coords)) return false;
        return Math.abs(n.coords[0] - coords[0]) < 2e-4 && Math.abs(n.coords[1] - coords[1]) < 2e-4;
      });
      let inspectTimeText = "\u5F85\u5DE1\u68C0";
      if (point.status !== "pending" && matchIdx >= 0) {
        const endTime = timelineNodes[matchIdx]?.time || "--";
        const startTime = timelineNodes[Math.max(0, matchIdx - 1)]?.time || endTime;
        inspectTimeText = `${startTime} - ${endTime}`;
      } else if (point.status !== "pending" && point.progress) {
        inspectTimeText = `\u6700\u8FD1\u4E00\u6B21\u5DE1\u68C0\uFF08\u8FDB\u5EA6 ${point.progress}\uFF09`;
      }
      const visitStats = getPointVisitStats(pointId);
      const pointImgs = {
        optical: [
          taskData?.bgImg || makeMockImg(`${point.name} \u5149\u5B66\u603B\u89C8`, "#1f3047", "#3d5e7f"),
          makeMockImg(`${point.name} \u9600\u4F53`, "#1e2f42", "#44638b"),
          makeMockImg(`${point.name} \u63A5\u7EBF\u7AEF\u5B50`, "#20344f", "#3f5c7f"),
          makeMockImg(`${point.name} \u5916\u89C2\u9762\u677F`, "#273e55", "#476784")
        ],
        thermal: [
          makeMockImg(`${point.name} \u70ED\u6210\u50CF\u603B\u89C8`, "#3a1f1f", "#5f382a"),
          makeMockImg(`${point.name} \u6CD5\u5170\u70ED\u6591`, "#4b241f", "#743b2a"),
          makeMockImg(`${point.name} \u8F74\u627F\u6E29\u5347`, "#442121", "#63392d"),
          makeMockImg(`${point.name} \u7535\u7F06\u6E29\u5DEE`, "#3a1c23", "#5f2d36")
        ]
      };
      const pointAlert = DATA.alerts.find((a) => {
        if (!Array.isArray(a.coords)) return false;
        return Math.abs(a.coords[0] - coords[0]) < 2e-4 && Math.abs(a.coords[1] - coords[1]) < 2e-4;
      });
      const envOverviewHtml = Object.keys(metrics).slice(0, 6).map((k2) => {
        const m = metrics[k2];
        return `<div class="point-env-card">
                <span class="pev-name">${m.icon} ${m.label}</span>
                <span class="pev-val">${m.value}</span>
            </div>`;
      }).join("");
      const alertTab = pointAlert ? `<button class="point-photo-tab active" data-view="alert">\u5DE1\u68C0\u544A\u8B66</button>` : `<button class="point-photo-tab disabled" data-view="alert" disabled>\u5DE1\u68C0\u544A\u8B66</button>`;
      const alertImgs = {
        optical: [
          pointAlert?.bgImg || pointImgs.optical[0],
          makeMockImg(`${point.name} \u544A\u8B66-\u9600\u4F53`, "#4e1d1d", "#6d3434"),
          makeMockImg(`${point.name} \u544A\u8B66-\u63A5\u7EBF`, "#491f2a", "#6c2f41"),
          makeMockImg(`${point.name} \u544A\u8B66-\u673A\u58F3`, "#50282a", "#723f36")
        ],
        thermal: [
          makeMockImg(`${point.name} \u544A\u8B66\u70ED\u6210\u50CF1`, "#431c1c", "#6e3b2b"),
          makeMockImg(`${point.name} \u544A\u8B66\u70ED\u6210\u50CF2`, "#4e2017", "#7a4329"),
          makeMockImg(`${point.name} \u544A\u8B66\u70ED\u6210\u50CF3`, "#55241a", "#7b472d"),
          makeMockImg(`${point.name} \u544A\u8B66\u70ED\u6210\u50CF4`, "#44211f", "#6b3e33")
        ]
      };
      const alertPanelHtml = pointAlert ? `<div class="point-alert-card">
                <div class="point-photo-tabs" style="margin-bottom:8px;">
                    <button class="point-photo-tab active" data-alert-mode="optical">\u5149\u5B66\u89C6\u89D2</button>
                    <button class="point-photo-tab" data-alert-mode="thermal">\u70ED\u6210\u50CF\u89C6\u89D2</button>
                </div>
                <div class="point-photo-frame" id="point-alert-frame">
                    <div class="point-photo-grid" id="point-alert-grid"></div>
                </div>
                <div style="margin-top:8px; color:var(--text-main);">${pointAlert.time} ${pointAlert.state}</div>
                <div style="margin-top:4px">${pointAlert.defect}</div>
                <div style="margin-top:6px;color:var(--text-sub)">\u8BBE\u5907\uFF1A${pointAlert.device}</div>
                <div class="point-alert-actions">
                    <button class="point-alert-btn active" data-alert-action="dispose">\u5904\u7F6E</button>
                </div>
                <div class="point-alert-decision" id="point-alert-decision">\u9996\u9875\u4EC5\u505A\u63D0\u9192\uFF0C\u8BF7\u524D\u5F80\u98CE\u9669\u8BE6\u60C5</div>
            </div>` : `<div class="point-alert-card dim">\u5F53\u524D\u70B9\u4F4D\u6682\u65E0\u544A\u8B66</div>`;
      const defaultMediaActive = pointAlert ? "" : " active";
      const defaultMediaDisplay = pointAlert ? "none" : "block";
      const defaultAlertDisplay = pointAlert ? "block" : "none";
      const html = `
        <div class="map-popup">
            <div class="popup-header">
                <span class="popup-title">${point.name}</span>
                <span class="tag ${stTag[point.status] || "smog"}">${stMap[point.status] || point.status}</span>
                <span class="popup-close-btn" onclick="closeMapPopup()">\u2715</span>
            </div>
            <div class="popup-body">
                <div class="popup-stats">
                    <div class="popup-stat">
                        <span class="popup-stat-label">\u5DE1\u68C0\u70B9\u540D\u79F0</span>
                        <span class="popup-stat-value">${point.name}</span>
                    </div>
                    <div class="popup-stat">
                        <span class="popup-stat-label">\u4ECA\u65E5\u5DE1\u68C0\u6B21\u6570</span>
                        <span class="popup-stat-value">${visitStats.total}\u6B21</span>
                    </div>
                    <div class="popup-stat">
                        <span class="popup-stat-label">\u65F6\u95F4\u95F4\u9694</span>
                        <span class="popup-stat-value">\u6BCF2\u5C0F\u65F6/\u6B21</span>
                    </div>
                    <div class="popup-stat">
                        <span class="popup-stat-label">\u65F6\u95F4\u8303\u56F4</span>
                        <span class="popup-stat-value">${inspectTimeText}</span>
                    </div>
                    <div class="popup-stat">
                        <span class="popup-stat-label">\u6700\u8FD1\u91C7\u96C6\u65F6\u95F4</span>
                        <span class="popup-stat-value">${point.status === "pending" ? "\u5F85\u91C7\u96C6" : timelineNodes[matchIdx]?.time || "--"}</span>
                    </div>
                </div>
                <div class="point-photo-section">
                    <div class="popup-metrics-title">\u5DE1\u68C0\u4FE1\u606F</div>
                    <div class="point-photo-tabs">
                        <button class="point-photo-tab${defaultMediaActive}" data-view="media">\u6700\u65B0\u5F71\u50CF</button>
                        ${alertTab}
                    </div>
                    <div id="point-media-panel" style="display:${defaultMediaDisplay};">
                        <div class="point-photo-tabs" style="margin-top:8px">
                            <button class="point-photo-tab active" data-mode="optical">\u5149\u5B66\u89C6\u89D2</button>
                            <button class="point-photo-tab" data-mode="thermal">\u70ED\u6210\u50CF\u89C6\u89D2</button>
                        </div>
                        <div class="point-photo-frame" id="point-media-frame">
                            <div class="point-photo-grid" id="point-media-grid"></div>
                        </div>
                    </div>
                    <div id="point-alert-panel" style="display:${defaultAlertDisplay}; margin-top:8px;">
                        ${alertPanelHtml}
                    </div>
                </div>
                <div class="popup-metrics-section">
                    <div class="popup-metrics-title">\u5F53\u524D\u8282\u70B9\u73AF\u5883\u6307\u6807\u6982\u89C8</div>
                    <div class="point-env-grid">${envOverviewHtml}</div>
                </div>
            </div>
        </div>`;
      const el = document.getElementById("map-popup-body");
      if (el) {
        el.innerHTML = html;
        el.style.display = "block";
        el.style.transform = "";
        const modeTabs = el.querySelectorAll(".point-photo-tab[data-mode]");
        const alertModeTabs = el.querySelectorAll(".point-photo-tab[data-alert-mode]");
        const viewTabs = el.querySelectorAll(".point-photo-tab[data-view]");
        const mediaPanel = el.querySelector("#point-media-panel");
        const alertPanel = el.querySelector("#point-alert-panel");
        const mediaFrame = el.querySelector("#point-media-frame");
        const alertFrame = el.querySelector("#point-alert-frame");
        const mediaGrid = el.querySelector("#point-media-grid");
        const alertGrid = el.querySelector("#point-alert-grid");
        const modeFilter = {
          optical: "grayscale(10%) contrast(1.05)",
          thermal: "saturate(4) hue-rotate(120deg) contrast(1.7)"
        };
        let currentMediaMode = "optical";
        let currentAlertMode = "optical";
        const paintGrid = (targetEl, images, mode, labelsPrefix) => {
          if (!targetEl) return;
          targetEl.innerHTML = images.map((img, idx) => `
                  <button class="point-photo-cell" data-img="${img}" data-label="${labelsPrefix}${idx + 1}">
                    <span class="point-photo-cell-img" style="background-image:url('${img}'); filter:${modeFilter[mode] || "none"}"></span>
                    <span class="point-photo-cell-label">${labelsPrefix}${idx + 1}</span>
                  </button>
                `).join("");
          targetEl.querySelectorAll(".point-photo-cell").forEach((cell) => {
            cell.onclick = (ev) => {
              ev.stopPropagation();
              const img = cell.dataset.img;
              openEvidenceModal({
                image: img,
                title: `${point.name} | ${taskData?.bot || "--"} | ${inspectTimeText}`,
                device: point.name,
                meta: `${cell.dataset.label} | ${point.status === "pending" ? "\u5F85\u5DE1\u68C0" : "\u5DF2\u91C7\u96C6"}`,
                thumbs: images.map((t, tIdx) => ({ img: t, label: `${labelsPrefix}${tIdx + 1}` }))
              });
            };
          });
        };
        paintGrid(mediaGrid, pointImgs.optical, "optical", "\u5149\u5B66\u9879");
        if (pointAlert) paintGrid(alertGrid, alertImgs.optical, "optical", "\u544A\u8B66\u9879");
        viewTabs.forEach((tab) => {
          tab.onclick = (e) => {
            e.stopPropagation();
            if (tab.disabled) return;
            viewTabs.forEach((t) => t.classList.remove("active"));
            tab.classList.add("active");
            const isMedia = tab.dataset.view === "media";
            if (mediaPanel) mediaPanel.style.display = isMedia ? "block" : "none";
            if (alertPanel) alertPanel.style.display = isMedia ? "none" : "block";
          };
        });
        modeTabs.forEach((tab) => {
          tab.onclick = (e) => {
            e.stopPropagation();
            modeTabs.forEach((t) => t.classList.remove("active"));
            tab.classList.add("active");
            const mode = tab.dataset.mode;
            currentMediaMode = mode;
            paintGrid(mediaGrid, pointImgs[mode] || pointImgs.optical, mode, mode === "optical" ? "\u5149\u5B66\u9879" : "\u70ED\u6210\u50CF\u9879");
          };
        });
        alertModeTabs.forEach((tab) => {
          tab.onclick = (e) => {
            e.stopPropagation();
            alertModeTabs.forEach((t) => t.classList.remove("active"));
            tab.classList.add("active");
            const mode = tab.dataset.alertMode;
            currentAlertMode = mode;
            paintGrid(alertGrid, alertImgs[mode] || alertImgs.optical, mode, mode === "optical" ? "\u544A\u8B66\u9879" : "\u70ED\u6210\u50CF\u9879");
          };
        });
        if (mediaFrame) {
          mediaFrame.onclick = (e) => {
            e.stopPropagation();
            openEvidenceModal({
              image: (pointImgs[currentMediaMode] || pointImgs.optical)[0],
              title: `${point.name} | ${taskData?.bot || "--"} | ${inspectTimeText}`,
              device: point.name,
              meta: `${taskData?.bot || "--"} | ${inspectTimeText}`,
              thumbs: (pointImgs[currentMediaMode] || pointImgs.optical).map((img, idx) => ({ img, label: `${currentMediaMode === "optical" ? "\u5149\u5B66\u9879" : "\u70ED\u6210\u50CF\u9879"}${idx + 1}` }))
            });
          };
        }
        if (alertFrame && pointAlert) {
          alertFrame.onclick = (e) => {
            e.stopPropagation();
            openEvidenceModal({
              image: (alertImgs[currentAlertMode] || alertImgs.optical)[0],
              title: `${pointAlert.device} ${taskData?.bot || ""} | ${pointAlert.time}`,
              device: pointAlert.device,
              meta: `${pointAlert.time} | ${pointAlert.state}`,
              thumbs: (alertImgs[currentAlertMode] || alertImgs.optical).map((img, idx) => ({ img, label: `\u544A\u8B66\u9879${idx + 1}` }))
            });
          };
        }
        const actionBtns = el.querySelectorAll("[data-alert-action]");
        actionBtns.forEach((btn) => {
          btn.onclick = (e) => {
            e.stopPropagation();
            if (!pointAlert) return;
            if (btn.dataset.alertAction === "dispose") {
              document.getElementById("top-context").innerText = `\u98CE\u9669\u8BE6\u60C5\u5165\u53E3: ${pointAlert.device}`;
            }
          };
        });
      }
      positionPopupAtFeature(coords);
      console.log("[Popup] Inspection point popup shown for:", pointId);
    } catch (err) {
      console.error("[Popup] Error showing inspection point popup:", err);
    }
  };
  window.showInspectionPointPopup = showInspectionPointPopup;
  window.closeMapPopup = closeMapPopup;
  var showDockPopup = (dockId) => {
    try {
      closeMapPopup();
      const dock = DATA.docks.find((d) => d.id === dockId);
      if (!dock) return;
      const dockStats = getDockQueueStats(dock);
      const statusText = dock.status === "charging" ? "\u670D\u52A1\u4E2D" : "\u5F85\u547D";
      const statusClass = dock.status === "charging" ? "highlight" : "safe-txt";
      const currentRobot = dock.status === "charging" ? dock.bot : "\u6682\u65E0";
      const html = `
        <div class="map-popup">
            <div class="popup-header">
                <span class="popup-title">${dock.name}</span>
                <span class="tag ${dock.status === "charging" ? "gold" : "smog"}">${statusText}</span>
                <span class="popup-close-btn" onclick="closeMapPopup()">\u2715</span>
            </div>
            <div class="popup-body">
                <div class="popup-stats">
                    <div class="popup-stat">
                        <span class="popup-stat-label">\u5F53\u524D\u72B6\u6001</span>
                        <span class="popup-stat-value ${statusClass}">${statusText}</span>
                    </div>
                    <div class="popup-stat">
                        <span class="popup-stat-label">\u5F53\u524D\u5145\u7535\u53F0\u6570</span>
                        <span class="popup-stat-value">${dockStats.charging}</span>
                    </div>
                    <div class="popup-stat">
                        <span class="popup-stat-label">\u5F53\u524D\u505C\u653E\u53F0\u6570</span>
                        <span class="popup-stat-value">${dockStats.parked}</span>
                    </div>
                    <div class="popup-stat">
                        <span class="popup-stat-label">\u5F53\u524D\u670D\u52A1\u673A\u5668\u4EBA</span>
                        <span class="popup-stat-value">${currentRobot}</span>
                    </div>
                    <div class="popup-stat">
                        <span class="popup-stat-label">\u4E0A\u4E00\u6B21\u5145\u7535\u673A\u5668\u4EBA</span>
                        <span class="popup-stat-value">${dock.lastRobot || "--"}</span>
                    </div>
                    <div class="popup-stat">
                        <span class="popup-stat-label">\u5F53\u524D\u8282\u70B9\u7535\u538B</span>
                        <span class="popup-stat-value">${dock.voltage || "--"}</span>
                    </div>
                    <div class="popup-stat">
                        <span class="popup-stat-label">\u7D2F\u8BA1\u5145\u7535\u6B21\u6570</span>
                        <span class="popup-stat-value">${dock.totalCharges || 0}\u6B21</span>
                    </div>
                    <div class="popup-stat">
                        <span class="popup-stat-label">\u7AD9\u70B9\u7F16\u53F7</span>
                        <span class="popup-stat-value">${dock.id}</span>
                    </div>
                </div>
                <div class="popup-metrics-section">
                    <div class="popup-metrics-title">\u7AD9\u70B9\u95E8\u9762</div>
                    <div class="point-photo-frame">
                        <div class="point-photo-image" style="background-image:url('${dock.facadeImg || makeMockImg(`${dock.name}\u95E8\u9762`, "#233043", "#4b6a8f")}')"></div>
                    </div>
                </div>
            </div>
        </div>`;
      const el = document.getElementById("map-popup-body");
      if (el) {
        el.innerHTML = html;
        el.style.display = "block";
        el.style.transform = "";
      }
      positionPopupAtFeature(dock.coords);
    } catch (err) {
      console.error("[Popup] Error showing dock popup:", err);
    }
  };
  window.showDockPopup = showDockPopup;
  var showApPopup = (apId) => {
    try {
      closeMapPopup();
      const ap2 = DATA.apDevices.find((x) => x.id === apId);
      if (!ap2) return;
      const statusText = ap2.status === "safe" ? "\u6B63\u5E38" : "\u5F02\u5E38";
      const statusClass = ap2.status === "safe" ? "safe-txt" : "danger-txt";
      const html = `
        <div class="map-popup">
            <div class="popup-header">
                <span class="popup-title">${ap2.name}</span>
                <span class="tag ${ap2.status === "safe" ? "gold" : "warn"}">${statusText}</span>
                <span class="popup-close-btn" onclick="closeMapPopup()">\u2715</span>
            </div>
            <div class="popup-body">
                <div class="popup-stats">
                    <div class="popup-stat"><span class="popup-stat-label">AP \u7F16\u53F7</span><span class="popup-stat-value">${ap2.id}</span></div>
                    <div class="popup-stat"><span class="popup-stat-label">\u533A\u57DF</span><span class="popup-stat-value">${ap2.area} \u533A\u57DF</span></div>
                    <div class="popup-stat"><span class="popup-stat-label">\u8FD0\u884C\u72B6\u6001</span><span class="popup-stat-value ${statusClass}">${statusText}</span></div>
                    <div class="popup-stat"><span class="popup-stat-label">\u4FE1\u53F7\u5F3A\u5EA6</span><span class="popup-stat-value">${ap2.signal}</span></div>
                    <div class="popup-stat"><span class="popup-stat-label">\u9891\u6BB5/\u4FE1\u9053</span><span class="popup-stat-value">${ap2.band} / ${ap2.channel}</span></div>
                    <div class="popup-stat"><span class="popup-stat-label">\u5F53\u524D\u63A5\u5165\u7EC8\u7AEF</span><span class="popup-stat-value">${ap2.users}</span></div>
                    <div class="popup-stat" style="grid-column:span 2"><span class="popup-stat-label">\u6700\u8FD1\u72B6\u6001</span><span class="popup-stat-value">${ap2.uptime}</span></div>
                </div>
            </div>
        </div>`;
      const el = document.getElementById("map-popup-body");
      if (el) {
        el.innerHTML = html;
        el.style.display = "block";
        el.style.transform = "";
      }
      setTimelineVisible(false);
      positionPopupAtFeature(ap2.coords);
    } catch (err) {
      console.error("[Popup] Error showing AP popup:", err);
    }
  };
  window.showApPopup = showApPopup;
  var makeMockImg = (title, c1, c2) => {
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 600 360'>
      <defs>
        <linearGradient id='g' x1='0' y1='0' x2='1' y2='1'>
          <stop offset='0%' stop-color='${c1}'/><stop offset='100%' stop-color='${c2}'/>
        </linearGradient>
      </defs>
      <rect width='600' height='360' fill='url(#g)'/>
      <g opacity='0.25' fill='#fff'>
        <circle cx='90' cy='70' r='50'/><circle cx='510' cy='290' r='70'/><rect x='170' y='80' width='260' height='190' rx='14'/>
      </g>
      <text x='50%' y='52%' font-size='32' text-anchor='middle' fill='#d9e3f0' font-family='Arial, sans-serif'>${title}</text>
    </svg>`;
    return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
  };
  var DATA = {
    taskHierarchy: {
      "T-01": {
        inspectionPoints: [
          {
            id: "IP-E3",
            name: "E\u533A-3#\u9AD8\u538B\u67DC",
            status: "running",
            progress: "68%",
            monitorPoints: [
              {
                id: "MP-E3-ENV",
                name: "\u73AF\u5883\u76D1\u6D4B",
                progress: "68%",
                metrics: {
                  O2: { icon: "O\u2082", label: "\u6C27\u6C14\u6D53\u5EA6", value: "20.5%", history: ["20.4%", "20.3%", "20.2%"] },
                  CH4: { icon: "CH\u2084", label: "\u7532\u70F7\u6CC4\u6F0F", value: "1%LEL", history: ["0.8%LEL", "0.5%LEL", "0.3%LEL"] },
                  CO: { icon: "CO", label: "\u4E00\u6C27\u5316\u78B3", value: "0ppm", history: ["0ppm", "0ppm", "0ppm"] },
                  H2S: { icon: "H\u2082S", label: "\u786B\u5316\u6C22", value: "1ppm", history: ["1ppm", "0ppm", "0ppm"] },
                  TVOC: { icon: "VOC", label: "VOC\u6709\u673A\u7269", value: "0.2ppm", history: ["0.2ppm", "0.1ppm", "0.1ppm"] },
                  Noise: { icon: "\u{1F50A}", label: "\u566A\u58F0\u7B49\u7EA7", value: "85dB", history: ["83dB", "82dB", "80dB"] }
                }
              }
            ]
          },
          {
            id: "IP-E5",
            name: "E\u533A-5#\u51B7\u51DD\u5854",
            status: "pending",
            progress: "10%",
            monitorPoints: [
              {
                id: "MP-E5-ENV",
                name: "\u73AF\u5883\u76D1\u6D4B",
                progress: "10%",
                metrics: {
                  O2: { icon: "O\u2082", label: "\u6C27\u6C14\u6D53\u5EA6", value: "20.9%", history: ["20.8%", "20.8%", "20.7%"] },
                  CH4: { icon: "CH\u2084", label: "\u7532\u70F7\u6CC4\u6F0F", value: "0%LEL", history: ["0%LEL", "0%LEL", "0%LEL"] },
                  CO: { icon: "CO", label: "\u4E00\u6C27\u5316\u78B3", value: "0ppm", history: ["0ppm", "0ppm", "0ppm"] },
                  H2S: { icon: "H\u2082S", label: "\u786B\u5316\u6C22", value: "0ppm", history: ["0ppm", "0ppm", "0ppm"] },
                  TVOC: { icon: "VOC", label: "VOC\u6709\u673A\u7269", value: "0.1ppm", history: ["0.1ppm", "0.1ppm", "0.1ppm"] },
                  Noise: { icon: "\u{1F50A}", label: "\u566A\u58F0\u7B49\u7EA7", value: "79dB", history: ["78dB", "77dB", "76dB"] }
                }
              }
            ]
          }
        ]
      },
      "T-02": {
        inspectionPoints: [
          {
            id: "IP-B1",
            name: "B\u533A\u4E3B\u95E8\u5165\u95F8\u70B9",
            status: "running",
            progress: "60%",
            monitorPoints: [
              {
                id: "MP-B1-ENV",
                name: "\u73AF\u5883\u76D1\u6D4B",
                progress: "60%",
                metrics: {
                  O2: { icon: "O\u2082", label: "\u6C27\u6C14\u6D53\u5EA6", value: "20.6%", history: ["20.5%", "20.5%", "20.4%"] },
                  CH4: { icon: "CH\u2084", label: "\u7532\u70F7\u6CC4\u6F0F", value: "1%LEL", history: ["1%LEL", "1%LEL", "0.8%LEL"] },
                  CO: { icon: "CO", label: "\u4E00\u6C27\u5316\u78B3", value: "0ppm", history: ["0ppm", "0ppm", "0ppm"] },
                  H2S: { icon: "H\u2082S", label: "\u786B\u5316\u6C22", value: "0ppm", history: ["0ppm", "0ppm", "0ppm"] },
                  TVOC: { icon: "VOC", label: "VOC\u6709\u673A\u7269", value: "0.2ppm", history: ["0.2ppm", "0.2ppm", "0.1ppm"] },
                  Noise: { icon: "\u{1F50A}", label: "\u566A\u58F0\u7B49\u7EA7", value: "60dB", history: ["59dB", "58dB", "58dB"] }
                }
              }
            ]
          },
          {
            id: "IP-B3",
            name: "B\u533A\u6362\u70ED\u9600",
            status: "warn",
            progress: "55%",
            monitorPoints: [
              {
                id: "MP-B3-ENV",
                name: "\u73AF\u5883\u76D1\u6D4B",
                progress: "55%",
                metrics: {
                  O2: { icon: "O\u2082", label: "\u6C27\u6C14\u6D53\u5EA6", value: "20.4%", history: ["20.5%", "20.4%", "20.4%"] },
                  CH4: { icon: "CH\u2084", label: "\u7532\u70F7\u6CC4\u6F0F", value: "0%LEL", history: ["0%LEL", "0%LEL", "0%LEL"] },
                  CO: { icon: "CO", label: "\u4E00\u6C27\u5316\u78B3", value: "0ppm", history: ["0ppm", "0ppm", "0ppm"] },
                  H2S: { icon: "H\u2082S", label: "\u786B\u5316\u6C22", value: "0ppm", history: ["0ppm", "0ppm", "0ppm"] },
                  TVOC: { icon: "VOC", label: "VOC\u6709\u673A\u7269", value: "0.3ppm", history: ["0.2ppm", "0.2ppm", "0.2ppm"] },
                  Noise: { icon: "\u{1F50A}", label: "\u566A\u58F0\u7B49\u7EA7", value: "63dB", history: ["62dB", "60dB", "60dB"] }
                }
              }
            ]
          }
        ]
      },
      "T-03": {
        inspectionPoints: []
      }
    },
    workTickets: [
      {
        id: "W-01",
        ticketNo: "WT-2026-0624-001",
        name: "\u9600\u95E8\u68C0\u4FEE",
        areaName: "B \u533A\u7BA1\u5ECA",
        pointId: "IP-B3",
        state: "guarding",
        robotId: "R-12",
        window: "09:00\u201311:30",
        scheduled: true,
        guardZone: [siteCoord(0.49, 0.51), siteCoord(0.61, 0.51), siteCoord(0.61, 0.66), siteCoord(0.49, 0.66)]
      },
      {
        id: "W-02",
        ticketNo: "WT-2026-0624-002",
        name: "\u9AD8\u5904\u4F5C\u4E1A",
        areaName: "E \u533A\u51B7\u51DD\u5854",
        pointId: "IP-E5",
        state: "pending",
        robotId: "R-11",
        window: "14:00\u201316:00",
        scheduled: true,
        guardZone: [siteCoord(0.75, 0.57), siteCoord(0.88, 0.57), siteCoord(0.88, 0.74), siteCoord(0.75, 0.74)]
      },
      {
        id: "W-03",
        ticketNo: "WT-2026-0624-003",
        name: "\u540A\u88C5\u4F5C\u4E1A",
        areaName: "B \u533A\u4E3B\u95E8",
        pointId: "IP-B1",
        state: "completed",
        robotId: "R-07",
        window: "08:00\u201308:40",
        scheduled: true,
        guardZone: [siteCoord(0.14, 0.54), siteCoord(0.26, 0.54), siteCoord(0.26, 0.72), siteCoord(0.14, 0.72)]
      }
    ],
    patrolSchedules: [
      { id: "P-01", type: "\u56DB\u8F6E", state: "completed", name: "A\u533A\u6668\u95F4\u4F8B\u884C\u5DE1\u68C0", robotId: "R-11", window: "07:00\u201307:40" },
      { id: "P-02", type: "\u56DB\u8F6E", state: "running", name: "\u52A8\u529B\u7AD9\u623F\u7EFC\u5408\u7279\u5DE1", robotId: "R-07", taskId: "T-01", window: "09:10\u201311:00" },
      { id: "P-03", type: "\u56DB\u8F6E", state: "running", name: "\u4E3B\u5E72\u9053\u4F8B\u884C\u5B89\u9632\u62A4\u536B", robotId: "R-12", taskId: "T-02", window: "09:20\u201310:30" },
      { id: "P-04", type: "\u56DB\u8F6E", state: "pending", name: "C\u533A\u4ED3\u50A8\u4F8B\u884C\u5DE1\u68C0", robotId: "R-11", window: "14:00\u201315:30" },
      { id: "P-05", type: "\u6302\u8F68", state: "running", name: "B\u533A\u7BA1\u5ECA\u6302\u8F68\u5DE1\u68C0", robotId: "R-02", taskId: "T-03", window: "08:30\u201310:00" },
      { id: "P-06", type: "\u6302\u8F68", state: "pending", name: "\u6DB2\u6C28\u7F50\u533A\u6302\u8F68\u5DE1\u68C0", robotId: null, window: "15:30\u201317:00" }
    ],
    robots: [
      { id: "R-07", status: "safe", label: "\u6267\u884C\u4E2D", task: "E\u533A|\u52A8\u529B\u7AD9\u623F\u7279\u5DE1", battery: 82, coords: [121.4755, 31.2315], taskId: "T-01", robotType: "\u56DB\u8F6E", model: "\u8F6E\u5F0F\u9632\u7206\u5DE1\u68C0\u673A\u5668\u4EBA" },
      { id: "R-12", status: "safe", label: "\u6267\u884C\u4E2D", task: "B\u533A|\u4F8B\u884C\u5B89\u9632", battery: 65, coords: [121.471, 31.229], taskId: "T-02", robotType: "\u56DB\u8F6E", model: "\u8F6E\u5F0F\u5B89\u9632\u5DE1\u68C0\u673A\u5668\u4EBA" },
      { id: "R-02", status: "safe", label: "\u6267\u884C\u4E2D", task: "B\u533A|\u7BA1\u5ECA\u6302\u8F68\u5DE1\u68C0", battery: 63, coords: [121.477, 31.2295], taskId: "T-03", robotType: "\u6302\u8F68", model: "\u8F68\u884C\u5F0F\u5DE1\u68C0\u673A\u5668\u4EBA" },
      { id: "R-11", status: "charging", label: "\u5145\u7535\u4E2D", task: "A\u533A\u5145\u6362\u7AD9|\u5F85\u547D", battery: 100, coords: [121.4725, 31.228], taskId: null, robotType: "\u56DB\u8F6E", model: "\u8F6E\u5F0F\u9632\u7206\u5DE1\u68C0\u673A\u5668\u4EBA" },
      { id: "R-05", status: "danger", label: "\u6545\u969C", task: "\u5E95\u76D8\u9A71\u52A8\u8131\u673A", battery: 45, coords: [121.4765, 31.232], taskId: null, robotType: "\u6302\u8F68", model: "\u8F68\u884C\u5F0F\u5DE1\u68C0\u673A\u5668\u4EBA" }
    ],
    tasks: {
      "T-01": {
        bot: "R-07",
        bgImg: makeMockImg("Task T-01", "#16212f", "#274764"),
        taskName: "\u52A8\u529B\u7AD9\u623F\u7EFC\u5408\u7279\u5DE1",
        state: "running",
        driveType: "\u56DB\u8F6E",
        type: "\u4F8B\u884C\u9632\u7206",
        region: "E\u533A",
        stage: "\u68C0\u6D4B 3# \u70B9",
        cov: "85%",
        inspected: 142,
        anomaly: 1,
        highRisk: 0,
        review: 2,
        prog: "33%",
        eta: "14m",
        bar: "33%",
        targetCoords: [121.474, 31.227],
        robotCoords: [121.4755, 31.2315],
        path: [[121.4725, 31.2315], [121.4755, 31.2315]],
        futurePath: [[121.4755, 31.2315], [121.4785, 31.2315], [121.4785, 31.2285], [121.476, 31.2285]],
        targetLine: [[121.4755, 31.2315], [121.474, 31.227]],
        aimSafe: true,
        targetLabel: "2#\u9AD8\u538B\u673A\u7EC4",
        eviResult: "\u81EA\u52A8\u8BC6\u522B: \u672A\u89C1\u8868\u9762\u88C2\u7EB9\u53CA\u53D1\u70ED",
        eviClass: "safe-txt",
        timeline: {
          title: "\u5F53\u524D\u6267\u884C\uFF1A\u52A8\u529B\u7AD9\u623F\u5168\u57DF\u9632\u7206\u5DE1\u68C0 (R-07)",
          nodes: [
            { time: "09:50", name: "\u95E8\u7981", res: "\u2713", status: "safe", pos: "15%", coords: [121.4745, 31.23] },
            { time: "10:15", name: "\u914D\u7535", res: "\u2713", status: "safe", pos: "35%", coords: [121.475, 31.2285] },
            { time: "10:32", name: "\u673A\u7EC4", res: "\u2716 \u5F02\u54CD", status: "danger", pop: true, pos: "55%", coords: [121.4725, 31.2325], alertId: "A-01" },
            { time: "\u524D\u5F80\u4E2D(ETA 2m)", name: "\u53D8\u538B\u5668", res: "\u5F53\u524D\u76EE\u6807", status: "active", pos: "75%", coords: [121.474, 31.227] },
            { time: "\u5F85\u5B9A", name: "\u51B7\u51DD\u5854", res: "", status: "future", pos: "95%", coords: [121.476, 31.226] }
          ]
        }
      },
      "T-02": {
        bot: "R-12",
        bgImg: makeMockImg("Task T-02", "#17271d", "#3a5c44"),
        taskName: "\u4E3B\u5E72\u9053\u4F8B\u884C\u5B89\u9632\u62A4\u536B",
        state: "running",
        driveType: "\u56DB\u8F6E",
        type: "\u81EA\u4E3B\u5B89\u4FDD",
        region: "B\u533A",
        stage: "\u524D\u5F80\u5165\u95F8",
        cov: "42%",
        inspected: 64,
        anomaly: 1,
        highRisk: 1,
        review: 5,
        prog: "60%",
        eta: "7m",
        bar: "60%",
        targetCoords: [121.4715, 31.2335],
        robotCoords: [121.471, 31.229],
        path: [[121.47, 31.229], [121.471, 31.229]],
        futurePath: [[121.471, 31.229], [121.475, 31.229], [121.475, 31.233], [121.4735, 31.2345]],
        targetLine: [[121.471, 31.229], [121.4715, 31.2335]],
        aimSafe: false,
        targetLabel: "\u76EE\u6807\u4E22\u5931",
        eviResult: "\u81EA\u52A8\u8BC6\u522B: \u65E0\u5339\u914D\u4EF6 (\u9700\u4EBA\u4E3A\u4FEE\u6B63)",
        eviClass: "dim",
        timeline: {
          title: "\u5F53\u524D\u6267\u884C\uFF1A\u4E3B\u5E72\u9053\u4F8B\u884C\u5B89\u9632\u62A4\u536B (R-12)",
          nodes: [
            { time: "09:00", name: "\u5165\u53E3", res: "\u2713", status: "safe", pos: "25%", coords: [121.47, 31.229] },
            { time: "09:15", name: "\u6362\u70ED\u9600", res: "\u9AD8\u6E29\u8B66\u793A", status: "warn", pos: "55%", coords: [121.4715, 31.2335], alertId: "A-02" },
            { time: "\u5DE1\u822A\u626B\u63CF", name: "\u51FA\u5165\u53E3", res: "\u524D\u5F80", status: "active", pos: "85%", coords: [121.472, 31.234] }
          ]
        }
      },
      "T-03": {
        bot: "R-02",
        bgImg: makeMockImg("Task T-03", "#16222f", "#2b4e5f"),
        taskName: "B\u533A\u7BA1\u5ECA\u6302\u8F68\u5DE1\u68C0",
        state: "running",
        driveType: "\u6302\u8F68",
        type: "\u6302\u8F68\u5DE1\u7EBF",
        region: "B\u533A",
        stage: "\u7BA1\u5ECA\u5DE1\u7EBF\u4E2D",
        cov: "42%",
        inspected: 24,
        anomaly: 0,
        highRisk: 0,
        review: 0,
        prog: "42%",
        eta: "9m",
        bar: "42%",
        targetCoords: siteCoord(0.72, 0.76),
        robotCoords: siteCoord(0.58, 0.71),
        path: [siteCoord(0.38, 0.34), siteCoord(0.51, 0.34), siteCoord(0.51, 0.58), siteCoord(0.58, 0.71)],
        futurePath: [siteCoord(0.58, 0.71), siteCoord(0.72, 0.76), siteCoord(0.88, 0.76), siteCoord(0.9, 0.55), siteCoord(0.78, 0.52)],
        targetLine: [siteCoord(0.58, 0.71), siteCoord(0.72, 0.76)],
        aimSafe: true,
        targetLabel: "\u7BA1\u5ECA\u4E1C\u6BB5\u914D\u7535\u7BB1",
        eviResult: "\u81EA\u52A8\u8BC6\u522B: \u672A\u89C1\u5F02\u5E38",
        eviClass: "safe-txt",
        timeline: {
          title: "\u5F53\u524D\u6267\u884C\uFF1AB\u533A\u7BA1\u5ECA\u6302\u8F68\u5DE1\u68C0 (R-02)",
          nodes: [
            { time: "08:30", name: "\u7BA1\u5ECA\u5165\u53E3", res: "\u2713", status: "safe", pos: "15%", coords: siteCoord(0.38, 0.34) },
            { time: "08:48", name: "\u4E2D\u6BB5\u7ACB\u67F1", res: "\u2713", status: "safe", pos: "40%", coords: siteCoord(0.51, 0.58) },
            { time: "\u8FDB\u884C\u4E2D", name: "\u7BA1\u5ECA\u51FA\u53E3", res: "\u5F53\u524D\u76EE\u6807", status: "active", pos: "66%", coords: siteCoord(0.58, 0.71) },
            { time: "\u5F85\u5B9A", name: "\u4E1C\u4FA7\u5E73\u53F0", res: "", status: "future", pos: "92%", coords: siteCoord(0.72, 0.76) }
          ]
        }
      }
    },
    alerts: [
      { id: "A-01", bgImg: makeMockImg("Alert A-01", "#3a1212", "#5d1d1d"), time: "10:32", level: "danger", state: "\u672A\u786E\u8BA4", device: "2#\u9AD8\u538B\u51B7\u51DD\u673A\u7EC4", loc: "E\u533A-3#\u70B9", defect: "\u8F74\u627F\u9891\u57DF\u5F02\u54CD(800Hz\u5CF0\u503C)", taskId: "T-01", coords: [121.4725, 31.2325], aimSafe: true, targetLabel: "\u51B7\u51DD\u8F74\u627F [\u9501\u6B7B]", eviResult: "\u5206\u6790: \u5267\u70C8\u5171\u632F\u6469\u64E6\u58F0", eviClass: "danger-txt", lastTime: "\u6628\u65E5 15:00", lastResult: "\u6B63\u5E38", comp: "\u7A81\u53D1\u5F02\u5E38" },
      { id: "A-02", bgImg: makeMockImg("Alert A-02", "#3a2a14", "#594321"), time: "09:15", level: "warn", state: "\u5F85\u590D\u6838", device: "A\u533A\u6362\u70ED\u9600", loc: "\u4E3B\u7BA1\u5ECA\u524D\u7AEF", defect: "\u70ED\u6210\u50CF\u6CD5\u5170\u9762\u8D85\u9650 85\u2103", taskId: "T-02", coords: [121.4715, 31.2335], aimSafe: true, targetLabel: "\u6362\u70ED\u9600\u6CD5\u5170 [\u70ED\u6210\u50CF]", eviResult: "\u5206\u6790: \u6E29\u5EA6\u8D85\u9608 12%", eviClass: "warn-txt", lastTime: "\u672C\u5468\u4E00", lastResult: "78\u2103", comp: "\u6301\u7EED\u5347\u6E29(+7\u2103)" },
      { id: "A-03", bgImg: makeMockImg("Alert A-03", "#172033", "#334f7c"), time: "11:45", level: "danger", state: "\u5F85\u590D\u6838", device: "B\u533A\u51B7\u5A92\u7BA1\u7EBF", loc: "\u4FA7\u8FB9\u7BA1\u56CA", defect: "\u6C14\u4F53\u538B\u529B\u7A81\u964D", taskId: "T-01", coords: [121.4729, 31.2331], aimSafe: false, targetLabel: "\u538B\u529B\u8868\u89C6\u7A97 [\u672A\u5BF9\u51C6]", eviResult: "\u5206\u6790: \u955C\u5934\u5931\u7126\uFF0C\u65E0\u6CD5\u8BFB\u6570", eviClass: "danger-txt", lastTime: "2\u5929\u524D", lastResult: "\u6B63\u5E38", comp: "\u672A\u89C1\u5F02\u5E38" },
      { id: "A-04", bgImg: makeMockImg("Alert A-04", "#3a2414", "#5b3c1f"), time: "08:50", level: "warn", state: "\u5F85\u590D\u6838", device: "C\u533A\u914D\u7535\u5BA4", loc: "C\u533A-2#\u914D\u7535\u67DC", defect: "\u7EA2\u5916\u6D4B\u6E29 A\u76F8\u63A5\u5934 76\u2103", taskId: "T-01", coords: siteCoord(0.82, 0.44), aimSafe: true, targetLabel: "\u914D\u7535\u67DC\u63A5\u5934 [\u70ED\u6210\u50CF]", eviResult: "\u5206\u6790: \u6E29\u5347\u8D85\u9608\u503C", eviClass: "warn-txt", lastTime: "\u6628\u65E5 09:10", lastResult: "68\u2103", comp: "\u6301\u7EED\u5347\u6E29(+8\u2103)" },
      { id: "A-05", bgImg: makeMockImg("Alert A-05", "#162c26", "#285448"), time: "08:32", level: "warn", state: "\u672A\u786E\u8BA4", device: "B\u533A\u7BA1\u5ECA", loc: "B\u533A-1#\u6CD5\u5170", defect: "\u7532\u70F7\u6D53\u5EA6 18%LEL", taskId: "T-02", coords: siteCoord(0.46, 0.58), aimSafe: true, targetLabel: "\u6CD5\u5170\u63A5\u53E3 [\u6C14\u4F53\u68C0\u6D4B]", eviResult: "\u5206\u6790: \u6D53\u5EA6\u9AD8\u4E8E\u9608\u503C", eviClass: "warn-txt", lastTime: "\u6628\u65E5 08:20", lastResult: "0%LEL", comp: "\u7A81\u53D1\u5347\u9AD8" },
      { id: "A-06", bgImg: makeMockImg("Alert A-06", "#1c2233", "#333e5e"), time: "08:05", level: "warn", state: "\u5F85\u590D\u6838", device: "A\u533A\u95E8\u5C97", loc: "A\u533A-1#\u95E8\u7981", defect: "\u672A\u6309\u89C4\u5B9A\u4F69\u6234\u5B89\u5168\u5E3D", taskId: "T-01", coords: siteCoord(0.24, 0.48), aimSafe: true, targetLabel: "\u4EBA\u5458\u7740\u88C5 [\u5B89\u5168\u884C\u4E3A]", eviResult: "\u5206\u6790: \u672A\u8BC6\u522B\u5230\u5B89\u5168\u5E3D", eviClass: "warn-txt", lastTime: "\u6628\u65E5 08:00", lastResult: "\u6B63\u5E38", comp: "\u884C\u4E3A\u5F02\u5E38" }
    ],
    docks: [
      { id: "D-01", name: "A\u533A-\u4E3B\u5E72\u9053\u5145\u7535\u7AD9", status: "charging", bot: "R-11", lastRobot: "R-07", voltage: "398V", totalCharges: 18, fullNotLeave: 1, queueCount: 2, facadeImg: makeMockImg("A\u533A\u4E3B\u5E72\u9053\u5145\u7535\u7AD9\u95E8\u9762", "#112437", "#294c73"), coords: [121.4725, 31.228] },
      { id: "D-02", name: "C\u533A-\u4ED3\u5E93\u5907\u7528\u7AD9", status: "safe", bot: "\u7A7A\u95F2", lastRobot: "R-02", voltage: "401V", totalCharges: 12, fullNotLeave: 2, queueCount: 0, facadeImg: makeMockImg("C\u533A\u4ED3\u5E93\u5907\u7528\u7AD9\u95E8\u9762", "#1a2b2c", "#2f6164"), coords: [121.476, 31.2345] },
      { id: "D-03", name: "B\u533A-\u5DE1\u68C0\u5165\u53E3\u5145\u7535\u7AD9", status: "charging", bot: "R-02", lastRobot: "R-12", voltage: "396V", totalCharges: 16, fullNotLeave: 1, queueCount: 1, facadeImg: makeMockImg("B\u533A\u5165\u53E3\u5145\u7535\u7AD9\u95E8\u9762", "#2c1d1d", "#654037"), coords: [121.4708, 31.2282] },
      { id: "D-04", name: "E\u533A-\u52A8\u529B\u7AD9\u623F\u5145\u7535\u7AD9", status: "safe", bot: "\u7A7A\u95F2", lastRobot: "R-11", voltage: "400V", totalCharges: 21, fullNotLeave: 3, queueCount: 0, facadeImg: makeMockImg("E\u533A\u52A8\u529B\u7AD9\u623F\u5145\u7535\u7AD9\u95E8\u9762", "#241f33", "#4a3f71"), coords: [121.4775, 31.2318] },
      { id: "D-05", name: "\u5317\u4FA7-\u4E34\u505C\u8865\u80FD\u7AD9", status: "safe", bot: "\u7A7A\u95F2", lastRobot: "R-05", voltage: "399V", totalCharges: 9, fullNotLeave: 1, queueCount: 1, facadeImg: makeMockImg("\u5317\u4FA7\u4E34\u505C\u8865\u80FD\u7AD9\u95E8\u9762", "#233021", "#496b44"), coords: [121.4732, 31.2342] },
      { id: "D-06", name: "\u5357\u4FA7-\u5907\u7528\u5145\u7535\u7AD9", status: "charging", bot: "R-05", lastRobot: "R-03", voltage: "397V", totalCharges: 14, fullNotLeave: 2, queueCount: 2, facadeImg: makeMockImg("\u5357\u4FA7\u5907\u7528\u5145\u7535\u7AD9\u95E8\u9762", "#2c2222", "#634646"), coords: [121.4768, 31.2274] }
    ],
    apDevices: [
      { id: "AP-A1", name: "A\u533A-\u5165\u53E3AP", area: "A", status: "safe", signal: "-51dBm", channel: "CH-6", band: "2.4GHz", users: 8, uptime: "17\u5929", coords: siteCoord(0.24, 0.48) },
      { id: "AP-B2", name: "B\u533A-\u5ECA\u9053AP", area: "B", status: "safe", signal: "-58dBm", channel: "CH-40", band: "5GHz", users: 5, uptime: "31\u5929", coords: siteCoord(0.52, 0.6) },
      { id: "AP-C3", name: "C\u533A-\u4ED3\u50A8AP", area: "C", status: "danger", signal: "-87dBm", channel: "CH-149", band: "5GHz", users: 1, uptime: "\u79BB\u7EBF 18m", coords: siteCoord(0.82, 0.44) }
    ],
    businessOntology: {
      // 默认工厂：大为制氨（不在界面显示厂名）；以下为演示配置。
      units: [
        {
          id: "BU-ASU",
          name: "\u7A7A\u5206\u88C5\u7F6E",
          code: "ASU",
          state: "\u8FD0\u884C",
          objects: [{ name: "\u7A7A\u538B\u673A\u7EC4", count: 3 }, { name: "\u7CBE\u998F\u5854", count: 1 }, { name: "\u6C27\u538B\u673A", count: 2 }],
          comparisons: [
            { system: "GDS", metric: "\u6C27\u7EAF\u5EA6", remote: "99.6%", robot: "99.4%", delta: "-0.2%", status: "\u4E00\u81F4" },
            { system: "SIS", metric: "\u4E3B\u51B7\u6DB2\u4F4D", remote: "82.0%", robot: "81.5%", delta: "-0.5%", status: "\u4E00\u81F4" },
            { system: "CDS", metric: "\u7A7A\u5206\u8D1F\u8377", remote: "78.5%", robot: "78.1%", delta: "-0.4%", status: "\u4E00\u81F4" }
          ]
        },
        {
          id: "BU-AMM",
          name: "\u5408\u6210\u88C5\u7F6E",
          code: "AMM",
          state: "\u8FD0\u884C",
          objects: [{ name: "\u5408\u6210\u5854", count: 2 }, { name: "\u5FAA\u73AF\u6C14\u538B\u7F29\u673A", count: 2 }, { name: "\u6C28\u5206\u79BB\u5668", count: 1 }],
          comparisons: [
            { system: "GDS", metric: "\u6C28\u6C14\u6D53\u5EA6", remote: "12 ppm", robot: "14 ppm", delta: "+2 ppm", status: "\u5173\u6CE8" },
            { system: "SIS", metric: "\u5408\u6210\u5854\u538B\u529B", remote: "14.20 MPa", robot: "14.18 MPa", delta: "-0.02 MPa", status: "\u4E00\u81F4" },
            { system: "CDS", metric: "\u5FAA\u73AF\u6C14\u6D41\u91CF", remote: "156,000 Nm\xB3/h", robot: "155,200 Nm\xB3/h", delta: "-800 Nm\xB3/h", status: "\u4E00\u81F4" }
          ]
        }
      ]
    }
  };
  var INSPECTION_POINT_COORDS = {
    "IP-E3": siteCoord(0.72, 0.57),
    "IP-E5": siteCoord(0.84, 0.68),
    "IP-B1": siteCoord(0.21, 0.63),
    "IP-B3": siteCoord(0.57, 0.56)
  };
  var applySiteLayout = () => {
    const pt = {
      E3: INSPECTION_POINT_COORDS["IP-E3"],
      E5: INSPECTION_POINT_COORDS["IP-E5"],
      B1: INSPECTION_POINT_COORDS["IP-B1"],
      B3: INSPECTION_POINT_COORDS["IP-B3"],
      R07: siteCoord(0.67, 0.58),
      R12: siteCoord(0.43, 0.56),
      R02: siteCoord(0.58, 0.71),
      R11: siteCoord(0.16, 0.36),
      R05: siteCoord(0.46, 0.74),
      A03: siteCoord(0.63, 0.67),
      D1: siteCoord(0.16, 0.36),
      D2: siteCoord(0.89, 0.39),
      D3: siteCoord(0.33, 0.34),
      D4: siteCoord(0.63, 0.36),
      D5: siteCoord(0.78, 0.74),
      D6: siteCoord(0.46, 0.74),
      T1N1: siteCoord(0.35, 0.48),
      T1N2: siteCoord(0.53, 0.48),
      T1N4: siteCoord(0.84, 0.63),
      T2N3: siteCoord(0.33, 0.45)
    };
    const setRobotCoord = (id2, coord) => {
      const robot = DATA.robots.find((r) => r.id === id2);
      if (robot) robot.coords = coord;
    };
    setRobotCoord("R-07", pt.R07);
    setRobotCoord("R-12", pt.R12);
    setRobotCoord("R-02", pt.R02);
    setRobotCoord("R-11", pt.R11);
    setRobotCoord("R-05", pt.R05);
    const setDockCoord = (id2, coord) => {
      const dock = DATA.docks.find((d) => d.id === id2);
      if (dock) dock.coords = coord;
    };
    setDockCoord("D-01", pt.D1);
    setDockCoord("D-02", pt.D2);
    setDockCoord("D-03", pt.D3);
    setDockCoord("D-04", pt.D4);
    setDockCoord("D-05", pt.D5);
    setDockCoord("D-06", pt.D6);
    const setAlertCoord = (id2, coord) => {
      const alert = DATA.alerts.find((a) => a.id === id2);
      if (alert) alert.coords = coord;
    };
    setAlertCoord("A-01", pt.E3);
    setAlertCoord("A-02", pt.B3);
    setAlertCoord("A-03", pt.A03);
    const t1 = DATA.tasks["T-01"];
    if (t1) {
      t1.robotCoords = pt.R07;
      t1.targetCoords = pt.T1N4;
      t1.path = [pt.T1N1, pt.T1N2, siteCoord(0.67, 0.48), pt.R07];
      t1.futurePath = [pt.R07, pt.E3, siteCoord(0.84, 0.57), pt.T1N4, pt.E5];
      t1.targetLine = [pt.R07, pt.T1N4];
      if (Array.isArray(t1.timeline?.nodes)) {
        t1.timeline.nodes[0].coords = pt.T1N1;
        t1.timeline.nodes[1].coords = pt.T1N2;
        t1.timeline.nodes[2].coords = pt.E3;
        t1.timeline.nodes[3].coords = pt.T1N4;
        t1.timeline.nodes[4].coords = pt.E5;
      }
    }
    const t2 = DATA.tasks["T-02"];
    if (t2) {
      t2.robotCoords = pt.R12;
      t2.targetCoords = pt.B3;
      t2.path = [pt.B1, siteCoord(0.21, 0.81), siteCoord(0.345, 0.81), siteCoord(0.345, 0.56), pt.R12];
      t2.futurePath = [pt.R12, pt.B3, siteCoord(0.57, 0.17), siteCoord(0.33, 0.17), pt.T2N3];
      t2.targetLine = [pt.R12, pt.B3];
      if (Array.isArray(t2.timeline?.nodes)) {
        t2.timeline.nodes[0].coords = pt.B1;
        t2.timeline.nodes[1].coords = pt.B3;
        t2.timeline.nodes[2].coords = pt.T2N3;
      }
    }
  };
  applySiteLayout();
  var getInspectionPointIdByCoords = (coords) => {
    if (!Array.isArray(coords) || coords.length < 2) return null;
    const [lng, lat] = coords.map(Number);
    const EPS = 2e-4;
    for (const [id2, c] of Object.entries(INSPECTION_POINT_COORDS)) {
      if (Math.abs(c[0] - lng) < EPS && Math.abs(c[1] - lat) < EPS) return id2;
    }
    return null;
  };
  var getTaskPool = () => [
    ...Object.keys(DATA.tasks).map((tk) => ({
      tk,
      name: DATA.tasks[tk].taskName,
      bot: DATA.tasks[tk].bot,
      state: DATA.tasks[tk].state || "running",
      prog: DATA.tasks[tk].prog
    })),
    { tk: "T-03", name: "A\u533A\u6668\u68C0", bot: "R-03", state: "completed", prog: "100%" },
    { tk: "T-04", name: "C\u533A\u591C\u95F4\u8986\u76D6", bot: "\u5F85\u8C03\u62E8", state: "pending", prog: "0%" }
  ];
  var ensureHierarchySelection = () => {
    const hierarchy = DATA.taskHierarchy[state.currentTaskId];
    if (!hierarchy || !hierarchy.inspectionPoints || hierarchy.inspectionPoints.length === 0) {
      state.currentInspectionPointId = null;
      state.currentMonitorPointId = null;
      state.currentMetricKey = null;
      return;
    }
    const hasPoint = hierarchy.inspectionPoints.some((p) => p.id === state.currentInspectionPointId);
    if (!hasPoint) state.currentInspectionPointId = hierarchy.inspectionPoints[0].id;
    const selectedPoint = hierarchy.inspectionPoints.find((p) => p.id === state.currentInspectionPointId);
    const monitorPoints = selectedPoint?.monitorPoints || [];
    if (monitorPoints.length === 0) {
      state.currentMonitorPointId = null;
      state.currentMetricKey = null;
      return;
    }
    const hasMonitor = monitorPoints.some((m) => m.id === state.currentMonitorPointId);
    if (!hasMonitor) state.currentMonitorPointId = monitorPoints[0].id;
    const selectedMonitor = monitorPoints.find((m) => m.id === state.currentMonitorPointId);
    const metricKeys = Object.keys(selectedMonitor?.metrics || {});
    if (!metricKeys.length) {
      state.currentMetricKey = null;
      return;
    }
    if (!metricKeys.includes(state.currentMetricKey)) state.currentMetricKey = metricKeys[0];
  };
  var withTaskSelection = (taskId, botId) => {
    state.currentTaskId = taskId;
    if (botId) state.currentRobotId = botId;
    ensureHierarchySelection();
  };
  var pad2 = (n) => String(n).padStart(2, "0");
  var formatDateTime = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;
  var toMetricHistoryRecords = (metric) => {
    const values = Array.isArray(metric?.history) ? metric.history : [];
    const base = /* @__PURE__ */ new Date("2029-03-23T10:33:42");
    return values.map((value, idx) => {
      const dt2 = new Date(base.getTime() - idx * 24 * 60 * 60 * 1e3);
      return { time: formatDateTime(dt2), value };
    });
  };
  function showTaskPopup(item) {
    const work = item.kind === "work";
    const details = work ? [
      { label: "\u4F5C\u4E1A\u7968\u53F7", value: item.ticketNo },
      { label: "\u4F5C\u4E1A\u533A\u57DF", value: item.areaName },
      { label: "\u770B\u62A4\u65F6\u6BB5", value: item.window || "\u672A\u6392\u671F", accent: true },
      { label: "\u770B\u62A4\u65B9\u5F0F", value: item.method },
      { label: "\u5173\u8054\u5DE1\u68C0\u70B9", value: item.point?.name, target: item.pointId },
      { label: "\u6267\u884C\u673A\u5668\u4EBA", value: item.robot || "\u5F85\u5206\u914D", target: item.robot },
      ...item.route ? [{ label: "\u8DDF\u968F\u8DEF\u7EBF", value: item.route, target: item.point?.taskId, wide: true }] : []
    ] : [
      { label: "\u4EFB\u52A1\u7F16\u53F7", value: item.id },
      { label: "\u5F53\u524D\u8FDB\u5EA6", value: item.prog || "--", accent: true },
      { label: "\u6267\u884C\u9636\u6BB5", value: item.stage },
      { label: "\u6267\u884C\u673A\u5668\u4EBA", value: item.bot, target: item.bot },
      ...(DATA.taskHierarchy[item.id]?.inspectionPoints || []).map((p) => ({ label: "\u5DE1\u68C0\u70B9", value: p.name, target: p.id }))
    ];
    const el = document.getElementById("map-popup-body");
    if (!el) return;
    const stateLabel = item.status || (work ? GUARD_STATE_LABEL[item.state] : "") || item.state || "--";
    el.innerHTML = `
      <div class="map-popup task-popup ${work ? "is-work" : "is-patrol"}">
        <div class="tp-head">
          <div class="tp-head-main">
            <span class="tp-kicker">${work ? "\u4F5C\u4E1A\u770B\u62A4" : "\u5DE1\u68C0\u4EFB\u52A1"} \xB7 ${item.id}</span>
            <strong class="tp-title">${item.name}</strong>
          </div>
          <span class="tp-state is-${item.state || "running"}">${stateLabel}</span>
          <button type="button" class="popup-close-btn" aria-label="\u5173\u95ED\u8BE6\u60C5">\xD7</button>
        </div>
        <div class="tp-body">
          <div class="tp-grid">
            ${details.map((detail) => `
              <div class="tp-kv${detail.wide ? " is-wide" : ""}${detail.accent ? " is-accent" : ""}">
                <span class="tp-kv-label">${detail.label}</span>
                ${detail.target && detail.value ? `<button type="button" class="tp-link" data-target="${detail.target}">${detail.value}<i>\u203A</i></button>` : `<b class="tp-kv-value">${detail.value || "\u672A\u5173\u8054"}</b>`}
              </div>`).join("")}
          </div>
          <div class="tp-foot"><span>${work ? "\u70B9\u51FB\u5E26 \u203A \u7684\u5B57\u6BB5\u53EF\u5B9A\u4F4D" : "\u70B9\u51FB\u5E26 \u203A \u7684\u5B57\u6BB5\u53EF\u5B9A\u4F4D\u5DE1\u68C0\u70B9"}</span><span class="tp-foot-id">${item.id}</span></div>
        </div>
      </div>`;
    el.querySelector(".popup-close-btn").onclick = closeMapPopup;
    el.querySelectorAll(".tp-link[data-target]").forEach((btn) => {
      btn.onclick = () => locateFeature(btn.dataset.target);
    });
    el.style.display = "block";
    positionPopupAtFeature(item.coords);
  }
  var setFocus = (type, id2) => {
    state.autoplayEnabled = false;
    closeMapPopup();
    const context = document.getElementById("top-context");
    state.currentAlertId = null;
    state.currentDockId = null;
    state.viewMode = "focus";
    state.lastClick = { type, id: id2 };
    setAlertPanelVisible(type === "alert");
    if (type === "all") {
      state.lastClick = { type: null, id: null };
      state.viewMode = "global";
      context.innerText = "\u5168\u5C40\u573A\u7AD9";
      map.reset();
    } else if (type === "node") {
      const coords = id2.split(",").map(Number);
      const point = getInspectionPointIdByCoords(coords);
      if (point) return locateFeature(point);
      map.focus(coords);
    } else {
      const item = siteFeatures().find((feature) => feature.id === id2);
      if (!item || !projectSite(item.coords, false)) return;
      revealFeature(item);
      map.focus(item.coords, type === "route" ? 1.25 : 1.85);
      switch (type) {
        case "robot":
          state.currentRobotId = id2;
          if (item.taskId) withTaskSelection(item.taskId, id2);
          context.innerText = `\u5DE1\u68C0\u8FFD\u8E2A \xB7 ${id2}`;
          showRobotPopup(id2);
          setTimelineVisible(Boolean(item.taskId));
          break;
        case "inspectionPoint":
          state.currentInspectionPointId = id2;
          state.currentMonitorPointId = null;
          state.currentMetricKey = null;
          withTaskSelection(item.taskId, DATA.tasks[item.taskId].bot);
          context.innerText = `\u5DE1\u68C0\u70B9 \xB7 ${item.name}`;
          showInspectionPointPopup(id2);
          setTimelineVisible(true);
          break;
        case "alert":
          state.currentAlertId = id2;
          if (item.taskId) withTaskSelection(item.taskId, DATA.tasks[item.taskId].bot);
          context.innerText = `\u544A\u8B66 \xB7 ${item.device}`;
          showAlertModal(item);
          break;
        case "dock":
          state.currentDockId = id2;
          context.innerText = `\u5145\u7535\u623F \xB7 ${item.name}`;
          showDockPopup(id2);
          break;
        case "ap":
          context.innerText = item.name;
          showApPopup(id2);
          break;
        case "work":
        case "route":
          if (type === "route") withTaskSelection(id2, item.bot);
          context.innerText = `${item.name} \xB7 ${item.status}`;
          showTaskPopup(item);
          setTimelineVisible(type === "route");
          break;
      }
    }
    renderAll();
  };
  window.setFocus = setFocus;
  document.querySelectorAll(".filter-btn").forEach((btn) => {
    btn.onclick = () => {
      document.querySelectorAll(".filter-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.taskFilter = btn.dataset.filter;
      renderTaskCard();
    };
  });
  var confirmAlertBtn = document.getElementById("btn-confirm-alert");
  if (confirmAlertBtn) confirmAlertBtn.onclick = () => {
    if (!state.currentAlertId) return;
    const alt = DATA.alerts.find((a) => a.id === state.currentAlertId);
    if (alt) {
      state.lastAlertAction = {
        alertId: alt.id,
        prevState: alt.state,
        prevLevel: alt.level
      };
      alt.state = "\u5DF2\u53D1\u5355\u5904\u7F6E";
      alt.level = "warn";
      renderAll();
    }
  };
  var clearAlertBtn = document.getElementById("btn-clear-alert");
  if (clearAlertBtn) clearAlertBtn.onclick = () => {
    if (!state.currentAlertId) return;
    const alt = DATA.alerts.find((a) => a.id === state.currentAlertId);
    if (alt) {
      state.lastAlertAction = {
        alertId: alt.id,
        prevState: alt.state,
        prevLevel: alt.level
      };
      alt.state = "\u73B0\u573A\u5DF2\u67E5\u65E0\u5F02\u5E38";
      alt.level = "safe";
      renderAll();
    }
  };
  var undoAlertBtn = document.getElementById("btn-undo-alert");
  if (undoAlertBtn) undoAlertBtn.onclick = () => {
    if (!state.lastAlertAction) return;
    const alt = DATA.alerts.find((a) => a.id === state.lastAlertAction.alertId);
    if (!alt) return;
    alt.state = state.lastAlertAction.prevState;
    alt.level = state.lastAlertAction.prevLevel;
    state.currentAlertId = alt.id;
    state.lastAlertAction = null;
    renderAll();
  };
  var setRobotFilter = (f) => {
    window.robotFilter = f;
    const filtered = f === "all" ? DATA.robots : DATA.robots.filter((r) => r.status === f);
    if (filtered.length > 0 && filtered[0].taskId) {
      withTaskSelection(filtered[0].taskId, filtered[0].id);
    }
    renderAll();
  };
  window.setRobotFilter = setRobotFilter;
  var renderAlerts = () => {
    if (!state.alertPanelVisible) return;
    const ul2 = document.getElementById("alert-list-container");
    if (!ul2) return;
    ul2.innerHTML = "";
    if (!state.currentAlertId) {
      const defaultDanger = DATA.alerts.find((a) => a.level === "danger" && (a.state === "\u672A\u786E\u8BA4" || a.state === "\u5F85\u590D\u6838"));
      const fallback = DATA.alerts[0];
      if (defaultDanger || fallback) state.currentAlertId = (defaultDanger || fallback).id;
    }
    let unack = 0;
    let ack = 0;
    const alertsToShow = state.currentAlertId ? DATA.alerts.filter((a) => a.id === state.currentAlertId) : DATA.alerts.slice(0, 1);
    alertsToShow.forEach((a) => {
      if (a.state === "\u672A\u786E\u8BA4" || a.state === "\u5F85\u590D\u6838") unack++;
      else ack++;
      const li2 = document.createElement("li");
      li2.className = `alert-row ${a.level}`;
      if (a.id === state.currentAlertId) {
        li2.style.background = "rgba(255,255,255,0.08)";
        li2.style.borderColor = "var(--text-main)";
      }
      li2.onclick = (e) => {
        e.stopPropagation();
        setFocus("alert", a.id);
      };
      let lvlLabel = a.level === "danger" ? "\u4E25\u91CD" : a.level === "warn" ? "\u8B66\u544A" : "\u63D0\u793A";
      const taskName = DATA.tasks[a.taskId] ? DATA.tasks[a.taskId].taskName : a.taskId;
      const botId = DATA.tasks[a.taskId] ? DATA.tasks[a.taskId].bot : "";
      li2.innerHTML = `
            <div class="a-ctx"><span class="a-time">${a.time}</span> <span class="a-level ${a.level}">${lvlLabel}</span><span class="a-state">${a.state}</span></div>
            <div class="a-desc">
                <strong><span class="danger-txt">[${a.defect.split("(")[0]}]</span> \u4EFB\u52A1:</strong> ${taskName}<br>
                <strong>\u673A\u4F53:</strong> ${botId} | <strong>\u70B9\u4F4D:</strong> ${a.loc} (${a.device})<br>
                <strong style="color:var(--status-${a.level});">\u7F3A\u9677\u8BE6\u60C5:</strong> ${a.defect}<br>
                <div style="font-size:10px; margin-top:4px; padding-top:4px; border-top:1px dashed rgba(255,255,255,0.1);">
                  \u4E0A\u6B21(${a.lastTime}): ${a.lastResult} <span style="margin-left:8px;color:var(--text-sub);">\u5BF9\u6BD4\u5DEE\u5F02: ${a.comp}</span>
                </div>
            </div>
        `;
      if (a.id === state.currentAlertId) {
        const eviDiv = document.createElement("div");
        eviDiv.className = "alert-evi-inline";
        eviDiv.style.cssText = "margin-top: 8px; padding: 8px; background: rgba(0,0,0,0.3); border-radius: 2px;";
        eviDiv.innerHTML = `
                <div class="evi-tabs" style="margin-bottom: 6px;">
                   <button class="e-tab ${state.currentEvidenceMode === "normal" ? "active" : ""}" data-mode="normal">\u53EF\u89C1\u5149\u8FFD\u8E2A</button>
                   <button class="e-tab ${state.currentEvidenceMode === "thermal" ? "active" : ""}" data-mode="thermal">\u70ED\u7EA2\u5916\u8FFD\u8E2A</button>
                   <button class="e-tab ${state.currentEvidenceMode === "video" ? "active" : ""}" data-mode="video">\u5DE1\u68C0\u5F02\u72B6\u7247\u6BB5</button>
                </div>
                <div class="evi-frame" style="height: 160px; cursor: pointer;" id="alert-evi-frame">
                    <div class="evi-mock" id="alert-evi-mock" style="background-image: url('${a.bgImg}');"></div>
                    <div class="target-box" style="top:30%; left:40%;">
                      <span class="target-lbl">${a.targetLabel}</span>
                    </div>
                </div>
                <div style="font-size: 10px; margin-top: 4px; display: flex; justify-content: space-between;">
                    <span class="${a.eviClass}">${a.eviResult}</span>
                    <span style="color: var(--accent-titan);">\u70B9\u51FB\u56FE\u7247\u653E\u5927\u67E5\u770B</span>
                </div>
            `;
        li2.appendChild(eviDiv);
        eviDiv.querySelectorAll(".e-tab").forEach((tab) => {
          tab.onclick = (e) => {
            e.stopPropagation();
            state.currentEvidenceMode = tab.dataset.mode;
            renderEvidence();
            renderAlerts();
          };
        });
        const eviFrame = eviDiv.querySelector("#alert-evi-frame");
        eviFrame.onclick = (e) => {
          e.stopPropagation();
          const mock = document.getElementById("alert-evi-mock");
          const img = mock?.style.backgroundImage?.replace(/^url\(["']?/, "").replace(/["']?\)$/, "") || a.bgImg;
          openEvidenceModal({
            image: img,
            title: `${a.device} ${botId} | ${a.time}`,
            device: a.device,
            meta: `${botId} | ${a.time}`,
            thumbs: [
              { img: a.bgImg, label: "\u544A\u8B66\u4E3B\u89C6\u89D2" },
              { img: makeMockImg(`${a.device} \u70ED\u5F02\u5E38`, "#4b1f1f", "#7a3f2f"), label: "\u70ED\u5F02\u5E38" },
              { img: makeMockImg(`${a.device} \u63A5\u7EBF\u7AEF\u5B50`, "#213045", "#3d6288"), label: "\u63A5\u7EBF\u7AEF\u5B50" },
              { img: makeMockImg(`${a.device} \u4EEA\u8868\u533A`, "#2b3341", "#4d6076"), label: "\u4EEA\u8868\u533A" }
            ]
          });
        };
      }
      ul2.appendChild(li2);
    });
    document.getElementById("alert-unack").innerText = unack;
    document.getElementById("alert-ack").innerText = ack;
    document.getElementById("alert-distribution").innerHTML = `
        <div class="sb-fill gold" style="width:50%" title="\u4E00\u822C\u5F02\u5E38: 50%"></div>
        <div class="sb-fill warn-txt" style="width:30%; background:#F59E0B" title="\u4E25\u91CD\u5F02\u5E38: 30%"></div>
        <div class="sb-fill danger" style="width:20%; background:#EF4444" title="\u505C\u673A\u98CE\u9669: 20%"></div>
    `;
    const actionBox = document.getElementById("alert-actions");
    const btnConfirm = document.getElementById("btn-confirm-alert");
    const btnClear = document.getElementById("btn-clear-alert");
    const btnUndo = document.getElementById("btn-undo-alert");
    const hasUndo = !!state.lastAlertAction;
    actionBox.style.display = state.currentAlertId ? "flex" : "none";
    if (!state.currentAlertId) return;
    if (hasUndo) {
      btnConfirm.style.display = "none";
      btnClear.style.display = "none";
      btnUndo.style.display = "block";
    } else {
      btnConfirm.style.display = "block";
      btnClear.style.display = "block";
      btnUndo.style.display = "none";
    }
  };
  var getFilterStyle = (mode) => {
    if (mode === "normal") return "grayscale(15%) hue-rotate(0deg)";
    if (mode === "thermal") return "saturate(4) hue-rotate(120deg) contrast(1.7)";
    return "sepia(0.3) blur(1px)";
  };
  var renderTaskCard = () => {
    const cont = document.getElementById("task-info-container");
    if (!cont) return;
    ensureHierarchySelection();
    const t = DATA.tasks[state.currentTaskId];
    const hierarchy = DATA.taskHierarchy[state.currentTaskId];
    if (!t) {
      cont.innerHTML = '<div style="color:var(--text-sub); margin-bottom:8px;">\u9009\u4E2D\u7684\u7EC8\u7AEF\u5F53\u524D\u4E0D\u5728\u5DE1\u68C0\u6D41\u5185...</div>';
      return;
    }
    const selectedPoint = hierarchy?.inspectionPoints?.find((p) => p.id === state.currentInspectionPointId);
    const selectedMonitor = selectedPoint?.monitorPoints?.find((m) => m.id === state.currentMonitorPointId);
    const selectedMetrics = selectedMonitor?.metrics || {};
    const selectedMetric = selectedMetrics[state.currentMetricKey];
    const metricDeviceMap = {
      O2: "\u50A8\u6C27\u7F50",
      CH4: "\u7532\u70F7\u7BA1\u5ECA",
      CO: "\u71C3\u70E7\u5BA4",
      H2S: "\u786B\u5316\u533A",
      TVOC: "\u6709\u673A\u6EB6\u5242\u533A",
      Noise: "\u538B\u7F29\u673A\u7EC4"
    };
    const genTasks = getTaskPool();
    const filteredTasks = state.taskFilter === "all" ? genTasks : genTasks.filter((k2) => k2.state === state.taskFilter);
    cont.innerHTML = `
        <div class="task-layout">
            <section class="task-section">
                <div class="section-title">\u5DE1\u68C0\u4EFB\u52A1\u5217\u8868</div>
                <div id="inspection-task-list" class="task-scroll task-scroll-lg">
                    ${filteredTasks.map((ot) => `
                        <div class="task-mini-row ${ot.tk === state.currentTaskId ? "active" : ""}" data-task-id="${ot.tk}" data-task-bot="${ot.bot}">
                            <span><b>${ot.name}</b></span><span class="task-mini-meta">${ot.prog}</span>
                        </div>
                    `).join("")}
                </div>
            </section>

            <section class="task-section task-summary">
                <h4 class="epic-name">${t.taskName}</h4>
                <div class="epic-grid">
                    <div class="eg-item"><span class="eg-lbl">\u4EFB\u52A1\u7ED3\u6784</span><span class="eg-val">${t.type}</span></div>
                    <div class="eg-item"><span class="eg-lbl">\u8D23\u4EFB\u5206\u533A</span><span class="eg-val">${t.region}</span></div>
                    <div class="eg-item"><span class="eg-lbl">\u4F5C\u4E1A\u7EC8\u7AEF</span><span class="eg-val">${t.bot}</span></div>
                    <div class="eg-item"><span class="eg-lbl">\u5F53\u524D\u9636\u6BB5</span><span class="eg-val highlight">${t.stage}</span></div>
                </div>
            </section>

            <section class="task-section">
                <div class="section-title">\u5DE1\u68C0\u70B9\u5217\u8868\uFF08\u968F\u4EFB\u52A1\u8054\u52A8\uFF09</div>
                <div id="inspection-point-list" class="task-scroll">
                    ${(hierarchy?.inspectionPoints || []).map((p) => `
                        <div class="task-mini-row ${p.id === state.currentInspectionPointId ? "active" : ""}" data-point-id="${p.id}">
                            <span><b>${p.name}</b></span><span class="task-mini-meta">${p.progress}</span>
                        </div>
                    `).join("")}
                </div>
            </section>

            <section class="task-section">
                <div class="section-title">\u76D1\u63A7\u6307\u6807</div>
                <div id="task-metric-list" class="task-metric-grid">
                    ${Object.keys(selectedMetrics).map((k2) => `
                        <div class="metric-tile ${k2 === state.currentMetricKey ? "active" : ""}" data-metric-key="${k2}">
                            <div class="metric-tile-head">
                                <span class="metric-device">${metricDeviceMap[k2] || (selectedMonitor?.name || "\u8BBE\u5907")}</span>
                                <span class="metric-icon">${selectedMetrics[k2].icon}</span>
                            </div>
                            <div class="metric-indicator">${selectedMetrics[k2].label}</div>
                            <div class="metric-value">${selectedMetrics[k2].value}</div>
                        </div>
                    `).join("")}
                </div>
                ${selectedMetric ? `
                    <div class="metric-history">
                        <div class="metric-history-title">${selectedMetric.icon} ${selectedMetric.label} \u5386\u53F2\u5217\u8868</div>
                        <div class="metric-history-grid">
                            ${toMetricHistoryRecords(selectedMetric).map((h) => `
                                <span class="metric-history-row"><span class="metric-history-time">${h.time}</span><b class="safe-txt">${h.value}</b></span>
                            `).join("")}
                        </div>
                    </div>
                ` : ""}
            </section>
        </div>
    `;
    const taskProg = document.getElementById("task-prog");
    const taskEta = document.getElementById("task-eta");
    const taskBar = document.getElementById("task-bar");
    if (taskProg) taskProg.innerText = t.prog;
    if (taskEta) taskEta.innerText = t.eta;
    if (taskBar) taskBar.style.width = t.bar;
    cont.querySelectorAll("[data-task-id]").forEach((el) => {
      el.onclick = () => {
        const taskId = el.dataset.taskId;
        if (!taskId || !DATA.tasks[taskId]) return;
        withTaskSelection(taskId, el.dataset.taskBot);
        state.autoplayEnabled = false;
        renderAll();
      };
    });
    cont.querySelectorAll("[data-point-id]").forEach((el) => {
      el.onclick = () => {
        state.currentInspectionPointId = el.dataset.pointId;
        state.currentMonitorPointId = null;
        state.currentMetricKey = null;
        ensureHierarchySelection();
        renderTaskCard();
      };
    });
    cont.querySelectorAll("[data-metric-key]").forEach((el) => {
      el.onclick = () => {
        state.currentMetricKey = el.dataset.metricKey;
        renderTaskCard();
      };
    });
  };
  var renderEvidence = () => {
    let aimSafe, targetLabel, eviResult, eviClass, bgImg;
    let titleBadge = `\u5B9E\u5F55\u8DDF\u62CD`;
    const mock = document.getElementById("evidence-mock");
    const eviRobotEl = document.getElementById("evi-robot");
    const eviDeviceEl = document.getElementById("evi-device");
    const liveTagEl = document.getElementById("live-camera-tag");
    const aimBox = document.getElementById("aim-box");
    const aimStatus = document.getElementById("aim-status");
    const eviResultEl = document.getElementById("evi-result");
    const modalContent = document.getElementById("evi-modal-content");
    const hasMainEvidence = !!(mock && eviRobotEl && eviDeviceEl && liveTagEl && aimBox && aimStatus && eviResultEl);
    if (!hasMainEvidence) {
      if (modalContent) modalContent.style.filter = getFilterStyle(state.currentEvidenceMode);
      document.querySelectorAll("#modal-evi-tabs .e-tab").forEach((tab) => {
        if (tab.dataset.mode === state.currentEvidenceMode) tab.classList.add("active");
        else tab.classList.remove("active");
      });
      return;
    }
    if (state.currentAlertId) {
      const a = DATA.alerts.find((x) => x.id === state.currentAlertId);
      aimSafe = a.aimSafe;
      targetLabel = a.targetLabel;
      eviResult = a.eviResult;
      eviClass = a.eviClass;
      bgImg = a.bgImg;
      eviRobotEl.innerText = `${DATA.tasks[a.taskId] ? DATA.tasks[a.taskId].bot : ""} | ${a.time} (\u5386\u53F2\u5F02\u5E38\u5FEB\u7167)`;
      titleBadge = "\u8BC1\u636E\u56DE\u67E5";
    } else {
      const t = DATA.tasks[state.currentTaskId];
      if (!t) return;
      aimSafe = t.aimSafe;
      targetLabel = t.targetLabel;
      eviResult = t.eviResult;
      eviClass = t.eviClass;
      bgImg = t.bgImg || makeMockImg("Live View", "#152338", "#2f4866");
      eviRobotEl.innerText = `${t.bot} | \u540C\u6B65\u5F71\u50CF`;
      targetLabel = t.targetLabel || "\u5E7F\u89D2\u5DE1\u89C6";
    }
    eviDeviceEl.innerText = state.currentAlertId ? DATA.alerts.find((a) => a.id === state.currentAlertId).device : targetLabel;
    liveTagEl.innerText = titleBadge;
    if (aimSafe) {
      aimBox.style.borderColor = "#EF4444";
      aimBox.querySelector(".target-lbl").innerText = `${targetLabel} [\u89C6\u89C9\u5224\u5B9A\u9501\u5165]`;
      aimStatus.innerHTML = '<span class="dot safe"></span> \u4E91\u53F0\u5BF9\u4F4D\u7CBE\u51C6';
      aimStatus.className = "aim-status safe-txt";
      eviResultEl.innerText = eviResult;
      eviResultEl.className = eviClass;
    } else {
      aimBox.style.borderColor = "#F59E0B";
      aimBox.querySelector(".target-lbl").innerText = `${targetLabel} [\u5C1D\u8BD5\u81EA\u52A8\u5BFB\u8FF9]`;
      aimStatus.innerHTML = '<span class="dot danger"></span> \u955C\u5934\u504F\u79BB\u5DE1\u68C0\u9762';
      aimStatus.className = "aim-status danger-txt";
      eviResultEl.innerText = eviResult;
      eviResultEl.className = eviClass;
    }
    if (bgImg) mock.style.backgroundImage = `url('${bgImg}')`;
    mock.style.filter = getFilterStyle(state.currentEvidenceMode);
    if (modalContent) {
      modalContent.style.backgroundImage = mock.style.backgroundImage;
      modalContent.style.filter = mock.style.filter;
      document.getElementById("modal-device").innerText = eviDeviceEl.innerText;
      document.getElementById("modal-meta").innerText = eviRobotEl.innerText;
      const titleEl = document.getElementById("evi-modal-title");
      if (titleEl) titleEl.innerText = `${eviDeviceEl.innerText} | ${eviRobotEl.innerText}`;
      const thumbsEl = document.getElementById("evi-modal-thumbs");
      if (thumbsEl && bgImg) {
        thumbsEl.innerHTML = `<button class="evi-thumb active"><span class="evi-thumb-img" style="background-image:url('${bgImg}')"></span><span class="evi-thumb-label">\u4E3B\u89C6\u89D2</span></button>`;
      }
    }
    document.querySelectorAll(".e-tab").forEach((tab) => {
      if (tab.dataset.mode === state.currentEvidenceMode) tab.classList.add("active");
      else tab.classList.remove("active");
    });
  };
  var renderTimeline = () => {
    const t = DATA.tasks[state.currentTaskId];
    if (!t) return;
    const headerEl = document.getElementById("tl-header");
    const track = document.getElementById("tl-track");
    if (!headerEl || !track) return;
    const bot = DATA.robots.find((r) => r.id === t.bot);
    const botStatusMap = { safe: "\u6267\u884C\u4E2D", warn: "\u6CE8\u610F", danger: "\u6545\u969C", charging: "\u5145\u7535\u4E2D" };
    const botStatusColor = { safe: "safe-txt", warn: "warn-txt", danger: "danger-txt", charging: "dim" };
    const activeNode = t.timeline.nodes.find((n) => n.status === "active") || t.timeline.nodes[0];
    const postActionText = t.anomaly > 0 ? `<span class="danger-txt" style="display:flex; align-items:center;"><span class="dot danger" style="width:6px;height:6px;margin-right:4px;"></span>\u5F02\u5E38\u5904\u7F6E: \u7ED5\u8DEF\u524D\u5F80\u4E0B\u4E00\u4E2A\u70B9\u4F4D</span>` : `<span class="safe-txt" style="display:flex; align-items:center;"><span class="dot safe" style="width:6px;height:6px;margin-right:4px;"></span>\u72B6\u6001\u6B63\u5E38: \u7EE7\u7EED\u524D\u8FDB</span>`;
    headerEl.innerHTML = `
        <div id="tl-focus-pivot" style="display:flex; justify-content:space-between; width:100%; cursor:pointer; align-items:center;" data-coords="${activeNode.coords.join(",")}">
            <div style="display:flex; align-items:center; gap:16px;">
                <div style="display:flex; flex-direction:column;">
                    <span style="font-weight:bold;">${t.timeline.title}</span>
                    ${bot ? `<span style="font-size:11px; color:var(--text-sub); margin-top:2px;">
                        <span class="${botStatusColor[bot.status]}">${bot.id}</span>
                        <span style="margin:0 8px;">\u2022</span>
                        <span style="color:var(--text-sub);">${botStatusMap[bot.status] || "\u5F85\u547D"}</span>
                        <span style="margin:0 8px;">\u2022</span>
                        <span style="color:var(--text-sub);">\u7535\u91CF: ${bot.battery}%</span>
                    </span>` : ""}
                </div>
            </div>
            <div style="display:flex; align-items:center; gap:20px; font-size:11px;">
                <span>\u4F4D\u7F6E: <span style="color:var(--accent-titan)">${activeNode.name}</span></span>
                ${postActionText}
            </div>
        </div>
    `;
    const pivotEl = document.getElementById("tl-focus-pivot");
    if (pivotEl && bot) {
      pivotEl.onclick = (e) => {
        e.stopPropagation();
        setFocus("robot", bot.id);
      };
    }
    let html = '<div class="f-line"></div>';
    const rawNodes = [...t.timeline.nodes || []];
    while (rawNodes.length < 5) {
      const nextCoord = t.futurePath?.[rawNodes.length] || t.targetLine?.[1] || rawNodes[rawNodes.length - 1]?.coords || t.robotCoords;
      rawNodes.push({
        time: "\u5F85\u5B9A",
        name: rawNodes.length === 4 ? "\u7EC8\u70B9" : `\u5DE1\u68C0\u70B9${rawNodes.length + 1}`,
        res: "",
        status: "future",
        coords: nextCoord
      });
    }
    const nodes = rawNodes.map((n, idx, arr) => ({
      ...n,
      _idx: idx,
      _posValue: n.pos ? Number(String(n.pos).replace("%", "")) : arr.length <= 1 ? 50 : idx / (arr.length - 1) * 100
    }));
    const activeIdx = Math.max(0, nodes.findIndex((n) => n.status === "active"));
    const keyIdxSet = /* @__PURE__ */ new Set([0, nodes.length - 1, Math.max(0, activeIdx - 1), activeIdx, Math.min(nodes.length - 1, activeIdx + 1)]);
    nodes.forEach((node) => {
      let pExtra = node.pop ? "pop-pulse" : "";
      let resClass = node.status === "safe" ? "safe-txt" : node.status === "danger" || node.status === "warn" ? "danger-txt" : "dim";
      let timeClass = node.status === "active" ? "highlight" : node.status === "future" ? "dim" : "";
      let nameClass = node.status === "active" ? "highlight" : node.status === "future" ? "dim" : "";
      let hasRobot = bot && node.status === "active";
      const isKeyNode = keyIdxSet.has(node._idx);
      const isAlertMini = !isKeyNode && (node.status === "warn" || node.status === "danger" || !!node.alertId);
      const extraClass = `${hasRobot ? "has-robot" : ""} ${isKeyNode ? "key-node" : "mini-node"} ${isAlertMini ? "mini-alert" : ""}`;
      html += `
            <div class="f-node ${node.status} ${extraClass}" style="left: ${node._posValue}%; cursor: pointer;" data-coords="${node.coords.join(",")}">
                <div class="f-point ${pExtra}"></div>
                <div class="f-info">
                    <span class="time ${timeClass}">${node.time}</span>
                    <span class="name ${nameClass}">${node.name}</span>
                    <span class="res ${resClass}">${node.res}</span>
                    ${hasRobot ? `<span class="bot-tag" style="font-size:10px; margin-top:2px; padding:2px 6px; border-radius:2px; background:rgba(197,168,123,0.15); color:var(--accent-titan);">${bot.id}</span>` : ""}
                </div>
            </div>
        `;
    });
    track.innerHTML = html;
    if (bot && activeNode?.pos) {
      const robotPosHtml = `
            <div class="tl-robot-pos" style="left:${activeNode.pos}" data-bot-id="${bot.id}" title="\u70B9\u51FB\u67E5\u770B ${bot.id} \u72B6\u6001">
                <span class="tl-robot-icon">\u{1F916}</span>
                <span class="tl-robot-id">${bot.id}</span>
            </div>
        `;
      track.insertAdjacentHTML("beforeend", robotPosHtml);
      const robotPosEl = track.querySelector(".tl-robot-pos");
      if (robotPosEl) {
        robotPosEl.onclick = (e) => {
          e.stopPropagation();
          setFocus("robot", bot.id, { instantPopup: true });
        };
      }
    }
    track.querySelectorAll(".f-node").forEach((el) => {
      el.onclick = (e) => {
        e.stopPropagation();
        const coordsStr = el.dataset.coords;
        setFocus("node", coordsStr);
      };
    });
  };
  var siteFeatures = () => getSiteFeatures(DATA, INSPECTION_POINT_COORDS);
  var updateMapLayers = () => map.update(siteFeatures(), state.mapUi, state.lastClick.id);
  var classifyRiskCategory = (alert) => {
    const text = `${alert?.defect || ""}${alert?.loc || ""}${alert?.device || ""}`;
    if (/红外|热|温|测温/.test(text)) return "infrared";
    if (/气|甲烷|硫化氢|co|voc|压力/.test(text.toLowerCase())) return "gas";
    if (/行为|闯入|门禁/.test(text)) return "safeBehavior";
    return "device";
  };
  var getAllInspectionPoints = () => {
    const all = [];
    Object.keys(DATA.taskHierarchy).forEach((tk) => {
      const points = DATA.taskHierarchy[tk].inspectionPoints || [];
      points.forEach((p) => all.push({ ...p, taskId: tk }));
    });
    return all;
  };
  var parseMetricValueParts = (raw) => {
    const val = String(raw || "");
    const num = parseFloat(val.replace(/[^\d.]/g, ""));
    const unit = (val.match(/[^\d.\s]+$/) || [""])[0];
    return { num: Number.isNaN(num) ? 0 : num, unit };
  };
  var buildAttachmentRealtimeCardsHtml = (metrics = {}) => {
    return Object.keys(ENV_METRIC_DEFS).map((key) => {
      const metric = metrics[key] || {};
      const realtime = metric.value || "--";
      const values = [metric.value, ...metric.history || []].map((v) => parseMetricValueParts(v));
      const maxNum = values.reduce((m, it) => Math.max(m, it.num), 0);
      const maxUnit = values.find((it) => it.unit)?.unit || "";
      return `
          <div class="env-rt-card">
            <div class="env-rt-title">${ENV_METRIC_DEFS[key].label}</div>
            <div class="env-rt-minis">
              <div class="env-rt-mini"><span>\u5B9E\u65F6(\u673A\u5668)</span><b>${realtime}</b></div>
            </div>
            <div class="env-rt-max"><span>\u6700\u5927\u503C</span><b>${maxNum}${maxUnit}</b></div>
          </div>
        `;
    }).join("");
  };
  var computeEnvMetrics = () => {
    const thresholds = {
      O2: { min: 19.5, max: 23.5 },
      CH4: { max: 2 },
      CO: { max: 10 },
      H2S: { max: 5 }
    };
    const points = getAllInspectionPoints();
    const agg = { O2: 0, CH4: 0, CO: 0, H2S: 0 };
    points.forEach((p) => {
      const monitor = p.monitorPoints?.[0];
      const metrics = monitor?.metrics || {};
      Object.keys(agg).forEach((k2) => {
        const v = metrics[k2]?.value;
        if (!v) return;
        const num = parseFloat(String(v).replace(/[^\d.]/g, ""));
        if (Number.isNaN(num)) return;
        if (k2 === "O2") {
          if (num < thresholds.O2.min || num > thresholds.O2.max) agg[k2] += 1;
        } else {
          if (num > thresholds[k2].max) agg[k2] += 1;
        }
      });
    });
    const exceedTotal = Object.values(agg).reduce((s, n) => s + n, 0);
    const score = Math.max(40, 100 - exceedTotal * 8);
    return { agg, score, exceedTotal };
  };
  var renderLeadershipPanels = () => {
    const points = getAllInspectionPoints();
    const pointTotal = points.length;
    const inspectedPoints = points.filter((p) => p.status !== "pending").length;
    const pointCoverage = pointTotal ? Math.round(inspectedPoints / pointTotal * 100) : 0;
    const totalRobots = DATA.robots.length;
    const robotBiz = DATA.robots.reduce((acc, r) => {
      const k2 = getRobotBizStatus(r);
      acc[k2] = (acc[k2] || 0) + 1;
      return acc;
    }, { executing: 0, returning: 0, charging: 0, standby: 0, warning: 0 });
    const returningCount = robotBiz.returning;
    const onTaskCount = robotBiz.executing;
    const totalMileage = 18650;
    const todayMileage = 286;
    const inspectionTotalMileage = 326;
    const tempTaskCount = 3;
    const inspectionPointTimes = inspectedPoints * 3 + 8;
    const env = computeEnvMetrics();
    const planSummary = document.getElementById("plan-summary-cards");
    if (planSummary) {
      const taskCount = inspectionPointTimes;
      const facilities = DATA.docks.length + points.length + 8;
      const anomalies = DATA.alerts.length;
      const detectionItemCount = points.reduce((total, point) => {
        const monitorPoints = point.monitorPoints || [];
        return total + monitorPoints.reduce((sum, monitorPoint) => {
          const metrics = monitorPoint.metrics || {};
          return sum + Object.keys(metrics).length;
        }, 0);
      }, 0);
      planSummary.innerHTML = `
          <div class="summary-item"><span class="s-label">\u5DE1\u68C0\u70B9\u6B21</span><span class="s-val">${taskCount}</span><span class="s-meta">\u4ECA\u65E5\u7D2F\u8BA1</span></div>
          <div class="summary-item"><span class="s-label">\u5DF2\u5DE1\u68C0\u91CC\u7A0B</span><span class="s-val">${inspectionTotalMileage}km</span><span class="s-meta">\u5DE1\u68C0\u91CC\u7A0B</span></div>
          <div class="summary-item"><span class="s-label">\u8986\u76D6\u7387</span><span class="s-val">${pointCoverage}%</span><span class="s-meta">\u5F53\u65E5\u8986\u76D6</span></div>
          <div class="summary-item"><span class="s-label">\u68C0\u6D4B\u9879</span><span class="s-val">${detectionItemCount}</span><span class="s-meta">\u68C0\u6D4B\u9879\u6570\u91CF</span></div>
          <div class="summary-item"><span class="s-label">\u8BBE\u65BD\u8BBE\u5907\u6570</span><span class="s-val">${facilities}</span><span class="s-meta">\u7EB3\u7BA1\u8BBE\u5907</span></div>
          <div class="summary-item"><span class="s-label">\u5F02\u5E38\u6570</span><span class="s-val">${anomalies}</span><span class="s-meta">\u5F85\u8DDF\u8E2A\u9879</span></div>
        `;
    }
    const robotSummary = document.getElementById("robot-summary-cards");
    if (robotSummary) {
      const avgSpeed = Math.max(6, robotBiz.executing * 2 + robotBiz.returning);
      robotSummary.innerHTML = `
          <div class="summary-item"><span class="s-label">\u6267\u884C\u4E2D / \u8FD4\u822A\u4E2D</span><span class="s-val">${onTaskCount}/${returningCount}</span><span class="s-meta">\u5F53\u524D\u72B6\u6001</span></div>
          <div class="summary-item"><span class="s-label">\u5145\u7535\u4E2D</span><span class="s-val">${robotBiz.charging}</span><span class="s-meta">\u5145\u7535\u72B6\u6001</span></div>
          <div class="summary-item"><span class="s-label">\u4E34\u65F6\u4EFB\u52A1</span><span class="s-val">${tempTaskCount}</span><span class="s-meta">\u4E34\u65F6\u63D2\u5355</span></div>
          <div class="summary-item"><span class="s-label">\u673A\u5668\u4EBA\u603B\u6570</span><span class="s-val">${totalRobots}</span><span class="s-meta">\u5728\u518C\u673A\u5668\u4EBA</span></div>
          <div class="summary-item"><span class="s-label">\u4ECA\u65E5\u91CC\u7A0B</span><span class="s-val">${todayMileage}km</span><span class="s-meta">\u603B\u91CC\u7A0B ${totalMileage}km</span></div>
          <div class="summary-item"><span class="s-label">\u5E73\u5747\u65F6\u901F</span><span class="s-val">${avgSpeed}km/h</span><span class="s-meta">\u5F53\u65E5\u5747\u503C</span></div>
        `;
    }
    const attachmentGasSummary = document.getElementById("attachment-gas-cards");
    if (attachmentGasSummary) {
      const gas = ATTACHMENT_SUMMARY_BASE.gasSensors;
      attachmentGasSummary.innerHTML = `
          <div class="summary-item"><span class="s-label">\u6C14\u4F53\u4F20\u611F\u5668\u603B\u6570</span><span class="s-val">${gas.total}</span><span class="s-meta">\u603B\u6570</span></div>
          <div class="summary-item"><span class="s-label">\u4F20\u611F\u5668\u6B63\u5E38</span><span class="s-val">${gas.normal}</span><span class="s-meta">\u6B63\u5E38</span></div>
          <div class="summary-item"><span class="s-label">\u4F20\u611F\u5668\u5F02\u5E38</span><span class="s-val">${gas.offline}</span><span class="s-meta">\u5DF2\u6389\u7EBF</span></div>
        `;
    }
    const attachmentGimbalSummary = document.getElementById("attachment-gimbal-cards");
    if (attachmentGimbalSummary) {
      const gimbal = ATTACHMENT_SUMMARY_BASE.gimbals;
      attachmentGimbalSummary.innerHTML = `
          <div class="summary-item"><span class="s-label">\u4E91\u53F0\u603B\u6570</span><span class="s-val">${gimbal.total}</span><span class="s-meta">\u603B\u6570</span></div>
          <div class="summary-item"><span class="s-label">\u4E91\u53F0\u6B63\u5E38</span><span class="s-val">${gimbal.normal}</span><span class="s-meta">\u6B63\u5E38</span></div>
          <div class="summary-item"><span class="s-label">\u4E91\u53F0\u5F02\u5E38</span><span class="s-val">${gimbal.offline}</span><span class="s-meta">\u5DF2\u6389\u7EBF</span></div>
        `;
    }
    const facilitySummary = document.getElementById("facility-summary-cards");
    if (facilitySummary) {
      const typed = [
        { name: "\u6E29\u5EA6\u8BA1", count: 12, risk: 0 },
        { name: "\u76F4\u6D41\u9600", count: 28, risk: 0 },
        { name: "\u4EA4\u6D41\u67DC", count: 16, risk: 0 },
        { name: "AP\u8BBE\u5907", count: 9, risk: 0 }
      ];
      const total = typed.reduce((s, t) => s + t.count, 0);
      const totalEl = document.getElementById("facility-total");
      if (totalEl) totalEl.innerText = total;
      facilitySummary.innerHTML = typed.map((it) => `
         <div class="summary-item"><span class="s-label">${it.name}</span><span class="s-val">${it.count}</span><span class="s-meta">\u5F02\u5E38 ${it.risk} </span></div>
        `).join("");
    }
    const envSummary = document.getElementById("env-summary-cards");
    if (envSummary) {
      if (!state.envRealtimePointList?.length) {
        state.envRealtimePointList = points;
      }
      const focusPoint = state.envRealtimePointList[state.envFocusPointIndex % state.envRealtimePointList.length] || points[0];
      const focusMetrics = focusPoint?.monitorPoints?.[0]?.metrics || {};
      const metricKeys = Object.keys(ENV_METRIC_DEFS);
      const parseNum = (raw) => {
        const num = parseFloat(String(raw || "").replace(/[^\d.]/g, ""));
        return Number.isNaN(num) ? 0 : num;
      };
      envSummary.innerHTML = metricKeys.map((key) => {
        const machine = Math.max(0, (env.agg[key] || 0) + (key === "CO" ? 1 : 0));
        const remote = Math.max(0, (env.agg[key] || 0) + 2);
        const maxVal = parseNum(focusMetrics[key]?.value || 0);
        return `
          <div class="env-rt-card clickable" data-env-metric="${key}">
            <div class="env-rt-title">${ENV_METRIC_DEFS[key].label}</div>
            <div class="env-rt-minis">
              <div class="env-rt-mini"><span>\u673A\u5668</span><b>${machine}</b></div>
              <div class="env-rt-mini"><span>\u8FDC\u7AEF</span><b>${remote}</b></div>
            </div>
            <div class="env-rt-max"><span>\u6700\u5927\u503C</span><b>${maxVal}</b></div>
          </div>`;
      }).join("");
      envSummary.classList.remove("slide-in");
      void envSummary.offsetWidth;
      envSummary.classList.add("slide-in");
      envSummary.querySelectorAll("[data-env-metric]").forEach((item) => {
        item.onclick = (e) => {
          e.stopPropagation();
          openEnvMetricModal(item.dataset.envMetric);
        };
      });
      const focusPointEl = document.getElementById("env-focus-point");
      if (focusPointEl) {
        focusPointEl.innerText = focusPoint?.name || "--";
      }
      if (!envRealtimeTicker) {
        envRealtimeTicker = setInterval(() => {
          if (document.hidden || !state.envRealtimePointList?.length) return;
          state.envFocusPointIndex = (state.envFocusPointIndex + 1) % state.envRealtimePointList.length;
          renderLeadershipPanels();
        }, 4200);
      }
    }
  };
  var showAlertModal = (alert) => {
    if (!alert) return;
    const modal = document.getElementById("alert-modal");
    const body = document.getElementById("alert-modal-body");
    if (!modal || !body) return;
    const taskName = DATA.tasks[alert.taskId] ? DATA.tasks[alert.taskId].taskName : alert.taskId;
    const botId = DATA.tasks[alert.taskId] ? DATA.tasks[alert.taskId].bot : "";
    let lvlLabel = alert.level === "danger" ? "\u4E25\u91CD" : alert.level === "warn" ? "\u8B66\u544A" : "\u63D0\u793A";
    body.innerHTML = `
        <div class="alert-modal-content">
            <div class="alert-ctx" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;">
                <div>
                    <span class="a-time" style="color: var(--text-sub); font-family: var(--font-data); margin-right: 16px;">${alert.time}</span>
                    <span class="a-level ${alert.level}" style="color: #fff; padding: 4px 12px; border-radius: 4px; font-size: 12px;">${lvlLabel}</span>
                    <span class="a-state" style="color: var(--text-dim); font-size: 12px; margin-left: 12px;">${alert.state}</span>
                </div>
            </div>
            
            <div class="alert-desc" style="margin-bottom: 20px; line-height: 1.6;">
                <p style="margin-bottom: 8px;"><strong><span class="danger-txt">[${alert.defect.split("(")[0]}]</span> \u4EFB\u52A1:</strong> ${taskName}</p>
                <p style="margin-bottom: 8px;"><strong>\u673A\u4F53:</strong> ${botId} | <strong>\u70B9\u4F4D:</strong> ${alert.loc} (${alert.device})</p>
                <p style="margin-bottom: 8px;"><strong style="color:var(--status-${alert.level});">\u7F3A\u9677\u8BE6\u60C5:</strong> ${alert.defect}</p>
                <div style="font-size: 12px; margin-top: 12px; padding-top: 12px; border-top: 1px dashed rgba(255,255,255,0.1);">
                    \u4E0A\u6B21(${alert.lastTime}): ${alert.lastResult} <span style="margin-left: 16px; color: var(--text-sub);">\u5BF9\u6BD4\u5DEE\u5F02: ${alert.comp}</span>
                </div>
            </div>
            
            <div class="alert-evidence" style="margin-bottom: 20px;">
                <div class="evi-tabs" style="margin-bottom: 12px;">
                    <button class="e-tab active" data-mode="normal">\u53EF\u89C1\u5149\u8FFD\u8E2A</button>
                    <button class="e-tab" data-mode="thermal">\u70ED\u7EA2\u5916\u8FFD\u8E2A</button>
                    <button class="e-tab" data-mode="video">\u5DE1\u68C0\u5F02\u72B6\u7247\u6BB5</button>
                </div>
                <div class="evi-frame" style="height: 240px; cursor: pointer; border: 1px solid var(--border-focus); border-radius: 4px; overflow: hidden;">
                    <div class="evi-mock" style="background-image: url('${alert.bgImg}'); width: 100%; height: 100%; background-size: cover; background-position: center;"></div>
                    <div class="target-box" style="position: absolute; top: 30%; left: 40%; width: 80px; height: 80px; border: 2px dashed var(--status-danger); box-shadow: 0 0 0 9999px rgba(0,0,0,0.3);">
                        <span class="target-lbl" style="position: absolute; bottom: -24px; left: 0; font-size: 12px; color: var(--status-danger); white-space: nowrap; background: rgba(0,0,0,0.5); padding: 2px 8px;">${alert.targetLabel}</span>
                    </div>
                </div>
                <div style="font-size: 12px; margin-top: 8px; display: flex; justify-content: space-between;">
                    <span class="${alert.eviClass}">${alert.eviResult}</span>
                    <span style="color: var(--accent-titan); cursor: pointer;">\u70B9\u51FB\u56FE\u7247\u653E\u5927\u67E5\u770B</span>
                </div>
            </div>
            
            <div class="alert-actions" style="display: flex; gap: 12px; justify-content: flex-end;">
                <button class="btn-action secondary" onclick="showAlertDetailOnly('${alert.id}')" style="padding: 8px 24px; background: rgba(255,255,255,0.1); color: var(--text-main); border: 1px solid var(--border-subtle); border-radius: 4px; cursor: pointer; font-size: 14px;">\u67E5\u770B\u8BE6\u60C5</button>
                <button class="btn-action primary" onclick="goDispatchCenter('${botId}')" style="padding: 8px 24px; background: var(--status-danger); color: #fff; border: none; border-radius: 4px; cursor: pointer; font-size: 14px;">\u524D\u5F80\u8C03\u5EA6\u53F0</button>
            </div>
        </div>
    `;
    modal.style.display = "flex";
    body.querySelectorAll(".e-tab").forEach((tab) => {
      tab.onclick = (e) => {
        e.stopPropagation();
        body.querySelectorAll(".e-tab").forEach((t) => t.classList.remove("active"));
        tab.classList.add("active");
      };
    });
    const eviFrame = body.querySelector(".evi-frame");
    if (eviFrame) {
      eviFrame.onclick = (e) => {
        e.stopPropagation();
        const thumbs = [
          { img: alert.bgImg, label: "\u9600\u4F53\u5916\u89C2" },
          { img: makeMockImg(`${alert.device} \u70ED\u6591`, "#4b1f1f", "#7a3f2f"), label: "\u70ED\u5F02\u5E38" },
          { img: makeMockImg(`${alert.device} \u63A5\u7EBF\u7AEF\u5B50`, "#213045", "#3d6288"), label: "\u63A5\u7EBF\u7AEF\u5B50" },
          { img: makeMockImg(`${alert.device} \u4EEA\u8868\u533A`, "#2b3341", "#4d6076"), label: "\u4EEA\u8868\u533A" }
        ];
        openEvidenceModal({
          image: alert.bgImg,
          title: `${alert.device} ${botId} | ${alert.time}`,
          device: alert.device,
          meta: `${botId} | ${alert.time}`,
          thumbs
        });
      };
    }
  };
  var showAlertDetailOnly = (alertId) => {
    const alt = DATA.alerts.find((a) => a.id === alertId);
    if (!alt) return;
    state.currentAlertId = alertId;
    document.getElementById("top-context").innerText = `\u544A\u8B66\u8BE6\u60C5\u67E5\u770B: ${alertId}`;
  };
  window.showAlertDetailOnly = showAlertDetailOnly;
  var formatShortDate = (date) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  };
  var initLeadershipDateFilter = () => {
    const startEl = document.getElementById("leadership-start-date");
    const endEl = document.getElementById("leadership-end-date");
    if (!startEl || !endEl) return;
    const today = formatShortDate(/* @__PURE__ */ new Date());
    startEl.value = today;
    endEl.value = today;
    startEl.max = today;
    endEl.max = today;
    startEl.addEventListener("change", () => {
      if (startEl.value && endEl.value && startEl.value > endEl.value) {
        endEl.value = startEl.value;
      }
      renderLeadershipPanels();
    });
    endEl.addEventListener("change", () => {
      if (startEl.value && endEl.value && endEl.value < startEl.value) {
        startEl.value = endEl.value;
      }
      renderLeadershipPanels();
    });
  };
  var generateEnvMetricHistory = (metricKey, days) => {
    const env = computeEnvMetrics();
    const base = env.agg[metricKey] || 0;
    const code = metricKey.split("").reduce((s, c) => s + c.charCodeAt(0), 0);
    const rows = [];
    for (let i12 = 0; i12 < days; i12++) {
      const dt2 = /* @__PURE__ */ new Date();
      dt2.setDate(dt2.getDate() - i12);
      const delta = (i12 + code) % 5 - 2;
      const periodicBump = days === 30 && i12 % 9 === 0 ? 1 : 0;
      const value = Math.max(0, base + delta + periodicBump);
      rows.push({ date: formatShortDate(dt2), value });
    }
    return rows;
  };
  var renderEnvMetricHistory = () => {
    const metricKey = state.envMetricPopupKey;
    const days = state.envHistoryRange;
    const metricDef = ENV_METRIC_DEFS[metricKey];
    const modalTitle = document.getElementById("env-modal-title");
    const valueLabel = document.getElementById("env-modal-value-label");
    const listEl = document.getElementById("env-modal-history");
    if (!modalTitle || !valueLabel || !listEl || !metricDef) return;
    modalTitle.innerText = `${metricDef.label} \u5386\u53F2\u6570\u636E\uFF08\u8FD1${days}\u5929\uFF09`;
    valueLabel.innerText = `\u8D85\u9608\u70B9\u4F4D(${metricDef.unit})`;
    const rows = generateEnvMetricHistory(metricKey, days);
    listEl.innerHTML = rows.map((row) => `
      <div class="env-history-row">
        <span class="date">${row.date}</span>
        <span class="value">${row.value}</span>
      </div>
    `).join("");
    document.querySelectorAll(".env-range-btn").forEach((btn) => {
      btn.classList.toggle("active", Number(btn.dataset.range) === days);
    });
  };
  var openEnvMetricModal = (metricKey) => {
    if (!ENV_METRIC_DEFS[metricKey]) return;
    state.envMetricPopupKey = metricKey;
    state.envHistoryRange = state.envHistoryRange || 7;
    renderEnvMetricHistory();
    const modal = document.getElementById("env-metric-modal");
    if (modal) modal.style.display = "flex";
  };
  var ROBOT_BODY_STATE = {
    executing: { label: "\u6267\u884C\u4E2D", cls: "executing" },
    returning: { label: "\u8FD4\u822A\u4E2D", cls: "returning" },
    charging: { label: "\u5145\u7535\u4E2D", cls: "charging" },
    fault: { label: "\u6545\u969C", cls: "fault" },
    standby: { label: "\u5F85\u673A", cls: "standby" }
  };
  var GUARD_STATE_LABEL = { guarding: "\u770B\u62A4\u4E2D", pending: "\u5F85\u6267\u884C", completed: "\u5DF2\u5B8C\u6210" };
  var RISK_CATEGORY_LABEL = { infrared: "\u70ED\u6210\u50CF\u5F02\u5E38", gas: "\u6C14\u4F53\u5F02\u5E38", device: "\u8BBE\u5907\u5F02\u5E38", safeBehavior: "\u5B89\u5168\u884C\u4E3A" };
  var ALARM_LEVEL_LABEL = { danger: "\u4E25\u91CD", warn: "\u8B66\u544A", info: "\u63D0\u793A" };
  var getRobotBodyState = (robot) => {
    if (!robot) return "standby";
    if (robot.status === "danger" || /故障/.test(robot.label || "")) return "fault";
    if (robot.status === "charging" || /充电/.test(robot.label || "")) return "charging";
    if (/返航/.test(robot.label || "")) return "returning";
    if (robot.taskId) return "executing";
    return "standby";
  };
  var renderRobotBody = () => {
    const kpis = document.getElementById("robot-body-kpis");
    const statusStrip = document.getElementById("robot-status-strip");
    const list = document.getElementById("robot-body-list");
    const vars = document.getElementById("robot-vars");
    const payload = document.getElementById("robot-payload");
    if (!kpis || !statusStrip || !list || !vars || !payload) return;
    const total = DATA.robots.length;
    const counts = { executing: 0, returning: 0, charging: 0, fault: 0, standby: 0 };
    DATA.robots.forEach((robot) => {
      counts[getRobotBodyState(robot)] += 1;
    });
    const online = DATA.robots.filter((robot) => robot.online !== false).length;
    kpis.innerHTML = [
      { label: "\u5728\u518C\u6570\u91CF", value: total, tone: "gold" },
      { label: "\u5728\u7EBF", value: online, tone: "cyan" },
      { label: "\u6267\u884C\u4E2D", value: counts.executing, tone: "green" },
      { label: "\u5F02\u5E38", value: counts.fault, tone: counts.fault ? "red" : "dim" }
    ].map((item) => `
        <div class="rb-kpi tone-${item.tone}">
          <span class="rb-kpi-label">${item.label}</span>
          <span class="rb-kpi-value"><b>${item.value}</b><i>\u53F0</i></span>
        </div>`).join("");
    statusStrip.innerHTML = '<span class="rbs-label">\u72B6\u6001</span>' + Object.entries(ROBOT_BODY_STATE).filter(([key]) => counts[key] > 0).map(([key, meta]) => `<span class="rbs-item is-${meta.cls}"><i></i>${meta.label}<b>${counts[key]}</b></span>`).join("");
    list.innerHTML = DATA.robots.map((robot) => {
      const state2 = ROBOT_BODY_STATE[getRobotBodyState(robot)];
      const mile = ROBOT_MILEAGE_KM[robot.id] || 0;
      return `
          <button type="button" class="rb-row rb-robot is-${state2.cls}" data-robot="${robot.id}" title="${robot.model || robot.robotType}">
            <span class="rb-id"><b>${robot.id}</b><i class="rb-type">${robot.robotType}</i></span>
            <span class="rb-state"><i class="rb-dot"></i>${state2.label}</span>
            <span class="rb-batt"><span class="rb-batt-track"><span class="rb-batt-fill" style="width:${robot.battery}%"></span></span><b>${robot.battery}%</b></span>
            <span class="rb-mile">${mile.toLocaleString("en-US")} km</span>
          </button>`;
    }).join("");
    list.querySelectorAll("[data-robot]").forEach((btn) => {
      btn.onclick = () => setFocus("robot", btn.dataset.robot);
    });
    const avgBattery = Math.round(DATA.robots.reduce((sum, robot) => sum + robot.battery, 0) / total);
    const totalMileage = DATA.robots.reduce((sum, robot) => sum + (ROBOT_MILEAGE_KM[robot.id] || 0), 0);
    vars.innerHTML = [
      ["\u5E73\u5747\u7535\u91CF", `${avgBattery}%`],
      ["\u7D2F\u8BA1\u91CC\u7A0B", `${totalMileage.toLocaleString("en-US")} km`],
      ["\u4ECA\u65E5\u91CC\u7A0B", "286 km"],
      ["\u7D2F\u8BA1\u8FD0\u884C", "1,258 h"]
    ].map(([label, value]) => `<div class="rb-var"><span>${label}</span><b>${value}</b></div>`).join("");
    const gas = ATTACHMENT_SUMMARY_BASE.gasSensors;
    const gimbal = ATTACHMENT_SUMMARY_BASE.gimbals;
    payload.innerHTML = `
      <span class="rpl-label">\u6302\u8F7D</span>
      <span class="rpl-item"><b>\u6C14\u4F53\u4F20\u611F\u5668</b> ${gas.total}<em>\u6B63\u5E38 ${gas.normal} \xB7 \u79BB\u7EBF ${gas.offline}</em></span>
      <span class="rpl-item"><b>\u4E91\u53F0</b> ${gimbal.total}<em>\u6B63\u5E38 ${gimbal.normal} \xB7 \u79BB\u7EBF ${gimbal.offline}</em></span>`;
  };
  var toMinuteRange = (text) => {
    const match = String(text || "").match(/(\d{1,2}):(\d{2})\D+(\d{1,2}):(\d{2})/);
    if (!match) return null;
    return [Number(match[1]) * 60 + Number(match[2]), Number(match[3]) * 60 + Number(match[4])];
  };
  var toClockLabel = (minutes) => `${pad2(Math.floor(minutes / 60))}:${pad2(minutes % 60)}`;
  var renderGuardCalendar = (tickets) => {
    const host = document.getElementById("guard-calendar");
    if (!host) return;
    const ranged = tickets.map((ticket) => ({ ticket, range: toMinuteRange(ticket.window) })).filter((item) => item.range);
    if (!ranged.length) {
      host.innerHTML = '<div class="gc-empty">\u4ECA\u65E5\u6682\u65E0\u770B\u62A4\u6392\u671F</div>';
      return;
    }
    const start = Math.min(...ranged.map((item) => item.range[0]));
    const end = Math.max(...ranged.map((item) => item.range[1]));
    const hourStart = Math.floor(start / 60) * 60;
    const hourEnd = Math.ceil(end / 60) * 60;
    const span = Math.max(60, hourEnd - hourStart);
    const tickStep = span > 360 ? 120 : 60;
    const ticks = [];
    for (let minute = hourStart; minute <= hourEnd; minute += tickStep) ticks.push(minute);
    if (ticks[ticks.length - 1] !== hourEnd) ticks.push(hourEnd);
    const now = /* @__PURE__ */ new Date();
    const dateLabel = `${pad2(now.getMonth() + 1)}-${pad2(now.getDate())} \u5468${"\u65E5\u4E00\u4E8C\u4E09\u56DB\u4E94\u516D"[now.getDay()]}`;
    const rows = DATA.robots.map((robot) => {
      const assigned = ranged.filter(({ ticket }) => ticket.robotId === robot.id);
      const blocks = assigned.map(({ ticket, range }) => {
        const left = (range[0] - hourStart) / span * 100;
        const width = (range[1] - range[0]) / span * 100;
        const narrow = width < 13;
        const label = narrow ? ticket.name.slice(0, 2) : ticket.name;
        return `<button type="button" class="gc-task is-${ticket.state}${narrow ? " is-narrow" : ""}" data-work="${ticket.id}" style="left:${left}%;width:${width}%" title="${ticket.name} \xB7 ${ticket.window} \xB7 ${GUARD_STATE_LABEL[ticket.state] || ticket.state}"><b>${label}</b>${narrow ? "" : `<span>${ticket.window}</span>`}</button>`;
      }).join("");
      return `<div class="gc-row${assigned.length ? "" : " is-idle"}">
            <div class="gc-res"><b>${robot.id}</b><span>${robot.robotType}</span></div>
            <div class="gc-track">${blocks || '<span class="gc-idle">\u7A7A\u95F2</span>'}</div>
          </div>`;
    }).join("");
    host.innerHTML = `
      <div class="gc-head">
        <span class="gc-title">\u4ECA\u65E5\u770B\u62A4\u6392\u671F</span>
        <span class="gc-meta"><span class="gc-date">${dateLabel}</span><span class="gc-legend"><i class="is-guarding"></i>\u770B\u62A4\u4E2D<i class="is-pending"></i>\u5F85\u6267\u884C<i class="is-completed"></i>\u5DF2\u5B8C\u6210</span></span>
      </div>
      <div class="gc-axis"><span class="gc-res-label">\u8F66\u8F86</span><div class="gc-ticks">${ticks.map((minute) => `<span>${toClockLabel(minute)}</span>`).join("")}</div></div>
      <div class="gc-rows" style="--gc-hours:${Math.max(1, Math.round(span / 60))}">${rows}</div>`;
    host.querySelectorAll("[data-work]").forEach((btn) => {
      btn.onclick = () => setFocus("work", btn.dataset.work);
    });
  };
  var renderGuardTasks = () => {
    const summaryEl = document.getElementById("guard-summary");
    const activeEl = document.getElementById("guard-active");
    const calendarEl = document.getElementById("guard-calendar");
    if (!summaryEl || !activeEl || !calendarEl) return;
    const tickets = DATA.workTickets || [];
    const counts = { guarding: 0, pending: 0, completed: 0 };
    tickets.forEach((ticket) => {
      if (counts[ticket.state] !== void 0) counts[ticket.state] += 1;
    });
    const scheduledCount = tickets.filter((ticket) => ticket.scheduled !== false).length;
    const active = tickets.find((ticket) => ticket.state === "guarding");
    summaryEl.innerHTML = [
      { value: tickets.length, label: "\u4F5C\u4E1A\u770B\u62A4" },
      { value: counts.guarding, label: "\u6267\u884C\u4E2D" },
      { value: counts.completed, label: "\u5DF2\u6267\u884C" },
      { value: scheduledCount, label: "\u5DF2\u6392\u671F" }
    ].map((item) => `<div class="guard-stat"><b>${item.value}</b><span>${item.label}</span></div>`).join("");
    if (active) {
      activeEl.innerHTML = `
          <div class="guard-active-label"><i></i>\u5F53\u524D\u6267\u884C\u4E2D</div>
          <button type="button" class="guard-active-card" data-work="${active.id}">
            <span class="gac-main"><b>${active.id} \xB7 ${active.name}</b><span>${active.areaName} \xB7 ${active.robotId || "\u5F85\u5206\u914D"}</span></span>
            <span class="gac-time">${active.window || "--"}</span>
          </button>`;
      activeEl.querySelector("[data-work]").onclick = () => setFocus("work", active.id);
    } else {
      activeEl.innerHTML = '<div class="guard-empty">\u5F53\u524D\u6CA1\u6709\u6267\u884C\u4E2D\u7684\u4F5C\u4E1A\u770B\u62A4</div>';
    }
    renderGuardCalendar(tickets);
  };
  var renderPatrolDeck = () => {
    const totalsEl = document.getElementById("patrol-totals");
    const colsEl = document.getElementById("patrol-cols");
    if (!totalsEl || !colsEl) return;
    const schedules = DATA.patrolSchedules || [];
    const totals = { running: 0, pending: 0, completed: 0 };
    schedules.forEach((item) => {
      if (totals[item.state] !== void 0) totals[item.state] += 1;
    });
    totalsEl.innerHTML = `
      <span>\u4ECA\u65E5\u6392\u671F <b>${schedules.length}</b></span>
      <span class="pt-running">\u6267\u884C\u4E2D <b>${totals.running}</b></span>
      <span class="pt-pending">\u5F85\u6267\u884C <b>${totals.pending}</b></span>
      <span class="pt-completed">\u5DF2\u5B8C\u6210 <b>${totals.completed}</b></span>`;
    colsEl.innerHTML = ["\u56DB\u8F6E", "\u6302\u8F68"].map((type) => {
      const list = schedules.filter((item) => item.type === type);
      const typeCounts = { running: 0, pending: 0, completed: 0 };
      list.forEach((item) => {
        if (typeCounts[item.state] !== void 0) typeCounts[item.state] += 1;
      });
      const rows = list.filter((item) => item.state !== "completed").sort((a, b) => a.state === b.state ? 0 : a.state === "running" ? -1 : 1).slice(0, 3).map((item) => {
        const running = item.state === "running";
        const task = item.taskId ? DATA.tasks[item.taskId] : null;
        const tag = running ? `\u6267\u884C\u4E2D ${task?.prog || ""}` : "\u5F85\u6267\u884C";
        const meta = `${item.robotId || "\u5F85\u5206\u914D"} \xB7 ${item.window || "--"}`;
        return running && item.taskId ? `<button type="button" class="pd-row is-running" data-patrol-task="${item.taskId}"><i class="pd-dot"></i><span class="pd-name">${item.name}</span><span class="pd-meta">${meta}</span><span class="pd-state">${tag}</span></button>` : `<div class="pd-row is-${item.state}"><i class="pd-dot"></i><span class="pd-name">${item.name}</span><span class="pd-meta">${meta}</span><span class="pd-state">${tag}</span></div>`;
      }).join("");
      return `
          <section class="pd-type is-${type === "\u56DB\u8F6E" ? "wheel" : "rail"}">
            <header class="pd-type-head">
              <span class="pd-type-name"><i class="pd-type-icon"></i>${type}</span>
              <span class="pd-type-stats"><span>\u6392\u671F <b>${list.length}</b></span><span class="is-running">\u6267\u884C\u4E2D <b>${typeCounts.running}</b></span><span class="is-pending">\u5F85\u6267\u884C <b>${typeCounts.pending}</b></span><span class="is-completed">\u5DF2\u5B8C\u6210 <b>${typeCounts.completed}</b></span></span>
            </header>
            <div class="pd-rows">${rows || '<span class="pd-empty">\u4ECA\u65E5\u6682\u65E0\u6392\u671F</span>'}</div>
          </section>`;
    }).join("");
    colsEl.querySelectorAll("[data-patrol-task]").forEach((btn) => {
      btn.onclick = () => setFocus("route", btn.dataset.patrolTask);
    });
  };
  var ALERT_PAGE_SIZE = 3;
  var getAlertPageCount = () => Math.max(1, Math.ceil((DATA.alerts?.length || 0) / ALERT_PAGE_SIZE));
  var syncAlertCarouselUi = () => {
    const pager = document.getElementById("side-inspect-pager");
    if (!pager) return;
    const count = getAlertPageCount();
    const page = Math.min(Math.max(state.alertCarouselPage, 0), count - 1);
    state.alertCarouselPage = page;
    pager.querySelectorAll("[data-alert-page]").forEach((dot, index) => {
      dot.classList.toggle("is-active", index === page);
      dot.setAttribute("aria-current", index === page ? "true" : "false");
    });
    const label = pager.querySelector(".sap-count");
    if (label) label.textContent = `${page + 1} / ${count}`;
  };
  var goAlertPage = (page, { smooth = true } = {}) => {
    const listEl = document.getElementById("side-inspect-list");
    if (!listEl) return;
    const items = listEl.querySelectorAll(".side-alert");
    const count = getAlertPageCount();
    if (!items.length) return;
    const next = (page % count + count) % count;
    const target = items[Math.min(next * ALERT_PAGE_SIZE, items.length - 1)];
    const top = Math.max(0, target.offsetTop - items[0].offsetTop);
    state.alertCarouselPage = next;
    listEl.scrollTo({ top, behavior: smooth ? "smooth" : "auto" });
    syncAlertCarouselUi();
  };
  var initAlertCarousel = () => {
    const listEl = document.getElementById("side-inspect-list");
    if (!listEl) return;
    let scrollFrame = 0;
    listEl.addEventListener("scroll", () => {
      if (scrollFrame) return;
      scrollFrame = requestAnimationFrame(() => {
        scrollFrame = 0;
        const items = listEl.querySelectorAll(".side-alert");
        if (items.length <= ALERT_PAGE_SIZE) return;
        const step = Math.max(1, items[ALERT_PAGE_SIZE].offsetTop - items[0].offsetTop);
        const page = Math.min(getAlertPageCount() - 1, Math.max(0, Math.round(listEl.scrollTop / step)));
        if (page !== state.alertCarouselPage) {
          state.alertCarouselPage = page;
          syncAlertCarouselUi();
        }
      });
    }, { passive: true });
    const markInteraction = () => {
      state.alertCarouselPauseUntil = Date.now() + 8e3;
    };
    listEl.addEventListener("wheel", markInteraction, { passive: true });
    listEl.addEventListener("touchstart", markInteraction, { passive: true });
    listEl.addEventListener("pointerdown", markInteraction, { passive: true });
    listEl.addEventListener("pointerenter", () => {
      state.alertCarouselHover = true;
    });
    listEl.addEventListener("pointerleave", () => {
      state.alertCarouselHover = false;
      state.alertCarouselPauseUntil = Date.now() + 2500;
    });
    listEl.addEventListener("focus", markInteraction);
    listEl.addEventListener("keydown", (event) => {
      if (event.key === "ArrowDown" || event.key === "PageDown") {
        event.preventDefault();
        goAlertPage(state.alertCarouselPage + 1);
        markInteraction();
      } else if (event.key === "ArrowUp" || event.key === "PageUp") {
        event.preventDefault();
        goAlertPage(state.alertCarouselPage - 1);
        markInteraction();
      }
    });
    if (alertCarouselTimer) clearInterval(alertCarouselTimer);
    alertCarouselTimer = setInterval(() => {
      if (document.hidden || state.alertCarouselHover || Date.now() < state.alertCarouselPauseUntil) return;
      if (getAlertPageCount() <= 1) return;
      goAlertPage(state.alertCarouselPage + 1);
    }, 5e3);
  };
  var renderEdgeInspection = () => {
    const summaryEl = document.getElementById("side-inspect-summary");
    const listEl = document.getElementById("side-inspect-list");
    const pager = document.getElementById("side-inspect-pager");
    const viewport = document.getElementById("side-alert-viewport");
    if (!summaryEl || !listEl || !pager) return;
    const alerts = DATA.alerts || [];
    const danger = alerts.filter((alert) => alert.level === "danger").length;
    const warn = alerts.filter((alert) => alert.level === "warn").length;
    const pending = alerts.filter((alert) => ["\u672A\u786E\u8BA4", "\u5F85\u590D\u6838"].includes(alert.state)).length;
    summaryEl.innerHTML = `
      <span class="sis-main">\u53D1\u73B0\u8B66\u544A <b>${alerts.length}</b> \u6761</span>
      <span class="sis-meta"><span class="sis-danger">\u4E25\u91CD ${danger}</span><span class="sis-warn">\u8B66\u544A ${warn}</span><span>\u5F85\u5904\u7406 ${pending}</span></span>`;
    listEl.innerHTML = alerts.map((alert) => {
      const level = ALARM_LEVEL_LABEL[alert.level] || "\u63D0\u793A";
      const title = String(alert.defect || "").split(/[(（]/)[0];
      return `
          <button type="button" class="side-alert is-${alert.level}${state.currentAlertId === alert.id ? " selected" : ""}" data-alert="${alert.id}">
            <span class="sa-top"><span class="sa-level">${level}</span><strong class="sa-title">${title}</strong><span class="sa-time">${alert.time}</span></span>
            <span class="sa-meta"><span class="sa-device">${alert.device}</span><span class="sa-sep">\xB7</span><span>${alert.loc}</span><span class="sa-state">${alert.state}</span></span>
          </button>`;
    }).join("");
    listEl.querySelectorAll("[data-alert]").forEach((btn) => {
      btn.onclick = () => setFocus("alert", btn.dataset.alert);
    });
    const pageCount = getAlertPageCount();
    const selectedIndex = alerts.findIndex((alert) => alert.id === state.currentAlertId);
    if (selectedIndex >= 0) state.alertCarouselPage = Math.floor(selectedIndex / ALERT_PAGE_SIZE);
    state.alertCarouselPage = Math.min(Math.max(state.alertCarouselPage, 0), pageCount - 1);
    listEl.setAttribute("aria-label", `\u8FB9\u5DE1\u8FB9\u68C0\u8B66\u544A\u5217\u8868\uFF0C\u5171 ${alerts.length} \u6761\uFF0C\u6BCF\u9875 ${ALERT_PAGE_SIZE} \u6761`);
    if (viewport) viewport.classList.toggle("is-multipage", pageCount > 1);
    if (pageCount <= 1) {
      pager.innerHTML = `<span class="sap-total">\u5171 ${alerts.length} \u6761</span>`;
      listEl.scrollTop = 0;
      return;
    }
    pager.innerHTML = `
      <span class="sap-hint"><i></i>\u81EA\u52A8\u8F6E\u64AD \xB7 \u652F\u6301\u4E0A\u4E0B\u6ED1\u52A8</span>
      <span class="sap-controls">
        <button type="button" class="sap-btn" id="side-inspect-prev" aria-label="\u4E0A\u4E00\u9875">\u25B2</button>
        <span class="sap-dots">${Array.from({ length: pageCount }, (_, index) => `<button type="button" class="sap-dot${index === state.alertCarouselPage ? " is-active" : ""}" data-alert-page="${index}" aria-label="\u7B2C ${index + 1} \u9875"></button>`).join("")}</span>
        <span class="sap-count">${state.alertCarouselPage + 1} / ${pageCount}</span>
        <button type="button" class="sap-btn" id="side-inspect-next" aria-label="\u4E0B\u4E00\u9875">\u25BC</button>
      </span>`;
    pager.querySelector("#side-inspect-prev").onclick = () => goAlertPage(state.alertCarouselPage - 1);
    pager.querySelector("#side-inspect-next").onclick = () => goAlertPage(state.alertCarouselPage + 1);
    pager.querySelectorAll("[data-alert-page]").forEach((dot) => {
      dot.onclick = () => goAlertPage(Number(dot.dataset.alertPage));
    });
    const items = listEl.querySelectorAll(".side-alert");
    const first = items[state.alertCarouselPage * ALERT_PAGE_SIZE];
    if (first) listEl.scrollTop = Math.max(0, first.offsetTop - items[0].offsetTop);
  };
  var renderDeviceSituation = () => {
    const el = document.getElementById("device-situation");
    if (!el) return;
    const alerts = DATA.alerts || [];
    const counts = { infrared: 0, gas: 0, device: 0, safeBehavior: 0 };
    alerts.forEach((alert) => {
      const category = classifyRiskCategory(alert);
      counts[category] = (counts[category] || 0) + 1;
    });
    const maxCount = Math.max(1, ...Object.values(counts));
    const order = ["device", "infrared", "gas", "safeBehavior"];
    const ontology = DATA.businessOntology || { units: [] };
    const units = ontology.units || [];
    el.innerHTML = `
      <section class="ds-overview" aria-label="\u62A5\u8B66\u6982\u89C8">
        <div class="ds-ov-head">
          <span class="ds-sub-title">\u62A5\u8B66\u6982\u89C8</span>
          <span class="ds-ov-meta">\u5171 <b>${alerts.length}</b> \u6761 \xB7 <span class="ds-danger">\u4E25\u91CD ${alerts.filter((a) => a.level === "danger").length}</span> \xB7 <span class="ds-warn">\u8B66\u544A ${alerts.filter((a) => a.level === "warn").length}</span></span>
        </div>
        <div class="ds-ov-bars">
          ${order.map((key) => `
            <button type="button" class="ds-ov-bar" data-overview-cat="${key}">
              <span class="ds-ov-label">${RISK_CATEGORY_LABEL[key] || key}</span>
              <span class="ds-ov-track"><span class="ds-ov-fill cat-${key}" style="width:${counts[key] ? Math.max(8, Math.round(counts[key] / maxCount * 100)) : 0}%"></span></span>
              <b class="ds-ov-count">${counts[key] || 0}</b>
            </button>`).join("")}
        </div>
      </section>
      <div class="ds-units">
        ${units.map((unit) => {
      const objectCount = (unit.objects || []).reduce((sum, item) => sum + item.count, 0);
      return `
              <article class="ds-unit">
                <header class="ds-unit-head">
                  <span class="ds-unit-name">${unit.name}</span>
                  <span class="ds-unit-code">${unit.code}</span>
                  <span class="ds-unit-state"><i></i>${unit.state}</span>
                  <span class="ds-unit-count">${objectCount} \u53F0\u8BBE\u5907</span>
                </header>
                <div class="ds-objects">${(unit.objects || []).map((item) => `<span class="ds-object">${item.name}<b>${item.count}</b></span>`).join("")}</div>
                <div class="ds-cmp">
                  <div class="ds-cmp-head"><span>\u7CFB\u7EDF</span><span>\u6307\u6807</span><span>\u8FDC\u7AEF</span><span>\u673A\u5668\u4EBA\u91C7\u96C6</span><span>\u504F\u5DEE</span></div>
                  <div class="ds-cmp-rows">
                    ${(unit.comparisons || []).map((item) => `
                      <div class="ds-cmp-row is-${item.status === "\u4E00\u81F4" ? "ok" : "check"}">
                        <span class="ds-sys is-${item.system.toLowerCase()}">${item.system}</span>
                        <span class="ds-metric">${item.metric}</span>
                        <span class="ds-remote">${item.remote}</span>
                        <span class="ds-robot">${item.robot}</span>
                        <span class="ds-delta">${item.delta}</span>
                      </div>`).join("")}
                  </div>
                </div>
              </article>`;
    }).join("")}
      </div>`;
    el.querySelectorAll("[data-overview-cat]").forEach((btn) => {
      btn.onclick = () => {
        const target = alerts.find((alert) => classifyRiskCategory(alert) === btn.dataset.overviewCat);
        if (target) setFocus("alert", target.id);
      };
    });
  };
  var renderHeaderMeta = () => {
    const weather = document.getElementById("weather-summary");
    if (weather) weather.textContent = `${WEATHER_SNAPSHOT.condition} ${WEATHER_SNAPSHOT.temp}\xB0C ${WEATHER_SNAPSHOT.wind} \u6E7F\u5EA6${WEATHER_SNAPSHOT.humidity}%`;
    const safety = document.getElementById("equipment-health-rate");
    if (safety) safety.textContent = "128\u5929";
  };
  var renderCommandCenter = () => {
    renderHeaderMeta();
    renderRobotBody();
    renderPatrolDeck();
    renderGuardTasks();
    renderEdgeInspection();
    renderDeviceSituation();
  };
  var renderAll = () => {
    renderCommandCenter();
    updateMapLayers();
    updateOrbitUi();
  };
  document.querySelectorAll(".e-tab").forEach((tab) => {
    tab.onclick = () => {
      state.currentEvidenceMode = tab.dataset.mode;
      renderEvidence();
      renderAlerts();
    };
  });
  document.querySelectorAll("#modal-evi-tabs .e-tab").forEach((tab) => {
    tab.onclick = () => {
      state.currentEvidenceMode = tab.dataset.mode;
      renderEvidence();
      renderAlerts();
      document.querySelectorAll("#modal-evi-tabs .e-tab").forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      document.getElementById("evi-modal-content").style.filter = getFilterStyle(state.currentEvidenceMode);
    };
  });
  var modalCloseBtn = document.getElementById("evi-modal-close");
  if (modalCloseBtn) {
    modalCloseBtn.onclick = () => {
      document.getElementById("evi-modal").style.display = "none";
    };
  }
  var alertModalCloseBtn = document.getElementById("alert-modal-close");
  if (alertModalCloseBtn) {
    alertModalCloseBtn.onclick = () => {
      document.getElementById("alert-modal").style.display = "none";
    };
  }
  var controlModal = document.getElementById("control-modal");
  var controlModalCloseBtn = document.getElementById("control-modal-close");
  if (controlModalCloseBtn) {
    controlModalCloseBtn.onclick = () => {
      if (controlModal) controlModal.style.display = "none";
    };
  }
  if (controlModal) {
    controlModal.onclick = (e) => {
      if (e.target === controlModal) controlModal.style.display = "none";
    };
  }
  document.querySelectorAll(".control-view-tab").forEach((tab) => {
    tab.onclick = () => {
      const view = tab.dataset.view;
      document.querySelectorAll(".control-view-tab").forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      const viewScreen = document.getElementById("control-view-screen");
      const meta = document.getElementById("control-view-meta");
      if (viewScreen) {
        viewScreen.style.filter = view === "thermal" ? "saturate(4) hue-rotate(120deg) contrast(1.7)" : "grayscale(10%)";
      }
      if (meta) {
        meta.innerText = `${state.currentControlRobotId || "--"} | CAM-01 | ${view === "thermal" ? "THERMAL" : "OPTICAL"}`;
      }
    };
  });
  document.querySelectorAll(".game-pad-btn").forEach((btn) => {
    btn.onclick = () => {
      const feedback2 = document.getElementById("control-feedback");
      const robotId = state.currentControlRobotId || state.currentRobotId || "--";
      const labels = {
        "ptz-up": "\u4E91\u53F0\u4E0A\u4EF0",
        "ptz-down": "\u4E91\u53F0\u4E0B\u4FEF",
        "ptz-left": "\u4E91\u53F0\u5DE6\u8F6C",
        "ptz-right": "\u4E91\u53F0\u53F3\u8F6C",
        "ptz-home": "\u4E91\u53F0\u5F52\u4E2D",
        "bot-forward": "\u673A\u5668\u4EBA\u524D\u8FDB",
        "bot-backward": "\u673A\u5668\u4EBA\u540E\u9000",
        "bot-left": "\u673A\u5668\u4EBA\u5DE6\u8F6C",
        "bot-right": "\u673A\u5668\u4EBA\u53F3\u8F6C",
        "bot-stop": "\u673A\u5668\u4EBA\u7D27\u6025\u505C\u6B62"
      };
      if (feedback2) {
        feedback2.innerText = `\u5DF2\u4E0B\u53D1\u63A7\u5236\u6307\u4EE4\uFF1A${labels[btn.dataset.ctrl] || btn.dataset.ctrl}\uFF08\u76EE\u6807 ${robotId}\uFF09`;
      }
    };
  });
  var envMetricModal = document.getElementById("env-metric-modal");
  var envModalCloseBtn = document.getElementById("env-modal-close");
  if (envModalCloseBtn) {
    envModalCloseBtn.onclick = () => {
      if (envMetricModal) envMetricModal.style.display = "none";
    };
  }
  if (envMetricModal) {
    envMetricModal.onclick = (e) => {
      if (e.target === envMetricModal) envMetricModal.style.display = "none";
    };
  }
  document.querySelectorAll(".env-range-btn").forEach((btn) => {
    btn.onclick = (e) => {
      e.stopPropagation();
      state.envHistoryRange = Number(btn.dataset.range) || 7;
      renderEnvMetricHistory();
    };
  });
  var cockpitEntryBtn = document.getElementById("btn-entry-cockpit");
  if (cockpitEntryBtn) cockpitEntryBtn.onclick = () => goCockpit();
  var tempDispatchBtn = document.getElementById("btn-temp-dispatch");
  if (tempDispatchBtn) tempDispatchBtn.onclick = () => goDispatchCenter(state.currentRobotId || "");
  var map = createSiteMap({
    onSelect: locateFeature,
    onEmpty: () => {
      if (state.viewMode === "focus") setFocus("all", "global");
    },
    onMove: () => {
      if (popupAnchor) positionPopupAtFeature(popupAnchor);
    },
    onOrbit: () => updateOrbitUi()
  });
  function updateOrbitUi() {
    const orbit = map.getOrbit();
    const yawOut = document.getElementById("orbit-readout");
    if (yawOut) yawOut.textContent = `${orbit.yawDeg}\xB0`;
    const tiltOut = document.getElementById("tilt-readout");
    if (tiltOut) tiltOut.textContent = `${orbit.elevationDeg}\xB0`;
    const autoBtn = document.getElementById("btn-orbit-auto");
    if (autoBtn) autoBtn.setAttribute("aria-pressed", state.autoRotate ? "true" : "false");
  }
  var initOrbitControls = () => {
    const rotateStep = Math.PI / 12;
    const tiltStep = 4 * Math.PI / 180;
    document.getElementById("btn-orbit-left").addEventListener("click", () => {
      map.rotateBy(-rotateStep);
      updateOrbitUi();
    });
    document.getElementById("btn-orbit-right").addEventListener("click", () => {
      map.rotateBy(rotateStep);
      updateOrbitUi();
    });
    document.getElementById("btn-orbit-up").addEventListener("click", () => {
      map.tiltBy(tiltStep);
      updateOrbitUi();
    });
    document.getElementById("btn-orbit-down").addEventListener("click", () => {
      map.tiltBy(-tiltStep);
      updateOrbitUi();
    });
    document.getElementById("btn-orbit-auto").addEventListener("click", () => {
      state.autoRotate = !state.autoRotate;
      updateOrbitUi();
    });
    window.addEventListener("keydown", (event) => {
      const tag = document.activeElement?.tagName;
      if (["INPUT", "SELECT", "TEXTAREA"].includes(tag)) return;
      if (event.key === "ArrowLeft") {
        map.rotateBy(-rotateStep);
        updateOrbitUi();
      } else if (event.key === "ArrowRight") {
        map.rotateBy(rotateStep);
        updateOrbitUi();
      } else if (event.key === "ArrowUp") {
        map.tiltBy(tiltStep);
        updateOrbitUi();
      } else if (event.key === "ArrowDown") {
        map.tiltBy(-tiltStep);
        updateOrbitUi();
      }
    });
    setInterval(() => {
      if (document.hidden || !state.autoRotate) return;
      map.rotateBy(3e-3);
      updateOrbitUi();
    }, 50);
  };
  var toolbar = document.getElementById("map-toolbar");
  var workStatus = document.getElementById("work-status");
  var search = document.getElementById("map-search-popover");
  var query = document.getElementById("map-search-input");
  var feedback = document.getElementById("search-feedback");
  function syncMapToolbarState() {
    const layers = getLayers(state.mapUi);
    for (const button of toolbar.querySelectorAll("[data-map-mode]")) {
      button.setAttribute("aria-pressed", button.dataset.mapMode === layers.mode);
    }
    for (const input of toolbar.querySelectorAll("[data-map-toggle-check]")) {
      input.checked = layers[input.dataset.mapToggleCheck];
    }
    for (const input of toolbar.querySelectorAll("[data-map-point-area]")) {
      input.checked = layers.pointAreas[input.dataset.mapPointArea];
    }
    workStatus.value = layers.workStatus;
  }
  function revealFeature(item) {
    const ui2 = state.mapUi;
    const key = { point: "points", ap: "aps", work: "work", route: "route", robot: "robots", dock: "docks", alert: "alerts" }[item.kind];
    if (item.area) ui2.pointAreas[item.area] = true;
    if (item.kind === "work" && ui2.workStatus !== item.state) ui2.workStatus = "all";
    if (!visibleFeatures([item], ui2).length) {
      ui2[key] = true;
      if (!getLayers(ui2)[key]) ui2.mode = "all";
    }
    syncMapToolbarState();
  }
  function locateFeature(id2) {
    const item = siteFeatures().find((feature) => feature.id === id2);
    if (!item || !projectSite(item.coords, false)) return false;
    setFocus(item.kind === "point" ? "inspectionPoint" : item.kind, item.id);
    return true;
  }
  function refreshFilters() {
    syncMapToolbarState();
    if (state.viewMode === "focus" && !visibleFeatures(siteFeatures(), state.mapUi).some((item) => item.id === state.lastClick.id)) {
      setFocus("all", "global");
    } else updateMapLayers();
  }
  for (const button of toolbar.querySelectorAll("[data-map-mode]")) {
    button.onclick = () => {
      const ui2 = state.mapUi;
      ui2.mode = button.dataset.mapMode;
      if (ui2.mode !== "work") ui2.route = ui2.points = true;
      if (ui2.mode !== "patrol") ui2.work = ui2.zones = true;
      syncMapToolbarState();
      setFocus("all", "global");
      openPopover();
    };
  }
  toolbar.addEventListener("change", (event) => {
    const input = event.target;
    const { mapToggleCheck: key, mapPointArea: area } = input.dataset;
    const ui2 = state.mapUi;
    if (key) {
      const effective = getLayers(ui2);
      effective[key] = input.checked;
      if (input.checked && !getLayers(effective)[key]) effective.mode = "all";
      state.mapUi = effective;
    } else if (area) ui2.pointAreas[area] = input.checked;
    else if (input === workStatus) {
      ui2.workStatus = input.value;
      if (ui2.mode === "patrol") ui2.mode = "all";
      if (!ui2.work && !ui2.zones) ui2.work = ui2.zones = true;
    } else return;
    refreshFilters();
  });
  document.getElementById("layers-default").onclick = () => {
    state.mapUi = defaultLayers();
    refreshFilters();
  };
  document.getElementById("btn-reset-view").onclick = () => setFocus("all", "global");
  function openPopover(target) {
    for (const button of toolbar.querySelectorAll("[aria-controls]")) {
      const popover = document.getElementById(button.getAttribute("aria-controls"));
      const show = button === target && !popover.classList.contains("open");
      button.setAttribute("aria-expanded", show);
      popover.classList.toggle("open", show);
      if (show) {
        closeMapPopup();
        feedback.textContent = "";
        if (popover === search) query.focus();
      }
    }
  }
  for (const button of toolbar.querySelectorAll("[aria-controls]")) button.onclick = () => openPopover(button);
  function handleMapSearch(event) {
    event.preventDefault();
    const hit = searchSite(siteFeatures(), document.getElementById("map-search-type").value, query.value);
    if (!hit) {
      feedback.textContent = query.value.trim() ? "\u672A\u627E\u5230\u5339\u914D\u7684\u5730\u56FE\u5BF9\u8C61" : "\u8BF7\u8F93\u5165\u540D\u79F0\u3001\u7F16\u53F7\u6216\u4F5C\u4E1A\u7968\u53F7";
      return;
    }
    if (!locateFeature(hit.id)) {
      feedback.textContent = "\u8BE5\u5BF9\u8C61\u6682\u65E0\u6709\u6548\u4F4D\u7F6E";
      return;
    }
    openPopover();
  }
  search.onsubmit = handleMapSearch;
  query.oninput = () => {
    feedback.textContent = "";
  };
  document.addEventListener("click", (event) => {
    if (!toolbar.contains(event.target)) openPopover();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    openPopover();
    closeMapPopup();
  });
  initLeadershipDateFilter();
  syncMapToolbarState();
  initOrbitControls();
  function initEvidence() {
    const zoomBtn = document.getElementById("btn-zoom-evi");
    if (zoomBtn) {
      zoomBtn.onclick = () => {
        const mock = document.getElementById("evidence-mock");
        const img = mock?.style.backgroundImage?.replace(/^url\(["']?/, "").replace(/["']?\)$/, "");
        const titleMeta = document.getElementById("evi-robot")?.innerText || "";
        const device = document.getElementById("evi-device")?.innerText || "\u5DE1\u68C0\u5F71\u50CF";
        openEvidenceModal({
          image: img,
          title: `${device} | ${titleMeta}`,
          device,
          meta: titleMeta,
          thumbs: img ? [{ img, label: "\u4E3B\u89C6\u89D2" }] : []
        });
      };
    }
    document.getElementById("main-evi-frame") && (document.getElementById("main-evi-frame").onclick = () => {
      const mock = document.getElementById("evidence-mock");
      const img = mock?.style.backgroundImage?.replace(/^url\(["']?/, "").replace(/["']?\)$/, "");
      const titleMeta = document.getElementById("evi-robot")?.innerText || "";
      const device = document.getElementById("evi-device")?.innerText || "\u5DE1\u68C0\u5F71\u50CF";
      openEvidenceModal({
        image: img,
        title: `${device} | ${titleMeta}`,
        device,
        meta: titleMeta,
        thumbs: img ? [{ img, label: "\u4E3B\u89C6\u89D2" }] : []
      });
    });
  }
  initEvidence();
  var DESIGN_WIDTH = 1920;
  var DESIGN_HEIGHT = 1080;
  var fitScreen = () => {
    const screen = document.getElementById("screen");
    if (!screen) return;
    const scale = Math.min(window.innerWidth / DESIGN_WIDTH, window.innerHeight / DESIGN_HEIGHT);
    screen.style.width = `${window.innerWidth / scale}px`;
    screen.style.height = `${window.innerHeight / scale}px`;
    screen.style.transform = `scale(${scale})`;
  };
  window.addEventListener("resize", fitScreen);
  fitScreen();
  renderAll();
  initAlertCarousel();
  var tickClock = () => {
    const now = /* @__PURE__ */ new Date();
    document.getElementById("clock").innerText = now.toTimeString().split(" ")[0];
    const dateEl = document.getElementById("clock-date");
    if (dateEl) {
      const week = "\u65E5\u4E00\u4E8C\u4E09\u56DB\u4E94\u516D"[now.getDay()];
      dateEl.innerText = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())} \u5468${week}`;
    }
  };
  tickClock();
  setInterval(tickClock, 1e3);
})();
/*! three.js 0.188.0 | (c) 2010-2026 three.js authors | MIT | see THREE-LICENSE.txt */
