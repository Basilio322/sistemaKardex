/* ==================================================================
   Kardex Cole · Decodificador QR offline en JavaScript puro
   Soporta versiones 1-15, niveles de corrección L/M/Q/H, modos Byte,
   Alfanumérico y Numérico con corrección Reed-Solomon GF(256).
   ================================================================== */
(function (root) {
    'use strict';

    /* ---- Tabla GF(256) con polinomio 0x11D ---- */
    var GF_EXP = new Uint8Array(512);
    var GF_LOG = new Uint8Array(256);
    (function () {
        var x = 1;
        for (var i = 0; i < 255; i++) {
            GF_EXP[i] = x;
            GF_LOG[x] = i;
            x <<= 1;
            if (x & 0x100) x ^= 0x11D;
        }
        for (var j = 255; j < 512; j++) {
            GF_EXP[j] = GF_EXP[j - 255];
        }
    })();

    function gfMul(a, b) {
        if (a === 0 || b === 0) return 0;
        return GF_EXP[GF_LOG[a] + GF_LOG[b]];
    }

    function gfInv(a) {
        if (a === 0) throw new Error('GF div0');
        return GF_EXP[255 - GF_LOG[a]];
    }

    /* ---- Especificación de versiones 1..15 ----
       Por cada versión: [ec_L, grupos_L, ec_M, grupos_M, ec_Q, grupos_Q, ec_H, grupos_H]
       donde cada grupo es [cantidad, bytes_datos].
       Orden de ecLevel en formato QR: 0=M, 1=L, 2=H, 3=Q */
    var VERSION_SPECS = {
        1:  { M: [10, [[1, 16]]],           L: [7,  [[1, 19]]],           H: [17, [[1, 9]]],            Q: [13, [[1, 13]]] },
        2:  { M: [16, [[1, 28]]],           L: [10, [[1, 34]]],           H: [28, [[1, 16]]],           Q: [22, [[1, 22]]] },
        3:  { M: [26, [[1, 44]]],           L: [15, [[1, 55]]],           H: [22, [[2, 13]]],           Q: [18, [[2, 17]]] },
        4:  { M: [18, [[2, 32]]],           L: [20, [[1, 80]]],           H: [16, [[4, 9]]],            Q: [26, [[2, 24]]] },
        5:  { M: [24, [[2, 43]]],           L: [26, [[1, 108]]],          H: [22, [[2, 11], [2, 12]]],  Q: [18, [[2, 15], [2, 16]]] },
        6:  { M: [16, [[4, 27]]],           L: [18, [[2, 68]]],           H: [28, [[4, 15]]],           Q: [24, [[4, 19]]] },
        7:  { M: [18, [[4, 31]]],           L: [20, [[2, 78]]],           H: [26, [[4, 13], [1, 14]]],  Q: [18, [[2, 14], [4, 15]]] },
        8:  { M: [22, [[2, 38], [2, 39]]],  L: [24, [[2, 97]]],           H: [26, [[4, 14], [2, 15]]],  Q: [22, [[4, 18], [2, 19]]] },
        9:  { M: [22, [[3, 36], [2, 37]]],  L: [30, [[2, 116]]],          H: [24, [[4, 12], [4, 13]]],  Q: [20, [[4, 16], [4, 17]]] },
        10: { M: [26, [[4, 43], [1, 44]]],  L: [18, [[2, 68], [2, 69]]],  H: [28, [[6, 15], [2, 16]]],  Q: [24, [[6, 19], [2, 20]]] },
        11: { M: [30, [[1, 50], [4, 51]]],  L: [20, [[4, 81]]],           H: [24, [[3, 12], [8, 13]]],  Q: [28, [[4, 22], [4, 23]]] },
        12: { M: [22, [[6, 36], [2, 37]]],  L: [24, [[2, 92], [2, 93]]],  H: [28, [[7, 14], [4, 15]]],  Q: [26, [[4, 20], [6, 21]]] },
        13: { M: [22, [[8, 37], [1, 38]]],  L: [26, [[4, 107]]],          H: [22, [[12, 11], [4, 12]]], Q: [24, [[8, 20], [4, 21]]] },
        14: { M: [24, [[4, 40], [5, 41]]],  L: [30, [[3, 115], [1, 116]]],H: [24, [[11, 12], [5, 13]]], Q: [20, [[11, 16], [5, 17]]] },
        15: { M: [24, [[5, 41], [5, 42]]],  L: [22, [[5, 87], [1, 88]]],  H: [24, [[11, 12], [7, 13]]], Q: [30, [[5, 24], [7, 25]]] }
    };

    var EC_NAMES = ['M', 'L', 'H', 'Q'];

    var ALIGN_POS = {
        1: [],
        2: [6, 18],
        3: [6, 22],
        4: [6, 26],
        5: [6, 30],
        6: [6, 34],
        7: [6, 22, 38],
        8: [6, 24, 42],
        9: [6, 26, 46],
        10: [6, 28, 50],
        11: [6, 30, 54],
        12: [6, 32, 58],
        13: [6, 34, 62],
        14: [6, 26, 46, 66],
        15: [6, 26, 48, 70]
    };

    /* ---- Tabla de los 32 códigos de formato BCH(15,5) enmascarados con 0x5412 ---- */
    var FORMAT_TABLE = [];
    (function () {
        for (var d = 0; d < 32; d++) {
            var r = d;
            for (var i = 0; i < 10; i++) {
                r = (r << 1) ^ (((r >> 9) & 1) * 0x537);
            }
            FORMAT_TABLE.push([((d << 10) | r) ^ 0x5412, d]);
        }
    })();

    function popcount15(n) {
        var c = 0;
        while (n) {
            c += n & 1;
            n >>= 1;
        }
        return c;
    }

    function decodeFormatWord(rawWord) {
        var bestDist = 4;
        var bestData = -1;
        for (var i = 0; i < FORMAT_TABLE.length; i++) {
            var dist = popcount15(rawWord ^ FORMAT_TABLE[i][0]);
            if (dist < bestDist) {
                bestDist = dist;
                bestData = FORMAT_TABLE[i][1];
                if (dist === 0) break;
            }
        }
        if (bestData < 0) return null;
        return {
            ecLevel: (bestData >> 3) & 0x3,
            mask: bestData & 0x7
        };
    }

    /* ---- Binarización adaptativa (HybridBinarizer) ---- */
    function binarize(imageData) {
        var w = imageData.width;
        var h = imageData.height;
        var rgba = imageData.data;
        var lum = new Uint8Array(w * h);

        for (var i = 0, p = 0; i < lum.length; i++, p += 4) {
            lum[i] = (77 * rgba[p] + 150 * rgba[p + 1] + 29 * rgba[p + 2]) >> 8;
        }

        var bw = w >> 3;
        var bh = h >> 3;
        if (bw < 2 || bh < 2) {
            var outSmall = new Uint8Array(w * h);
            for (var k = 0; k < lum.length; k++) outSmall[k] = lum[k] < 128 ? 1 : 0;
            return { width: w, height: h, data: outSmall };
        }

        var blackPoints = new Uint8Array(bw * bh);
        for (var by = 0; by < bh; by++) {
            var yOff = by << 3;
            for (var bx = 0; bx < bw; bx++) {
                var xOff = bx << 3;
                var min = 255;
                var max = 0;
                var sum = 0;
                for (var dy = 0; dy < 8; dy++) {
                    var row = (yOff + dy) * w + xOff;
                    for (var dx = 0; dx < 8; dx++) {
                        var v = lum[row + dx];
                        sum += v;
                        if (v < min) min = v;
                        if (v > max) max = v;
                    }
                }
                var avg = sum >> 6;
                if (max - min <= 24) {
                    avg = min >> 1;
                    if (by > 0 && bx > 0) {
                        var neighbor = (
                            blackPoints[(by - 1) * bw + bx] +
                            2 * blackPoints[by * bw + (bx - 1)] +
                            blackPoints[(by - 1) * bw + (bx - 1)]
                        ) >> 2;
                        if (min < neighbor) avg = neighbor;
                    }
                }
                blackPoints[by * bw + bx] = avg;
            }
        }

        var bits = new Uint8Array(w * h);
        for (var y = 0; y < h; y++) {
            var bby = Math.min(bh - 3, Math.max(2, y >> 3));
            for (var x = 0; x < w; x++) {
                var bbx = Math.min(bw - 3, Math.max(2, x >> 3));
                var threshSum = 0;
                for (var ky = -2; ky <= 2; ky++) {
                    var rowBp = (bby + ky) * bw;
                    for (var kx = -2; kx <= 2; kx++) {
                        threshSum += blackPoints[rowBp + bbx + kx];
                    }
                }
                var thresh = Math.floor(threshSum / 25);
                bits[y * w + x] = lum[y * w + x] <= thresh ? 1 : 0;
            }
        }

        return { width: w, height: h, data: bits };
    }

    /* ---- Detección de patrones localizadores 1:1:3:1:1 ---- */
    function checkRatio(counts) {
        var total = counts[0] + counts[1] + counts[2] + counts[3] + counts[4];
        if (total < 7) return false;
        var mod = total / 7;
        var maxVar = mod * 0.55;
        return Math.abs(mod - counts[0]) < maxVar &&
               Math.abs(mod - counts[1]) < maxVar &&
               Math.abs(3 * mod - counts[2]) < 3 * maxVar &&
               Math.abs(mod - counts[3]) < maxVar &&
               Math.abs(mod - counts[4]) < maxVar;
    }

    function centerFromEnd(counts, end) {
        return (end - counts[4] - counts[3]) - counts[2] / 2;
    }

    function crossCheckVertical(bin, startY, centerX, maxCount, origTotal) {
        var h = bin.height;
        var w = bin.width;
        var d = bin.data;
        var cx = Math.floor(centerX);
        if (cx < 0 || cx >= w) return NaN;

        var c = [0, 0, 0, 0, 0];
        var y = Math.floor(startY);
        while (y >= 0 && d[y * w + cx]) { c[2]++; y--; }
        if (y < 0) return NaN;
        while (y >= 0 && !d[y * w + cx] && c[1] <= maxCount) { c[1]++; y--; }
        if (y < 0 || c[1] > maxCount) return NaN;
        while (y >= 0 && d[y * w + cx] && c[0] <= maxCount) { c[0]++; y--; }
        if (c[0] > maxCount) return NaN;

        y = Math.floor(startY) + 1;
        while (y < h && d[y * w + cx]) { c[2]++; y++; }
        if (y >= h) return NaN;
        while (y < h && !d[y * w + cx] && c[3] <= maxCount) { c[3]++; y++; }
        if (y >= h || c[3] > maxCount) return NaN;
        while (y < h && d[y * w + cx] && c[4] <= maxCount) { c[4]++; y++; }
        if (c[4] > maxCount) return NaN;

        var total = c[0] + c[1] + c[2] + c[3] + c[4];
        if (5 * Math.abs(total - origTotal) >= 2 * origTotal) return NaN;
        return checkRatio(c) ? centerFromEnd(c, y) : NaN;
    }

    function crossCheckHorizontal(bin, centerX, startY, maxCount, origTotal) {
        var w = bin.width;
        var h = bin.height;
        var d = bin.data;
        var sy = Math.floor(startY);
        if (sy < 0 || sy >= h) return NaN;
        var row = sy * w;

        var c = [0, 0, 0, 0, 0];
        var x = Math.floor(centerX);
        while (x >= 0 && d[row + x]) { c[2]++; x--; }
        if (x < 0) return NaN;
        while (x >= 0 && !d[row + x] && c[1] <= maxCount) { c[1]++; x--; }
        if (x < 0 || c[1] > maxCount) return NaN;
        while (x >= 0 && d[row + x] && c[0] <= maxCount) { c[0]++; x--; }
        if (c[0] > maxCount) return NaN;

        x = Math.floor(centerX) + 1;
        while (x < w && d[row + x]) { c[2]++; x++; }
        if (x >= w) return NaN;
        while (x < w && !d[row + x] && c[3] <= maxCount) { c[3]++; x++; }
        if (x >= w || c[3] > maxCount) return NaN;
        while (x < w && d[row + x] && c[4] <= maxCount) { c[4]++; x++; }
        if (c[4] > maxCount) return NaN;

        var total = c[0] + c[1] + c[2] + c[3] + c[4];
        if (5 * Math.abs(total - origTotal) >= origTotal) return NaN;
        return checkRatio(c) ? centerFromEnd(c, x) : NaN;
    }

    function crossCheckDiagonal(bin, centerY, centerX) {
        var w = bin.width;
        var h = bin.height;
        var d = bin.data;
        var cy = Math.floor(centerY);
        var cx = Math.floor(centerX);
        var c = [0, 0, 0, 0, 0];

        var i = 0;
        while (cy >= i && cx >= i && d[(cy - i) * w + (cx - i)]) { c[2]++; i++; }
        if (cy < i || cx < i) return false;
        while (cy >= i && cx >= i && !d[(cy - i) * w + (cx - i)]) { c[1]++; i++; }
        if (cy < i || cx < i) return false;
        while (cy >= i && cx >= i && d[(cy - i) * w + (cx - i)]) { c[0]++; i++; }

        i = 1;
        while (cy + i < h && cx + i < w && d[(cy + i) * w + (cx + i)]) { c[2]++; i++; }
        if (cy + i >= h || cx + i >= w) return false;
        while (cy + i < h && cx + i < w && !d[(cy + i) * w + (cx + i)]) { c[3]++; i++; }
        if (cy + i >= h || cx + i >= w) return false;
        while (cy + i < h && cx + i < w && d[(cy + i) * w + (cx + i)]) { c[4]++; i++; }

        return checkRatio(c);
    }

    function findFinderPatterns(bin) {
        var w = bin.width;
        var h = bin.height;
        var d = bin.data;
        var patterns = [];
        var step = Math.max(1, Math.floor((3 * h) / (4 * 97)));

        function scan(rowStep) {
            for (var y = rowStep - 1; y < h; y += rowStep) {
                var c = [0, 0, 0, 0, 0];
                var state = 0;
                var row = y * w;

                for (var x = 0; x < w; x++) {
                    if (d[row + x]) {
                        if ((state & 1) === 1) state++;
                        c[state]++;
                    } else {
                        if ((state & 1) === 0) {
                            if (state === 4) {
                                if (checkRatio(c)) {
                                    var total = c[0] + c[1] + c[2] + c[3] + c[4];
                                    var modSize = total / 7;
                                    var cx = centerFromEnd(c, x);
                                    var cy = crossCheckVertical(bin, y, cx, c[2], total);
                                    if (!isNaN(cy)) {
                                        var cx2 = crossCheckHorizontal(bin, cx, cy, c[2], total);
                                        if (!isNaN(cx2) && crossCheckDiagonal(bin, cy, cx2)) {
                                            addFinder(cx2, cy, modSize);
                                        }
                                    }
                                    c = [0, 0, 0, 0, 0];
                                    state = 0;
                                } else {
                                    c[0] = c[2]; c[1] = c[3]; c[2] = c[4]; c[3] = 1; c[4] = 0;
                                    state = 3;
                                }
                            } else {
                                c[++state]++;
                            }
                        } else {
                            c[state]++;
                        }
                    }
                }
                if (state === 4 && checkRatio(c)) {
                    var totalEnd = c[0] + c[1] + c[2] + c[3] + c[4];
                    var modEnd = totalEnd / 7;
                    var cxEnd = centerFromEnd(c, w);
                    var cyEnd = crossCheckVertical(bin, y, cxEnd, c[2], totalEnd);
                    if (!isNaN(cyEnd)) {
                        var cx2End = crossCheckHorizontal(bin, cxEnd, cyEnd, c[2], totalEnd);
                        if (!isNaN(cx2End) && crossCheckDiagonal(bin, cyEnd, cx2End)) {
                            addFinder(cx2End, cyEnd, modEnd);
                        }
                    }
                }
            }
        }

        function addFinder(x, y, modSize) {
            for (var i = 0; i < patterns.length; i++) {
                var p = patterns[i];
                if (Math.abs(p.x - x) <= Math.max(8, modSize * 2) &&
                    Math.abs(p.y - y) <= Math.max(8, modSize * 2) &&
                    (Math.abs(p.mod - modSize) <= 1.5 || Math.abs(p.mod - modSize) <= p.mod * 0.5)) {
                    var n = p.count + 1;
                    p.x = (p.count * p.x + x) / n;
                    p.y = (p.count * p.y + y) / n;
                    p.mod = (p.count * p.mod + modSize) / n;
                    p.count = n;
                    return;
                }
            }
            patterns.push({ x: x, y: y, mod: modSize, count: 1 });
        }

        scan(step);
        if (patterns.length < 3 && step > 1) {
            scan(1);
        }

        if (patterns.length < 3) return null;

        patterns.sort(function (a, b) { return b.count - a.count; });
        var cand = patterns.slice(0, Math.min(8, patterns.length));
        var best = null;
        var bestScore = Infinity;

        for (var i = 0; i < cand.length; i++) {
            for (var j = i + 1; j < cand.length; j++) {
                for (var k = j + 1; k < cand.length; k++) {
                    var p0 = cand[i], p1 = cand[j], p2 = cand[k];
                    var d01 = Math.hypot(p0.x - p1.x, p0.y - p1.y);
                    var d12 = Math.hypot(p1.x - p2.x, p1.y - p2.y);
                    var d20 = Math.hypot(p2.x - p0.x, p2.y - p0.y);

                    var a, b, c;
                    if (d12 >= d01 && d12 >= d20) { a = p0; b = p1; c = p2; }
                    else if (d20 >= d01 && d20 >= d12) { a = p1; b = p0; c = p2; }
                    else { a = p2; b = p0; c = p1; }

                    var ab = Math.hypot(b.x - a.x, b.y - a.y);
                    var ac = Math.hypot(c.x - a.x, c.y - a.y);
                    var bc = Math.hypot(c.x - b.x, c.y - b.y);
                    if (ab < 12 || ac < 12) continue;

                    var legDiff = Math.abs(ab - ac) / Math.max(ab, ac);
                    var modAvg = (a.mod + b.mod + c.mod) / 3;
                    var modSpread = (Math.abs(a.mod - modAvg) + Math.abs(b.mod - modAvg) + Math.abs(c.mod - modAvg)) / modAvg;
                    var cosAngle = ((b.x - a.x) * (c.x - a.x) + (b.y - a.y) * (c.y - a.y)) / (ab * ac);
                    var score = legDiff * 3 + Math.abs(cosAngle) * 3 + modSpread;
                    if (legDiff < 0.3 && Math.abs(cosAngle) < 0.35 && bc > Math.max(ab, ac) * 1.1 && score < bestScore) {
                        bestScore = score;
                        /* Orientación: en pantalla (Y hacia abajo), (B-A)x(C-A) > 0 => B=TopRight, C=BottomLeft */
                        var cross = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
                        best = cross > 0 ? { tl: a, tr: b, bl: c } : { tl: a, tr: c, bl: b };
                    }
                }
            }
        }

        return best;
    }

    /* ---- Búsqueda del patrón de alineación (5x5: oscuro-claro-oscuro-claro-oscuro) ---- */
    function findAlignment(bin, estX, estY, modSize) {
        var w = bin.width;
        var h = bin.height;
        var d = bin.data;
        var radius = Math.floor(modSize * 3.5);
        var minX = Math.max(0, Math.floor(estX - radius));
        var maxX = Math.min(w - 1, Math.floor(estX + radius));
        var minY = Math.max(0, Math.floor(estY - radius));
        var maxY = Math.min(h - 1, Math.floor(estY + radius));

        function checkAlign3(c) {
            var tot = c[0] + c[1] + c[2];
            if (tot < 3) return false;
            var m = tot / 3;
            var tol = m * 0.55;
            return Math.abs(m - c[0]) < tol && Math.abs(m - c[1]) < tol && Math.abs(m - c[2]) < tol &&
                   Math.abs(m - modSize) < modSize * 0.55;
        }

        var best = null;
        var bestDist = Infinity;

        for (var dy = 0; dy <= maxY - minY; dy++) {
            var y = Math.floor(estY) + ((dy & 1) ? -((dy + 1) >> 1) : (dy >> 1));
            if (y < minY || y > maxY) continue;
            var row = y * w;
            /* Buscar blanco(0) - negro_centro(1) - blanco(0) */
            var c = [0, 0, 0];
            var st = 0;
            for (var x = minX; x <= maxX; x++) {
                if (!d[row + x]) {
                    if (st === 1) {
                        st = 2; c[2] = 1;
                    } else if (st === 2) {
                        c[2]++;
                    } else {
                        c[0]++;
                    }
                } else {
                    if (st === 0) {
                        if (c[0] > 0) {
                            st = 1; c[1] = 1;
                        }
                    } else if (st === 1) {
                        c[1]++;
                    } else if (st === 2) {
                        if (checkAlign3(c)) {
                            var cx = x - c[2] - c[1] / 2;
                            var cxi = Math.floor(cx);
                            /* Cross-check vertical: negro centro (vc[1]), blanco arriba (vc[0]) y abajo (vc[2]) */
                            if (cxi >= 0 && cxi < w && d[y * w + cxi]) {
                                var vc = [0, 0, 0];
                                var vy = y;
                                while (vy >= minY && d[vy * w + cxi]) { vc[1]++; vy--; }
                                while (vy >= minY && !d[vy * w + cxi]) { vc[0]++; vy--; }
                                var hasDarkTop = (vy >= 0 && d[vy * w + cxi]);
                                vy = y + 1;
                                while (vy <= maxY && d[vy * w + cxi]) { vc[1]++; vy++; }
                                while (vy <= maxY && !d[vy * w + cxi]) { vc[2]++; vy++; }
                                var hasDarkBot = (vy < h && d[vy * w + cxi]);
                                if (hasDarkTop && hasDarkBot && checkAlign3(vc)) {
                                    var cy = (vy - vc[2]) - vc[1] / 2;
                                    var dist = Math.hypot(cx - estX, cy - estY);
                                    if (dist < bestDist) {
                                        bestDist = dist;
                                        best = { x: cx, y: cy };
                                    }
                                }
                            }
                        }
                        c[0] = c[2]; c[1] = 1; c[2] = 0; st = 1;
                    }
                }
            }
        }
        return best;
    }

    /* ---- Transformación perspectiva (4 puntos -> homografía 3x3) ---- */
    function squareToQuad(p0, p1, p2, p3) {
        var dx3 = p0.x - p1.x + p2.x - p3.x;
        var dy3 = p0.y - p1.y + p2.y - p3.y;
        if (Math.abs(dx3) < 1e-6 && Math.abs(dy3) < 1e-6) {
            return [
                p1.x - p0.x, p3.x - p0.x, p0.x,
                p1.y - p0.y, p3.y - p0.y, p0.y,
                0, 0, 1
            ];
        }
        var dx1 = p1.x - p2.x;
        var dx2 = p3.x - p2.x;
        var dy1 = p1.y - p2.y;
        var dy2 = p3.y - p2.y;
        var den = dx1 * dy2 - dx2 * dy1;
        if (Math.abs(den) < 1e-9) return null;
        var a13 = (dx3 * dy2 - dx2 * dy3) / den;
        var a23 = (dx1 * dy3 - dx3 * dy1) / den;
        return [
            p1.x - p0.x + a13 * p1.x, p3.x - p0.x + a23 * p3.x, p0.x,
            p1.y - p0.y + a13 * p1.y, p3.y - p0.y + a23 * p3.y, p0.y,
            a13, a23, 1
        ];
    }

    function mul3x3(a, b) {
        var out = new Array(9);
        for (var r = 0; r < 3; r++) {
            for (var c = 0; c < 3; c++) {
                out[r * 3 + c] = a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c];
            }
        }
        return out;
    }

    function adjugate3x3(m) {
        return [
            m[4] * m[8] - m[5] * m[7], m[2] * m[7] - m[1] * m[8], m[1] * m[5] - m[2] * m[4],
            m[5] * m[6] - m[3] * m[8], m[0] * m[8] - m[2] * m[6], m[2] * m[3] - m[0] * m[5],
            m[3] * m[7] - m[4] * m[6], m[1] * m[6] - m[0] * m[7], m[0] * m[4] - m[1] * m[3]
        ];
    }

    function buildTransform(tl, tr, bl, align, dim) {
        var sx0 = 3.5, sy0 = 3.5;
        var sx1 = dim - 3.5, sy1 = 3.5;
        var sx2 = dim - 6.5, sy2 = dim - 6.5;
        var sx3 = 3.5, sy3 = dim - 3.5;

        var dst;
        if (align) {
            dst = align;
        } else {
            /* Estimación afín si no se halló patrón de alineación */
            var scale = (dim - 10) / (dim - 7);
            dst = {
                x: tl.x + (tr.x - tl.x) * scale + (bl.x - tl.x) * scale,
                y: tl.y + (tr.y - tl.y) * scale + (bl.y - tl.y) * scale
            };
        }

        var srcToUnit = adjugate3x3(squareToQuad(
            { x: sx0, y: sy0 }, { x: sx1, y: sy1 }, { x: sx2, y: sy2 }, { x: sx3, y: sy3 }
        ));
        var unitToDst = squareToQuad(tl, tr, dst, bl);
        if (!srcToUnit || !unitToDst) return null;
        return mul3x3(unitToDst, srcToUnit);
    }

    function sampleGrid(bin, transform, dim) {
        var w = bin.width;
        var h = bin.height;
        var d = bin.data;
        var grid = new Uint8Array(dim * dim);

        for (var y = 0; y < dim; y++) {
            var my = y + 0.5;
            for (var x = 0; x < dim; x++) {
                var mx = x + 0.5;
                var denom = transform[6] * mx + transform[7] * my + transform[8];
                if (Math.abs(denom) < 1e-9) return null;
                var px = Math.floor((transform[0] * mx + transform[1] * my + transform[2]) / denom);
                var py = Math.floor((transform[3] * mx + transform[4] * my + transform[5]) / denom);
                if (px < 0 || px >= w || py < 0 || py >= h) return null;
                grid[y * dim + x] = d[py * w + px];
            }
        }
        return grid;
    }

    /* ---- Extracción de formato, desenmascarado y lectura de codewords ---- */
    function isMaskBit(mask, x, y) {
        switch (mask) {
            case 0: return ((x + y) & 1) === 0;
            case 1: return (y & 1) === 0;
            case 2: return (x % 3) === 0;
            case 3: return ((x + y) % 3) === 0;
            case 4: return (((y >> 1) + Math.floor(x / 3)) & 1) === 0;
            case 5: return ((x * y) % 2 + (x * y) % 3) === 0;
            case 6: return (((x * y) % 2 + (x * y) % 3) & 1) === 0;
            case 7: return (((x + y) % 2 + (x * y) % 3) & 1) === 0;
            default: return false;
        }
    }

    function buildReservedMap(version, dim) {
        var res = new Uint8Array(dim * dim);
        function markRect(x0, y0, rw, rh) {
            for (var yy = y0; yy < y0 + rh; yy++) {
                if (yy < 0 || yy >= dim) continue;
                for (var xx = x0; xx < x0 + rw; xx++) {
                    if (xx >= 0 && xx < dim) res[yy * dim + xx] = 1;
                }
            }
        }
        /* Localizadores + separadores */
        markRect(0, 0, 8, 8);
        markRect(dim - 8, 0, 8, 8);
        markRect(0, dim - 8, 8, 8);
        /* Información de formato */
        markRect(0, 8, 9, 1);
        markRect(8, 0, 1, 9);
        markRect(dim - 8, 8, 8, 1);
        markRect(8, dim - 8, 1, 8);
        /* Sincronización */
        for (var i = 8; i < dim - 8; i++) {
            res[6 * dim + i] = 1;
            res[i * dim + 6] = 1;
        }
        /* Patrones de alineación */
        var pos = ALIGN_POS[version] || [];
        for (var r = 0; r < pos.length; r++) {
            for (var c = 0; c < pos.length; c++) {
                var py = pos[r], px = pos[c];
                if ((py === 6 && px === 6) ||
                    (py === 6 && px === dim - 7) ||
                    (py === dim - 7 && px === 6)) continue;
                markRect(px - 2, py - 2, 5, 5);
            }
        }
        /* Información de versión */
        if (version >= 7) {
            markRect(dim - 11, 0, 3, 6);
            markRect(0, dim - 11, 6, 3);
        }
        return res;
    }

    function readFormat(grid, dim) {
        var fmtA = 0;
        for (var i = 0; i <= 5; i++) fmtA |= (grid[i * dim + 8] << i);
        fmtA |= (grid[7 * dim + 8] << 6);
        fmtA |= (grid[8 * dim + 8] << 7);
        fmtA |= (grid[8 * dim + 7] << 8);
        for (var j = 9; j < 15; j++) fmtA |= (grid[8 * dim + (14 - j)] << j);

        var resA = decodeFormatWord(fmtA);
        if (resA) return resA;

        var fmtB = 0;
        for (var k = 0; k < 8; k++) fmtB |= (grid[8 * dim + (dim - 1 - k)] << k);
        for (var m = 8; m < 15; m++) fmtB |= (grid[(dim - 15 + m) * dim + 8] << m);
        return decodeFormatWord(fmtB);
    }

    function readCodewords(grid, version, dim, mask) {
        var reserved = buildReservedMap(version, dim);
        var bytes = [];
        var curByte = 0;
        var bitsRead = 0;

        for (var right = dim - 1; right >= 1; right -= 2) {
            if (right === 6) right = 5;
            for (var v = 0; v < dim; v++) {
                for (var j = 0; j < 2; j++) {
                    var x = right - j;
                    var upward = ((right + 1) & 2) === 0;
                    var y = upward ? (dim - 1 - v) : v;
                    if (reserved[y * dim + x]) continue;

                    var bit = grid[y * dim + x] ^ (isMaskBit(mask, x, y) ? 1 : 0);
                    curByte = (curByte << 1) | bit;
                    bitsRead++;
                    if (bitsRead === 8) {
                        bytes.push(curByte);
                        curByte = 0;
                        bitsRead = 0;
                    }
                }
            }
        }
        return bytes;
    }

    /* ---- Decodificación Reed-Solomon GF(256) (Forney) ---- */
    function polyScale(p, s) {
        var r = new Array(p.length);
        for (var i = 0; i < p.length; i++) r[i] = gfMul(p[i], s);
        return r;
    }

    function polyAdd(a, b) {
        var len = Math.max(a.length, b.length);
        var r = new Array(len);
        for (var i = 0; i < len; i++) r[i] = 0;
        for (var ia = 0; ia < a.length; ia++) r[ia + len - a.length] ^= a[ia];
        for (var ib = 0; ib < b.length; ib++) r[ib + len - b.length] ^= b[ib];
        return r;
    }

    function polyMul(a, b) {
        var r = new Array(a.length + b.length - 1);
        for (var k = 0; k < r.length; k++) r[k] = 0;
        for (var i = 0; i < a.length; i++) {
            for (var j = 0; j < b.length; j++) {
                r[i + j] ^= gfMul(a[i], b[j]);
            }
        }
        return r;
    }

    function polyEval(p, x) {
        var y = p[0];
        for (var i = 1; i < p.length; i++) {
            y = gfMul(y, x) ^ p[i];
        }
        return y;
    }

    function rsDecode(block, ecLen) {
        var n = block.length;
        var synd = new Array(ecLen);
        var hasError = false;
        for (var i = 0; i < ecLen; i++) {
            var s = 0;
            var alphaI = GF_EXP[i];
            for (var j = 0; j < n; j++) {
                s = gfMul(s, alphaI) ^ block[j];
            }
            synd[i] = s;
            if (s !== 0) hasError = true;
        }
        if (!hasError) return block.slice();

        /* Berlekamp-Massey */
        var errLoc = [1];
        var oldLoc = [1];
        for (var ii = 0; ii < ecLen; ii++) {
            var delta = synd[ii];
            for (var jj = 1; jj < errLoc.length; jj++) {
                delta ^= gfMul(errLoc[errLoc.length - 1 - jj], synd[ii - jj]);
            }
            oldLoc.push(0);
            if (delta !== 0) {
                if (oldLoc.length > errLoc.length) {
                    var newLoc = polyScale(oldLoc, delta);
                    oldLoc = polyScale(errLoc, gfInv(delta));
                    errLoc = newLoc;
                }
                errLoc = polyAdd(errLoc, polyScale(oldLoc, delta));
            }
        }

        while (errLoc.length && errLoc[0] === 0) errLoc.shift();
        var errs = errLoc.length - 1;
        if (errs * 2 > ecLen) return null;

        /* Chien search */
        var errPos = [];
        for (var pos = 0; pos < n; pos++) {
            if (polyEval(errLoc, GF_EXP[255 - pos]) === 0) {
                errPos.push(n - 1 - pos);
            }
        }
        if (errPos.length !== errs) return null;

        /* Forney */
        var syndRev = synd.slice().reverse();
        var errEval = polyMul(syndRev, errLoc);
        errEval = errEval.slice(errEval.length - ecLen);

        var out = block.slice();
        var X = [];
        for (var pIdx = 0; pIdx < errPos.length; pIdx++) {
            X.push(GF_EXP[n - 1 - errPos[pIdx]]);
        }
        for (var idx = 0; idx < X.length; idx++) {
            var Xi = X[idx];
            var XiInv = gfInv(Xi);
            var errLocPrime = 1;
            for (var other = 0; other < X.length; other++) {
                if (other !== idx) {
                    errLocPrime = gfMul(errLocPrime, 1 ^ gfMul(XiInv, X[other]));
                }
            }
            if (errLocPrime === 0) return null;
            var yVal = polyEval(errEval, XiInv);
            var mag = gfMul(Xi, gfMul(yVal, gfInv(errLocPrime)));
            out[errPos[idx]] ^= mag;
        }
        return out;
    }

    function decodeBlocks(rawBytes, version, ecLevel) {
        var ecName = EC_NAMES[ecLevel];
        var vSpec = VERSION_SPECS[version];
        if (!vSpec || !vSpec[ecName]) return null;

        var ecLen = vSpec[ecName][0];
        var groups = vSpec[ecName][1];
        var blocks = [];
        var maxData = 0;

        for (var g = 0; g < groups.length; g++) {
            var count = groups[g][0];
            var dataLen = groups[g][1];
            if (dataLen > maxData) maxData = dataLen;
            for (var c = 0; c < count; c++) {
                blocks.push({ dataLen: dataLen, data: new Array(dataLen), ec: new Array(ecLen) });
            }
        }

        var idx = 0;
        for (var i = 0; i < maxData; i++) {
            for (var b = 0; b < blocks.length; b++) {
                if (i < blocks[b].dataLen) {
                    if (idx >= rawBytes.length) return null;
                    blocks[b].data[i] = rawBytes[idx++];
                }
            }
        }
        for (var e = 0; e < ecLen; e++) {
            for (var bb = 0; bb < blocks.length; bb++) {
                if (idx >= rawBytes.length) return null;
                blocks[bb].ec[e] = rawBytes[idx++];
            }
        }

        var finalData = [];
        for (var bIdx = 0; bIdx < blocks.length; bIdx++) {
            var fullBlock = blocks[bIdx].data.concat(blocks[bIdx].ec);
            var fixed = rsDecode(fullBlock, ecLen);
            if (!fixed) return null;
            for (var dIdx = 0; dIdx < blocks[bIdx].dataLen; dIdx++) {
                finalData.push(fixed[dIdx]);
            }
        }
        return finalData;
    }

    /* ---- Lector de bitstream (modos Byte, Alfanumérico, Numérico, ECI) ---- */
    var ALNUM_CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:';

    function decodeBitstream(bytes, version) {
        var bitPos = 0;
        var totalBits = bytes.length * 8;

        function readBits(n) {
            if (bitPos + n > totalBits) return -1;
            var val = 0;
            for (var i = 0; i < n; i++) {
                var bi = bitPos + i;
                var bit = (bytes[bi >> 3] >> (7 - (bi & 7))) & 1;
                val = (val << 1) | bit;
            }
            bitPos += n;
            return val;
        }

        function countBits(mode) {
            if (version <= 9) {
                return mode === 1 ? 10 : (mode === 2 ? 9 : 8);
            }
            return mode === 1 ? 12 : (mode === 2 ? 11 : 16);
        }

        var outBytes = [];
        while (bitPos + 4 <= totalBits) {
            var mode = readBits(4);
            if (mode === 0 || mode < 0) break;

            if (mode === 7) {
                /* ECI: saltar cabecera */
                var first = readBits(8);
                if ((first & 0x80) !== 0) {
                    readBits((first & 0xC0) === 0x80 ? 8 : 16);
                }
                continue;
            }

            var len = readBits(countBits(mode));
            if (len < 0) return null;

            if (mode === 4) {
                /* Byte mode */
                for (var i = 0; i < len; i++) {
                    var ch = readBits(8);
                    if (ch < 0) return null;
                    outBytes.push(ch);
                }
            } else if (mode === 2) {
                /* Alphanumeric */
                for (var j = 0; j + 1 < len; j += 2) {
                    var pair = readBits(11);
                    if (pair < 0) return null;
                    outBytes.push(ALNUM_CHARS.charCodeAt(Math.floor(pair / 45)));
                    outBytes.push(ALNUM_CHARS.charCodeAt(pair % 45));
                }
                if (len & 1) {
                    var single = readBits(6);
                    if (single < 0) return null;
                    outBytes.push(ALNUM_CHARS.charCodeAt(single));
                }
            } else if (mode === 1) {
                /* Numeric */
                for (var k = 0; k + 2 < len; k += 3) {
                    var tri = readBits(10);
                    if (tri < 0) return null;
                    var s3 = String(tri).padStart(3, '0');
                    outBytes.push(s3.charCodeAt(0), s3.charCodeAt(1), s3.charCodeAt(2));
                }
                var rem = len % 3;
                if (rem === 2) {
                    var d2 = readBits(7);
                    if (d2 < 0) return null;
                    var s2 = String(d2).padStart(2, '0');
                    outBytes.push(s2.charCodeAt(0), s2.charCodeAt(1));
                } else if (rem === 1) {
                    var d1 = readBits(4);
                    if (d1 < 0) return null;
                    outBytes.push(48 + d1);
                }
            } else {
                return null;
            }
        }

        if (!outBytes.length) return null;
        if (typeof TextDecoder !== 'undefined') {
            return new TextDecoder('utf-8').decode(new Uint8Array(outBytes));
        }
        var str = '';
        for (var idx = 0; idx < outBytes.length; idx++) str += String.fromCharCode(outBytes[idx]);
        return str;
    }

    function tryDecodeGrid(grid, version, dim) {
        var fmt = readFormat(grid, dim);
        if (!fmt) return null;
        var raw = readCodewords(grid, version, dim, fmt.mask);
        var data = decodeBlocks(raw, version, fmt.ecLevel);
        if (!data) return null;
        return decodeBitstream(data, version);
    }

    function decodeImageData(imageData) {
        if (!imageData || !imageData.width || !imageData.height || !imageData.data) return null;
        var bin = binarize(imageData);
        var finders = findFinderPatterns(bin);
        if (!finders) return null;

        var tl = finders.tl, tr = finders.tr, bl = finders.bl;
        var mod = (tl.mod + tr.mod + bl.mod) / 3;
        var estDim = Math.round(((Math.hypot(tr.x - tl.x, tr.y - tl.y) / mod) + (Math.hypot(bl.x - tl.x, bl.y - tl.y) / mod)) / 2) + 7;
        var estVersion = Math.max(1, Math.min(15, Math.round((estDim - 17) / 4)));

        /* Probar la versión estimada y ±1 por ligeras distorsiones de perspectiva */
        var versionsToTry = [estVersion];
        if (estVersion > 1) versionsToTry.push(estVersion - 1);
        if (estVersion < 15) versionsToTry.push(estVersion + 1);

        for (var vi = 0; vi < versionsToTry.length; vi++) {
            var version = versionsToTry[vi];
            var dim = 17 + 4 * version;
            var alignList = [null];
            if (version >= 2) {
                var scale = (dim - 10) / (dim - 7);
                var ax = tl.x + (tr.x - tl.x) * scale + (bl.x - tl.x) * scale;
                var ay = tl.y + (tr.y - tl.y) * scale + (bl.y - tl.y) * scale;
                var foundAlign = findAlignment(bin, ax, ay, mod);
                if (foundAlign) alignList = [foundAlign, null];
            }
            for (var ai = 0; ai < alignList.length; ai++) {
                var transform = buildTransform(tl, tr, bl, alignList[ai], dim);
                if (!transform) continue;
                var grid = sampleGrid(bin, transform, dim);
                if (!grid) continue;
                var decoded = tryDecodeGrid(grid, version, dim);
                if (decoded !== null) return decoded;
            }
        }
        return null;
    }

    root.KardexQR = {
        decode: decodeImageData
    };
})(typeof window !== 'undefined' ? window : globalThis);
