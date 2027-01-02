package expo.modules.thermalprinter;

import java.util.Arrays;

/**
 * Turns a page of text into dots so that every stroke survives. One grey level for the whole page lost the thin parts of
 * letters, broke up coloured words and left almost nothing of a scan. Here each small area is judged between its own
 * paper and its own ink. Areas filled with one grey (table headings) stay paper, or the words on them would drown.
 * The website does exactly the same (A4 web/src/lib/printer/clear-text.ts): change both together.
 * Plain Java without Android, so the two can be compared on a computer (scripts/printer-sdk/clear-text).
 */
final class ClearText {
  private ClearText() {}

  /** Ink and paper must differ by this much before an area counts as having words in it. */
  private static final int LEAST_CONTRAST = 50;
  /** Darker "paper" than this is a picture or a dark background, not paper. */
  private static final int DARKEST_PAPER = 140;
  private static final int FLAT = 12;
  /** A thin stroke must be this much darker than the dots on both sides of it. */
  private static final int RIDGE = 30;

  /** `grey` has one byte per dot, 0 black to 255 white. The result has 1 where a dot prints. */
  static byte[] dots(byte[] grey, int w, int h, int threshold) {
    byte[] out = new byte[w * h];
    int block = Math.max(4, Math.round(w * 2 / 208f));
    int cols = (w + block - 1) / block;
    int rows = (h + block - 1) / block;
    long[] sums = new long[cols * rows];
    int[] counts = new int[cols * rows];
    int[] darkest = new int[cols * rows];
    Arrays.fill(darkest, 255);
    for (int y = 0; y < h; y++) {
      for (int x = 0, i = y * w, at = y / block * cols; x < w; x++, i++) {
        int v = grey[i] & 255;
        int b = at + x / block;
        sums[b] += v;
        counts[b]++;
        if (v < darkest[b]) darkest[b] = v;
      }
    }
    // Paper: the average of the dots that are lighter than the block's own average.
    long[] lightSums = new long[cols * rows];
    int[] lightCounts = new int[cols * rows];
    for (int y = 0; y < h; y++) {
      for (int x = 0, i = y * w, at = y / block * cols; x < w; x++, i++) {
        int v = grey[i] & 255;
        int b = at + x / block;
        if ((long) v * counts[b] >= sums[b]) {
          lightSums[b] += v;
          lightCounts[b]++;
        }
      }
    }
    int share = Math.max(500, Math.min(680, 580 + (threshold - 128) * 2));
    int[] limits = new int[cols * rows];
    int[] papers = new int[cols * rows];
    for (int r = 0; r < rows; r++) {
      for (int c = 0; c < cols; c++) {
        long sum = 0;
        long count = 0;
        int ink = 255;
        for (int rr = Math.max(0, r - 1); rr <= Math.min(rows - 1, r + 1); rr++) {
          for (int cc = Math.max(0, c - 1); cc <= Math.min(cols - 1, c + 1); cc++) {
            int b = rr * cols + cc;
            sum += lightSums[b];
            count += lightCounts[b];
            ink = Math.min(ink, darkest[b]);
          }
        }
        int paper = (int) (sum / count);
        papers[r * cols + c] = paper;
        if (paper >= DARKEST_PAPER && paper - ink >= LEAST_CONTRAST) limits[r * cols + c] = ink + (paper - ink) * share / 1000;
      }
    }
    for (int y = 0; y < h; y++) {
      for (int x = 0, i = y * w, at = y / block * cols; x < w; x++, i++) {
        int v = grey[i] & 255;
        if (v < limits[at + x / block]) out[i] = 2;
      }
    }
    byte[] fill = fills(grey, w, h);
    for (int i = 0; i < out.length; i++) out[i] = (byte) ((grey[i] & 255) < threshold || (out[i] == 2 && fill[i] == 0) ? 1 : 0);
    // Strokes thinner than a dot are only pale grey. Beside black words the limit above is too strict for them, and the
    // lines of a table vanished under the words: whatever is darker than both its sides is a stroke.
    byte[] thin = new byte[w * h];
    for (int y = 0; y < h; y++) {
      for (int x = 0, i = y * w, at = y / block * cols; x < w; x++, i++) {
        int paper = papers[at + x / block];
        if (out[i] == 1 || fill[i] != 0 || paper < DARKEST_PAPER || paper - (grey[i] & 255) < LEAST_CONTRAST) continue;
        if (ridge(grey, out, i, w, y, h)) thin[i] |= 1;
        if (ridge(grey, out, i, 1, x, w)) thin[i] |= 2;
      }
    }
    for (int i = 0; i < out.length; i++) if (thin[i] != 0) out[i] = 1;
    // The small dots of a 300 dpi head print pale when they fire only once or twice: a flat stroke is made at least three
    // dots high (each row is a cold start), an upright one at least two dots wide.
    if (w > 2000) {
      for (int pass = 0; pass < 2; pass++) {
        for (int y = 0; y < h; y++) {
          for (int x = 0, i = y * w; x < w; x++, i++) {
            if (out[i] == 1) thicken(grey, out, i, w, y, h, 2);
          }
        }
        for (int i = 0; i < out.length; i++) if (out[i] == 3) out[i] = 1;
      }
      for (int y = 0; y < h; y++) {
        for (int x = 0, i = y * w; x < w; x++, i++) {
          if (out[i] == 1) thicken(grey, out, i, 1, x, w, 1);
        }
      }
      for (int i = 0; i < out.length; i++) if (out[i] == 3) out[i] = 1;
    }
    pictures(grey, out, fill, w, h, block, cols, rows, counts);
    return out;
  }

