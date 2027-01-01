/** Where one frame is in a sheet, without the air round it, and where it goes in the packed one. An empty one has no width. */
export interface Place {
  sx: number;
  sy: number;
  w: number;
  h: number;
  x: number;
  y: number;
}

/** A pixel of nothing between two frames, so that neither shows at the other's edge. */
const GAP = 2;

/** Cuts the air off every frame of a sheet and lays them out in rows, `width` wide. */
export function pack(sheet: { data: ArrayLike<number>; width: number; height: number }, w: number, h: number, width: number): { places: Place[]; height: number } {
  const { data } = sheet;
  const places: Place[] = [];
  for (let fy = 0; fy + h <= sheet.height; fy += h) {
    for (let fx = 0; fx + w <= sheet.width; fx += w) {
      let [x0, x1, y0, y1] = [w, -1, h, -1];
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          if (!data[((fy + y) * sheet.width + fx + x) * 4 + 3]) continue;
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          y1 = y;
        }
      }
      places.push(x1 < 0 ? { sx: fx, sy: fy, w: 0, h: 0, x: 0, y: 0 } : { sx: fx + x0, sy: fy + y0, w: x1 - x0 + 1, h: y1 - y0 + 1, x: 0, y: 0 });
    }
  }
  // The tallest first, so that a row holds frames of about one height.
  let [x, y, row] = [0, 0, 0];
  for (const p of places.toSorted((a, b) => b.h - a.h)) {
    if (!p.w) continue;
    if (x + p.w > width) [x, y, row] = [0, y + row + GAP, 0];
    [p.x, p.y] = [x, y];
    x += p.w + GAP;
    row = Math.max(row, p.h);
  }
  return { places, height: Math.max(1, y + row) };
}
