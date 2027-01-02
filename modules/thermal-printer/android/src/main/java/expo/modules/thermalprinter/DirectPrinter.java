package expo.modules.thermalprinter;

import android.bluetooth.BluetoothDevice;
import android.bluetooth.BluetoothSocket;
import android.graphics.Bitmap;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.BlockingQueue;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.RejectedExecutionException;
import java.util.concurrent.TimeUnit;

/**
 * Our own driver for A4 Lite printers whose Bluetooth name starts with "C80". It opens the classic Bluetooth port and
 * speaks {@link DirectProtocol} itself; the vendor PrintSDK is not used for these printers.
 *
 * Every exchange runs on one worker thread, one after another. Callbacks come from that thread (or the reader thread).
 */
final class DirectPrinter {
  /** Names this driver handles. All others go through the vendor SDK. */
  static boolean handles(String btName) {
    return btName != null && btName.trim().toUpperCase(Locale.ROOT).startsWith("C80");
  }

  interface ConnectCallback {
    void onConnected();

    void onFailed(String message);
  }

  /** The print job, owned by A80Printer. Read from the worker thread. */
  interface Job {
    /** False once the job was ended from outside (disconnected, timed out). */
    boolean active();

    /** Copies still wanted: lowered when the person taps Stop. */
    int copies();

    void onCopy(int index);

    void onWaiting(boolean waiting);

    void onDone();

    void onFailed(String message);
  }

  private static final int PACKET = 6144;
  private static final int PACKET_GAP_MS = 10;
  private static final int STATUS_WAIT_MS = 1500;
  /** A printer that is still feeding, waking up or taking a sheet is quiet for a few seconds: ask again. */
  private static final int STATUS_TRIES = 4;
  private static final int SHEET_WAIT_MS = 180000;
  private static final int SHEET_POLL_MS = 1000;
  private static final int SHEET_SETTLE_MS = 1500;
  private static final int SHEET_OUT_MS = 8000;
  private static final byte[] CLOSED = new byte[0];

  private final Runnable onClosed;
  private final ExecutorService worker = Executors.newSingleThreadExecutor();
  private volatile Link link;
  private volatile int attempt;

  /** @param onClosed the connection broke by itself (not through {@link #close}). */
  DirectPrinter(Runnable onClosed) {
    this.onClosed = onClosed;
  }

  private static final class Link {
    final BluetoothSocket socket;
    final OutputStream out;
    final BlockingQueue<byte[]> replies = new LinkedBlockingQueue<>();
    volatile boolean open = true;
    /** The printer has said "page done" at least once: from then on, a page without it is a fault. */
    boolean reportsDone;
    /** The printer took a page without ever answering the status question: do not wait for it on every page. */
    boolean statusUnanswered;

    Link(BluetoothSocket socket) throws IOException {
      this.socket = socket;
      this.out = socket.getOutputStream();
    }

    void close() {
      open = false;
      replies.offer(CLOSED);
      try {
        socket.close();
      } catch (IOException ignored) {
      }
    }
  }

  private static final class Trouble extends Exception {
    Trouble(String message) {
      super(message);
    }
  }

  boolean isOpen() {
    Link active = link;
    return active != null && active.open;
  }

  void connect(BluetoothDevice device, ConnectCallback callback) {
    close();
    final int token = ++attempt;
    run(() -> {
      try {
        BluetoothSocket socket = RfcommSockets.open(device, null);
        Link next;
        try {
          next = new Link(socket);
        } catch (IOException error) {
          socket.close();
          throw error;
        }
        if (token != attempt) {
          next.close();
          return;
        }
        link = next;
        read(next);
        callback.onConnected();
      } catch (IOException | RuntimeException error) {
        if (token == attempt) {
          callback.onFailed(error.getMessage());
        }
      }
    }, () -> callback.onFailed("Bluetooth is closed. Open the app again."));
  }

  /** Closes the port. An exchange in progress ends with an error. */
  void close() {
    attempt++;
    Link active = link;
    link = null;
    if (active != null) {
      active.close();
    }
  }

  void release() {
    close();
    worker.shutdown();
  }

  private void read(Link active) {
    Thread reader = new Thread(() -> {
      byte[] buffer = new byte[1024];
      try {
        InputStream in = active.socket.getInputStream();
        while (active.open) {
          int count = in.read(buffer);
          if (count < 0) {
            break;
          }
          if (count > 0) {
            active.replies.offer(java.util.Arrays.copyOf(buffer, count));
          }
        }
      } catch (IOException ignored) {
        // Closed by us, switched off or out of range.
      }
      boolean broke = active.open;
      active.close();
      if (broke && link == active) {
        link = null;
        onClosed.run();
      }
    }, "seznik-printer-reader");
    reader.setDaemon(true);
    reader.start();
  }

