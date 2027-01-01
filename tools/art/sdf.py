"""Tiny SDF raymarcher that turns round primitives into shaded pixel-art sprites."""
import numpy as np
from PIL import Image

def hx(c):
    c = c.lstrip('#'); return np.array([int(c[i:i+2], 16) for i in (0, 2, 4)], dtype=np.float64)

class Scene:
    def __init__(self):
        self.prims = []   # (kind, params, mat, group, k)
        self.mats = {}    # name -> dict(ramp=[colors], spec=float, gamma=float)
        self.matnames = []
    def mat(self, name, ramp, spec=0.0, gamma=1.0, outline=None):
        self.mats[name] = dict(ramp=[hx(c) for c in ramp], spec=spec, gamma=gamma,
                               outline=hx(outline) if outline else None)
        self.matnames.append(name)
    def sphere(self, c, r, mat, group=None, k=0.0):
        self.prims.append(('s', (np.array(c, float), float(r)), mat, group or object(), k))
    def cone(self, a, b, r1, r2, mat, group=None, k=0.0):
        self.prims.append(('c', (np.array(a, float), np.array(b, float), float(r1), float(r2)), mat, group or object(), k))

    def ell(self, c, radii, yaw, mat, group=None, k=0.0):
        self.prims.append(('e', (np.array(c, float), np.array(radii, float), float(yaw)), mat, group or object(), k))

    def slab(self, c, u, v, n, ru, rv, th, mat, group=None):
        """A flat oval in any position: centre, its long and wide directions, its face's normal, and half sizes."""
        self.prims.append(('o', (np.array(c, float), np.array(u, float), np.array(v, float), np.array(n, float), float(ru), float(rv), float(th)), mat, group or object(), 0.0))

    def _prim_d(self, prim, p):
        kind, prm = prim[0], prim[1]
        if kind == 'o':
            c, u, v, n, ru, rv, th = prm
            q = p - c
            a, b, w = q @ u, q @ v, np.abs(q @ n) - th
            k = np.sqrt((a / ru) ** 2 + (b / rv) ** 2)
            flat = (k - 1.0) * min(ru, rv)
            return np.minimum(np.maximum(flat, w), 0) + np.hypot(np.maximum(flat, 0), np.maximum(w, 0)) - 0.3
        if kind == 'e':
            c, r, a = prm
            q = p - c; ca, sa = np.cos(a), np.sin(a)
            x = q[..., 0] * ca + q[..., 2] * sa; z = -q[..., 0] * sa + q[..., 2] * ca
            kk = np.sqrt((x / r[0]) ** 2 + (q[..., 1] / r[1]) ** 2 + (z / r[2]) ** 2)
            return (kk - 1.0) * r.min()
        if kind == 's':
            c, r = prm
            return np.linalg.norm(p - c, axis=-1) - r
        a, b, r1, r2 = prm
        pa = p - a; ba = b - a
        h = np.clip((pa @ ba) / max(ba @ ba, 1e-9), 0, 1)
        return np.linalg.norm(pa - h[..., None] * ba, axis=-1) - (r1 + (r2 - r1) * h)

    def bounds(self):
        lo, hi = np.full(2, 1e9), np.full(2, -1e9)
        for kind, prm, *_ in self.prims:
            ends = ((prm[0], prm[2]), (prm[1], prm[3])) if kind == 'c' else ((prm[0], max(prm[4], prm[5]) + 1 if kind == 'o' else np.max(prm[1])),)
            for c, r in ends:
                lo, hi = np.minimum(lo, c[:2] - r - 1), np.maximum(hi, c[:2] + r + 1)
        return lo, hi

    def dist(self, p, want_mat=False):
        groups = {}
        order = []
        for prim in self.prims:
            g = id(prim[3]) if not isinstance(prim[3], str) else prim[3]
            d = self._prim_d(prim, p)
            if g not in groups:
                groups[g] = [d, prim[2], prim[4]]; order.append(g)
            else:
                d0, m, k = groups[g]
                k = max(k, prim[4])
                if k > 0:
                    h = np.clip(0.5 + 0.5 * (d - d0) / k, 0, 1)
                    groups[g][0] = d * (1 - h) + d0 * h - k * h * (1 - h)
                else:
                    groups[g][0] = np.minimum(d0, d)
        best = None; bm = None
        for gi, g in enumerate(order):
            d, m, _ = groups[g]
            mi = self.matnames.index(m)
            if best is None:
                best = d.copy(); bm = np.full(d.shape, mi) if want_mat else None
            else:
                if want_mat:
                    closer = d < best
                    bm = np.where(closer, mi, bm)
                best = np.minimum(best, d)
        return (best, bm) if want_mat else best

    def render(self, w, h, x0, y0, ss=4, light=(-0.45, 0.75, 0.55), overrides=None, roll=0.0, pivot=(0.0, 0.0)):
        """Sprite of w x h pixels. World window: x in [x0, x0+w], y in [y0, y0+h] (y up).

        `roll` turns the whole figure in the picture, in radians, about `pivot`, positive onto his back. The
        light stays where it is."""
        cr, sr = np.cos(roll), np.sin(roll)
        light = (light[0] * cr + light[1] * sr, -light[0] * sr + light[1] * cr, light[2])
        W, H = w * ss, h * ss
        xs = x0 + (np.arange(W) + 0.5) / ss
        ys = y0 + h - (np.arange(H) + 0.5) / ss
        X, Y = np.meshgrid(xs, ys)
        if roll:
            dx_, dy_ = X - pivot[0], Y - pivot[1]
            X, Y = pivot[0] + dx_ * cr + dy_ * sr, pivot[1] - dx_ * sr + dy_ * cr
        Z0 = 60.0
        # Only the pixels still in flight are marched, and only those that hit are lit: the same picture as
        # the Escape game's, in a fraction of the time.
        P0 = np.stack([X.ravel(), Y.ravel()], -1)
        tf = np.zeros(len(P0)); hf = np.zeros(len(P0), bool)
        live = np.arange(len(P0))
        lo, hi = self.bounds()
        live = live[((P0[live] >= lo) & (P0[live] <= hi)).all(1)]        # nothing is outside the box all the pieces are in
        for _ in range(90):
            q = np.empty((len(live), 3)); q[:, :2] = P0[live]; q[:, 2] = Z0 - tf[live]
            d = self.dist(q)
            h_ = d < 0.04
            hf[live[h_]] = True
            tf[live[~h_]] += d[~h_] * 0.85
            live = live[(~h_) & (tf[live] <= 120)]
            if not len(live):
                break
        hf &= tf < 120
        on = np.nonzero(hf)[0]
        p = np.empty((len(on), 3)); p[:, :2] = P0[on]; p[:, 2] = Z0 - tf[on]
        t = tf.reshape(X.shape); hit = hf.reshape(X.shape)
        _, mo = self.dist(p, want_mat=True)
        if overrides:
            mo = overrides(p, mo, self.matnames)
        e = 0.08
        n = np.stack([
            self.dist(p + [e, 0, 0]) - self.dist(p - [e, 0, 0]),
            self.dist(p + [0, e, 0]) - self.dist(p - [0, e, 0]),
            self.dist(p + [0, 0, e]) - self.dist(p - [0, 0, e])], -1)
        n /= np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-9)
        L = np.array(light, float); L /= np.linalg.norm(L)
        diff = np.clip((n @ L) * 0.5 + 0.5, 0, 1) ** 1.35              # wrapped diffuse
        ao = np.ones(len(p))
        for dist_, wgt in ((1.5, 0.45), (3.5, 0.3)):
            dd = self.dist(p + n * dist_)
            ao -= wgt * np.clip((dist_ - dd) / dist_, 0, 1)
        ao = np.clip(ao, 0.25, 1)
        Hh = L + np.array([0, 0, 1.0]); Hh /= np.linalg.norm(Hh)
        sp_ = np.clip(n @ Hh, 0, 1) ** 28
        rim = np.clip(1 - n[..., 2], 0, 1) ** 3 * np.clip(n[..., 0] * 0.6 + n[..., 1] * 0.4 + 0.3, 0, 1)
        lv_ = np.clip(0.08 + 0.92 * diff * ao + 0.18 * rim, 0, 1)

        def full(v, dtype=float):
            o = np.zeros(X.size, dtype); o[on] = v
            return o.reshape(X.shape)
        mat, spec, lightv = full(mo, int), full(sp_), full(lv_)
        depth = Z0 - t
        # a kit in no colours yet: which colour each pattern has here, for tools/art/code.py
        coded = getattr(self, 'letters', None)
        if coded is not None:
            lets = np.zeros((len(coded), X.size), np.int8); lets[:, on] = coded
            lets = lets.reshape((len(coded),) + X.shape)
            ja_ = self.matnames.index('jA')
            self.lit = np.zeros((h, w)); self.region = np.zeros((h, w), int)
        # ---- downsample to pixel art
        out = np.zeros((h, w, 4), np.uint8)
        matpx = -np.ones((h, w), int); dpx = np.full((h, w), -1e9)
        nm = len(self.matnames)
        for j in range(h):
            for i in range(w):
                sl = (slice(j*ss, (j+1)*ss), slice(i*ss, (i+1)*ss))
                hs = hit[sl]
                if hs.mean() < 0.5: continue
                ms = mat[sl][hs]
                m = np.bincount(ms, minlength=nm).argmax()
                sel = hs & (mat[sl] == m)
                lv = lightv[sl][sel].mean(); sp = spec[sl][sel].mean()
                M = self.mats[self.matnames[m]]
                ramp = M['ramp']; nr = len(ramp)
                v = lv ** M['gamma']
                idx = int(np.clip(v * (nr - 0.001), 0, nr - 1))
                if M['spec'] > 0 and sp * M['spec'] > 0.35: idx = nr - 1
                out[j, i, :3] = ramp[idx]; out[j, i, 3] = 255
                matpx[j, i] = m; dpx[j, i] = depth[sl][sel].mean()
                if coded is not None:
                    self.lit[j, i] = lv
                    if m == ja_:
                        for q in lets[(slice(None),) + sl][:, sel]:
                            self.region[j, i] = self.region[j, i] * 3 + np.bincount(q, minlength=3).argmax()
        return out, matpx, dpx

    def outline_color(self, m):
        M = self.mats[self.matnames[m]]
        return M['outline'] if M['outline'] is not None else M['ramp'][0] * 0.55

