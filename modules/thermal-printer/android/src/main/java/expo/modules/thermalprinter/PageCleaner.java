package expo.modules.thermalprinter;

import java.util.Arrays;

/**
 * "Remove handwriting": takes the writing off a photographed worksheet and keeps the print. The same code as
 * src/lib/handwriting/clean-page.ts, line for line, because a whole page is too slow in the app's JavaScript. The
 * reasons for every number are there. Change both together and run
 * `npx tsx scripts/handwriting/check.ts --java`, which compares the two byte by byte. No Android classes in here, so that
 * check runs on a computer.
 */
final class PageCleaner {
  private static final int BLUE = 1, RED = 2, GREEN = 3, PENCIL = 4;
  private static final int MIDDLE = 50, FAINT = 8, MARK = 22, WIDTHS = 24;

  private static final int[] DENSITY = new int[256];
  private static final int[] LIGHT = new int[1024];
  private static final int[] WHITER = new int[256];

  static {
    for (int v = 0; v < 256; v++) DENSITY[v] = round(-100 * StrictMath.log(Math.max(v, 6) / 255.0));
    for (int d = 0; d < 1024; d++) LIGHT[d] = round(255 * StrictMath.exp(-d / 100.0));
    for (int v = 0; v < 256; v++) WHITER[v] = v >= 236 ? 255 : round((Math.max(0, v - 8) * 255) / 228.0);
  }

  /** The page in even light, RGBA. */
  final byte[] page;
  /** R: strength from which a dot is rubbed out (0 never), G: 50 x its ink, B: the grey to put there, A: 255. */
  final byte[] map;
  /** Dots of each ink at the middle strength. */
  final int[] found = new int[5];

  private final int w, h, n;
  private final double unit;
  private final byte[] on;
  private final int[] label;
  private final int[] stack;
  private byte[] grey;
  private byte[] line;

  PageCleaner(byte[] rgba, int width, int height) {
    w = width;
    h = height;
    n = w * h;
    unit = Math.max(w, h) / 297.0;
    page = new byte[n * 4];
    map = new byte[n * 4];
    on = new byte[n];
    label = new int[n];
    stack = new int[n];
    evenLight(rgba);
    colouredInk();
    grey = new byte[n];
    for (int i = 0, p = 0; i < n; i++, p += 4) {
      grey[i] = (byte) (255 - (gone(i) ? u(map[p + 2]) : (u(page[p]) * 77 + u(page[p + 1]) * 150 + u(page[p + 2]) * 29) >> 8));
    }
    line = new byte[n];
    straightLines(w, h, 1, w);
    straightLines(h, w, w, 1);
    dottedLines();
    pencil();
    specks();
    grey = null;
    line = null;
    for (int p = 0; p < map.length; p += 4) {
      if (u(map[p]) > 0 && u(map[p]) <= MIDDLE) found[u(map[p + 1]) / 50]++;
      for (int c = 0; c < 3; c++) page[p + c] = (byte) WHITER[u(page[p + c])];
      map[p + 2] = (byte) WHITER[u(map[p + 2])];
    }
  }

  private static int u(byte b) {
    return b & 255;
  }

  private static int round(double v) {
    return (int) Math.floor(v + 0.5);
  }

  private static int max3(int a, int b, int c) {
    return Math.max(a, Math.max(b, c));
  }

  private static int min3(int a, int b, int c) {
    return Math.min(a, Math.min(b, c));
  }

  private int lightest(int p) {
    return max3(u(page[p]), u(page[p + 1]), u(page[p + 2]));
  }

  private int darkest(int p) {
    return min3(u(page[p]), u(page[p + 1]), u(page[p + 2]));
  }

  private boolean gone(int i) {
    int v = u(map[i * 4]);
    return v > 0 && v <= MIDDLE;
  }

