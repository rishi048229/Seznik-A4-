package expo.modules.thermalprinter;

import com.jcraft.jzlib.Deflater;
import com.jcraft.jzlib.JZlib;

import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;

/**
 * The bytes A4 Lite printers understand (their ESC-style command set), written by us. Used by {@link DirectPrinter}.
 * The website has the same code in TypeScript ("A4 web/src/lib/printer", see PROTOCOL.md there): keep the two the same.
 *
 * No Android classes in here, so it can be tested on a computer.
 */
final class DirectProtocol {
  static final int GAP = 0;
  static final int CONTINUOUS = 1;
  static final int BLACK_MARK = 2;
  static final int TATTOO = 3;

  static final byte[] ENABLE = bytes(0x10, 0xFF, 0xF1, 0x03);
  static final byte[] DISABLE = bytes(0x10, 0xFF, 0xF1, 0x45);
  static final byte[] STATUS = bytes(0x10, 0xFF, 0x40);
  static final byte[] SELF_TEST = bytes(0x10, 0xFF, 0xF4);
  /** Pull the paper back to the gap or mark. */
  static final byte[] BACK_OFF = bytes(0x1F, 0x11, 0x51);
  /** Push the paper out to the tear bar. */
  static final byte[] FORWARD = bytes(0x1F, 0x11, 0x50);
  /** Find the next gap or black mark. */
  static final byte[] FIND_EDGE = bytes(0x1D, 0x0C);
  static final byte[] BATTERY = bytes(0x10, 0xFF, 0x50, 0xF1);
  static final byte[] VERSION = bytes(0x10, 0xFF, 0x20, 0xF1);
  static final byte[] SERIAL = bytes(0x10, 0xFF, 0x20, 0xF2);
  static final byte[] DENSITY = bytes(0x10, 0xFF, 0x11);
  static final byte[] AUTO_OFF = bytes(0x10, 0xFF, 0x13);

  private static final int[] PAPER_CODE = {0x20, 0x10, 0x30, 0x40};

  /** Byte substitution the printer undoes after unpacking an image. */
  private static final byte[] TABLE = table(
      "c24add8097f70f885b5737ec4b866d063afa1829bf281e7312db60b2516416da7dfdad3d62fb6f70151390f6a3cba29eee4c6159c869a50a8f9610c4d623f28c"
          + "bdb650e3e57e76ca79b5010c31d198d2421caae4675ce109c5337c0855c9e8ac1a3224681dd9d8546335a874ab0ecf2627ccbb176b87468bc648b4ea5a2045e7"
          + "03b3a9c3ce8d0d7507fc9d773f8591382a8ee0c0feed39044eebf3a7a68a2fb0f1ae2e2cd4369c9b6a82526c5f22a1e99fef1b817a4941b9ffb7c172f540d714"
          + "93ba00833b5878d0345d472d71f4846ec74d4fe6a4f93cbe66651f19f802dfde9256f0435344d37f5eaf7b990b9530b1e2a03e9acdbc2b05dcd51125892194b8");

  private DirectProtocol() {}

  static byte[] paperType(int paper) {
    return bytes(0x1F, 0x80, 0x01, PAPER_CODE[paper]);
  }

  static byte[] density(int level) {
    return bytes(0x10, 0xFF, 0x10, 0x00, Math.max(0, Math.min(15, level)));
  }

  static byte[] paperWidth(int mm) {
    return bytes(0x1F, 0x90, 0x01, mm);
  }

  static byte[] autoOff(int minutes) {
    return bytes(0x10, 0xFF, 0x12, minutes >> 8, minutes);
  }

  /** One bit per dot, rows padded to whole bytes, most significant bit first, 1 = black. */
  static final class Raster {
    final int rowBytes;
    final int height;
    final byte[] bits;

    Raster(int width, int height) {
      this.rowBytes = (width + 7) >> 3;
      this.height = height;
      this.bits = new byte[rowBytes * height];
    }