def finish(scene, out, matpx, dpx, inner=3.0, outer=True, self_lines=None, trace=None):
    """Selective outline: silhouette outline in a dark tone of the nearest material, inner lines at depth jumps."""
    h, w = matpx.shape
    res = out.copy()
    for j in range(h):
        for i in range(w):
            if matpx[j, i] >= 0:
                # inner line: a much nearer neighbour of another material sits right or below
                for dj, di in ((0, 1), (1, 0), (0, -1), (-1, 0)):
                    jj, ii = j + dj, i + di
                    if not (0 <= jj < h and 0 <= ii < w and matpx[jj, ii] >= 0): continue
                    same = matpx[jj, ii] == matpx[j, i]
                    nm = scene.matnames[matpx[j, i]]
                    if same and self_lines and nm in self_lines and dpx[jj, ii] - dpx[j, i] > self_lines[nm]:
                        res[j, i, :3] = scene.outline_color(matpx[j, i])
                        if trace is not None: trace[j, i] = (2, j, i)
                        break
                    if dpx[jj, ii] - dpx[j, i] > inner and not same:
                        res[j, i, :3] = (out[j, i, :3] * 0.45 + scene.outline_color(matpx[j, i]) * 0.55).astype(np.uint8)
                        if trace is not None: trace[j, i] = (1, j, i)
                        break
            elif outer:
                best = None
                for dj, di in ((0, 1), (1, 0), (0, -1), (-1, 0)):
                    jj, ii = j + dj, i + di
                    if 0 <= jj < h and 0 <= ii < w and matpx[jj, ii] >= 0:
                        if best is None or dpx[jj, ii] > best[0]: best = (dpx[jj, ii], matpx[jj, ii], jj, ii)
                if best:
                    res[j, i, :3] = scene.outline_color(best[1]); res[j, i, 3] = 255
                    if trace is not None: trace[j, i] = (2, best[2], best[3])
    return Image.fromarray(res, 'RGBA').copy()