  private void evenLight(byte[] rgba) {
    int cell = Math.max(6, round(Math.max(w, h) / 125.0));
    int cw = (w + cell - 1) / cell;
    int ch = (h + cell - 1) / cell;
    int cells = cw * ch;
    double[] paper = new double[cells * 3];
    double[] lum = new double[cells];
    int[] hist = new int[256];
    for (int cy = 0; cy < ch; cy++) {
      for (int cx = 0; cx < cw; cx++) {
        int x1 = Math.min(w, (cx + 1) * cell);
        int y1 = Math.min(h, (cy + 1) * cell);
        Arrays.fill(hist, 0);
        int count = 0;
        for (int y = cy * cell; y < y1; y++) {
          for (int x = cx * cell; x < x1; x++) {
            int p = (y * w + x) * 4;
            hist[(u(rgba[p]) * 77 + u(rgba[p + 1]) * 150 + u(rgba[p + 2]) * 29) >> 8]++;
            count++;
          }
        }
        int cut = 255;
        for (int seen = 0; cut > 0; cut--) {
          seen += hist[cut];
          if (seen * 4 >= count) break;
        }
        double r = 0, g = 0, b = 0;
        int m = 0;
        for (int y = cy * cell; y < y1; y++) {
          for (int x = cx * cell; x < x1; x++) {
            int p = (y * w + x) * 4;
            if ((u(rgba[p]) * 77 + u(rgba[p + 1]) * 150 + u(rgba[p + 2]) * 29) >> 8 < cut) continue;
            r += u(rgba[p]);
            g += u(rgba[p + 1]);
            b += u(rgba[p + 2]);
            m++;
          }
        }
        int i = cy * cw + cx;
        paper[i * 3] = r / m;
        paper[i * 3 + 1] = g / m;
        paper[i * 3 + 2] = b / m;
        lum[i] = (r * 77 + g * 150 + b * 29) / (256.0 * m);
      }
    }
    boolean[] known = new boolean[cells];
    int reach = 12;
    for (int cy = 0; cy < ch; cy++) {
      for (int cx = 0; cx < cw; cx++) {
        double near = 0;
        for (int k = -reach; k <= reach; k++) {
          int x = cx + k;
          int y = cy + k;
          if (x >= 0 && x < cw) near = Math.max(near, lum[cy * cw + x]);
          if (y >= 0 && y < ch) near = Math.max(near, lum[y * cw + cx]);
        }
        known[cy * cw + cx] = lum[cy * cw + cx] > near * 0.74;
      }
    }
    for (int pass = 0; pass < 60; pass++) {
      int left = 0;
      boolean[] next = known.clone();
      for (int cy = 0; cy < ch; cy++) {
        for (int cx = 0; cx < cw; cx++) {
          int i = cy * cw + cx;
          if (known[i]) continue;
          double r = 0, g = 0, b = 0;
          int m = 0;
          for (int y = Math.max(0, cy - 1); y <= Math.min(ch - 1, cy + 1); y++) {
            for (int x = Math.max(0, cx - 1); x <= Math.min(cw - 1, cx + 1); x++) {
              int j = y * cw + x;
              if (!known[j]) continue;
              r += paper[j * 3];
              g += paper[j * 3 + 1];
              b += paper[j * 3 + 2];
              m++;
            }
          }
          if (m == 0) {
            left++;
            continue;
          }
          paper[i * 3] = r / m;
          paper[i * 3 + 1] = g / m;
          paper[i * 3 + 2] = b / m;
          next[i] = true;
        }
      }
      known = next;
      if (left == 0) break;
    }
    for (int pass = 0; pass < 2; pass++) {
      double[] from = paper.clone();
      for (int cy = 0; cy < ch; cy++) {
        for (int cx = 0; cx < cw; cx++) {
          for (int c = 0; c < 3; c++) {
            double sum = 0;
            int m = 0;
            for (int y = Math.max(0, cy - 1); y <= Math.min(ch - 1, cy + 1); y++) {
              for (int x = Math.max(0, cx - 1); x <= Math.min(cw - 1, cx + 1); x++) {
                sum += from[(y * cw + x) * 3 + c];
                m++;
              }
            }
            paper[(cy * cw + cx) * 3 + c] = sum / m;
          }
        }
      }
    }
    double[] row = new double[cw * 3];
    for (int y = 0; y < h; y++) {
      double fy = Math.max(0, Math.min(ch - 1, (y + 0.5) / cell - 0.5));
      int y0 = (int) Math.floor(fy);
      int y1 = Math.min(ch - 1, y0 + 1);
      for (int j = 0; j < cw * 3; j++) row[j] = paper[y0 * cw * 3 + j] * (1 - (fy - y0)) + paper[y1 * cw * 3 + j] * (fy - y0);
      for (int x = 0; x < w; x++) {
        double fx = Math.max(0, Math.min(cw - 1, (x + 0.5) / cell - 0.5));
        int x0 = (int) Math.floor(fx);
        int x1 = Math.min(cw - 1, x0 + 1);
        double t = fx - x0;
        int p = (y * w + x) * 4;
        for (int c = 0; c < 3; c++) {
          double white = row[x0 * 3 + c] * (1 - t) + row[x1 * 3 + c] * t;
          page[p + c] = (byte) Math.min(255, (int) ((u(rgba[p + c]) * 257) / Math.max(20, white)));
        }
        page[p + 3] = (byte) 255;
      }
    }
  }

  /** Joins touching dots of `on` into pieces numbered from 1 in `label`. */
  private int pieces() {
    Arrays.fill(label, 0);
    int count = 0;
    for (int start = 0; start < n; start++) {
      if (on[start] == 0 || label[start] != 0) continue;
      count++;
      int top = 0;
      stack[top++] = start;
      label[start] = count;
      while (top > 0) {
        int i = stack[--top];
        int x = i % w;
        int y1 = i < n - w ? w : 0;
        int x1 = x < w - 1 ? 1 : 0;
        for (int dy = i >= w ? -w : 0; dy <= y1; dy += w) {
          for (int dx = x > 0 ? -1 : 0; dx <= x1; dx++) {
            int j = i + dy + dx;
            if (on[j] == 0 || label[j] != 0) continue;
            label[j] = count;
            stack[top++] = j;
          }
        }
      }
    }
    return count;
  }