    /** Sets one row from ARGB pixels: black below the grey threshold, clear and pure white stay paper. */
    void setRow(int y, int[] argb, int width, int threshold) {
      int row = y * rowBytes;
      for (int x = 0; x < width; x++) {
        int c = argb[x];
        if (c == 0xFFFFFFFF || (c >>> 24) == 0) {
          continue;
        }
        int r = (c >> 16) & 0xFF;
        int g = (c >> 8) & 0xFF;
        int b = c & 0xFF;
        if ((int) (b * 0.11 + (g * 0.59 + r * 0.3)) < threshold) {
          bits[row + (x >> 3)] |= (byte) (0x80 >> (x & 7));
        }
      }
    }
  }

  /** Packs an image: the byte substitution, then zlib with a 1 KB window (the printer has no room for a bigger one). */
  static byte[] pack(byte[] bits) {
    byte[] input = new byte[bits.length];
    for (int i = 0; i < bits.length; i++) {
      input[i] = TABLE[bits[i] & 0xFF];
    }
    try {
      Deflater deflater = new Deflater(JZlib.Z_DEFAULT_COMPRESSION, 10, 8);
      deflater.setInput(input);
      ByteArrayOutputStream out = new ByteArrayOutputStream(Math.max(1024, input.length / 8));
      byte[] chunk = new byte[16384];
      int result;
      do {
        deflater.setOutput(chunk);
        result = deflater.deflate(JZlib.Z_FINISH);
        if (result != JZlib.Z_OK && result != JZlib.Z_STREAM_END) {
          throw new IllegalStateException("Could not pack the page (" + result + ").");
        }
        out.write(chunk, 0, chunk.length - deflater.avail_out);
      } while (result != JZlib.Z_STREAM_END);
      deflater.end();
      return out.toByteArray();
    } catch (com.jcraft.jzlib.GZIPException error) {
      throw new IllegalStateException("Could not pack the page.", error);
    }
  }

  static final class PageOptions {
    int paper = CONTINUOUS;
    /** 0–15, or negative to keep the printer's own setting. */
    int density = -1;
    int paperWidthMm = 216;
    /** Pull back to the edge before this page: the first page of a job, or a sheet that was just put in. */
    boolean lineUp;
    /** A blank page that looks for the edge: never pull back first. */
    boolean search;
    /** Last page of the job: push the paper out to the tear bar. */
    boolean pushOut;
    /** Continuous paper: dots fed after the page. */
    int feedDots;
  }

  /** Everything sent for one page. */
  static byte[] page(Raster raster, byte[] packed, PageOptions options) {
    boolean marked = options.paper != CONTINUOUS;
    ByteArrayOutputStream out = new ByteArrayOutputStream(packed.length + 96);
    put(out, ENABLE);
    put(out, paperType(options.paper));
    if (options.density >= 0) {
      // A printer that only takes 0 to 3 refuses the second one and keeps the first.
      put(out, density(heatStep(options.density)));
      put(out, density(options.density));
    }
    put(out, paperWidth(options.paperWidthMm));
    if (!options.search && (options.paper == BLACK_MARK || (options.paper == GAP && options.lineUp))) {
      put(out, BACK_OFF);
    }
    int n = packed.length;
    put(out, bytes(0x1F, 0x10, raster.rowBytes >> 8, raster.rowBytes, raster.height >> 8, raster.height,
        n >>> 24, n >>> 16, n >>> 8, n));
    put(out, packed);
    if (marked) {
      put(out, FIND_EDGE);
      if (options.pushOut) {
        put(out, FORWARD);
      }
    } else {
      // The printer takes at most 255 dots at a time.
      for (int left = options.feedDots; left > 0; left -= 255) {
        put(out, bytes(0x1B, 0x4A, Math.min(255, left)));
      }
    }
    put(out, DISABLE);
    return out.toByteArray();
  }