  private void run(Runnable task, Runnable refused) {
    try {
      worker.execute(task);
    } catch (RejectedExecutionException error) {
      refused.run();
    }
  }

  // ---------------------------------------------------------------------------
  // Exchanges (worker thread)

  private Link need() throws Trouble {
    Link active = link;
    if (active == null || !active.open) {
      throw new Trouble("The printer was disconnected.");
    }
    return active;
  }

  private void write(Link active, byte[] data) throws Trouble {
    try {
      for (int at = 0; at < data.length; at += PACKET) {
        if (at > 0) {
          Thread.sleep(PACKET_GAP_MS);
        }
        active.out.write(data, at, Math.min(PACKET, data.length - at));
      }
      active.out.flush();
    } catch (IOException error) {
      throw new Trouble("The printer stopped taking the page. Check that it is on and near the phone, then connect again.");
    } catch (InterruptedException error) {
      Thread.currentThread().interrupt();
      throw new Trouble("Printing was stopped.");
    }
  }

  /** The next bytes from the printer, or null when nothing came in time. */
  private byte[] next(Link active, long until) throws Trouble {
    try {
      byte[] data = active.replies.poll(Math.max(0, until - System.currentTimeMillis()), TimeUnit.MILLISECONDS);
      if (data == CLOSED || !active.open) {
        throw new Trouble("The printer was disconnected.");
      }
      return data;
    } catch (InterruptedException error) {
      Thread.currentThread().interrupt();
      throw new Trouble("Printing was stopped.");
    }
  }

  private void sleep(int ms) throws Trouble {
    try {
      Thread.sleep(ms);
    } catch (InterruptedException error) {
      Thread.currentThread().interrupt();
      throw new Trouble("Printing was stopped.");
    }
  }

  /** The printer's state, or NONE when it does not answer. */
  private int askStatus(Link active) throws Trouble {
    int tries = active.statusUnanswered ? 1 : STATUS_TRIES;
    for (int i = 0; i < tries; i++) {
      active.replies.clear();
      write(active, DirectProtocol.STATUS);
      long until = System.currentTimeMillis() + STATUS_WAIT_MS;
      byte[] data;
      while ((data = next(active, until)) != null) {
        int status = DirectProtocol.status(data);
        if (status != DirectProtocol.NONE) {
          active.statusUnanswered = false;
          return status;
        }
      }
    }
    return DirectProtocol.NONE;
  }

  private static String message(int status) {
    switch (status) {
      case DirectProtocol.COVER_OPEN: return "The paper cover is open.";
      case DirectProtocol.NO_PAPER: return "The printer is out of paper.";
      case DirectProtocol.TOO_HOT: return "The print head is too hot. Let it cool, then try again.";
      default: return "The printer is not ready.";
    }
  }

  void print(Bitmap page, A80Printer.PrintOptions options, int paperWidthMm, Job job) {
    run(() -> {
      try {
        printCopies(page, options, paperWidthMm, job);
        job.onDone();
      } catch (Trouble trouble) {
        job.onFailed(trouble.getMessage());
      } catch (RuntimeException | OutOfMemoryError error) {
        job.onFailed(error instanceof OutOfMemoryError ? "This page is too large to print." : "Could not send the page.");
      }
    }, () -> job.onFailed("Connect the printer first."));
  }