  private char[] depth() {
    char[] d = new char[n];
    for (int i = 0; i < n; i++) {
      if (on[i] == 0) continue;
      int x = i % w;
      boolean up = i >= w;
      int a = x > 0 && up ? d[i - w - 1] + 4 : 3;
      int b = up ? d[i - w] + 3 : 3;
      int c = x < w - 1 && up ? d[i - w + 1] + 4 : 3;
      int e = x > 0 ? d[i - 1] + 3 : 3;
      d[i] = (char) Math.min(Math.min(a, b), Math.min(c, e));
    }
    for (int i = n - 1; i >= 0; i--) {
      if (on[i] == 0) continue;
      int x = i % w;
      boolean low = i < n - w;
      int a = x < w - 1 && low ? d[i + w + 1] + 4 : 3;
      int b = low ? d[i + w] + 3 : 3;
      int c = x > 0 && low ? d[i + w - 1] + 4 : 3;
      int e = x < w - 1 ? d[i + 1] + 3 : 3;
      d[i] = (char) Math.min(d[i], Math.min(Math.min(a, b), Math.min(c, e)));
    }
    return d;
  }

  private byte[] colourOf() {
    byte[] sat = new byte[n];
    int reach = Math.max(1, round(Math.max(w, h) / 660.0));
    int[] dark = new int[w];
    int[] red = new int[w];
    int[] blue = new int[w];
    for (int y = 0; y < Math.min(h, reach); y++) addRow(y, 1, dark, red, blue);
    for (int y = 0; y < h; y++) {
      if (y + reach < h) addRow(y + reach, 1, dark, red, blue);
      if (y - reach - 1 >= 0) addRow(y - reach - 1, -1, dark, red, blue);
      int d = 0, r = 0, b = 0;
      for (int x = 0; x < Math.min(w, reach); x++) {
        d += dark[x];
        r += red[x];
        b += blue[x];
      }
      for (int x = 0, p = y * w * 4; x < w; x++, p += 4) {
        if (x + reach < w) {
          d += dark[x + reach];
          r += red[x + reach];
          b += blue[x + reach];
        }
        if (x - reach - 1 >= 0) {
          d -= dark[x - reach - 1];
          r -= red[x - reach - 1];
          b -= blue[x - reach - 1];
        }
        sat[y * w + x] = 255 - darkest(p) < MARK ? 0 : (byte) Math.min(100, (100 * (max3(0, r, b) - min3(0, r, b))) / Math.max(1, d));
      }
    }
    return sat;
  }

  private void addRow(int y, int sign, int[] dark, int[] red, int[] blue) {
    for (int x = 0, p = y * w * 4; x < w; x++, p += 4) {
      dark[x] += sign * (255 - darkest(p));
      red[x] += sign * (u(page[p]) - u(page[p + 1]));
      blue[x] += sign * (u(page[p + 2]) - u(page[p + 1]));
    }
  }