  // ---------------------------------------------------------------------------
  // Replies

  static final int READY = 0;
  static final int PRINTING = -1;
  static final int COVER_OPEN = -2;
  static final int NO_PAPER = -3;
  static final int LOW_BATTERY = -4;
  static final int TOO_HOT = -5;
  /** These bytes do not answer the question. */
  static final int NONE = 1;

  /** Trouble the printer reports by itself (FF 01..04), or NONE. */
  static int report(byte[] data) {
    if (data.length != 2 || data[0] != (byte) 0xFF) {
      return NONE;
    }
    switch (data[1]) {
      case 1: return NO_PAPER;
      case 2: return COVER_OPEN;
      case 3: return TOO_HOT;
      case 4: return LOW_BATTERY;
      default: return NONE;
    }
  }

  /** The answer to STATUS, or NONE for bytes left over from an earlier page (AA, "OK"). */
  static int status(byte[] data) {
    int report = report(data);
    if (report != NONE) {
      return report;
    }
    if (data.length == 0 || data.length > 2) {
      return NONE;
    }
    int b = data[0] & 0xFF;
    if (b == 0) return READY;
    if (b == 0xAA || b == 0xFE || b == 0xFF || b == 0x4F || b == 0x4B) return NONE;
    if ((b & 0x02) != 0) return COVER_OPEN;
    if ((b & 0x04) != 0) return NO_PAPER;
    if ((b & 0x08) != 0) return LOW_BATTERY;
    if ((b & 0x10) != 0) return TOO_HOT;
    if ((b & 0x01) != 0) return PRINTING;
    return NONE;
  }

  static boolean canPrint(int status) {
    return status == READY || status == PRINTING || status == LOW_BATTERY;
  }

  static boolean isError(byte[] d) {
    return (d.length == 2 || (d.length == 4 && d[2] == 0x0D && d[3] == 0x0A)) && d[0] == 'E' && d[1] == 'R';
  }

  /**
   * "ER" on sheets or black mark paper once the page has had time to print: the page is out, but the search for its edge
   * found nothing, as on a plain roll. Sooner than that, the page itself did not print.
   */
  static boolean edgeLost(int paper, int rows, long elapsedMs, boolean printed) {
    return (paper == GAP || paper == BLACK_MARK) && (printed || elapsedMs >= rows * MIN_MS_PER_ROW);
  }

  /** The page is out: AA (roll), xx xx AA (roll) or "OK" (marked paper) anywhere in what came in since it was sent. */
  static boolean pageDone(byte[] data) {
    if (data.length == 0) return false;
    if (data[0] == (byte) 0xAA || (data.length == 3 && data[2] == (byte) 0xAA)) return true;
    for (int i = 0; i + 1 < data.length; i++) {
      if (data[i] == 'O' && data[i + 1] == 'K') return true;
    }
    return data.length == 2 && data[0] == (byte) 0xFE;
  }

  /** Time one row takes at the very least, and the time after which "ready" can be believed, in ms per row. */
  static final double MIN_MS_PER_ROW = 1.25;
  static final int READY_MS_PER_ROW = 3;

  /**
   * After "ER": whether the page came out all the same. The A4 HD says "ER" at the end of pages that printed well, on a
   * plain roll too. It did print when the error came after the page had time to print, or when the printer was still
   * busy afterwards (it answered "printing", or nothing). A page that was refused leaves it ready at once.
   */
  static boolean printedDespiteError(long errorAfterMs, int rows, boolean busyAfter) {
    return busyAfter || errorAfterMs >= rows * MIN_MS_PER_ROW;
  }

  /**
   * The app's heat (0–15) in the steps an A4 HD takes: 0 to 3. Asked on a real A80H (firmware 2.0.1): it answers "ER" to
   * 4 and above and keeps the heat it had, so every page used to print at its light standard setting.
   * The website does the same (heatStep in A4 web/src/lib/printer/encode.ts).
   */
  static int heatStep(int level) {
    return level <= 0 ? 0 : level <= 4 ? 1 : level <= 9 ? 2 : 3;
  }