  /** Whether this dot is the darkest across a thin stroke. `step` goes across it, `pos` of `length` is where it stands. */
  private static boolean ridge(byte[] grey, byte[] out, int i, int step, int pos, int length) {
    if (pos < 1 || pos + 1 >= length || out[i - step] == 1 || out[i + step] == 1) return false;
    int v = grey[i] & 255;
    if ((grey[i - step] & 255) < v || (grey[i + step] & 255) <= v) return false;
    int before = 0;
    int after = 0;
    for (int n = 1; n <= 3; n++) {
      if (pos - n >= 0) before = Math.max(before, grey[i - n * step] & 255);
      if (pos + n < length) after = Math.max(after, grey[i + n * step] & 255);
    }
    return before - v >= RIDGE && after - v >= RIDGE;
  }

  /** Gives a stroke of at most `most` dots one more (3), on its darker side, where at least two white dots stay beyond it. */
  private static void thicken(byte[] grey, byte[] out, int i, int step, int pos, int length, int most) {
    if (pos < 3 || pos + most + 2 >= length || out[i - step] != 0) return;
    int last = i;
    int size = 1;
    while (size <= most && out[last + step] == 1) {
      last += step;
      size++;
    }
    if (size > most || out[last + step] != 0) return;
    boolean back = out[i - 2 * step] == 0 && out[i - 3 * step] == 0;
    boolean on = out[last + 2 * step] == 0 && (pos + size + 2 >= length || out[last + 3 * step] == 0);
    if (back && (!on || (grey[i - step] & 255) < (grey[last + step] & 255))) out[i - step] = 3;
    else if (on) out[last + step] = 3;
  }

  /** Photos on a page of text become fine dots instead of black blots. Only on clean white pages: a scan is all greys. */
  private static void pictures(byte[] grey, byte[] out, byte[] fill, int w, int h, int block, int cols, int rows, int[] counts) {
    int white = 0;
    int[] inked = new int[cols * rows];
    int[] middle = new int[cols * rows];
    int[] levels = new int[cols * rows * 32];
    for (int y = 0; y < h; y++) {
      for (int x = 0, i = y * w, at = y / block * cols; x < w; x++, i++) {
        int v = grey[i] & 255;
        if (v >= 250) white++;
        else inked[at + x / block]++;
        levels[(at + x / block) * 32 + (v >> 3)]++;
        if (v > 30 && v < 225 && fill[i] == 0) middle[at + x / block]++;
      }
    }
    if (white < out.length / 100 * 40) return;
    // One even colour over much of the area: a coloured box, maybe with words on it. 1 = dark, 2 = light.
    byte[] box = new byte[cols * rows];
    int[] near = new int[32];
    for (int r = 0; r < rows; r++) {
      for (int c = 0; c < cols; c++) {
        Arrays.fill(near, 0);
        int all = 0;
        for (int rr = Math.max(0, r - 1); rr <= Math.min(rows - 1, r + 1); rr++) {
          for (int cc = Math.max(0, c - 1); cc <= Math.min(cols - 1, c + 1); cc++) {
            int b = rr * cols + cc;
            all += counts[b];
            for (int k = 0; k < 31; k++) near[k] += levels[b * 32 + k];
          }
        }
        for (int k = 0; k < 30; k++) {
          if ((near[k] + near[k + 1]) * 100 > all * 35) box[r * cols + c] = (byte) (k >= 17 ? 2 : Math.max(1, box[r * cols + c]));
        }
      }
    }
    // Starts where greys fill 10 mm, and takes in everything next to it that has no paper in it. Light boxes stay out.
    boolean[] photo = new boolean[cols * rows];
    int[] queue = new int[cols * rows];
    int size = 0;
    for (int r = 2; r + 2 < rows; r++) {
      for (int c = 2; c + 2 < cols; c++) {
        int sum = 0;
        for (int rr = r - 2; rr <= r + 2; rr++) for (int cc = c - 2; cc <= c + 2; cc++) sum += middle[rr * cols + cc];
        if (sum < 25 * block * block / 100 * 65 || box[r * cols + c] != 0) continue;
        photo[r * cols + c] = true;
        queue[size++] = r * cols + c;
      }
    }
    if (size == 0) return;
    for (int done = 0; done < size; done++) {
      int r = queue[done] / cols;
      int c = queue[done] % cols;
      for (int rr = Math.max(0, r - 1); rr <= Math.min(rows - 1, r + 1); rr++) {
        for (int cc = Math.max(0, c - 1); cc <= Math.min(cols - 1, c + 1); cc++) {
          int b = rr * cols + cc;
          if (photo[b] || box[b] == 2 || inked[b] * 10 < counts[b] * 9) continue;
          photo[b] = true;
          queue[size++] = b;
        }
      }
    }
    // Its edge blocks are partly paper.
    for (int k = 0, full = size; k < full; k++) {
      int r = queue[k] / cols;
      int c = queue[k] % cols;
      for (int rr = Math.max(0, r - 1); rr <= Math.min(rows - 1, r + 1); rr++) {
        for (int cc = Math.max(0, c - 1); cc <= Math.min(cols - 1, c + 1); cc++) if (box[rr * cols + cc] != 2) photo[rr * cols + cc] = true;
      }
    }
    int[] now = new int[w + 2];
    int[] next = new int[w + 2];
    for (int y = 0; y < h; y++) {
      Arrays.fill(next, 0);
      for (int x = 0, i = y * w, at = y / block * cols; x < w; x++, i++) {
        int v = grey[i] & 255;
        if (!photo[at + x / block]) continue;
        out[i] = 0;
        if (v >= 250) continue;
        // Lighter than it looks on a screen: dots grow on thermal paper.
        int value = (v + (255 - v) / 4) * 16 + now[x + 1];
        boolean black = value < 2048;
        if (black) out[i] = 1;
        int error = (value - (black ? 0 : 4080)) >> 4;
        now[x + 2] += error * 7;
        next[x] += error * 3;
        next[x + 1] += error * 5;
        next[x + 2] += error;
      }
      int[] swap = now;
      now = next;
      next = swap;
    }
  }