  private void colouredInk() {
    byte[] sat = colourOf();
    for (int i = 0; i < n; i++) on[i] = (byte) (sat[i] >= FAINT ? 1 : 0);
    int count = pieces();
    int size = 6;
    int[] tally = new int[(count + 1) * size];
    char[] deep = depth();
    int wide = round(1.15 * unit * 3);
    for (int i = 0; i < n; i++) {
      int p = i * 4;
      if (on[i] == 0) {
        if (u(page[p + 1]) >= 150) continue;
        int x = i % w;
        if (x > 0 && on[i - 1] != 0) tally[label[i - 1] * size + 5]++;
        if (x < w - 1 && on[i + 1] != 0) tally[label[i + 1] * size + 5]++;
        if (i >= w && on[i - w] != 0) tally[label[i - w] * size + 5]++;
        if (i < n - w && on[i + w] != 0) tally[label[i + w] * size + 5]++;
        continue;
      }
      int at = label[i] * size;
      tally[at]++;
      tally[at + 1] += sat[i];
      if (deep[i] > wide) tally[at + 2]++;
      int top = lightest(p);
      if (u(page[p + 2]) == top) tally[at + 3]++;
      else if (u(page[p]) == top) tally[at + 4]++;
    }
    int[] level = new int[count + 1];
    int[] kind = new int[count + 1];
    int[] mean = new int[count + 1];
    int[] sizes = new int[4 * 101];
    for (int k = 1; k <= count; k++) {
      int at = k * size;
      if (tally[at + 2] * 12L > tally[at]) continue;
      mean[k] = round(tally[at + 1] / (double) tally[at]);
      if (tally[at + 5] * 7L > tally[at] && mean[k] < 32) mean[k] = 0;
      int blue = tally[at + 3];
      int red = tally[at + 4];
      int green = tally[at] - blue - red;
      kind[k] = blue >= red && blue >= green ? BLUE : red >= green ? RED : GREEN;
      if (mean[k] >= 17) sizes[kind[k] * 101 + mean[k]] += tally[at];
    }
    double[] middle = {0, 20, 20, 20};
    for (int k = 1; k < 4; k++) {
      long all = 0;
      for (int v = 0; v <= 100; v++) all += sizes[k * 101 + v];
      if (all < 30 * unit * unit) continue;
      int v = 0;
      for (long seen = 0; v < 100; v++) {
        seen += sizes[k * 101 + v];
        if (seen * 5 >= all) break;
      }
      middle[k] = Math.max(14.5, Math.min(24, v * 0.76));
    }
    for (int k = 1; k <= count; k++) {
      int need = (int) Math.ceil((1.7 - mean[k] / (kind[k] == 0 ? 1 : middle[kind[k]])) / 0.014);
      level[k] = mean[k] > 0 && need <= 100 ? Math.max(1, need) : 0;
    }
    int[] share = new int[4];
    int[] spread = new int[4 * 400];
    for (int i = 0; i < n; i++) {
      int k = on[i] != 0 ? label[i] : 0;
      if (k == 0 || level[k] == 0) continue;
      int least = DENSITY[lightest(i * 4)];
      int c = DENSITY[darkest(i * 4)] - least;
      if (c >= 45) spread[kind[k] * 400 + Math.min(399, (least * 100) / c)]++;
    }
    for (int k = 1; k < 4; k++) {
      long all = 0;
      for (int v = 0; v < 400; v++) all += spread[k * 400 + v];
      int v = 0;
      for (long seen = 0; v < 399; v++) {
        seen += spread[k * 400 + v];
        if (seen * 100 >= all * 62) break;
      }
      share[k] = v;
    }
    int top = 0;
    byte[] left = new byte[n];
    for (int i = 0; i < n; i++) {
      int p = i * 4;
      int k = on[i] != 0 ? label[i] : 0;
      map[p + 2] = (byte) 255;
      map[p + 3] = (byte) 255;
      if (k == 0 || level[k] == 0) continue;
      map[p] = (byte) level[k];
      map[p + 1] = (byte) (kind[k] * 50);
      int c = 0;
      int x = i % w;
      for (int dy = i >= w ? -w : 0; dy <= (i < n - w ? w : 0); dy += w) {
        for (int dx = x > 0 ? -1 : 0; dx <= (x < w - 1 ? 1 : 0); dx++) {
          int q = (i + dy + dx) * 4;
          c = Math.max(c, DENSITY[darkest(q)] - DENSITY[lightest(q)]);
        }
      }
      int rest = DENSITY[lightest(p)] - (c * share[kind[k]]) / 100;
      left[i] = (byte) (rest > 0 ? LIGHT[Math.min(1023, rest)] : 255);
    }
    for (int i = 0; i < n; i++) on[i] = (byte) (map[i * 4] == 0 && u(page[i * 4 + 1]) < 200 ? 1 : 0);
    int plain = pieces();
    int[] area = new int[plain + 1];
    int[] touch = new int[plain + 1];
    for (int i = 0; i < n; i++) {
      if (on[i] == 0) continue;
      area[label[i]]++;
      int x = i % w;
      int j = x > 0 && map[(i - 1) * 4] != 0 ? i - 1 : x < w - 1 && map[(i + 1) * 4] != 0 ? i + 1 : i >= w && map[(i - w) * 4] != 0 ? i - w : i < n - w && map[(i + w) * 4] != 0 ? i + w : -1;
      if (j >= 0) touch[label[i]] = j;
    }
    int crumb = round(0.16 * unit * unit);
    for (int i = 0; i < n; i++) {
      if (on[i] == 0) continue;
      int k = label[i];
      if (touch[k] != 0 && area[k] < crumb) {
        map[i * 4] = map[touch[k] * 4];
        map[i * 4 + 1] = map[touch[k] * 4 + 1];
      } else stack[top++] = i;
    }
    while (top > 0) {
      int i = stack[--top];
      int x = i % w;
      for (int dy = i >= w ? -w : 0; dy <= (i < n - w ? w : 0); dy += w) {
        for (int dx = x > 0 ? -1 : 0; dx <= (x < w - 1 ? 1 : 0); dx++) {
          int j = i + dy + dx;
          if (map[j * 4] == 0 || u(map[j * 4 + 2]) < 255 || u(left[j]) >= ((map[i * 4] != 0 ? u(left[i]) : u(page[i * 4 + 1])) < 115 ? 210 : 170)) continue;
          map[j * 4 + 2] = left[j];
          if (u(left[j]) < 170) stack[top++] = j;
        }
      }
    }
  }

  /** What straightLines() is working on, for middleAt(). */
  private int across, sa, sb, thick, limit, size;

  private boolean dark(int a, int b) {
    if (b < 0 || b >= across) return false;
    int i = a * sa + b * sb;
    return u(grey[i]) >= 20 && !gone(i);
  }

  private double middleAt(int a, double b) {
    int r = round(b);
    int at = -1;
    for (int k = 0; k <= 2 && at < 0; k++) at = dark(a, r - k) ? r - k : dark(a, r + k) ? r + k : -1;
    if (at < 0) {
      for (int k = -1; k <= 1; k++) if (r + k >= 0 && r + k < across && gone(a * sa + (r + k) * sb)) return -2;
      return -1;
    }
    int lo = at;
    int hi = at;
    while (at - lo <= thick && dark(a, lo - 1)) lo--;
    while (hi - at <= thick && dark(a, hi + 1)) hi++;
    size = hi - lo + 1;
    if (size > limit) return -2;
    double sum = 0;
    double mass = 0;
    for (int k = lo; k <= hi; k++) {
      int g = u(grey[a * sa + k * sb]);
      sum += k * (double) g;
      mass += g;
    }
    return sum / mass;
  }