  /**
   * After a page that came out in spite of "ER": whether its edge was missed. An A4 HD on black mark paper answered "ER"
   * 0.2 s after the page was sent, to the "pull back to the mark" before the picture, and then printed well. Only an
   * "ER" that comes after the picture is about the search for the next edge.
   */
  static boolean edgeMissed(int paper, long errorAfterMs, int rows) {
    return (paper == GAP || paper == BLACK_MARK) && errorAfterMs >= rows * MIN_MS_PER_ROW;
  }

  static String hex(byte[] data) {
    if (data == null) return "nothing";
    StringBuilder out = new StringBuilder();
    for (int i = 0; i < data.length && i < 16; i++) out.append(String.format("%02X ", data[i]));
    return out.toString().trim();
  }

  /** Finding an edge from anywhere on the sheet: how long the paper may be moving. */
  static final int SEARCH_QUIET_MS = 20000;
  /** After "printed", or on top of the printing time: the last bit of paper up to the edge. */
  static final int EDGE_QUIET_MS = 3000;

  /**
   * How long after a page was sent the printer may first be asked anything. A question that arrives while the paper is
   * moving to its edge stops it there: the search ended half way, and a copy landed on the sheet of the one before.
   */
  static int quietMs(int paper, int rows, boolean search) {
    if (search) return SEARCH_QUIET_MS;
    return Math.max(rows * 6, 6000) + (paper == GAP || paper == BLACK_MARK ? EDGE_QUIET_MS : 0);
  }

  /** The same after the printer said that the picture is out. */
  static long askAfterPrinted(long startedAt, long now, int rows, boolean search) {
    return search ? startedAt + SEARCH_QUIET_MS : Math.max(now + EDGE_QUIET_MS, startedAt + (long) rows * READY_MS_PER_ROW);
  }

  /**
   * Whether "done" really means this page is at its edge. On sheets and black mark paper AA only says that the picture is
   * printed; "OK" says the edge was found. An answer sooner than the page can print belongs to the page before.
   */
  static boolean atEdge(byte[] data, int paper, int rows, long elapsedMs) {
    if (paper != GAP && paper != BLACK_MARK) return true;
    if (elapsedMs < rows * MIN_MS_PER_ROW) return false;
    for (int i = 0; data != null && i + 1 < data.length; i++) {
      if (data[i] == 'O' && data[i + 1] == 'K') return true;
    }
    return false;
  }

  /** A reading as text: version and serial number come as plain letters. */
  static String text(byte[] data) {
    String value = new String(data, StandardCharsets.US_ASCII).replaceAll("[^\\x20-\\x7E]", "").trim();
    return value.isEmpty() ? null : value;
  }

  /** A reading as a number: its last byte, or the last two for a longer range. */
  static int number(byte[] data, boolean wide) {
    if (data.length == 0) return -1;
    int last = data[data.length - 1] & 0xFF;
    return wide && data.length > 1 ? ((data[data.length - 2] & 0xFF) << 8) | last : last;
  }

  static byte[] join(byte[] a, byte[] b) {
    byte[] out = java.util.Arrays.copyOf(a, a.length + b.length);
    System.arraycopy(b, 0, out, a.length, b.length);
    return out;
  }

  private static void put(ByteArrayOutputStream out, byte[] data) {
    out.write(data, 0, data.length);
  }

  private static byte[] bytes(int... values) {
    byte[] out = new byte[values.length];
    for (int i = 0; i < values.length; i++) {
      out[i] = (byte) values[i];
    }
    return out;
  }

  private static byte[] table(String hex) {
    byte[] out = new byte[256];
    for (int i = 0; i < 256; i++) {
      out[i] = (byte) Integer.parseInt(hex.substring(i * 2, i * 2 + 2), 16);
    }
    return out;
  }
}