  private void printCopies(Bitmap page, A80Printer.PrintOptions options, int paperWidthMm, Job job) throws Trouble {
    int width = page.getWidth();
    int height = page.getHeight();
    int threshold = Math.max(1, Math.min(254, options.threshold));
    DirectProtocol.Raster raster = new DirectProtocol.Raster(width, height);
    int[] row = new int[width];
    for (int y = 0; y < height; y++) {
      page.getPixels(row, 0, width, 0, y, width, 1);
      raster.setRow(y, row, width, threshold);
    }
    byte[] packed = DirectProtocol.pack(raster.bits);

    for (int index = 1; job.active() && index <= job.copies(); index++) {
      Link active = need();
      int status = askStatus(active);
      boolean reloaded = false;
      if (options.sheets && !options.search && status == DirectProtocol.NO_PAPER) {
        status = nextSheet(active, job);
        reloaded = true;
      }
      if (!job.active()) {
        return;
      }
      // No answer is not a fault: the page is sent, and the printer's own reports decide. Only a real fault stops here.
      if (status != DirectProtocol.NONE && !DirectProtocol.canPrint(status)) {
        throw new Trouble(message(status));
      }

      job.onCopy(index);
      boolean last = index >= job.copies();
      DirectProtocol.PageOptions send = new DirectProtocol.PageOptions();
      send.paper = options.paperType;
      send.density = options.density;
      send.paperWidthMm = paperWidthMm;
      send.lineUp = reloaded || (options.firstPage && index == 1);
      send.search = options.search;
      send.pushOut = last && options.lastPage;
      send.feedDots = last ? Math.max(0, options.feedDots) : 0;
      active.replies.clear();
      write(active, DirectProtocol.page(raster, packed, send));
      waitForPage(active, options, height, options.search ? A80Printer.EDGE_WAIT_MS : Math.max(height * 30, 10000));
      active.statusUnanswered = status == DirectProtocol.NONE;
    }
  }

  /** Asks for a sheet and waits until it is in. */
  private int nextSheet(Link active, Job job) throws Trouble {
    long until = System.currentTimeMillis() + SHEET_WAIT_MS;
    job.onWaiting(true);
    try {
      while (job.active() && System.currentTimeMillis() < until) {
        sleep(SHEET_POLL_MS);
        int status = askStatus(active);
        if (status == DirectProtocol.NONE || status == DirectProtocol.NO_PAPER) {
          continue;
        }
        if (DirectProtocol.canPrint(status)) {
          sleep(SHEET_SETTLE_MS);
        }
        return status;
      }
      if (!job.active()) {
        return DirectProtocol.NONE;
      }
      throw new Trouble("No sheet was put in. Put in a sheet, then print again.");
    } finally {
      job.onWaiting(false);
    }
  }

  private void waitForPage(Link active, A80Printer.PrintOptions options, int rows, int timeoutMs) throws Trouble {
    boolean sheets = options.sheets;
    long started = System.currentTimeMillis();
    long until = started + timeoutMs;
    // Not every printer says "page done": once the page should be out, ask whether it is ready. Ready twice in a row
    // means it is out.
    long askAt = started + DirectProtocol.quietMs(options.paperType, rows, options.search);
    boolean asked = false;
    int ready = 0;
    int quiet = 0;
    boolean sheetOut = false;
    // It said that the picture is out, but not that the edge was found.
    boolean printed = false;
    // "ER" came, and what the printer did after it: see printedDespiteError.
    long errorAfter = -1;
    boolean busyAfter = false;
    byte[] all = new byte[0];
    while (true) {
      byte[] data = next(active, sheetOut ? until : Math.min(until, askAt));
      if (data == null) {
        if (sheetOut || System.currentTimeMillis() >= until) {
          break;
        }
        // A printer that has never answered anything prints blind: do not keep the next page waiting.
        if (asked && ++quiet >= 4 && (printed || !active.reportsDone)) {
          return;
        }
        if (errorAfter >= 0 && asked) {
          busyAfter = true;
        }
        write(active, DirectProtocol.STATUS);
        asked = true;
        askAt = System.currentTimeMillis() + STATUS_WAIT_MS;
        continue;
      }
      if (DirectProtocol.isError(data)) {
        boolean lost = !options.search && DirectProtocol.edgeLost(options.paperType, rows, System.currentTimeMillis() - started, printed);
        if (lost || options.search) {
          throw new Trouble(lost ? A80Printer.NO_EDGE : A80Printer.PAGE_ERROR);
        }
        // The page may be out, or still coming out: ask before calling it failed.
        if (errorAfter < 0) {
          errorAfter = System.currentTimeMillis() - started;
          asked = false;
          ready = 0;
          quiet = 0;
          askAt = System.currentTimeMillis() + STATUS_WAIT_MS;
        }
        continue;
      }
      if (asked) {
        int status = DirectProtocol.status(data);
        if (status == DirectProtocol.READY || status == DirectProtocol.LOW_BATTERY) {
          quiet = 0;
          // "Ready" while the paper still moves to the edge does not count.
          if (System.currentTimeMillis() - started < (long) rows * DirectProtocol.READY_MS_PER_ROW) {
            continue;
          }
          if (++ready >= 2) {
            if (errorAfter >= 0) {
              if (!DirectProtocol.printedDespiteError(errorAfter, rows, busyAfter)) {
                throw new Trouble(A80Printer.PAGE_ERROR);
              }
              if (DirectProtocol.edgeMissed(options.paperType, errorAfter, rows)) {
                throw new Trouble(A80Printer.NO_EDGE);
              }
            }
            return;
          }
          continue;
        }
        if (status == DirectProtocol.NO_PAPER && sheets) {
          // The sheet has left the printer.
          options.confirmed = true;
          return;
        }
        if (status == DirectProtocol.NO_PAPER || status == DirectProtocol.COVER_OPEN || status == DirectProtocol.TOO_HOT) {
          throw new Trouble(message(status));
        }
        if (status == DirectProtocol.PRINTING) {
          busyAfter = errorAfter >= 0;
          ready = 0;
          quiet = 0;
          continue;
        }
      }
      int report = DirectProtocol.report(data);
      if (report == DirectProtocol.NO_PAPER && sheets) {
        // The sensor sits before the print head: this is the end of the sheet being printed, not a fault.
        if (!sheetOut) {
          sheetOut = true;
          until = System.currentTimeMillis() + SHEET_OUT_MS;
        }
        continue;
      }
      if (report == DirectProtocol.NO_PAPER || report == DirectProtocol.COVER_OPEN || report == DirectProtocol.TOO_HOT) {
        throw new Trouble(message(report));
      }
      if (report != DirectProtocol.NONE) {
        continue;
      }
      all = DirectProtocol.join(all, data);
      if (DirectProtocol.pageDone(data) || DirectProtocol.pageDone(all)) {
        active.reportsDone = true;
        long elapsed = System.currentTimeMillis() - started;
        if (!DirectProtocol.atEdge(all, options.paperType, rows, elapsed)) {
          // Printed, but not at the edge yet: wait for "OK", or ask.
          all = new byte[0];
          printed = true;
          quiet = 0;
          askAt = DirectProtocol.askAfterPrinted(started, System.currentTimeMillis(), rows, options.search);
          continue;
        }
        options.confirmed = true;
        return;
      }
    }
    if (sheetOut) {
      options.confirmed = true;
    } else if (active.reportsDone && !printed) {
      throw new Trouble("The printer timed out while printing.");
    }
  }