  /** The grey of evenly filled areas (3 mm or more both ways) for every dot in them, 0 for all other dots. */
  private static byte[] fills(byte[] grey, int w, int h) {
    byte[] fill = new byte[w * h];
    int tile = Math.max(3, Math.round(w * 1.5f / 208f));
    int cols = w / tile;
    int rows = h / tile;
    if (cols < 2 || rows < 2) return fill;
    int[] low = new int[cols * rows];
    int[] high = new int[cols * rows];
    Arrays.fill(low, 255);
    for (int y = 0; y < rows * tile; y++) {
      for (int x = 0, i = y * w, at = y / tile * cols; x < cols * tile; x++, i++) {
        int v = grey[i] & 255;
        int t = at + x / tile;
        if (v < low[t]) low[t] = v;
        if (v > high[t]) high[t] = v;
      }
    }
    boolean[] flat = new boolean[cols * rows];
    for (int r = 0; r + 1 < rows; r++) {
      for (int c = 0; c + 1 < cols; c++) {
        int t = r * cols + c;
        int min = Math.min(Math.min(low[t], low[t + 1]), Math.min(low[t + cols], low[t + cols + 1]));
        int max = Math.max(Math.max(high[t], high[t + 1]), Math.max(high[t + cols], high[t + cols + 1]));
        if (max - min <= FLAT) flat[t] = flat[t + 1] = flat[t + cols] = flat[t + cols + 1] = true;
      }
    }
    // The even grey of each filled area, carried on over the dots around it (0 = none): along the rows, along the
    // columns, and along the rows again for the corners.
    for (int y = 0; y < h; y++) {
      for (int x = 0, i = y * w; x < w; x++, i++) {
        if (isFlat(flat, cols, rows, tile, x, y)) fill[i] = (byte) Math.max(1, grey[i] & 255);
      }
    }
    int far = tile + 2;
    for (int pass = 0; pass < 3; pass++) {
      boolean across = pass != 1;
      int lines = across ? h : w;
      int length = across ? w : h;
      int step = across ? 1 : w;
      for (int n = 0; n < lines; n++) {
        int start = across ? n * w : n;
        carry(grey, fill, start, step, length, far);
        carry(grey, fill, start + (length - 1) * step, -step, length, far);
      }
    }
    return fill;
  }

  private static void carry(byte[] grey, byte[] fill, int start, int step, int length, int far) {
    int level = 0;
    int left = 0;
    for (int n = 0, i = start; n < length; n++, i += step) {
      int here = fill[i] & 255;
      if (here != 0) {
        level = here;
        left = far;
      } else if (left > 0 && Math.abs((grey[i] & 255) - level) <= FLAT) {
        fill[i] = (byte) level;
        left--;
      } else {
        left = 0;
      }
    }
  }

  private static boolean isFlat(boolean[] flat, int cols, int rows, int tile, int x, int y) {
    int c = x / tile;
    int r = y / tile;
    return c < cols && r < rows && flat[r * cols + c];
  }
}