  private void straightLines(int along, int acrossHere, int stepAlong, int stepAcross) {
    across = acrossHere;
    sa = stepAlong;
    sb = stepAcross;
    thick = Math.max(3, round(0.95 * unit));
    size = 0;
    limit = thick;
    int seed = Math.max(12, round(3.2 * unit));
    int gapMax = round(26 * unit);
    int need = round(20 * unit);
    double keep = 1 - 1 / (45 * unit);
    double[] ys = new double[along];
    byte[] ok = new byte[along];
    double[] shape = new double[9];
    for (int b = 0; b < across; b++) {
      int run = 0;
      for (int a = 0; a <= along; a++) {
        if (a < along && dark(a, b) && line[a * sa + b * sb] == 0) {
          run++;
          continue;
        }
        int length = run;
        run = 0;
        if (length < seed) continue;
        int start = a - 1 - (length >> 1);
        limit = thick;
        double y0 = middleAt(start, b);
        for (int k = 3; k <= 7 && y0 < 0; k += 2) {
          start = a - 1 - length / k;
          y0 = middleAt(start, b);
        }
        if (y0 < 0) continue;
        int wide = 0;
        int seen = 0;
        for (int x = a - length; x < a; x++) {
          if (middleAt(x, b) < 0) continue;
          wide += size;
          seen++;
        }
        limit = Math.min(thick, (int) Math.floor(wide / (double) seen + 1.6));
        if (line[start * sa + round(y0) * sb] != 0) continue;
        int from = start;
        int to = start;
        double weight = 0, mx = start, my = y0, sxx = 0, sxy = 0;
        for (int pass = 0; pass < 4; pass++) {
          int way = pass % 2 == 1 ? -1 : 1;
          int gap = 0;
          int paper = 0;
          int end = start;
          for (int x = start; x >= 0 && x < along; x += way) {
            double y = my + (sxy / (sxx + 300)) * (x - mx);
            if (y < 0 || y >= across) break;
            double m = middleAt(x, y);
            ys[x] = y;
            if (m >= 0 && Math.abs(m - y) < 1.5) {
              weight = weight * keep + 1;
              sxx *= keep;
              sxy *= keep;
              double dx = x - mx;
              mx += dx / weight;
              sxy += dx * (m - my);
              sxx += dx * (x - mx);
              my += (m - my) / weight;
              ok[x] = 1;
              end = x;
              gap = 0;
              paper = 0;
              continue;
            }
            // At the very edge of the page y can round to one past the last row, where nothing is rubbed out.
            int at = x * sa + round(y) * sb;
            ok[x] = (byte) (at < n && gone(at) ? 2 : 0);
            gap++;
            if (m == -1) paper++;
            if (paper > 5 || gap > gapMax) break;
          }
          if (way < 0) from = end;
          else to = end;
        }
        int good = 0;
        int inked = 0;
        for (int x = from; x <= to; x++) {
          if (ok[x] == 1) good++;
          else if (ok[x] == 2) inked++;
        }
        int reach = to - from + 1;
        if (reach < need || good < need * 0.6 || good * 2 < reach - inked) continue;
        Arrays.fill(shape, 0);
        for (int x = from; x <= to; x++) {
          if (ok[x] != 1) continue;
          int m = round(ys[x]);
          for (int k = -4; k <= 4; k++) if (m + k >= 0 && m + k < across) shape[k + 4] += u(grey[x * sa + (m + k) * sb]);
        }
        for (int x = from; x <= to; x++) {
          int m = round(ys[x]);
          for (int k = -4; k <= 4; k++) {
            int g = Math.min(230, round((shape[k + 4] * 1.15) / good));
            if (g < 12 || m + k < 0 || m + k >= across) continue;
            int i = x * sa + (m + k) * sb;
            line[i] = (byte) Math.max(u(line[i]), g);
            if (map[i * 4] != 0) map[i * 4 + 2] = (byte) Math.min(u(map[i * 4 + 2]), 255 - g);
          }
        }
      }
    }
  }

  /** The dot of a printed row nearest to a place, or 0. */
  private int dotAt(double x, double y, double rx, double ry, byte[] dot, double[] spot) {
    double best = Double.POSITIVE_INFINITY;
    int found = 0;
    for (int yy = Math.max(0, round(y - ry)); yy <= Math.min(h - 1, y + ry); yy++) {
      for (int xx = Math.max(0, round(x - rx)); xx <= Math.min(w - 1, x + rx); xx++) {
        int k = label[yy * w + xx];
        if (k == 0 || dot[k] != 1) continue;
        double far = Math.abs(spot[k * 3 + 1] - x) + Math.abs(spot[k * 3 + 2] - y);
        if (far < best) {
          best = far;
          found = k;
        }
      }
    }
    return found;
  }