  // ---------------------------------------------------------------------------
  // Settings and readings

  /** Sends a command. With waitMs, a reply is waited for, but silence is fine: not every firmware answers. */
  void send(byte[] command, int waitMs, A80Printer.Result result) {
    run(() -> {
      try {
        Link active = need();
        active.replies.clear();
        write(active, command);
        if (waitMs > 0) {
          byte[] reply = next(active, System.currentTimeMillis() + waitMs);
          if (reply != null && DirectProtocol.isError(reply)) {
            throw new Trouble("The printer did not take the command.");
          }
        }
        result.onDone(null);
      } catch (Trouble trouble) {
        result.onFailed(trouble.getMessage());
      }
    }, () -> result.onFailed("Connect the printer first."));
  }

  /** Battery, firmware, density, serial and auto-off, as text. Readings the printer does not answer are left out. */
  void queryInfo(A80Printer.InfoSink sink) {
    Map<String, String> out = new LinkedHashMap<>();
    run(() -> {
      try {
        number(out, "battery", DirectProtocol.BATTERY, false, 0, 100);
        String version = DirectProtocol.text(ask(DirectProtocol.VERSION));
        if (version != null) out.put("version", version);
        number(out, "density", DirectProtocol.DENSITY, false, 0, 15);
        String serial = DirectProtocol.text(ask(DirectProtocol.SERIAL));
        if (serial != null) out.put("serial", serial);
        number(out, "autoOff", DirectProtocol.AUTO_OFF, true, 0, 1440);
      } catch (Trouble ignored) {
        // Disconnected half way: what was read so far is still right.
      }
      sink.onInfo(out);
    }, () -> sink.onInfo(out));
  }

  private void number(Map<String, String> out, String key, byte[] command, boolean wide, int min, int max) throws Trouble {
    int value = DirectProtocol.number(ask(command), wide);
    if (value >= min && value <= max) {
      out.put(key, String.valueOf(value));
    }
  }

  private byte[] ask(byte[] command) throws Trouble {
    Link active = need();
    active.replies.clear();
    write(active, command);
    long until = System.currentTimeMillis() + 1200;
    byte[] data;
    while ((data = next(active, until)) != null) {
      if (DirectProtocol.report(data) == DirectProtocol.NONE && !DirectProtocol.isError(data)) {
        return data;
      }
    }
    return new byte[0];
  }
}
