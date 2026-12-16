/* Yolk Strike — hand-built pixel-art stages, drawn onto small offscreen canvases at boot. */
(function () {
  'use strict';

  var W = 480, H = 270, WORLD = 760, FLOOR = 220;

  function makeLayer(draw) {
    var c = document.createElement('canvas');
    c.width = WORLD; c.height = H;
    var g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    draw(g);
    return c;
  }
  function rect(g, c, x, y, w, h) {
    g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }
  function px(g, c, x, y) { rect(g, c, x, y, 1, 1); }
  function disc(g, cx, cy, r, c) {
    g.fillStyle = c;
    for (var dy = -r; dy <= r; dy++) {
      var half = Math.floor(Math.sqrt(r * r - dy * dy));
      if (half > 0) g.fillRect(Math.round(cx - half), Math.round(cy + dy), half * 2 + 1, 1);
    }
  }
  function seeded(seed) {
    var s = seed >>> 0;
    return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  }
  function line(g, c, x0, y0, x1, y1, th) {
    th = th || 1;
    var dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1;
    var dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1;
    var err = dx + dy, guard = 0;
    g.fillStyle = c;
    while (guard++ < 2000) {
      g.fillRect(Math.round(x0 - (th - 1) / 2), Math.round(y0 - (th - 1) / 2), th, th);
      if (x0 === x1 && y0 === y1) break;
      var e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  }
  function rgba(hex, a) {
    var v = hex.replace('#', '');
    return 'rgba(' + parseInt(v.slice(0, 2), 16) + ',' + parseInt(v.slice(2, 4), 16) + ',' + parseInt(v.slice(4, 6), 16) + ',' + a + ')';
  }
  function seam(g, y, c1, c2, step) {
    step = step || 6;
    for (var x = 0; x < W; x += step * 2) {
      rect(g, c1, x + (x / step % 2 ? 0 : 0), y, step, 1);
      rect(g, c2, x + step, y + 1, step, 1);
    }
  }
  function puffyCloud(g, x, y, s, main, shade, hi) {
    rect(g, shade, x + 4 * s, y + 11, 58 * s, 4);
    rect(g, main, x, y + 6, 48 * s, 8);
    rect(g, main, x + 8 * s, y + 2, 22 * s, 8);
    rect(g, main, x + 24 * s, y, 18 * s, 8);
    rect(g, main, x + 38 * s, y + 4, 15 * s, 8);
    rect(g, hi, x + 10 * s, y + 2, 13 * s, 2);
    rect(g, hi, x + 26 * s, y, 10 * s, 2);
    rect(g, shade, x + 14 * s, y + 9, 30 * s, 2);
  }
  function bird(g, x, y, c) {
    px(g, c, x, y); px(g, c, x + 3, y + 2); px(g, c, x + 6, y); px(g, c, x + 1, y + 1); px(g, c, x + 4, y + 1);
  }

  /* ============================================================
     STAGE 1 — 晨光道场 / DAWN DOJO
     ============================================================ */
  function dawnSky(g) {
    rect(g, '#142747', 0, 0, WORLD, H);
    var bands = [
      [0, 26, '#152a50'], [26, 48, '#233965'], [48, 70, '#3d437b'], [70, 92, '#654987'],
      [92, 114, '#955489'], [114, 134, '#c86d84'], [134, 154, '#ee917a'], [154, 174, '#f8b577'],
      [174, 194, '#ffd18c'], [194, 220, '#ffe3a6'], [220, 270, '#d99759']
    ];
    for (var i = 0; i < bands.length; i++) { rect(g, bands[i][2], 0, bands[i][0], WORLD, bands[i][1] - bands[i][0]); }
    seam(g, 25, '#2a3e6a', '#152a50'); seam(g, 48, '#3a467c', '#233965'); seam(g, 70, '#5d4985', '#3d437b');
    seam(g, 92, '#895187', '#654987'); seam(g, 114, '#ba6684', '#955489'); seam(g, 134, '#e7887c', '#c86d84');
    seam(g, 154, '#f5aa78', '#ee917a'); seam(g, 174, '#fbc88a', '#f8b577'); seam(g, 194, '#ffe0a0', '#ffd18c');
    // early stars, just above the glow
    var r = seeded(719);
    for (var k = 0; k < 30; k++) {
      var sx = Math.floor(r() * W), sy = Math.floor(r() * 52);
      px(g, r() > 0.45 ? '#ffe7b0' : '#b8c2ee', sx, sy);
    }
    // rising sun with block-print halo
    disc(g, 348, 107, 48, 'rgba(255,182,108,.22)');
    disc(g, 348, 107, 39, '#ffc46f');
    disc(g, 348, 107, 31, '#ffe094');
    disc(g, 348, 107, 23, '#fff1bd');
    // horizontal cloud cuts through the lower part of the sun
    rect(g, '#ee927a', 303, 119, 92, 2); rect(g, '#f5a27e', 315, 124, 70, 2); rect(g, '#f9b37d', 324, 131, 50, 2);
    // clouds
    puffyCloud(g, 42, 86, 1, '#f5b3a4', '#d97e8c', '#ffe5c2');
    puffyCloud(g, 198, 64, 1, '#dca0a6', '#aa6f95', '#ffe5c8');
    puffyCloud(g, 423, 62, 1, '#f5b1a3', '#d17a8e', '#ffe4c2');
    puffyCloud(g, 568, 112, 1, '#ffd7a6', '#eb9b8a', '#fff1d0');
    puffyCloud(g, 22, 148, 1, '#ffd5ae', '#e49991', '#fff3d2');
    puffyCloud(g, 498, 157, 1, '#ffd5ae', '#e49991', '#fff0cc');
    bird(g, 138, 101, '#4b345e'); bird(g, 157, 92, '#4b345e'); bird(g, 172, 104, '#4b345e'); bird(g, 471, 88, '#695082'); bird(g, 486, 82, '#695082');
    // light rays
    for (var a = 0; a < 8; a++) {
      var rr = 58 + a * 11; var ang = -0.25 + a * 0.085;
      rect(g, 'rgba(255,232,170,.12)', 348 + Math.cos(ang) * rr - 2, 107 + Math.sin(ang) * rr, 16 + (a % 3) * 7, 2);
    }
  }

  function dawnFar(g) {
    rect(g, '#955f87', 0, 164, WORLD, 8);
    var p1 = [[42, 114, 150], [212, 88, 150], [386, 102, 130], [556, 96, 160], [720, 120, 140]];
    for (var x = 0; x < WORLD; x += 2) {
      var lift = 0;
      for (var i = 0; i < p1.length; i++) { var d = (x - p1[i][0]) / p1[i][2]; if (Math.abs(d) < 1) lift = Math.max(lift, p1[i][1] * (1 - Math.abs(d))); }
      var y = Math.round((186 - lift) / 3) * 3;
      rect(g, '#936286', x, y, 2, FLOOR - y);
      rect(g, '#b37a98', x, y, 2, 2);
      if (Math.floor(x / 2) % 7 === 0) rect(g, 'rgba(255,218,188,.24)', x, y + 3, 2, 3);
    }
    // pagoda silhouette on the right ridge
    rect(g, '#52375d', 483, 96, 3, 20); rect(g, '#a16f93', 482, 94, 5, 3);
    var tiers = [[100, 20, 6], [112, 31, 6], [126, 42, 7], [141, 54, 8]];
    for (var q = 0; q < tiers.length; q++) {
      var ty = tiers[q][0], tw = tiers[q][1], th = tiers[q][2];
      rect(g, '#4a2e56', 484 - tw / 2, ty, tw, th);
      rect(g, '#9b678d', 484 - tw / 2 + 2, ty, tw - 4, 1);
      px(g, '#d28b9b', 483, ty - 1); px(g, '#d28b9b', 484, ty - 2);
      if (q < 3) { rect(g, '#5d3a68', 484 - (tw - 12) / 2, ty + th, tw - 12, 7); rect(g, '#ffd479', 481, ty + th + 2, 2, 3); rect(g, '#ffd479', 486, ty + th + 2, 2, 3); }
    }
    var p2 = [[10, 66, 120], [136, 70, 150], [296, 84, 150], [458, 60, 120], [616, 84, 170], [760, 86, 120]];
    for (var x2 = 0; x2 < WORLD; x2 += 2) {
      var l2 = 0;
      for (var j = 0; j < p2.length; j++) { var d2 = (x2 - p2[j][0]) / p2[j][2]; if (Math.abs(d2) < 1) l2 = Math.max(l2, p2[j][1] * (1 - Math.abs(d2))); }
      var y2 = Math.round((198 - l2) / 3) * 3;
      rect(g, '#714b79', x2, y2, 2, FLOOR - y2);
      rect(g, '#9b678e', x2, y2, 2, 2);
    }
    var p3 = [[74, 34, 150], [260, 44, 100], [410, 28, 90], [560, 46, 140], [686, 32, 120]];
    for (var x3 = 0; x3 < WORLD; x3 += 4) {
      var l3 = 0;
      for (var h = 0; h < p3.length; h++) { var d3 = (x3 - p3[h][0]) / p3[h][2]; if (Math.abs(d3) < 1) l3 = Math.max(l3, p3[h][1] * (1 - Math.abs(d3))); }
      var y3 = Math.round((214 - l3) / 3) * 3;
      rect(g, '#593d66', x3, y3, 4, FLOOR - y3);
      rect(g, '#764f72', x3, y3, 4, 2);
    }
    // low blossom mist
    for (var m = 0; m < 28; m++) { rect(g, 'rgba(255,205,203,.30)', (m * 71) % WORLD, 182 + (m % 4) * 5, 34 + (m % 3) * 12, 2); }
  }

  function blossomTree(g, bx, by, seed, tint) {
    var r = seeded(seed);
    var trunk = '#583746', trunkHi = '#885247', trunkLo = '#37283f';
    rect(g, trunk, bx - 5, by - 54, 10, 54); rect(g, trunk, bx - 4, by - 74, 8, 24); rect(g, trunkHi, bx - 5, by - 52, 2, 44); rect(g, trunkLo, bx + 3, by - 48, 2, 36);
    line(g, trunk, bx - 2, by - 46, bx - 29, by - 66, 5); line(g, trunk, bx + 2, by - 52, bx + 28, by - 72, 5);
    line(g, trunk, bx - 1, by - 58, bx + 8, by - 85, 4); line(g, trunkHi, bx - 2, by - 47, bx - 28, by - 67, 1);
    var clusters = [[bx - 30, by - 72, 25, 15], [bx - 4, by - 91, 30, 17], [bx + 27, by - 78, 25, 15], [bx + 6, by - 70, 20, 10], [bx - 42, by - 58, 17, 9]];
    var cols = tint || ['#b34f7f', '#e36f99', '#ff9eb7', '#ffc6ce', '#ffe1d6'];
    for (var pass = 0; pass < 4; pass++) {
      for (var c = 0; c < clusters.length; c++) {
        var cl = clusters[c]; var n = pass === 0 ? 18 : 22;
        for (var i = 0; i < n; i++) {
          var ang = r() * Math.PI * 2, rad = Math.sqrt(r());
          var px0 = Math.round(cl[0] + Math.cos(ang) * cl[2] * rad);
          var py0 = Math.round(cl[1] + Math.sin(ang) * cl[3] * rad);
          var bw = 3 + Math.floor(r() * 4), bh = 2 + Math.floor(r() * 4);
          rect(g, cols[Math.min(cols.length - 1, pass)], px0, py0, bw, bh);
        }
      }
    }
    // petals in the air near the tree
    for (var p = 0; p < 12; p++) { rect(g, p % 3 === 0 ? '#ffd3d6' : '#ffaabe', bx + (r() * 120 - 60), by - 32 - r() * 54, 2, 1); }
  }

  function torii(g, ox, oy) {
    function R(c, x, y, w, h) { rect(g, c, ox + x, oy + y, w, h); }
    // stone footings
    R('#392c3e', 17, 112, 27, 8); R('#705553', 20, 110, 21, 3); R('#523d4d', 119, 112, 27, 8); R('#705553', 122, 110, 21, 3);
    // pillars
    R('#8d333b', 22, 31, 14, 82); R('#d64d3e', 25, 30, 8, 82); R('#f9785e', 25, 31, 2, 78); R('#a53a3d', 31, 31, 2, 81);
    R('#8d333b', 124, 31, 14, 82); R('#d64d3e', 127, 30, 8, 82); R('#f9785e', 127, 31, 2, 78); R('#a53a3d', 133, 31, 2, 81);
    // lower tie beam
    R('#7b2d38', 8, 43, 144, 7); R('#cf473f', 9, 42, 142, 4); R('#f7745d', 10, 42, 140, 1);
    // upper beam with upturned ends
    R('#7b2d38', 2, 9, 10, 6); R('#8d333b', 0, 6, 7, 5); R('#9f3a3e', 148, 9, 10, 6); R('#8d333b', 153, 6, 7, 5);
    R('#8d333b', 7, 6, 146, 10); R('#d64d3e', 8, 5, 144, 8); R('#ff8970', 10, 5, 140, 2); R('#ef624e', 16, 10, 128, 2);
    R('#642b39', 12, 16, 136, 2);
    // name plaque
    R('#392436', 67, 15, 26, 16); R('#e6ad55', 68, 14, 24, 2); R('#e6ad55', 68, 15, 2, 15); R('#e6ad55', 90, 15, 2, 15); R('#f6d995', 70, 17, 20, 11);
    R('#6a3540', 77, 18, 3, 2); R('#6a3540', 80, 18, 3, 2); R('#6a3540', 75, 20, 10, 2); R('#6a3540', 81, 22, 3, 2); R('#6a3540', 80, 24, 2, 3);
    // little bell and paper streamers
    R('#f2c152', 76, 50, 7, 3); R('#b87f3c', 78, 53, 3, 5); R('#ffd66d', 77, 51, 2, 1);
    var shide = [[36, 49], [39, 50], [37, 53], [40, 56], [38, 59], [41, 62], [39, 65], [118, 49], [115, 51], [117, 54], [114, 57], [116, 60], [113, 63], [115, 66]];
    for (var i = 0; i < shide.length; i++) { R(i % 2 ? '#fff2cf' : '#e9d3b2', shide[i][0], shide[i][1], 3, 3); }
  }

  function stoneLantern(g, x, baseY, s) {
    s = s || 1;
    function R(c, dx, dy, w, h) { rect(g, c, x + dx * s, baseY + dy * s, w * s, h * s); }
    R('#3c2d43', -14, -5, 28, 5); R('#6d5260', -11, -8, 22, 3);
    R('#463449', -4, -29, 8, 21); R('#7d5d68', -4, -29, 2, 21);
    R('#553c51', -11, -34, 22, 5); R('#8b6970', -9, -35, 18, 2);
    R('#3e2d44', -9, -51, 18, 17); R('#ffd465', -5, -46, 10, 8); R('#ffe6a1', -3, -45, 5, 5); R('#ff975d', -3, -41, 5, 2);
    R('#35283e', -15, -56, 30, 6); R('#76566b', -11, -60, 22, 4); R('#a57c7e', -9, -61, 18, 2); R('#3b2c42', -3, -67, 6, 7); R('#d19362', -2, -70, 4, 3);
    // soft warm halo (blocky)
    rect(g, 'rgba(255,211,103,.12)', x - 17, baseY - 55, 34, 27);
  }

  function hangingBanner(g, x, y, w, h, col, textCol, glyph) {
    rect(g, '#482b38', x, y, w, 3); rect(g, col, x + 2, y + 3, w - 4, h - 5);
    rect(g, 'rgba(255,255,255,.22)', x + 2, y + 3, 2, h - 5);
    rect(g, 'rgba(30,14,28,.26)', x + w - 4, y + 3, 2, h - 5);
    px(g, '#482b38', x + 2, y + h - 2); px(g, '#482b38', x + w - 3, y + h - 2);
    rect(g, col, x + 6, y + h - 2, w - 12, 2);
    g.save();
    g.font = '900 18px "Microsoft YaHei", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = textCol; g.fillText(glyph, x + w / 2, y + 3 + (h - 5) / 2 + 1);
    g.restore();
  }

  function dawnMid(g) {
    // low plaster wall with brick base
    rect(g, '#bd8364', 0, 198, WORLD, 22); rect(g, '#e4b58a', 0, 198, WORLD, 3); rect(g, '#906051', 0, 217, WORLD, 3);
    for (var row = 0; row < 2; row++) {
      for (var x = -10 + (row % 2) * 15; x < WORLD; x += 32) {
        rect(g, '#aa725b', x, 203 + row * 7, 29, 5); rect(g, '#c89370', x, 203 + row * 7, 29, 1);
      }
    }
    blossomTree(g, 56, FLOOR, 311, null);
    blossomTree(g, 640, FLOOR, 833, ['#bb4d7d', '#ee739d', '#ffa1b8', '#ffc6cf', '#ffe1d6']);
    torii(g, 156, 104);
    stoneLantern(g, 336, FLOOR, 1);
    stoneLantern(g, 488, FLOOR, 1);
    // festival lantern string
    for (var sx = 0; sx < WORLD; sx += 2) {
      var sy = Math.round(72 + Math.sin(sx / WORLD * Math.PI) * 24 + Math.sin(sx / 47) * 2);
      rect(g, '#4e3345', sx, sy, 2, 1);
    }
    for (var lx = 26; lx < WORLD; lx += 60) {
      var ly = Math.round(74 + Math.sin(lx / WORLD * Math.PI) * 24 + Math.sin(lx / 47) * 2);
      rect(g, '#4e3345', lx + 8, ly, 1, 4);
      rect(g, '#ffb55d', lx + 4, ly + 4, 11, 3); rect(g, '#e95344', lx + 2, ly + 7, 15, 10); rect(g, '#c63e3d', lx + 4, ly + 17, 11, 3);
      rect(g, '#ff8f62', lx + 4, ly + 8, 2, 7); rect(g, '#ffd07e', lx + 7, ly + 9, 5, 4); rect(g, '#ffb55d', lx + 8, ly + 20, 3, 4);
    }
    // banners hanging from the lantern string
    hangingBanner(g, 355, 81, 25, 42, '#ffd052', '#8b3531', '蛋');
    hangingBanner(g, 401, 85, 25, 42, '#fff0cf', '#99433e', '拳');
    hangingBanner(g, 447, 81, 25, 42, '#ef6855', '#fff0cf', '打');
    // corner bell post
    rect(g, '#583c4a', 545, 132, 5, 88); rect(g, '#896251', 545, 132, 2, 88);
    rect(g, '#583c4a', 538, 130, 28, 3); rect(g, '#c1905b', 553, 133, 1, 15);
    rect(g, '#f4c85a', 549, 147, 9, 10); rect(g, '#ffe99b', 551, 148, 3, 6); rect(g, '#a57537', 552, 157, 3, 3);
  }

  function dawnFloor(g) {
    rect(g, '#9b5a37', 0, FLOOR, WORLD, 50);
    rect(g, '#ffe09a', 0, FLOOR, WORLD, 2); rect(g, '#e4a556', 0, FLOOR + 2, WORLD, 3); rect(g, '#bd7b47', 0, FLOOR + 5, WORLD, 3);
    rect(g, '#aa693e', 0, 228, WORLD, 12); rect(g, '#8f5437', 0, 240, WORLD, 30);
    var r = seeded(500);
    for (var x = 0; x < WORLD; x += 52) {
      rect(g, '#693d2d', x + 8, 228, 2, 12); rect(g, '#ce8d52', x + 10, 228, 1, 11);
      rect(g, '#5e352e', x + 34, 240, 2, 30); rect(g, '#a86b45', x + 36, 240, 1, 29);
      px(g, '#5b362b', x + 12, 225); px(g, '#5b362b', x + 42, 236); px(g, '#f6c876', x + 39, 230);
    }
    rect(g, '#6e412f', 0, 239, WORLD, 2); rect(g, '#c4844e', 0, 238, WORLD, 1);
    // perspective shading toward the camera
    rect(g, 'rgba(39,20,33,.16)', 0, 250, WORLD, 20); rect(g, 'rgba(20,12,26,.30)', 0, 262, WORLD, 8);
    for (var k = 0; k < 22; k++) { rect(g, 'rgba(255,220,160,.22)', r() * WORLD, 222 + r() * 20, 2 + r() * 4, 1); }
    for (var j = 0; j < 12; j++) { var fx = 20 + j * 63 + r() * 23, fy = 229 + r() * 33; px(g, '#ffd2d0', fx, fy); px(g, '#ff9eb5', fx + 1, fy); if (j % 2) px(g, '#ffd2d0', fx + 3, fy + 2); }
    rect(g, '#4f2f2b', 126, 249, 6, 1); rect(g, '#4f2f2b', 130, 250, 4, 1); rect(g, '#d69456', 132, 249, 3, 1);
  }

  /* ============================================================
     STAGE 2 — 霓虹夜巷 / NEON ALLEY
     ============================================================ */
  function neonSky(g) {
    rect(g, '#070c1e', 0, 0, WORLD, H);
    var bands = [[0, 30, '#080e22'], [30, 54, '#0c1732'], [54, 78, '#14214a'], [78, 100, '#202957'], [100, 122, '#30295f'], [122, 144, '#4e2c67'], [144, 166, '#6c316f'], [166, 188, '#3a2855'], [188, 220, '#28284d'], [220, 270, '#12142b']];
    for (var i = 0; i < bands.length; i++) rect(g, bands[i][2], 0, bands[i][0], WORLD, bands[i][1] - bands[i][0]);
    seam(g, 30, '#101b3a', '#080e22'); seam(g, 54, '#18254d', '#0c1732'); seam(g, 78, '#262d5d', '#14214a'); seam(g, 100, '#3b2c63', '#202957'); seam(g, 122, '#5c306b', '#30295f'); seam(g, 144, '#7d3873', '#4e2c67'); seam(g, 166, '#4d2e5f', '#6c316f');
    var r = seeded(2026);
    for (var s = 0; s < 120; s++) {
      var x = Math.floor(r() * WORLD), y = Math.floor(r() * 150);
      g.fillStyle = r() > 0.8 ? 'rgba(255,230,180,.8)' : (r() > 0.5 ? 'rgba(173,215,255,.65)' : 'rgba(143,158,226,.35)');
      g.fillRect(x, y, r() > 0.86 ? 2 : 1, 1);
    }
    // crescent moon
    disc(g, 355, 78, 42, 'rgba(255,239,180,.08)'); disc(g, 355, 78, 36, '#ffecb0'); disc(g, 368, 69, 32, '#131f47');
    px(g, '#ffe6a2', 326, 90); px(g, '#ffe6a2', 333, 102); px(g, '#e8c988', 341, 108);
    // blocky sky clouds
    rect(g, 'rgba(21,29,66,.8)', 38, 124, 135, 7); rect(g, 'rgba(26,34,75,.8)', 60, 117, 82, 7); rect(g, 'rgba(25,31,70,.7)', 480, 120, 150, 6); rect(g, 'rgba(34,39,84,.7)', 540, 114, 68, 6);
    rect(g, 'rgba(78,59,114,.55)', 70, 122, 50, 2); rect(g, 'rgba(78,59,114,.55)', 505, 118, 70, 2);
  }

  function windowGrid(g, r, x, y, cols, rows, cw, ch, gapx, gapy, colors, density, dark) {
    for (var rw = 0; rw < rows; rw++) {
      for (var cl = 0; cl < cols; cl++) {
        var wx = x + cl * (cw + gapx), wy = y + rw * (ch + gapy);
        if (r() < density) { rect(g, colors[Math.floor(r() * colors.length)], wx, wy, cw, ch); rect(g, 'rgba(255,255,255,.25)', wx, wy, Math.max(1, cw - 2), 1); }
        else { rect(g, dark || '#0b1230', wx, wy, cw, ch); }
      }
    }
  }

  function neonFar(g) {
    var r = seeded(90210);
    var cols = ['#101b3e', '#16244c', '#1c2b56', '#0d1734'];
    var lights = ['#ffd36a', '#ffd36a', '#5bdfe8', '#fd7ab4', '#e6d3a4'];
    for (var x = -12; x < WORLD;) {
      var bw = 26 + Math.floor(r() * 32), bh = 52 + Math.floor(r() * 62), top = FLOOR - 16 - bh;
      var col = cols[Math.floor(r() * cols.length)];
      rect(g, col, x, top, bw, bh + 16); rect(g, 'rgba(120,160,255,.14)', x, top, bw, 2);
      if (r() > 0.55) { rect(g, col, x + Math.floor(bw / 2), top - 9 - Math.floor(r() * 14), 2, 24); px(g, '#ff6d92', x + Math.floor(bw / 2), top - 10 - Math.floor(r() * 4)); }
      windowGrid(g, r, x + 5, top + 8, Math.max(1, Math.floor((bw - 8) / 7)), Math.max(2, Math.floor((bh - 12) / 10)), 3, 4, 3, 5, lights, 0.36, '#0a1531');
      x += bw + 2 + Math.floor(r() * 5);
    }
    // far rooftop water tanks
    rect(g, '#111d40', 108, 133, 23, 16); rect(g, '#1e2d59', 108, 133, 23, 2); rect(g, '#111d40', 114, 149, 2, 8); rect(g, '#111d40', 122, 149, 2, 8);
    rect(g, '#111d40', 502, 123, 26, 18); rect(g, '#22315d', 502, 123, 26, 2); rect(g, '#111d40', 509, 141, 2, 9); rect(g, '#111d40', 519, 141, 2, 9);
    // horizon neon haze
    for (var i = 0; i < 26; i++) rect(g, i % 2 ? 'rgba(255,91,167,.10)' : 'rgba(83,209,246,.10)', i * 29, 187 + (i % 3) * 4, 26, 2);
  }

  function neonBox(g, x, y, w, h, edge, fill, glow) {
    if (glow) { rect(g, rgba(glow, .14), x - 5, y - 4, w + 10, h + 8); rect(g, rgba(glow, .12), x - 2, y - 2, w + 4, h + 4); }
    rect(g, fill || '#0b1127', x, y, w, h);
    rect(g, edge, x, y, w, 2); rect(g, edge, x, y + h - 2, w, 2); rect(g, edge, x, y, 2, h); rect(g, edge, x + w - 2, y, 2, h);
    px(g, '#ffffff', x + 1, y + 1); px(g, '#ffffff', x + w - 2, y + 1);
  }
  function neonText(g, str, x, y, size, color, align) {
    g.save();
    g.font = '900 ' + size + 'px "Microsoft YaHei", "Arial Black", sans-serif';
    g.textAlign = align || 'center'; g.textBaseline = 'middle';
    g.fillStyle = rgba(color, 0.25); g.fillText(str, x + 1, y + 1); g.fillText(str, x - 1, y + 1);
    g.fillStyle = color; g.fillText(str, x, y);
    g.restore();
  }

  function neonMid(g) {
    var r = seeded(77123);
    var warm = ['#ffd36a', '#ffd36a', '#ffd36a', '#fd7ab4', '#5bdfe8', '#ffe7ba'];
    var B = [
      { x: -12, w: 100, top: 114, col: '#181d3e', edge: '#363a6f', lit: '#5bdfe8', cols: 7, rows: 8, cw: 6, ch: 7, gx: 5, gy: 6 },
      { x: 90, w: 100, top: 136, col: '#281c48', edge: '#5e3b71', lit: '#fd7ab4', cols: 7, rows: 6, cw: 6, ch: 7, gx: 5, gy: 6 },
      { x: 194, w: 96, top: 104, col: '#121c3d', edge: '#324170', lit: '#ffd36a', cols: 6, rows: 9, cw: 6, ch: 7, gx: 6, gy: 6 },
      { x: 290, w: 118, top: 122, col: '#211b44', edge: '#51477e', lit: '#5bdfe8', cols: 8, rows: 7, cw: 6, ch: 7, gx: 6, gy: 6 },
      { x: 412, w: 98, top: 94, col: '#111d3c', edge: '#2f4471', lit: '#ffd36a', cols: 6, rows: 10, cw: 6, ch: 7, gx: 6, gy: 6 },
      { x: 514, w: 108, top: 132, col: '#271b45', edge: '#5a3a6c', lit: '#fd7ab4', cols: 7, rows: 6, cw: 6, ch: 7, gx: 6, gy: 6 },
      { x: 624, w: 82, top: 112, col: '#151d3d', edge: '#364473', lit: '#5bdfe8', cols: 5, rows: 8, cw: 6, ch: 7, gx: 6, gy: 6 },
      { x: 708, w: 70, top: 130, col: '#251a42', edge: '#523368', lit: '#ffd36a', cols: 5, rows: 6, cw: 5, ch: 7, gx: 5, gy: 6 }
    ];
    for (var bi = 0; bi < B.length; bi++) {
      var b = B[bi]; var bh = FLOOR - b.top;
      rect(g, b.col, b.x, b.top, b.w, bh); rect(g, b.edge, b.x, b.top, b.w, 3); rect(g, 'rgba(0,0,0,.2)', b.x, FLOOR - 12, b.w, 12);
      rect(g, 'rgba(255,255,255,.05)', b.x, b.top + 3, 2, bh - 3); rect(g, '#0d1229', b.x + b.w - 2, b.top + 3, 2, bh - 3);
      windowGrid(g, r, b.x + 10, b.top + 15, b.cols, b.rows, b.cw, b.ch, b.gx, b.gy, warm, 0.42, '#0b122c');
    }
    // rooftop water tank and antennas
    rect(g, '#0e1833', 227, 83, 25, 15); rect(g, '#34446e', 227, 83, 25, 2); rect(g, '#0e1833', 233, 98, 2, 8); rect(g, '#0e1833', 244, 98, 2, 8);
    rect(g, '#0e1833', 448, 62, 2, 34); rect(g, '#0e1833', 450, 68, 12, 2); rect(g, '#ff6f9b', 461, 66, 2, 4); rect(g, '#0e1833', 468, 55, 2, 41); px(g, '#65e0eb', 468, 53);
    // fire escape on the blue tower
    for (var fy = 140; fy < 210; fy += 24) { rect(g, '#3d4979', 207, fy, 42, 2); rect(g, '#586494', 208, fy - 1, 40, 1); for (var rx = 212; rx < 249; rx += 9) rect(g, '#33416c', rx, fy - 10, 1, 10); rect(g, '#33416c', 207, fy - 11, 42, 1); }
    line(g, '#39456e', 225, 116, 225, 214, 2);
    // shop sign 1: vertical arcade sign (cyan)
    neonBox(g, 53, 145, 27, 52, '#59dce8', '#111b38', '#59dce8');
    neonText(g, '街', 66, 156, 15, '#8debf2'); neonText(g, '机', 66, 173, 15, '#8debf2'); neonText(g, '▲', 66, 187, 8, '#ffd46d');
    // shop sign 2: ramen (pink)
    neonBox(g, 102, 149, 74, 26, '#ff6b9e', '#171834', '#ff6b9e');
    neonText(g, '拉面', 139, 162, 17, '#ffb9cc');
    // striped awning + shop window
    for (var ax = 100; ax < 180; ax += 12) { rect(g, (ax - 100) / 12 % 2 ? '#ec6b8f' : '#f6e2c0', ax, 181, 12, 8); rect(g, 'rgba(15,10,32,.24)', ax, 188, 12, 2); }
    rect(g, '#11142e', 103, 191, 72, 29); rect(g, '#ffc76b', 108, 196, 28, 19); rect(g, '#3d2639', 111, 200, 9, 15); rect(g, '#3d2639', 122, 200, 11, 15); rect(g, '#ffb24c', 140, 199, 30, 7); neonText(g, 'OPEN', 155, 203, 7, '#40202e');
    neonBox(g, 146, 208, 22, 10, '#ffd166', '#1a1830');
    // sign 3: vertical yellow '燃' on blue tower
    neonBox(g, 260, 122, 24, 48, '#ffc857', '#101932', '#ffc857');
    neonText(g, '燃', 272, 139, 17, '#ffe58b'); neonText(g, '!!', 272, 158, 11, '#ffd36a');
    // sandwich board and corner bollard
    rect(g, '#2d3b63', 278, 198, 22, 22); rect(g, '#ffbd57', 281, 201, 16, 13); neonText(g, '面', 289, 208, 9, '#532536'); rect(g, '#1d2949', 281, 215, 2, 5); rect(g, '#1d2949', 295, 215, 2, 5);
    // big rooftop billboard across building 4: FIGHT!
    neonBox(g, 300, 96, 96, 24, '#ff77a6', '#10152f', '#ff77a6');
    neonText(g, 'FIGHT!', 348, 108, 16, '#ffe57d');
    rect(g, '#131c3b', 304, 120, 3, 4); rect(g, '#131c3b', 389, 120, 3, 4);
    // fire-escape ladder rungs
    for (var ly = 131; ly < 153; ly += 6) rect(g, '#58628e', 329, ly, 32, 1);
    // big neon billboard with heart / egg on building 5
    neonBox(g, 422, 79, 74, 32, '#5ce0e9', '#0c1530', '#5ce0e9');
    neonText(g, 'YOLK', 458, 91, 14, '#c8f6f8'); neonText(g, '★ 24H ★', 458, 103, 7, '#ffce6b');
    rect(g, '#182647', 452, 111, 4, 8); rect(g, '#182647', 462, 111, 4, 8);
    // falling dark cable lines
    line(g, '#070e22', 0, 58, 194, 66, 2); line(g, '#070e22', 194, 66, 412, 54, 2); line(g, '#070e22', 412, 54, 760, 65, 2);
    line(g, '#070e22', 194, 66, 360, 87, 1); line(g, '#070e22', 412, 54, 520, 92, 1);
    for (var cpx = 20; cpx < 600; cpx += 46) { var cpy = 60 + Math.round(Math.sin(cpx / 100) * 4) + (cpx > 194 ? 5 : 0); px(g, '#ffcf6b', cpx, cpy + 2); px(g, '#ffcf6b', cpx + 1, cpy + 2); }
    // vending machines with a cool cyan glow
    for (var v = 0; v < 2; v++) {
      var vx = 550 + v * 26; rect(g, '#0b1027', vx - 2, 169, 24, 54); rect(g, v === 0 ? '#4ecbd8' : '#ff7196', vx, 172, 20, 15); rect(g, '#e6f7ee', vx + 2, 174, 16, 10); rect(g, '#b4e7ef', vx + 3, 191, 14, 2); rect(g, '#131c38', vx + 3, 195, 14, 22); rect(g, '#f9d45d', vx + 4, 199, 2, 3); rect(g, '#f9d45d', vx + 8, 199, 2, 3); rect(g, '#f9d45d', vx + 12, 199, 2, 3); rect(g, '#ff6b91', vx + 14, 206, 2, 2);
      rect(g, 'rgba(95,224,232,.09)', vx - 10, 166, 40, 62);
    }
    // small shop sign on last readable building
    neonBox(g, 629, 144, 68, 20, '#5fdce6', '#101a33', '#5fdce6'); neonText(g, 'OPEN', 663, 154, 12, '#b4f1f5');
    for (var ax2 = 626; ax2 < 701; ax2 += 11) { rect(g, (ax2 - 626) / 11 % 2 ? '#2b9eae' : '#e5e9df', ax2, 168, 11, 8); rect(g, 'rgba(9,12,30,.35)', ax2, 174, 11, 2); }
    rect(g, '#10172e', 630, 179, 66, 41); rect(g, '#f9d884', 635, 185, 25, 19); rect(g, '#53ccd8', 665, 184, 24, 22); rect(g, '#ff718f', 640, 188, 4, 12); rect(g, '#182642', 666, 188, 4, 16); rect(g, '#182642', 674, 188, 4, 16);
    // barely-visible fine mist
    for (var hz = 0; hz < 24; hz++) rect(g, hz % 2 ? 'rgba(255,100,160,.07)' : 'rgba(92,220,235,.08)', hz * 33, 211 + (hz % 2) * 2, 28, 2);
  }

  function neonFloor(g) {
    rect(g, '#101329', 0, FLOOR, WORLD, 50);
    rect(g, '#5b5d9e', 0, FLOOR, WORLD, 2); rect(g, '#343965', 0, FLOOR + 2, WORLD, 4); rect(g, '#202747', 0, FLOOR + 6, WORLD, 9);
    rect(g, '#171b36', 0, FLOOR + 15, WORLD, 22); rect(g, '#0e132a', 0, FLOOR + 37, WORLD, 13);
    // sidewalk seams
    for (var x = 0; x < WORLD; x += 64) { rect(g, '#0d1228', x + 19, FLOOR + 2, 2, 13); rect(g, '#4f527f', x + 21, FLOOR + 2, 1, 3); }
    rect(g, '#0c1126', 0, FLOOR + 15, WORLD, 2); rect(g, '#474d80', 0, FLOOR + 14, WORLD, 1);
    // road dash line
    for (var dx = -10; dx < WORLD; dx += 66) { rect(g, '#8a8459', dx + 12, FLOOR + 26, 28, 2); rect(g, '#d6bf74', dx + 12, FLOOR + 26, 28, 1); }
    // wet neon reflections
    var refs = [[29, 62, '#ff6b9e', .28], [104, 28, '#5bdfe8', .25], [208, 52, '#ffd36a', .22], [318, 36, '#ff6b9e', .25], [440, 56, '#5bdfe8', .24], [538, 42, '#ffd36a', .22], [622, 54, '#ff6b9e', .24], [706, 36, '#5bdfe8', .22]];
    for (var i = 0; i < refs.length; i++) {
      var rf = refs[i];
      for (var y = FLOOR + 18; y < H; y += 3) {
        var sh = Math.sin((y * 0.7 + i * 2.3)) * 9;
        var ww = rf[1] * (0.25 + 0.75 * ((y - FLOOR) / 50));
        rect(g, rgba(rf[2], rf[3] * (0.55 + 0.45 * Math.sin(y * 1.1 + i))), rf[0] + sh + 6, y, ww * 0.62, 2);
      }
    }
    // puddles with tiny glints
    var pud = [[186, 247, 46, 6], [420, 237, 36, 4], [576, 255, 52, 5], [72, 234, 28, 3]];
    for (var p = 0; p < pud.length; p++) { var pu = pud[p]; rect(g, 'rgba(7,13,32,.5)', pu[0], pu[1], pu[2], pu[3]); rect(g, 'rgba(111,178,226,.22)', pu[0] + 4, pu[1], pu[2] - 16, 1); rect(g, 'rgba(255,120,174,.22)', pu[0] + 16, pu[1] + pu[3] - 1, 14, 1); }
    // manhole cover
    for (var my = -6; my <= 6; my++) { var half = Math.floor(Math.sqrt(36 - my * my)); rect(g, '#2d3153', 101 - half, 253 + my, half * 2, 1); }
    rect(g, '#535886', 96, 251, 10, 1); rect(g, '#1d2241', 96, 254, 10, 2);
    // small bits of litter / lozenge lights
    rect(g, '#5bdfe8', 266, 234, 4, 1); rect(g, '#ff6b9e', 348, 244, 3, 1); rect(g, '#ffd36a', 70, 258, 4, 1); rect(g, '#d9d4c3', 500, 231, 3, 1);
  }

  /* ============================================================
     STAGE 3 — 熔岩王座 / LAVA THRONE
     ============================================================ */
  function lavaSky(g) {
    rect(g, '#10071e', 0, 0, WORLD, H);
    var bands = [[0, 28, '#10071e'], [28, 54, '#1d0b30'], [54, 78, '#37113b'], [78, 102, '#5d1741'], [102, 124, '#8c2544'], [124, 144, '#bd3d41'], [144, 162, '#e55b36'], [162, 180, '#ff8238'], [180, 198, '#ffad47'], [198, 220, '#ffd27b'], [220, 270, '#7e2835']];
    for (var i = 0; i < bands.length; i++) rect(g, bands[i][2], 0, bands[i][0], WORLD, bands[i][1] - bands[i][0]);
    seam(g, 28, '#29103a', '#10071e'); seam(g, 54, '#431642', '#1d0b30'); seam(g, 78, '#6f1d49', '#37113b'); seam(g, 102, '#a4314a', '#5d1741'); seam(g, 124, '#d44b48', '#8c2544'); seam(g, 144, '#f16a41', '#bd3d41'); seam(g, 162, '#ff9447', '#e55b36'); seam(g, 180, '#ffbf5b', '#ff8238');
    // smoke clouds
    puffyCloud(g, 22, 62, 1, '#3f173d', '#280f32', '#72264a');
    puffyCloud(g, 206, 48, 1, '#351237', '#230d30', '#60234a');
    puffyCloud(g, 488, 56, 1, '#42173c', '#291031', '#75254a');
    puffyCloud(g, 602, 104, 1, '#7d213f', '#531636', '#b23b47');
    puffyCloud(g, 16, 140, 1, '#b6383e', '#84223b', '#e86a43');
    // total eclipse with a glowing ring
    disc(g, 334, 99, 59, 'rgba(255,143,61,.17)');
    disc(g, 334, 99, 47, '#ffb347'); disc(g, 334, 99, 43, '#ffe081'); disc(g, 334, 99, 37, '#211024');
    disc(g, 334, 99, 37, '#1c0b20'); disc(g, 341, 92, 29, 'rgba(255,143,61,.07)');
    for (var a = 0; a < 12; a++) { var ang = a * Math.PI / 6, rr = 55 + (a % 3) * 7; rect(g, 'rgba(255,179,71,.22)', 334 + Math.cos(ang) * rr - 2, 99 + Math.sin(ang) * rr * 0.32 + 38, 10, 2); }
    // lightning
    line(g, '#ffe093', 556, 42, 544, 64, 3); line(g, '#ffe093', 544, 64, 556, 62, 3); line(g, '#ffe093', 556, 62, 538, 88, 2); line(g, '#ffb247', 538, 88, 546, 86, 2); line(g, '#ffb247', 546, 86, 532, 108, 1);
    // far ash stars
    var r = seeded(666);
    for (var s = 0; s < 36; s++) px(g, s % 3 === 0 ? '#ffb073' : '#b05468', r() * W, r() * 70);
  }

  function lavaFar(g) {
    // lava river at the horizon
    rect(g, '#fe8539', 0, 192, WORLD, 30); rect(g, '#ffb347', 0, 192, WORLD, 3); rect(g, '#ffd36d', 0, 198, WORLD, 2);
    var r = seeded(421);
    for (var j = 0; j < 26; j++) { rect(g, r() > 0.5 ? '#ffca55' : '#cb3e32', r() * WORLD, 201 + r() * 17, 16 + r() * 28, 2); }
    // jagged volcanic range
    var peaks = [[0, 58, 180], [126, 96, 110], [262, 66, 110], [420, 102, 138], [570, 78, 136], [704, 112, 130]];
    for (var x = 0; x < WORLD; x += 2) {
      var m = 0;
      for (var i = 0; i < peaks.length; i++) { var d = Math.abs(x - peaks[i][0]) / peaks[i][2]; if (d < 1) { var base = peaks[i][1] * (1 - d); var jag = ((Math.sin(x * 0.41 + i * 1.7) + Math.cos(x * 0.19 - i)) * 3); m = Math.max(m, base + jag * (d < 0.8 ? 1 : 0)); } }
      var y = Math.round((206 - m) / 3) * 3;
      rect(g, '#39132f', x, y, 2, 205 - y);
      rect(g, '#5a1b3c', x, y, 2, 3);
      if (Math.floor(x / 2) % 5 === 0) rect(g, '#ff6c39', x, y, 2, 2);
      if (Math.floor(x / 2) % 11 === 0) px(g, '#ffab47', x, y + 3);
    }
    // glowing lava veins down the front slopes
    line(g, '#ff773d', 99, 144, 111, 166, 2); line(g, '#ffb347', 111, 166, 104, 190, 2); line(g, '#ff773d', 438, 135, 427, 158, 2); line(g, '#ffb347', 427, 158, 443, 180, 2); line(g, '#ff773d', 566, 151, 556, 176, 1);
    // near black ridge
    var p2 = [[54, 42, 160], [204, 30, 120], [352, 48, 140], [518, 32, 100], [680, 46, 160]];
    for (var x2 = 0; x2 < WORLD; x2 += 4) {
      var m2 = 0; for (var k = 0; k < p2.length; k++) { var d2 = Math.abs(x2 - p2[k][0]) / p2[k][2]; if (d2 < 1) m2 = Math.max(m2, p2[k][1] * (1 - d2)); }
      var y2 = Math.round((214 - m2) / 3) * 3; rect(g, '#210e2a', x2, y2, 4, 220 - y2); rect(g, '#50223f', x2, y2, 4, 2);
    }
    // floating cinders
    for (var c = 0; c < 24; c++) px(g, c % 3 === 0 ? '#ffe07d' : '#ff9a48', r() * WORLD, 92 + r() * 112);
  }

  function hornedEmblem(g, x, y) {
    // boss-gate sigil: a horned skull with glowing eyes
    rect(g, '#16091d', x - 21, y - 11, 42, 28); rect(g, '#16091d', x - 15, y - 17, 30, 7); rect(g, '#16091d', x - 6, y + 17, 12, 5);
    rect(g, '#2e1634', x - 19, y - 10, 38, 3); rect(g, '#40203f', x - 16, y - 15, 32, 2);
    // horns curving up and out
    var horn = [[-22, -14, -38, -18, -45, -31, -47, -44], [22, -14, 38, -18, 45, -31, 47, -44]];
    line(g, '#16091d', x - 18, y - 12, x - 36, y - 22, 6); line(g, '#16091d', x - 36, y - 22, x - 45, y - 37, 5); line(g, '#16091d', x - 45, y - 37, x - 45, y - 48, 3);
    line(g, '#2d1836', x - 35, y - 24, x - 43, y - 38, 1);
    line(g, '#16091d', x + 18, y - 12, x + 36, y - 22, 6); line(g, '#16091d', x + 36, y - 22, x + 45, y - 37, 5); line(g, '#16091d', x + 45, y - 37, x + 45, y - 48, 3);
    line(g, '#2d1836', x + 35, y - 24, x + 43, y - 38, 1);
    // eyes, nose cavity and fangs
    rect(g, '#ff963f', x - 14, y - 3, 9, 5); rect(g, '#ffd166', x - 12, y - 2, 4, 3); rect(g, '#ff963f', x + 5, y - 3, 9, 5); rect(g, '#ffd166', x + 8, y - 2, 4, 3);
    rect(g, '#09040e', x - 2, y + 4, 4, 6); rect(g, '#09040e', x - 13, y + 10, 26, 3);
    for (var i = -12; i <= 10; i += 6) { rect(g, '#e6b06d', x + i, y + 10, 2, 4); rect(g, '#0b0510', x + i + 2, y + 10, 2, 3); }
  }

  function lavaMid(g) {
    var r = seeded(1312);
    // dark far wall / lava-lit horizon band
    rect(g, '#2c102d', 0, 172, WORLD, 48); rect(g, '#4a1736', 0, 172, WORLD, 3);
    // background ruin columns & arch, left and right
    var pillars = [[28, 66, 92, 220], [126, 54, 114, 220], [648, 64, 98, 220]];
    for (var i = 0; i < pillars.length; i++) {
      var p = pillars[i]; rect(g, '#180b22', p[0], p[2], p[1], p[3] - p[2]); rect(g, '#35203c', p[0] + 5, p[2] + 8, 5, p[3] - p[2] - 8); rect(g, '#0e0718', p[0] + p[1] - 10, p[2] + 8, 8, p[3] - p[2] - 8);
      rect(g, '#3d2140', p[0] - 6, p[2], p[1] + 12, 8); rect(g, '#57304e', p[0] - 4, p[2], p[1] + 8, 2); rect(g, '#2d1632', p[0] - 3, p[3] - 8, p[1] + 6, 8);
      rect(g, '#ff743e', p[0] + 8, p[2] + 29, 2, 18); rect(g, '#b83d39', p[0] + 8, p[2] + 47, 2, 12); rect(g, '#ffb047', p[0] + 8, p[2] + 32, 2, 4);
    }
    // broken chain swags high above
    for (var s = 0; s < 3; s++) { var x0 = [80, 400, 680][s], x1 = [190, 650, 742][s], y0 = [82, 70, 96][s], y1 = [96, 63, 108][s]; for (var t = 0; t <= 1; t += 0.03) { var cx = x0 + (x1 - x0) * t, cy = y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * 27; rect(g, '#0b0614', cx, cy, 4, 2); if (Math.round(t * 33) % 2 === 0) px(g, '#5a3852', cx + 1, cy); } }
    // banners
    function flag(fx, fy, fw, fh, c1, c2, glyph) { rect(g, '#160a20', fx, fy, fw, fh); rect(g, c1, fx + 2, fy + 2, fw - 4, fh - 8); rect(g, 'rgba(255,255,255,.12)', fx + 2, fy + 2, 2, fh - 8); rect(g, '#ffab47', fx + 7, fy + fh - 6, fw - 14, 2); rect(g, '#160a20', fx + fw / 2 - 4, fy + fh, 8, 5); g.save(); g.font = '900 20px "Microsoft YaHei", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = c2; g.fillText(glyph, fx + fw / 2, fy + fh / 2); g.restore(); }
    rect(g, '#0d0717', 228, 86, 3, 80); rect(g, '#0d0717', 523, 86, 3, 80); rect(g, '#0d0717', 221, 86, 17, 3); rect(g, '#0d0717', 516, 86, 17, 3);
    flag(234, 92, 30, 48, '#521c46', '#ffae4b', '火'); flag(530, 92, 30, 48, '#3e1f50', '#ffd26b', '王');
    // central gate wall
    rect(g, '#1d0d28', 272, 146, 208, 74); rect(g, '#3b1c3c', 272, 142, 208, 4); rect(g, '#5b2e4c', 272, 142, 208, 1);
    for (var bx = 272; bx < 480; bx += 22) { rect(g, '#1d0d28', bx, 132, 12, 10); rect(g, '#482542', bx, 132, 12, 2); rect(g, '#0c0616', bx + 12, 136, 10, 6); }
    for (var bx2 = 280; bx2 < 480; bx2 += 34) { rect(g, 'rgba(86,43,74,.5)', bx2, 154, 26, 2); px(g, '#673253', bx2 + 3, 172); }
    // columns around the arch
    rect(g, '#2b1535', 318, 138, 18, 82); rect(g, '#5f344f', 320, 140, 3, 80); rect(g, '#130a20', 332, 146, 4, 72); rect(g, '#3e2142', 315, 136, 24, 5);
    rect(g, '#2b1535', 416, 138, 18, 82); rect(g, '#5f344f', 418, 140, 3, 80); rect(g, '#130a20', 430, 146, 4, 72); rect(g, '#3e2142', 413, 136, 24, 5);
    // arched doorway with inner fire glow
    rect(g, '#0b0614', 346, 174, 68, 46); rect(g, '#0b0614', 352, 164, 56, 12); rect(g, '#0b0614', 360, 156, 40, 8); rect(g, '#0b0614', 369, 150, 22, 6);
    rect(g, '#72263d', 354, 206, 52, 14); rect(g, '#c14635', 357, 212, 46, 8); rect(g, '#f37b35', 362, 216, 36, 4); rect(g, '#ffca5c', 370, 218, 20, 2);
    rect(g, '#e15835', 350, 200, 2, 20); rect(g, '#e15835', 408, 200, 2, 20); rect(g, '#752845', 344, 166, 2, 48); rect(g, '#752845', 414, 166, 2, 48); rect(g, '#45213c', 346, 162, 68, 3);
    // portcullis teeth
    rect(g, '#0e0717', 346, 186, 68, 3); for (var tx = 350; tx < 412; tx += 9) rect(g, '#0e0717', tx, 188, 2, 9);
    // gate columns runes
    for (var ry = 156; ry < 214; ry += 16) { rect(g, '#ff873f', 327, ry, 3, 6); rect(g, '#ffb85c', 424, ry, 3, 6); rect(g, '#c64a37', 326, ry + 3, 5, 2); rect(g, '#c64a37', 423, ry + 3, 5, 2); }
    // horned emblem above gate
    hornedEmblem(g, 376, 124);
    // braziers on stone brackets
    function brazier(bx, by) { rect(g, '#3c223d', bx - 11, by + 4, 22, 4); rect(g, '#1a0d24', bx - 7, by + 8, 14, 12); rect(g, '#5a304b', bx - 2, by + 8, 4, 10); rect(g, '#f16a35', bx - 9, by - 3, 18, 7); rect(g, '#ffb448', bx - 6, by - 8, 12, 7); rect(g, '#ffe079', bx - 3, by - 12, 6, 7); rect(g, '#fff1ae', bx - 1, by - 11, 2, 5); rect(g, '#ff7a36', bx - 12, by - 1, 3, 4); rect(g, '#ff7a36', bx + 9, by - 1, 3, 4); rect(g, 'rgba(255,143,64,.13)', bx - 22, by - 23, 44, 42); }
    brazier(292, 167); brazier(460, 167);
    // floor-side stair steps just behind the fight plane
    for (var st = 0; st < 4; st++) { rect(g, '#1a0c23', 252 + st * 6, 214 - st * 4, 248 - st * 12, 4); rect(g, '#5b2d49', 252 + st * 6, 214 - st * 4, 248 - st * 12, 1); }
    // rubble and glowing embers
    for (var q = 0; q < 30; q++) { var qx = 250 + Math.floor(r() * 252), qy = 139 + Math.floor(r() * 76); if (qy < 180) px(g, q % 3 === 0 ? '#ff9a42' : '#61304c', qx, qy); }
  }

  function lavaFloor(g) {
    // basalt ledge
    rect(g, '#1f1126', 0, FLOOR, WORLD, 31);
    rect(g, '#f3a148', 0, FLOOR, WORLD, 2); rect(g, '#a95647', 0, FLOOR + 2, WORLD, 3); rect(g, '#63303e', 0, FLOOR + 5, WORLD, 4); rect(g, '#2c172e', 0, FLOOR + 9, WORLD, 22);
    rect(g, '#150b1e', 0, FLOOR + 30, WORLD, 4); rect(g, '#6d3c50', 0, FLOOR + 30, WORLD, 1);
    for (var x = 0; x < WORLD; x += 58) { rect(g, '#140b1f', x + 14, FLOOR + 9, 2, 11); rect(g, '#4b2c49', x + 16, FLOOR + 9, 1, 8); rect(g, '#140b1f', x + 43, FLOOR + 20, 2, 10); rect(g, '#53304d', x + 45, FLOOR + 20, 1, 7); px(g, '#d47b47', x + 8, FLOOR + 8); px(g, '#693c4c', x + 38, FLOOR + 16); }
    // glowing fissures between tiles
    var cracks = [[88, 230, 112, 234, 118, 241, 130, 243, 136, 250], [328, 223, 345, 229, 352, 237, 346, 244, 360, 250], [532, 229, 552, 231, 557, 237, 570, 241, 568, 250], [636, 225, 652, 230, 650, 238, 668, 244, 674, 250], [215, 232, 231, 236, 227, 241, 240, 246]];
    for (var c = 0; c < cracks.length; c++) { var cr = cracks[c]; for (var k = 0; k < cr.length - 2; k += 2) { line(g, '#7c3e44', cr[k], cr[k + 1], cr[k + 2], cr[k + 3], 3); line(g, '#ff8a3c', cr[k], cr[k + 1], cr[k + 2], cr[k + 3], 1); if (k % 4 === 0) px(g, '#ffdb6d', cr[k + 1], cr[k]); } }
    // lava channel along the bottom edge
    g.fillStyle = '#bf3a31'; g.beginPath(); g.moveTo(0, 257); for (var lx = 0; lx <= WORLD; lx += 8) { g.lineTo(lx, 255 + Math.round(Math.sin(lx / 21) * 2) + Math.round(Math.sin(lx / 47) * 1)); } g.lineTo(WORLD, H); g.lineTo(0, H); g.closePath(); g.fill();
    var r = seeded(9001);
    for (var x2 = 0; x2 < WORLD; x2 += 7) { var wy = 259 + Math.round(Math.sin(x2 / 21) * 2); rect(g, x2 % 21 === 0 ? '#ffd560' : '#ff9a3e', x2, wy, 7, 2 + (x2 % 3 === 0 ? 1 : 0)); }
    rect(g, '#a73131', 0, 264, WORLD, 6); rect(g, '#7a2433', 0, 267, WORLD, 3);
    for (var b = 0; b < 24; b++) { px(g, '#ffdc68', r() * WORLD, 259 + r() * 9); if (b % 3 === 0) { rect(g, '#ffca56', r() * WORLD, 260 + r() * 7, 2, 2); } }
    // narrow seams of the arena top
    rect(g, '#693943', 174, 226, 14, 1); rect(g, '#693943', 410, 225, 18, 1); rect(g, '#693943', 616, 227, 12, 1);
  }

  /* ============================================================
     BUILD + RENDER
     ============================================================ */
  var built = null;
  function build() {
    if (built) return built;
    built = {
      dawn: { sky: makeLayer(dawnSky), far: makeLayer(dawnFar), mid: makeLayer(dawnMid), floor: makeLayer(dawnFloor), factors: [0.18, 0.52, 1] },
      neon: { sky: makeLayer(neonSky), far: makeLayer(neonFar), mid: makeLayer(neonMid), floor: makeLayer(neonFloor), factors: [0.18, 0.52, 1] },
      lava: { sky: makeLayer(lavaSky), far: makeLayer(lavaFar), mid: makeLayer(lavaMid), floor: makeLayer(lavaFloor), factors: [0.18, 0.52, 1] }
    };
    return built;
  }

  function drawBackdrop(ctx, bg, camX) {
    ctx.drawImage(bg.sky, 0, 0);
    ctx.drawImage(bg.far, -Math.round(camX * bg.factors[0]), 0);
    ctx.drawImage(bg.mid, -Math.round(camX * bg.factors[1]), 0);
    ctx.drawImage(bg.floor, -Math.round(camX), 0);
  }

  function atmosphere(ctx, name, camX, t) {
    var i, x, y, a;
    if (name === 'dawn') {
      var pcols = ['#ffb5c3', '#ffd9d5', '#ff93af', '#fff0d0', '#ffc7a6'];
      for (i = 0; i < 22; i++) {
        var sp = 8 + (i % 5) * 4;
        x = ((i * 97 + t * sp - camX * 0.22) % 520) - 20;
        y = ((i * 53 + t * (8 + i % 4 * 3) + Math.sin(t * 0.8 + i) * 14) % 250) + 8;
        if (i % 6 === 0) { ctx.fillStyle = pcols[i % pcols.length]; ctx.fillRect(Math.round(x), Math.round(y), 3, 1); ctx.fillRect(Math.round(x + 1), Math.round(y + 1), 2, 1); }
        else { ctx.fillStyle = pcols[i % pcols.length]; ctx.fillRect(Math.round(x), Math.round(y), 2, 1); if (i % 3 === 0) ctx.fillRect(Math.round(x + 2), Math.round(y + 1), 1, 1); }
      }
      for (i = 0; i < 10; i++) { x = (i * 61 + t * 3) % 500; y = 96 + (i * 37 % 80) + Math.sin(t + i) * 5; ctx.fillStyle = 'rgba(255,240,182,.55)'; ctx.fillRect(Math.round(x), Math.round(y), 1, 1); }
    } else if (name === 'neon') {
      for (i = 0; i < 34; i++) {
        var spd = 150 + (i % 5) * 35;
        x = ((i * 79 + t * 26 - camX * 0.15) % 520) - 25;
        y = ((i * 57 + t * spd) % 290) - 14;
        ctx.fillStyle = i % 4 === 0 ? 'rgba(255,143,193,.35)' : 'rgba(137,211,255,.28)';
        ctx.fillRect(Math.round(x), Math.round(y), 1, 4 + (i % 3));
        if (i % 7 === 0) ctx.fillRect(Math.round(x - 1), Math.round(y + 2), 1, 5);
      }
      for (i = 0; i < 8; i++) { x = (i * 83 + t * 10) % 510; y = 74 + (i * 29) % 125 + Math.sin(t * 1.2 + i) * 3; ctx.fillStyle = 'rgba(255,224,117,.45)'; ctx.fillRect(Math.round(x), Math.round(y), 2, 1); ctx.fillStyle = 'rgba(255,224,117,.18)'; ctx.fillRect(Math.round(x - 2), Math.round(y) - 1, 6, 3); }
    } else if (name === 'lava') {
      for (i = 0; i < 36; i++) {
        var es = 18 + (i % 6) * 9;
        x = ((i * 103 + Math.sin(t * 0.7 + i * 1.3) * 30 - camX * 0.32) % 520) - 20;
        y = 270 - ((i * 43 + t * es) % 270);
        a = 0.45 + 0.45 * Math.sin(t * 5 + i * 1.7);
        ctx.fillStyle = i % 4 === 0 ? 'rgba(255,229,121,' + Math.max(0, a) + ')' : 'rgba(255,142,58,' + Math.max(0, a * 0.8) + ')';
        ctx.fillRect(Math.round(x), Math.round(y), i % 5 === 0 ? 3 : 2, i % 5 === 0 ? 3 : 2);
        if (i % 7 === 0) { ctx.fillStyle = 'rgba(255,142,58,.2)'; ctx.fillRect(Math.round(x) - 3, Math.round(y) - 2, 9, 7); }
      }
      // low heat glow pulses above the lava trough
      var gl = 0.08 + 0.04 * Math.sin(t * 2.1); ctx.fillStyle = 'rgba(255,144,56,' + gl.toFixed(3) + ')'; ctx.fillRect(0, 252, W, 18);
    }
  }

  window.YolkStages = {
    W: W, H: H, WORLD: WORLD, FLOOR: FLOOR,
    build: build,
    drawBackdrop: drawBackdrop,
    atmosphere: atmosphere
  };
})();