  private void dottedLines() {
    for (int i = 0; i < n; i++) on[i] = (byte) (u(grey[i]) >= 28 && !gone(i) && line[i] == 0 ? 1 : 0);
    int count = pieces();
    int[] box = new int[(count + 1) * 4];
    double[] spot = new double[(count + 1) * 3];
    for (int i = 0; i < n; i++) {
      int k = label[i];
      if (k == 0) continue;
      int x = i % w;
      int y = (i - x) / w;
      int at = k * 4;
      int g = u(grey[i]);
      if (spot[k * 3] == 0) {
        box[at] = box[at + 1] = x;
        box[at + 2] = y;
      }
      box[at] = Math.min(box[at], x);
      box[at + 1] = Math.max(box[at + 1], x);
      box[at + 3] = y;
      spot[k * 3] += g;
      spot[k * 3 + 1] += g * (double) x;
      spot[k * 3 + 2] += g * (double) y;
    }
    byte[] dot = new byte[count + 1];
    int widest = Math.max(4, round(0.85 * unit));
    for (int k = 1; k <= count; k++) {
      spot[k * 3 + 1] /= spot[k * 3];
      spot[k * 3 + 2] /= spot[k * 3];
      if (box[k * 4 + 1] - box[k * 4] < widest && box[k * 4 + 3] - box[k * 4 + 2] < widest) dot[k] = 1;
    }
    double near = Math.max(1.5, 0.3 * unit);
    double[] xs = new double[w + 1];
    double[] ys = new double[w + 1];
    int[] ids = new int[w + 1];
    for (int first = 1; first <= count; first++) {
      if (dot[first] != 1) continue;
      double x0 = spot[first * 3 + 1];
      double y0 = spot[first * 3 + 2];
      int second = 0;
      for (double d = 0.6 * unit; d < 3.6 * unit && second == 0; d++) {
        second = dotAt(x0 + d, y0, 0.5, near, dot, spot);
        if (second == first) second = 0;
      }
      if (second == 0) continue;
      double pitch = spot[second * 3 + 1] - x0;
      double slope = 0;
      int size = 0;
      int real = 1;
      ids[size] = first;
      xs[size] = x0;
      ys[size++] = y0;
      double x = x0;
      double y = y0;
      int lastReal = 0;
      while (size < w) {
        double px = x + pitch;
        double py = y + slope * pitch;
        if (px >= w - 1 || py < 0 || py >= h - 1) break;
        int k = dotAt(px, py, near, near, dot, spot);
        if (k != 0 && k != ids[size - 1]) {
          x = spot[k * 3 + 1];
          y = spot[k * 3 + 2];
          real++;
          int steps = size - lastReal;
          int back = Math.max(0, size - 12);
          pitch = (x - xs[back]) / (size - back);
          if (size > 3) slope = (y - ys[back]) / (x - xs[back]);
          for (int g = 1; g < steps; g++) {
            xs[lastReal + g] = xs[lastReal] + ((x - xs[lastReal]) * g) / steps;
            ys[lastReal + g] = ys[lastReal] + ((y - ys[lastReal]) * g) / steps;
          }
          lastReal = size;
        } else {
          boolean covered = false;
          for (int yy = Math.max(0, round(py) - 1); yy <= Math.min(h - 1, round(py) + 1); yy++) {
            int i = yy * w + round(px);
            if (u(grey[i]) >= 28 || gone(i)) covered = true;
          }
          if (!covered || (size - lastReal) * pitch > 26 * unit) break;
          x = px;
          y = py;
        }
        ids[size] = k;
        xs[size] = x;
        ys[size++] = y;
      }
      if (real < 8) continue;
      size = lastReal + 1;
      double dark = 0;
      for (int a = 0; a < size; a++) {
        int k = ids[a];
        if (k == 0) continue;
        dot[k] = 2;
        dark += spot[k * 3];
      }
      dark /= real;
      for (int a = 0; a < size; a++) {
        int k = ids[a];
        if (k != 0) {
          for (int yy = box[k * 4 + 2]; yy <= box[k * 4 + 3]; yy++) {
            for (int xx = box[k * 4]; xx <= box[k * 4 + 1]; xx++) if (label[yy * w + xx] == k) line[yy * w + xx] = grey[yy * w + xx];
          }
          continue;
        }
        double r = 0.19 * unit;
        double top = Math.min(215, dark / (Math.PI * (r + 0.5) * (r + 0.5)));
        for (int yy = Math.max(0, (int) Math.floor(ys[a] - r - 1)); yy <= Math.min(h - 1, ys[a] + r + 1); yy++) {
          for (int xx = Math.max(0, (int) Math.floor(xs[a] - r - 1)); xx <= Math.min(w - 1, xs[a] + r + 1); xx++) {
            int g = round(top * Math.max(0, Math.min(1, r + 0.9 - Math.sqrt((xx - xs[a]) * (xx - xs[a]) + (yy - ys[a]) * (yy - ys[a])))));
            int i = yy * w + xx;
            if (g < 12 || u(line[i]) >= g) continue;
            line[i] = (byte) g;
            if (map[i * 4] != 0) map[i * 4 + 2] = (byte) Math.min(u(map[i * 4 + 2]), 255 - g);
          }
        }
      }
    }
  }

  /** Every piece of a picture of strokes: its size, darkness, stroke width and place. */
  private final class Strokes {
    final int[] area, dark;
    final double[] wide, x, y;

    Strokes(byte[] mark, int[] of, int count) {
      area = new int[count + 1];
      double[] mass = new double[count + 1];
      double[] ridge = new double[count + 1];
      int[] middle = new int[count + 1];
      x = new double[count + 1];
      y = new double[count + 1];
      int[] steps = new int[(count + 1) * 32];
      for (int i = w; i < n - w; i++) {
        if (mark[i] == 0) continue;
        int k = of[i];
        int g = u(grey[i]);
        area[k]++;
        mass[k] += g;
        x[k] += i % w;
        y[k] += i / w;
        if ((g >= u(grey[i - 1]) && g > u(grey[i + 1])) || (g >= u(grey[i - w]) && g > u(grey[i + w]))) {
          ridge[k] += g;
          middle[k]++;
          steps[k * 32 + (g >> 3)]++;
        }
      }
      dark = new int[count + 1];
      wide = new double[count + 1];
      for (int k = 1; k <= count; k++) {
        if (area[k] == 0) continue;
        x[k] /= area[k];
        y[k] /= area[k];
        wide[k] = mass[k] / Math.max(1, ridge[k]);
        int seen = 0;
        for (int s = 31; s >= 0; s--) {
          int here = steps[k * 32 + s];
          if ((seen + here) * 7L >= middle[k] && here > 0) {
            dark[k] = round(s * 8 + 8 - (8 * (middle[k] / 7.0 - seen)) / here);
            break;
          }
          seen += here;
        }
      }
    }
  }

  private double[] printDarkness(Strokes score, int count, double small) {
    double[] tally = new double[WIDTHS * 256];
    for (int k = 1; k <= count; k++) {
      if (score.area[k] >= small) tally[Math.min(WIDTHS - 1, round(score.wide[k] * 5)) * 256 + score.dark[k]] += score.area[k];
    }
    double[] full = new double[WIDTHS];
    Arrays.fill(full, 60);
    for (int b = 1; b < WIDTHS; b++) {
      double all = 0;
      for (int v = 0; v < 256; v++) all += tally[b * 256 + v];
      if (all < 8 * unit * unit) continue;
      int dark = 255;
      for (double seen = 0; dark > 0; dark--) {
        seen += tally[b * 256 + dark];
        if (seen * 100 >= all * 15) break;
      }
      for (int j = 0; j < WIDTHS; j++) full[j] = Math.max(full[j], j >= b ? dark : dark * StrictMath.pow(j / (double) b, 1.7));
    }
    return full;
  }

  private static int shareOf(double[] full, int dark, double wide) {
    return Math.min(149, round((100 * dark) / full[Math.min(WIDTHS - 1, round(wide * 5))]));
  }

  private static int levelOf(int share, int pencilEnd, int highest) {
    int need = (int) Math.ceil(share <= pencilEnd ? 50 * (share / (double) pencilEnd - 0.5) * 2 : 50 + (50 * (share - pencilEnd)) / (double) (highest - pencilEnd));
    return need > 100 ? 0 : Math.max(1, need);
  }

  private void pencil() {
    byte[] mark = new byte[n];
    for (int i = 0; i < n; i++) mark[i] = (byte) (u(grey[i]) >= 28 && !gone(i) && line[i] == 0 ? 1 : 0);
    int closeX = round(1.65 * unit);
    int closeY = round(0.6 * unit);
    System.arraycopy(mark, 0, on, 0, n);
    for (int y = 0; y < h; y++) {
      int last = -n;
      for (int x = 0; x < w; x++) {
        if (mark[y * w + x] == 0) continue;
        if (x - last <= closeX) for (int k = last + 1; k < x; k++) on[y * w + k] = 1;
        last = x;
      }
    }
    for (int x = 0; x < w; x++) {
      int last = -n;
      for (int y = 0; y < h; y++) {
        if (on[y * w + x] == 0) continue;
        if (y - last <= closeY) for (int k = last + 1; k < y; k++) on[k * w + x] = 2;
        last = y;
      }
    }
    int words = pieces();
    int[] word = label.clone();
    Strokes score = new Strokes(mark, word, words);
    double mm = unit * unit;
    double small = 0.55 * unit * unit;
    double[] full = printDarkness(score, words, small);

    double[] spread = new double[160];
    for (int k = 1; k <= words; k++) if (score.area[k] >= small) spread[shareOf(full, score.dark[k], score.wide[k])] += score.area[k];
    int pencilEnd = 54;
    double best = Double.POSITIVE_INFINITY;
    double below = 0;
    for (int v = 0; v <= 87; v++) {
      below += spread[v];
      if (v < 62 || below < (120 + Math.max(0, v - 66) * 25) * mm) continue;
      double sum = 30 * v * mm;
      for (int k = -4; k <= 4; k++) sum += spread[v + k] * (5 - Math.abs(k));
      if (sum < best) {
        best = sum;
        pencilEnd = v;
      }
    }
    int highest = Math.max(92, pencilEnd + 8);

    int[] level = new int[words + 1];
    int[] rows = new int[words];
    int many = 0;
    for (int k = 1; k <= words; k++) {
      if (score.area[k] >= small) level[k] = levelOf(shareOf(full, score.dark[k], score.wide[k]), pencilEnd, highest);
      else if (score.area[k] > 0) rows[many++] = k;
    }
    for (int a = 0; a < many; a++) {
      int k = rows[a];
      int like = 0;
      for (int way = -1; way <= 1; way += 2) {
        for (int b = a + way; b >= 0 && b < many && like < 3; b += way) {
          double dy = Math.abs(score.y[rows[b]] - score.y[k]);
          if (dy > 1.2 * unit) break;
          if (dy <= 0.4 * unit && Math.abs(score.x[rows[b]] - score.x[k]) < 5 * unit) like++;
        }
      }
      if (like >= 3) continue;
      int near = round(1.8 * unit);
      double nearest = near + 1;
      for (int y = Math.max(0, round(score.y[k]) - near); y <= Math.min(h - 1, score.y[k] + near); y++) {
        for (int x = Math.max(0, round(score.x[k]) - near); x <= Math.min(w - 1, score.x[k] + near); x++) {
          int other = word[y * w + x];
          if (other == 0 || score.area[other] < small) continue;
          double far = Math.max(Math.abs(x - score.x[k]), Math.abs(y - score.y[k]));
          if (far < nearest) {
            nearest = far;
            level[k] = level[other];
          }
        }
      }
    }

    Arrays.fill(on, (byte) 0);
    int core = Math.min(250, round((pencilEnd * 1.1 * full[WIDTHS - 1]) / 100));
    int round = Math.max(1, round(0.3 * unit));
    for (int i = 0; i < n; i++) if (mark[i] == 0 || level[word[i]] == 0) on[i] = mark[i];
    for (int i = 0; i < n; i++) {
      if (mark[i] == 0 || u(grey[i]) < core) continue;
      int x = i % w;
      int y = (i - x) / w;
      for (int yy = Math.max(0, y - round); yy <= Math.min(h - 1, y + round); yy++) {
        for (int xx = Math.max(0, x - round); xx <= Math.min(w - 1, x + round); xx++) on[yy * w + xx] = 0;
      }
    }
    int bits = pieces();
    Strokes bit = new Strokes(on, label, bits);
    int[] bitLevel = new int[bits + 1];
    for (int k = 1; k <= bits; k++) {
      if (bit.area[k] >= 2.2 * unit * unit && bit.wide[k] >= 2.2) bitLevel[k] = levelOf(shareOf(full, bit.dark[k], bit.wide[k]), pencilEnd, highest);
    }

    int top = 0;
    byte grey50 = (byte) (PENCIL * 50);
    for (int i = 0; i < n; i++) {
      if (mark[i] == 0) continue;
      int lv = level[word[i]];
      if (lv == 0 && on[i] != 0) lv = bitLevel[label[i]];
      if (lv == 0 || (map[i * 4] != 0 && u(map[i * 4]) < lv)) continue;
      map[i * 4] = (byte) lv;
      map[i * 4 + 1] = grey50;
      map[i * 4 + 2] = (byte) 255;
      stack[top++] = i;
    }
    for (int pass = 0, from = 0; pass < 3; pass++) {
      int until = top;
      for (; from < until; from++) {
        int i = stack[from];
        int x = i % w;
        for (int dy = i >= w ? -w : 0; dy <= (i < n - w ? w : 0); dy += w) {
          for (int dx = x > 0 ? -1 : 0; dx <= (x < w - 1 ? 1 : 0); dx++) {
            int j = i + dy + dx;
            if (gone(j) || map[j * 4 + 1] == grey50 || mark[j] != 0) continue;
            if (line[j] != 0 ? u(grey[j]) < u(line[j]) + 14 : pass > 1 || u(grey[j]) < 6) continue;
            map[j * 4] = map[i * 4];
            map[j * 4 + 1] = grey50;
            map[j * 4 + 2] = (byte) (255 - u(line[j]));
            stack[top++] = j;
          }
        }
      }
    }
  }

  private void specks() {
    for (int i = 0; i < n; i++) on[i] = (byte) (line[i] == 0 && (gone(i) ? u(map[i * 4 + 2]) : u(page[i * 4 + 1])) < 225 ? 1 : 0);
    int count = pieces();
    int[] area = new int[count + 1];
    int[] touch = new int[count + 1];
    Arrays.fill(touch, -1);
    for (int i = 0; i < n; i++) {
      int k = label[i];
      if (k == 0) continue;
      area[k]++;
      int x = i % w;
      for (int dy = i >= w ? -w : 0; dy <= (i < n - w ? w : 0); dy += w) {
        for (int dx = x > 0 ? -1 : 0; dx <= (x < w - 1 ? 1 : 0); dx++) {
          int j = i + dy + dx;
          if (line[j] != 0) area[k] = Math.max(area[k], n);
          else if (on[j] == 0 && gone(j)) touch[k] = j;
        }
      }
    }
    int most = round(0.36 * unit * unit);
    for (int i = 0; i < n; i++) {
      int k = label[i];
      if (k == 0 || area[k] > most || touch[k] < 0) continue;
      map[i * 4] = map[touch[k] * 4];
      map[i * 4 + 1] = map[touch[k] * 4 + 1];
      map[i * 4 + 2] = (byte) 255;
    }
  }
}
