package expo.modules.thermalprinter;

import android.app.Application;
import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothDevice;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Matrix;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;

import com.print.base.bean.DeviceItem;
import com.print.base.bean.ImgData;
import com.print.base.bean.PrinterConstantPool;
import com.print.base.bean.TaskCallBean;
import com.print.base.listen.ConnectListener;
import com.print.base.listen.TaskCallback;
import com.print.base.utils.SDKUtils;
import com.print.printer.Command;
import com.print.printer.PrintImgHelper;
import com.print.printer.Printer;
import com.print.printer.PrinterManage;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * Bluetooth session for every Seznik printer the vendor PrintSDK (v70.1) supports,
 * driven the way the vendor demo (src/A4 SDK) drives each family:
 *
 *   A4 Lite / A80        modelKey G0Z211   216mm, 8 dots/mm, waits for the printer after each copy
 *   TEJ / Y50            modelKey Z212     216mm, 8 dots/mm, waits for the printer after each copy
 *   TSPL label printers  modelKey TP3Z431  100mm labels, 8 dots/mm, timed sends
 *
 * The family is picked from the printer's Bluetooth name, as in the demo's YXSDK.newInstance.
 * Classic SPP socket throughout.
 *
 * Printers named "C80…" do not go through the vendor SDK at all: {@link DirectPrinter}, our own driver, prints on them.
 *
 * Every public method must be called on the main thread.
 */
public class A80Printer {
  /** Printer families the SDK drives differently. */
  public enum Model {
    // 200 dpi (8 dots/mm), as in the PrintSDK 70.1 vendor demo (YXSDK.dpi = 8). Sending 12 dots/mm
    // (the old demo's value) printed every page 1.5x too big.
    A80("A4 Lite", "G0Z211", 216, 8, (216 - 8) * 8),
    Y50("TEJ", "Z212", 216, 8, (216 - 8) * 8),
    TSPL("Label printer", "TP3Z431", 100, 8, 100 * 8);

    /** Shown to people. */
    public final String label;
    /** DeviceItem.modelKey: tells the SDK which command set to use. */
    final String key;
    final int paperWidthMm;
    final int dotsPerMm;
    /** Widest image the printer takes. A80 and Y50: the paper width minus 8mm (vendor demo). */
    public final int pageWidthDots;

    Model(String label, String key, int paperWidthMm, int dotsPerMm, int pageWidthDots) {
      this.label = label;
      this.key = key;
      this.paperWidthMm = paperWidthMm;
      this.dotsPerMm = dotsPerMm;
      this.pageWidthDots = pageWidthDots;
    }
  }

  /**
   * Same rule as the vendor demo: SEZNIK-TEJ / Y50 names are the Y50 family, Seznik_A4Lite / A80
   * the A80 family. Other Seznik and A4 printers are taken as A80 (the app's original printer);
   * anything else is a TSPL label printer.
   */
  public static Model modelFor(String btName) {
    String name = btName == null ? "" : btName.trim().toUpperCase(Locale.ROOT);
    if (name.startsWith("SEZNIK-TEJ") || name.startsWith("Y50") || name.contains("TEJ")) {
      return Model.Y50;
    }
    if (name.startsWith("SEZNIK_A4LITE") || name.startsWith("A80") || name.startsWith("C80")
        || name.contains("A4LITE") || name.contains("SEZNIK") || name.contains("A4")) {
      return Model.A80;
    }
    return Model.TSPL;
  }

  public static final class Device {
    /** Name as shown in the phone's Bluetooth settings (the alias, if the user renamed it). */
    public final String name;
    /** The printer's own Bluetooth name. The SDK checks this against its licence. */
    public final String btName;
    public final String address;
    public final String type;
    public final boolean paired;
    public final boolean likelyPrinter;
    /** Printer family, from the Bluetooth name. */
    public final Model model;

    Device(String name, String btName, String address, String type, boolean paired) {
      this.name = name;
      this.btName = btName;
      this.address = address;
      this.type = type;
      this.paired = paired;
      this.likelyPrinter = looksLikePrinter(name) || looksLikePrinter(btName);
      this.model = modelFor(isBlank(btName) ? name : btName);
    }
  }

  public interface DeviceSink {
    void onDevice(Device device);
  }

  public interface StateSink {
    void onState(boolean connected, String name, String address);
  }

  public interface Result {
    void onDone(String message);

    void onFailed(String message);
  }

  public interface InfoSink {
    void onInfo(Map<String, String> info);
  }

  /** Per-job settings sent through the SDK print build. */
  public static final class PrintOptions {
    /** Heat 0–15 (see DirectProtocol.heatStep for what the A4 HD gets); negative keeps the printer's own setting. */
    public int density = -1;
    /** PrinterConstantPool.PaperType: 0 gap, 1 continuous, 2 black mark, 3 tattoo. */
    public int paperType = PrinterConstantPool.PaperType.CONTINUOUS;
    /** Grey level below which a pixel prints black. */
    public int threshold = 128;
    /** Paper pushed out after each copy on continuous paper, in dots (8 dots = 1 mm feed). */
    public int feedDots = 160;
    /** Page 1 of the job: gap and marked paper is lined up once, before it. */
    public boolean firstPage = true;
    /** Last page of the job: the paper is pushed out to the tear bar once, after it. */
    public boolean lastPage = true;
    /** Separate A4 sheets: wait for the next sheet instead of failing when there is no paper. */
    public boolean sheets = false;
    /** Told when printing waits for the next sheet (true) and when it goes on (false). */
    public WaitSink waitSink = null;
    /** A blank page that only moves the paper to its next edge or mark: see {@link #learnSheets}. */
    boolean search = false;
    /** Set when the printer itself said the page is out, and not only that it is ready again. */
    volatile boolean confirmed = false;
  }

  public interface WaitSink {
    void onWaiting(boolean waiting);
  }

  /** Settles a Result once, on the main thread. */
  private final class Op {
    private final Result result;
    private final AtomicBoolean settled = new AtomicBoolean(false);

    Op(Result result) {
      this.result = result;
    }

    boolean isSettled() {
      return settled.get();
    }

    void done(String message) {
      if (settled.compareAndSet(false, true)) {
        main.post(() -> result.onDone(message));
      }
    }

    void failed(String message) {
      if (settled.compareAndSet(false, true)) {
        String text = message == null || message.trim().isEmpty() ? "Printer error." : message;
        main.post(() -> result.onFailed(text));
      }
    }
  }

  /** Page width for the A80, used when no printer is connected yet. */
  static final int PAGE_WIDTH_DOTS = Model.A80.pageWidthDots;
  /** Vendor key for PrintSDK 70.1 (src/A4 SDK). It lists the printer names the SDK accepts. */
  private static final String LICENSE = "I3BGt2y5oVfoHC42lLKaOm/TS0TgUijSpPQUzVKT0R+xGto/kIWBK/ywl0rtszPjoaIX7URER2s=";
  /**
   * TSPL printers do not report when a label is done, so labels are spaced out: 30ms per mm of
   * label, at least 8s. The vendor demo waits at least 30s; that is only needed for slow media.
   */
  private static final int TSPL_MS_PER_MM = 30;
  private static final int TSPL_MIN_GAP_MS = 8000;
  private static final int TSPL_SPEED = 3;
  private static final int CONNECT_DELAY_MS = 500;
  /**
   * Overall limit for one tap on a printer. RFCOMM failures normally come back
   * within seconds; this only ends a connect that hangs.
   */
  private static final int CONNECT_TIMEOUT_MS = 45000;
  private static final int SCAN_WINDOW_MS = 12000;
  /**
   * Extra time, on top of the wait for "page done", for one copy to be sent. The SDK has no limit on
   * sending: with the paper out and the printer's memory full, its Bluetooth write waits for ever.
   */
  private static final int SEND_ALLOWANCE_MS = 60000;
  /** Loose sheets: how long to wait for the next one, how often to look, and the time to let it settle. */
  private static final int SHEET_WAIT_MS = 180000;
  private static final int SHEET_POLL_MS = 1000;
  private static final int SHEET_SETTLE_MS = 1500;
  /** Loose sheets: how long after the sheet's end passed the sensor to wait for "OK". */
  private static final int SHEET_OUT_MS = 8000;
  /**
   * "Are you ready?" is asked again when no answer comes: a printer that is still feeding, waking up or taking a sheet
   * is quiet for a few seconds. After the last try the page is sent anyway (the vendor demo does not wait for this
   * answer at all), and the printer's own reports decide.
   */
  private static final int STATUS_TRIES = 5;
  private static final int STATUS_RETRY_MS = 700;
  /**
   * Not every printer says "page done". When it has not by the time a page should be out, the printer is asked whether
   * it is ready, every so often, until pageWaitMs(); ready twice in a row means the page is out.
   */
  private static final int DONE_POLL_MS = 1500;
  /** Longest search for the next gap or black mark: one whole sheet may have to pass. */
  static final int EDGE_WAIT_MS = 40000;
  /** Height of the blank page sent to find an edge: 8 mm. */
  private static final int SEARCH_ROWS = 64;
  static final String PAGE_ERROR = "The printer reported an error while printing.";
  /** The page is out, but the paper has no black mark or sheet end: most likely a plain roll. */
  static final String NO_EDGE = "The page was printed, but the printer found no black mark or sheet end on this paper.";
  /** Results of {@link #learnSheets}. */
  static final String EDGE_FOUND = "found";
  static final String EDGE_UNSURE = "unsure";
  public static final String STOPPED_MESSAGE = "Printing was stopped.";

  private final Handler main = new Handler(Looper.getMainLooper());
  /** Names seen while scanning, by address, for devices the phone has not cached a name for. */
  private final Map<String, String> scannedNames = new ConcurrentHashMap<>();

  private Printer sppPrinter;
  private Printer blePrinter;
  private Printer printer;
  private PrintImgHelper helper;
  /** Our own driver, for C80 printers. */
  private final DirectPrinter direct = new DirectPrinter(() -> main.post(this::directClosed));
  /** The connected printer is driven by {@link #direct}, not by the SDK. */
  private volatile boolean directActive;
  private boolean attemptDirect;

  private StateSink stateSink;
  private DeviceSink scanSink;
  private BroadcastReceiver discoveryReceiver;
  private Context discoveryContext;
  private Op scanOp;
  private Runnable scanStop;

  // Connect attempt state.
  private Op connectOp;
  private int attemptToken;
  private Printer attemptPrinter;
  private String attemptName;
  private String attemptAddress;
  private Model attemptModel = Model.A80;
  private Runnable connectTimeout;
  private Runnable pendingConnect;

  // Current connection.
  private String connectedName;
  private String connectedAddress;
  private volatile Model connectedModel = Model.A80;
  /** TSPL: earliest time the next label may be sent. */
  private long tsplReadyAt;

  // Print job state. Read from SDK threads.
  private volatile Op printOp;
  private volatile int copies = 1;
  private volatile int index = 0;
  private volatile int imageHeight = 1;
  private volatile String imageName = "page";
  private volatile PrintOptions jobOptions = new PrintOptions();
  /** When the wait for the next sheet began (0 = not waiting). */
  private volatile long sheetWaitSince = 0;
  /** A sheet was put in while waiting: line it up before printing. */
  private volatile boolean sheetReloaded = false;
  /** The end of the sheet being printed has passed the paper sensor. */
  private volatile boolean sheetRanOut = false;
  private volatile long sheetRanOutAt = 0;
  /** When the page being printed was handed to the SDK, which counts its timeout from about then. */
  private volatile long pageStartedAt = 0;
  /** The page was sent and should be out, but the printer has not said so: it is being asked. */
  private volatile boolean checkingDone = false;
  private volatile int readyAnswers = 0;
  private volatile int quietAnswers = 0;
  /** It said that the picture is out, but not that the edge was found. */
  private volatile boolean printedOnly = false;
  /** When "ER" came for this page, in ms after its start; -1 when it did not. */
  private volatile long errorAfterMs = -1;
  /** The printer was still busy after that "ER". */
  private volatile boolean busyAfterError = false;
  private final Runnable donePoll = () -> {
    if (printOp == null || !checkingDone || !isConnected()) {
      return;
    }
    try {
      printer.addTask(Command.get_status(), null, false, this.doneCall);
    } catch (RuntimeException error) {
      printFailed(error.getMessage() == null ? "Could not read the printer status." : error.getMessage());
    }
  };
  /** Times in a row the printer did not answer the status question. */
  private volatile int statusSilence = 0;
  /** This printer printed without ever answering the status question: do not wait for it on every page. */
  private volatile boolean statusUnanswered = false;
  private final Runnable sheetPoll = () -> {
    if (printOp == null || !isConnected()) {
      return;
    }
    try {
      printer.addTask(Command.get_status(), null, false, this.statusCall);
    } catch (RuntimeException error) {
      printFailed(error.getMessage() == null ? "Could not read the printer status." : error.getMessage());
    }
  };
  /** Ends a copy that never finishes sending, by closing the connection. Main thread only. */
  private final Runnable printWatchdog = () -> {
    if (printOp == null) {
      return;
    }
    failJob("The printer stopped taking the page. Check the paper and the cover, turn the printer off and on, then connect again.");
    dropConnection(true);
  };

  public static void initSdk(Application application) {
    SDKUtils.init(application, LICENSE);
  }

  public void setStateSink(StateSink sink) {
    stateSink = sink;
  }

  public void open() {
    PrinterManage manage = PrinterManage.getInstance();
    if (sppPrinter == null) {
      sppPrinter = manage.getPrinter(PrinterConstantPool.SocketType.SPP);
      sppPrinter.setListener(listenerFor(sppPrinter));
      sppPrinter.setTaskCallback(taskCallback);
    }
    if (blePrinter == null) {
      blePrinter = manage.getPrinter(PrinterConstantPool.SocketType.BLE);
      if (blePrinter != sppPrinter) {
        blePrinter.setListener(listenerFor(blePrinter));
        blePrinter.setTaskCallback(taskCallback);
      }
    }
    if (printer == null) {
      printer = sppPrinter;
      helper = sppPrinter.getHelper();
    }
  }

  public boolean isConnected() {
    if (directActive) {
      return connectedAddress != null && direct.isOpen();
    }
    return printer != null && connectedAddress != null && printer.isConnect();
  }

  public String connectedName() {
    return isConnected() ? connectedName : null;
  }

  public String connectedAddress() {
    return isConnected() ? connectedAddress : null;
  }

  /** The connected printer's family, or the A80 when none is connected. */
  public Model model() {
    return isConnected() ? connectedModel : Model.A80;
  }

  /** Width to render pages at for the connected printer. */
  public int pageWidthDots() {
    Model model = model();
    // 300 dpi heads take pages 4 mm narrower than the paper, 200 dpi ones 8 mm (vendor demo).
    return isHd(connectedName()) ? (model.paperWidthMm - 4) * 12 : model.pageWidthDots;
  }

  /** Dots per mm of the connected printer's head. */
  public int dotsPerMm() {
    Model model = model();
    return isHd(connectedName()) ? 12 : model.dotsPerMm;
  }

  /**
   * The A4 HD ("A80…", "A80H…") has a 300 dpi head; the A4 Lite ("Seznik_A4lite_…", "C80…") and all others 203 dpi.
   * The printer does not report it, so the Bluetooth name decides. Same rule as HEADS in src/lib/printer/paper.ts.
   */
  static boolean isHd(String btName) {
    return btName != null && btName.trim().toUpperCase(Locale.ROOT).startsWith("A80");
  }

  // ---------------------------------------------------------------------------
  // Devices

  /** Throws IllegalStateException with a user-facing message if Bluetooth is unusable. */
  public static BluetoothAdapter requireAdapter() {
    BluetoothAdapter adapter = BluetoothAdapter.getDefaultAdapter();
    if (adapter == null) {
      throw new IllegalStateException("This phone has no Bluetooth.");
    }
    boolean enabled;
    try {
      enabled = adapter.isEnabled();
    } catch (SecurityException error) {
      throw new IllegalStateException("Allow Nearby devices (Bluetooth) for this app in Settings.");
    }
    if (!enabled) {
      throw new IllegalStateException("Turn on Bluetooth, then try again.");
    }
    return adapter;
  }

  /** The devices paired in the phone's Bluetooth settings, likely printers first. */
  public List<Device> pairedDevices() {
    BluetoothAdapter adapter = requireAdapter();
    Set<BluetoothDevice> bonded;
    try {
      bonded = adapter.getBondedDevices();
    } catch (SecurityException error) {
      throw new IllegalStateException("Allow Nearby devices (Bluetooth) for this app in Settings.");
    }
    List<Device> devices = new ArrayList<>();
    if (bonded == null) {
      return devices;
    }
    for (BluetoothDevice device : bonded) {
      if (device == null || isBlank(device.getAddress())) {
        continue;
      }
      devices.add(describe(device, true));
    }
    Collections.sort(devices, (a, b) -> {
      if (a.likelyPrinter != b.likelyPrinter) {
        return a.likelyPrinter ? -1 : 1;
      }
      return a.name.compareToIgnoreCase(b.name);
    });
    return devices;
  }

  /**
   * Searches for nearby classic Bluetooth printers for a few seconds.
   *
   * Uses Android discovery directly rather than the SDK scanner: the SDK restarts discovery
   * from a delayed task where an error cannot be caught, which can close the app.
   */
  public void scan(DeviceSink sink, Result result) {
    BluetoothAdapter adapter;
    try {
      adapter = requireAdapter();
    } catch (IllegalStateException error) {
      new Op(result).failed(error.getMessage());
      return;
    }
    stopScan();
    scanSink = sink;
    scanOp = new Op(result);
    final Op op = scanOp;

    Context context;
    try {
      context = SDKUtils.getContext();
    } catch (Throwable error) {
      context = null;
    }
    if (context == null) {
      finishScan(op, "Bluetooth is not ready yet. Close the app and open it again.");
      return;
    }
    BroadcastReceiver receiver = new BroadcastReceiver() {
      @Override
      public void onReceive(Context ctx, Intent intent) {
        try {
          onDiscovered(intent);
        } catch (Throwable ignored) {
          // A bad broadcast must never close the app.
        }
      }
    };
    IntentFilter filter = new IntentFilter(BluetoothDevice.ACTION_FOUND);
    filter.addAction(BluetoothDevice.ACTION_NAME_CHANGED);
    try {
      if (Build.VERSION.SDK_INT >= 33) {
        context.registerReceiver(receiver, filter, Context.RECEIVER_EXPORTED);
      } else {
        context.registerReceiver(receiver, filter);
      }
      discoveryReceiver = receiver;
      discoveryContext = context;
    } catch (RuntimeException error) {
      finishScan(op, "Bluetooth search failed. Try again.");
      return;
    }

    scanStop = () -> finishScan(op, null);
    main.postDelayed(scanStop, SCAN_WINDOW_MS);
    try {
      if (adapter.isDiscovering()) {
        adapter.cancelDiscovery();
      }
      if (!adapter.startDiscovery()) {
        finishScan(op, "Couldn't start a Bluetooth search. Turn Bluetooth off and on, then try again.");
      }
    } catch (SecurityException error) {
      finishScan(op, "Allow Nearby devices for Seznik A4 in Settings so it can find printers.");
    } catch (RuntimeException error) {
      finishScan(op, "Bluetooth search failed. Try again.");
    }
  }

  @SuppressWarnings("deprecation")
  private void onDiscovered(Intent intent) {
    if (intent == null) {
      return;
    }
    BluetoothDevice device = intent.getParcelableExtra(BluetoothDevice.EXTRA_DEVICE);
    if (device == null || isBlank(device.getAddress())) {
      return;
    }
    String name = intent.getStringExtra(BluetoothDevice.EXTRA_NAME);
    if (isBlank(name)) {
      name = bluetoothName(device);
    }
    // The printer also advertises a separate "<name> LE" entry for BLE; the vendor demo skips it.
    if (isBlank(name) || name.trim().endsWith("LE")) {
      return;
    }
    scannedNames.put(device.getAddress(), name.trim());
    Device found = describe(device, isBonded(device));
    main.post(() -> {
      DeviceSink current = scanSink;
      if (current != null) {
        current.onDevice(found);
      }
    });
  }

  private void finishScan(Op op, String error) {
    if (op != scanOp) {
      return;
    }
    if (error == null) {
      op.done(null);
    } else {
      op.failed(error);
    }
    stopScan();
  }

  public void stopScan() {
    if (scanStop != null) {
      main.removeCallbacks(scanStop);
      scanStop = null;
    }
    Op op = scanOp;
    scanOp = null;
    scanSink = null;
    if (discoveryReceiver != null && discoveryContext != null) {
      try {
        discoveryContext.unregisterReceiver(discoveryReceiver);
      } catch (RuntimeException ignored) {
      }
    }
    discoveryReceiver = null;
    discoveryContext = null;
    cancelDiscovery();
    if (op != null) {
      op.done(null);
    }
  }

  private Device describe(BluetoothDevice device, boolean paired) {
    String address = device.getAddress();
    String btName = bluetoothName(device);
    String alias = null;
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
      try {
        alias = device.getAlias();
      } catch (SecurityException ignored) {
      }
    }
    String shown = !isBlank(alias) ? alias.trim() : !isBlank(btName) ? btName : address;
    return new Device(shown, btName == null ? "" : btName, address, typeName(device), paired);
  }

  /** The printer's own name, not the user's alias. */
  private String bluetoothName(BluetoothDevice device) {
    String name = null;
    try {
      name = device.getName();
    } catch (SecurityException ignored) {
    }
    if (isBlank(name)) {
      name = scannedNames.get(device.getAddress());
    }
    return isBlank(name) ? null : name.trim();
  }

  private static String typeName(BluetoothDevice device) {
    int type;
    try {
      type = device.getType();
    } catch (SecurityException error) {
      return "unknown";
    }
    switch (type) {
      case BluetoothDevice.DEVICE_TYPE_CLASSIC:
        return "classic";
      case BluetoothDevice.DEVICE_TYPE_LE:
        return "ble";
      case BluetoothDevice.DEVICE_TYPE_DUAL:
        return "dual";
      default:
        return "unknown";
    }
  }

  private static boolean isBonded(BluetoothDevice device) {
    try {
      return device.getBondState() == BluetoothDevice.BOND_BONDED;
    } catch (SecurityException error) {
      return false;
    }
  }

  private static boolean looksLikePrinter(String name) {
    if (name == null) {
      return false;
    }
    String text = name.toLowerCase(Locale.ROOT);
    return text.startsWith("a80") || text.startsWith("c80") || text.startsWith("t80")
        || text.startsWith("y50") || text.contains("tej") || text.contains("a4")
        || text.contains("seznik") || text.contains("print");
  }

  // ---------------------------------------------------------------------------
  // Connect

  /**
   * Connects to exactly this address. Works for paired devices and for ones found
   * by {@link #scan}; nothing else is tried if it fails.
   */
  public void connect(String address, Result result) {
    open();
    Op op = new Op(result);
    BluetoothAdapter adapter;
    try {
      adapter = requireAdapter();
    } catch (IllegalStateException error) {
      op.failed(error.getMessage());
      return;
    }
    if (address == null || !BluetoothAdapter.checkBluetoothAddress(address.toUpperCase(Locale.ROOT))) {
      op.failed("That Bluetooth address is not valid.");
      return;
    }
    address = address.toUpperCase(Locale.ROOT);

    if (address.equals(connectedAddress) && isConnected() && connectOp == null) {
      op.done(connectedName);
      return;
    }

    BluetoothDevice device;
    try {
      device = adapter.getRemoteDevice(address);
    } catch (IllegalArgumentException error) {
      op.failed("That Bluetooth address is not valid.");
      return;
    }
    Device info = describe(device, isBonded(device));
    if (isBlank(info.btName)) {
      op.failed("The phone does not know this printer's Bluetooth name yet. Pair it in Bluetooth settings, or tap Search nearby first.");
      return;
    }

    // Stop whatever was going on before.
    abortAttempt("Cancelled: another printer was chosen.");
    stopScan();
    cancelDiscovery();
    if (connectedAddress != null) {
      dropConnection(true);
    }

    if (DirectPrinter.handles(info.btName)) {
      connectDirect(device, info, op);
      return;
    }

    DeviceItem item = DeviceItem.build(device);
    if (item == null) {
      item = new DeviceItem();
      item.blueDevice = device;
      item.address = address;
    }
    // The SDK checks this name against its licence (NativeUtil checkBTName), so it
    // must be the printer's real Bluetooth name, never the Settings alias.
    item.name = info.btName;
    // Tells the SDK which command set to use, picked from the name as in the vendor demo.
    item.modelKey = info.model.key;

    // Classic SPP like the vendor demo. Only a BLE-only device goes through GATT.
    Printer target = "ble".equals(info.type) ? blePrinter : sppPrinter;

    final int token = ++attemptToken;
    final DeviceItem connectItem = item;
    connectOp = op;
    attemptDirect = false;
    attemptPrinter = target;
    attemptName = info.name;
    attemptAddress = address;
    attemptModel = info.model;

    connectTimeout = () -> {
      if (token == attemptToken) {
        attemptFailed("The printer did not answer. Check it is on and not connected to another phone, then try again.");
      }
    };
    main.postDelayed(connectTimeout, CONNECT_TIMEOUT_MS);

    pendingConnect = () -> {
      pendingConnect = null;
      if (token != attemptToken) {
        return;
      }
      RfcommSockets.begin();
      try {
        target.connect(connectItem);
      } catch (RuntimeException error) {
        attemptFailed(error.getMessage());
      }
    };
    // Give the old socket a moment to close before opening a new one.
    main.postDelayed(pendingConnect, CONNECT_DELAY_MS);
  }

  /** C80: our own driver, no SDK. */
  private void connectDirect(BluetoothDevice device, Device info, Op op) {
    final int token = ++attemptToken;
    connectOp = op;
    attemptDirect = true;
    attemptPrinter = null;
    attemptName = info.name;
    attemptAddress = info.address.toUpperCase(Locale.ROOT);
    attemptModel = Model.A80;
    connectTimeout = () -> {
      if (token == attemptToken) {
        attemptFailed("The printer did not answer. Check it is on and not connected to another phone, then try again.");
      }
    };
    main.postDelayed(connectTimeout, CONNECT_TIMEOUT_MS);
    pendingConnect = () -> {
      pendingConnect = null;
      if (token != attemptToken) {
        return;
      }
      RfcommSockets.begin();
      direct.connect(device, new DirectPrinter.ConnectCallback() {
        @Override
        public void onConnected() {
          main.post(() -> {
            if (token == attemptToken && connectOp != null) {
              directConnected();
            }
          });
        }

        @Override
        public void onFailed(String message) {
          main.post(() -> {
            if (token == attemptToken) {
              attemptFailed(message);
            }
          });
        }
      });
    };
    main.postDelayed(pendingConnect, CONNECT_DELAY_MS);
  }

  private void directConnected() {
    Op op = connectOp;
    clearAttemptTimers();
    connectOp = null;
    directActive = true;
    connectedName = attemptName;
    connectedAddress = attemptAddress;
    connectedModel = attemptModel;
    if (!direct.isOpen()) {
      dropConnection(false);
      op.failed("The printer closed the connection. Turn it off and on, then try again.");
      return;
    }
    op.done(connectedName);
    notifyState();
  }

  /** The printer was switched off or went out of range. */
  private void directClosed() {
    if (directActive && !direct.isOpen()) {
      dropConnection(true);
    }
  }

  private void attemptConnected() {
    Op op = connectOp;
    if (op == null) {
      return;
    }
    clearAttemptTimers();
    connectOp = null;
    printer = attemptPrinter;
    helper = printer.getHelper();
    connectedName = attemptName;
    connectedAddress = attemptAddress;
    connectedModel = attemptModel;
    tsplReadyAt = 0;
    statusUnanswered = false;
    Printer other = printer == sppPrinter ? blePrinter : sppPrinter;
    if (other != null && other != printer && other.isConnect()) {
      quietDisconnect(other);
    }
    op.done(connectedName);
    notifyState();
  }

  private void attemptFailed(String message) {
    Op op = connectOp;
    if (op == null) {
      return;
    }
    clearAttemptTimers();
    connectOp = null;
    attemptToken++;
    RfcommSockets.cancel();
    if (attemptDirect) {
      direct.close();
    }
    quietDisconnect(attemptPrinter);
    op.failed(friendlyConnectError(message));
  }

  /** Ends an attempt in progress without blaming the printer. */
  private void abortAttempt(String message) {
    Op op = connectOp;
    clearAttemptTimers();
    connectOp = null;
    attemptToken++;
    RfcommSockets.cancel();
    if (op != null) {
      if (attemptDirect) {
        direct.close();
      }
      quietDisconnect(attemptPrinter);
      op.failed(message);
    }
  }

  private void clearAttemptTimers() {
    if (connectTimeout != null) {
      main.removeCallbacks(connectTimeout);
      connectTimeout = null;
    }
    if (pendingConnect != null) {
      main.removeCallbacks(pendingConnect);
      pendingConnect = null;
    }
  }

  private String friendlyConnectError(String message) {
    String text = message == null ? "" : message.trim();
    String lower = text.toLowerCase(Locale.ROOT);
    if (lower.contains("checkbtname")) {
      return "The printer SDK's licence does not include the name \"" + attemptBtName() + "\", so this app cannot connect to it. Contact Seznik support.";
    }
    if (lower.contains("mbluetoothgatt null")) {
      return "Bluetooth LE did not start. Turn the printer off and on, then try again.";
    }
    if (lower.contains("read failed") || lower.contains("socket might closed") || lower.contains("timeout")) {
      return "The printer refused the connection. Turn it off and on, make sure no other phone is connected to it, then try again.";
    }
    if (text.isEmpty() || lower.contains("cancelled")) {
      return "Could not connect to the printer. Turn it off and on, then try again.";
    }
    return text;
  }

  private String attemptBtName() {
    BluetoothAdapter adapter = BluetoothAdapter.getDefaultAdapter();
    if (adapter == null || attemptAddress == null) {
      return "unknown";
    }
    String name = bluetoothName(adapter.getRemoteDevice(attemptAddress));
    return name == null ? "unknown" : name;
  }

  public void disconnect() {
    abortAttempt("Disconnected.");
    dropConnection(true);
  }

  private void dropConnection(boolean notify) {
    boolean had = connectedAddress != null;
    connectedAddress = null;
    connectedName = null;
    failJob("The printer was disconnected.");
    if (directActive) {
      directActive = false;
      direct.close();
    }
    quietDisconnect(sppPrinter);
    if (blePrinter != sppPrinter) {
      quietDisconnect(blePrinter);
    }
    if (had && notify) {
      notifyState();
    }
  }

  /** Ends the print in progress, if any, without talking to the printer. */
  private void failJob(String message) {
    endSheetWait();
    main.removeCallbacks(tsplNext);
    main.removeCallbacks(printWatchdog);
    main.removeCallbacks(donePoll);
    checkingDone = false;
    Op job = printOp;
    printOp = null;
    if (job != null) {
      job.failed(message);
    }
  }

  private void notifyState() {
    StateSink sink = stateSink;
    if (sink == null) {
      return;
    }
    boolean connected = isConnected();
    String name = connected ? connectedName : null;
    String address = connected ? connectedAddress : null;
    main.post(() -> sink.onState(connected, name, address));
  }

  private ConnectListener listenerFor(Printer owner) {
    return new ConnectListener() {
      @Override
      public void onConneted() {
        main.post(() -> {
          if (connectOp != null && owner == attemptPrinter) {
            attemptConnected();
          } else if (owner != printer || connectedAddress == null) {
            // A late success from an attempt the user already gave up on.
            quietDisconnect(owner);
          }
        });
      }

      @Override
      public void onConnetFailed(String message) {
        main.post(() -> {
          if (connectOp != null && owner == attemptPrinter) {
            attemptFailed(message);
          }
        });
      }

      @Override
      public void closed() {
        main.post(() -> {
          if (owner == printer && connectedAddress != null && connectOp == null && !owner.isConnect()) {
            dropConnection(true);
          }
        });
      }
    };
  }

  private void quietDisconnect(Printer target) {
    if (target == null) {
      return;
    }
    try {
      target.disconnect();
    } catch (RuntimeException ignored) {
    }
  }

  private void cancelDiscovery() {
    BluetoothAdapter adapter = BluetoothAdapter.getDefaultAdapter();
    if (adapter == null) {
      return;
    }
    try {
      if (adapter.isDiscovering()) {
        adapter.cancelDiscovery();
      }
    } catch (SecurityException ignored) {
    }
  }

  // ---------------------------------------------------------------------------
  // Print

  /** Stops after the copy that is printing now: the page being fed is always finished. */
  public void skipRemainingCopies() {
    if (sheetWaitSince != 0) {
      if (directActive) {
        endSheetWait();
      }
      // Nothing is on its way: the printer is only waiting for a sheet.
      printFailed(STOPPED_MESSAGE);
      return;
    }
    if (isPrinting()) {
      copies = Math.min(copies, Math.max(1, index));
    }
  }

  public boolean isPrinting() {
    Op job = printOp;
    return job != null && !job.isSettled();
  }

  /**
   * Prints one page image, {@code copyCount} times, the way the vendor A80 demo does:
   * read status, send the page, wait for 0xAA, read status again for the next copy.
   */
  public void printBitmap(Bitmap bitmap, int copyCount, Result result) {
    printBitmap(bitmap, copyCount, new PrintOptions(), result);
  }

  public void printBitmap(Bitmap bitmap, int copyCount, PrintOptions options, Result result) {
    Op op = new Op(result);
    if (!isConnected()) {
      op.failed("Connect the printer first.");
      return;
    }
    if (isPrinting()) {
      op.failed("The printer is still printing.");
      return;
    }
    Model model = connectedModel;
    Bitmap page = fitToPaper(bitmap, pageWidthDots());
    copies = Math.max(1, copyCount);
    index = 0;
    imageHeight = page.getHeight();
    imageName = "page-" + System.currentTimeMillis();
    jobOptions = options == null ? new PrintOptions() : options;
    sheetWaitSince = 0;
    sheetReloaded = false;
    sheetRanOut = false;
    checkingDone = false;
    statusSilence = 0;
    printOp = op;
    if (directActive) {
      direct.print(page, jobOptions, model.paperWidthMm, new DirectJob(op));
      return;
    }
    try {
      int threshold = Math.max(1, Math.min(254, jobOptions.threshold));
      helper.setImgData(threshold, new ImgData(imageName, page));
      if (model == Model.TSPL) {
        // TSPL printers answer no status; pace the labels instead (vendor demo).
        main.postDelayed(tsplNext, Math.max(0, tsplReadyAt - System.currentTimeMillis()));
      } else {
        printer.addTask(Command.get_status(), null, false, statusCall);
      }
    } catch (RuntimeException error) {
      printFailed(error.getMessage() == null ? "Could not send the page." : error.getMessage());
    }
  }

  /** Ties a page printed by our own driver to the same job state the SDK pages use. */
  private final class DirectJob implements DirectPrinter.Job {
    private final Op op;

    DirectJob(Op op) {
      this.op = op;
    }

    @Override
    public boolean active() {
      return printOp == op && !op.isSettled();
    }

    @Override
    public int copies() {
      return copies;
    }

    @Override
    public void onCopy(int copy) {
      main.post(() -> {
        if (active()) {
          index = copy;
          main.removeCallbacks(printWatchdog);
          main.postDelayed(printWatchdog, pageWaitMs() + SEND_ALLOWANCE_MS);
        }
      });
    }

    @Override
    public void onWaiting(boolean waiting) {
      main.post(() -> {
        if (active()) {
          sheetWaitSince = waiting ? System.currentTimeMillis() : 0;
          tellWaiting(waiting);
        }
      });
    }

    @Override
    public void onDone() {
      main.post(() -> {
        if (active()) {
          printFinished();
        }
      });
    }

    @Override
    public void onFailed(String message) {
      main.post(() -> {
        if (active()) {
          printFailed(message);
        }
      });
    }
  }

  /** Sends one TSPL label per run, spaced out, then reports the page done (vendor Printer_TSPL). */
  private final Runnable tsplNext = new Runnable() {
    @Override
    public void run() {
      if (printOp == null || !isConnected()) {
        return;
      }
      try {
        index++;
        PrintOptions options = jobOptions;
        Model model = Model.TSPL;
        int heightMm = Math.max(1, (int) Math.ceil(imageHeight / (double) model.dotsPerMm));
        PrintImgHelper.PrintBuild build = helper.build()
            .CreatePage(model.paperWidthMm, heightMm)
            .paperType(options.paperType)
            .density(options.density >= 0 ? Math.min(15, options.density) : 8)
            .speed(TSPL_SPEED);
        build.cls().printImg(imageName);
        if (options.paperType == PrinterConstantPool.PaperType.GAP) {
          build.fixedPoint();
        }
        helper.run(build);
        int gap = Math.max(heightMm * TSPL_MS_PER_MM, TSPL_MIN_GAP_MS);
        tsplReadyAt = System.currentTimeMillis() + gap;
        if (index >= copies) {
          Op job = printOp;
          printOp = null;
          if (job != null) {
            job.done("Printed");
          }
          return;
        }
        main.postDelayed(this, gap);
      } catch (RuntimeException error) {
        printFailed(error.getMessage() == null ? "Could not send the page." : error.getMessage());
      }
    }
  };

  public void printTestPage(Result result) {
    Op op = new Op(result);
    if (!isConnected()) {
      op.failed("Connect the printer first.");
      return;
    }
    if (isPrinting()) {
      op.failed("The printer is still printing.");
      return;
    }
    if (directActive) {
      direct.send(DirectProtocol.SELF_TEST, 0, resultOf(op, "Test page sent"));
      return;
    }
    try {
      printer.addTask(Command.print_SELFTEST(), null, false, new TaskCallback() {
        @Override
        public void sendStatus(TaskCallBean bean) {
          if (bean.status != PrinterConstantPool.Status.OK) {
            op.failed(bean.msg == null ? "Could not send the test page." : bean.msg);
          } else {
            // The self test does not always answer, so sending it is enough.
            op.done("Test page sent");
          }
        }

        @Override
        public void readCall(TaskCallBean bean) {
          op.done("Test page sent");
        }

        @Override
        public int timeOut() {
          return 8000;
        }
      });
    } catch (RuntimeException error) {
      // Socket closed between the connected check and the send, or Nearby devices permission revoked.
      op.failed(error.getMessage() == null ? "Could not send the test page." : error.getMessage());
    }
  }

  /** One copy on an A80 or Y50, the way the vendor Printer_A80 / Printer_Y50 build it. */
  private void printNext() {
    index++;
    sheetRanOut = false;
    checkingDone = false;
    printedOnly = false;
    errorAfterMs = -1;
    busyAfterError = false;
    pageStartedAt = System.currentTimeMillis();
    main.removeCallbacks(printWatchdog);
    main.postDelayed(printWatchdog, pageWaitMs() + SEND_ALLOWANCE_MS);
    PrintOptions options = jobOptions;
    Model model = connectedModel;
    int paperType = options.paperType;
    boolean marked = paperType != PrinterConstantPool.PaperType.CONTINUOUS;
    boolean tattoo = paperType == PrinterConstantPool.PaperType.TATTOO;
    // Lined up once per job, like the vendor demo (which gets all pages as one list). Doing it for every page
    // moved the paper back and forth between pages, so later pages crept off their own sheet.
    boolean lineUp = marked && ((options.firstPage && index == 1) || sheetReloaded);
    boolean pushOut = index >= copies && options.lastPage;
    sheetReloaded = false;
    PrintImgHelper.PrintBuild build = helper.build(printCall);
    build.enable();
    build.paperType(paperType);
    if (options.density >= 0) {
      build.density(DirectProtocol.heatStep(options.density));
      // The A4 HD takes only 0 to 3. For the others the finer level follows; one that refuses it keeps the step.
      if (dotsPerMm() != 12) {
        build.density(Math.min(15, options.density));
      }
    }
    if (model == Model.A80) {
      // Paper width must be the real roll width or the image shifts. The A80 ignores the height.
      build.CreatePage(model.paperWidthMm, 0);
      // Gap and black-mark paper: pull back to the mark before the first copy; black mark every copy.
      // Tattoo paper is never pulled back.
      if (!tattoo && !options.search && (lineUp || paperType == PrinterConstantPool.PaperType.BLACK)) {
        build.backoffPaper();
      }
    } else if (lineUp && !options.search) {
      // Y50: pull back to the mark before the first copy only.
      build.backoffPaper();
    }
    build.printImg(imageName);
    if (marked) {
      build.fixedPoint();
      if (pushOut) {
        build.forwardPaper();
      }
    } else if (index >= copies) {
      // No gap between copies; feed after the last one, in steps of at most 255 dots
      // (the SDK sends the length as one byte, so 320 used to feed only 64).
      for (int left = Math.max(0, options.feedDots); left > 0; left -= 255) {
        build.printLinedots(Math.min(255, left));
      }
    }
    build.disenable();
    helper.run(build);
  }

  /**
   * Reads battery, firmware, density, paper state, serial and auto-off time, one command at
   * a time. Values are the SDK's own text for each reading.
   */
  public void queryInfo(InfoSink sink) {
    Map<String, String> out = new java.util.LinkedHashMap<>();
    if (!isConnected() || isPrinting()) {
      main.post(() -> sink.onInfo(out));
      return;
    }
    if (directActive) {
      direct.queryInfo(info -> main.post(() -> sink.onInfo(info)));
      return;
    }
    // Only readings each command set implements: none has a paper-status command here
    // (asking a TSPL printer for one upsets it), and only the A80 reports its battery.
    String[] keys;
    Command[] commands;
    if (connectedModel == Model.A80) {
      keys = new String[] {"battery", "version", "density", "serial", "autoOff"};
      commands = new Command[] {
          Command.get_battervol(), Command.get_version(), Command.get_DENSITY(),
          Command.get_SN(), Command.get_shutTime()
      };
    } else {
      keys = new String[] {"version", "density", "serial", "autoOff"};
      commands = new Command[] {
          Command.get_version(), Command.get_DENSITY(), Command.get_SN(), Command.get_shutTime()
      };
    }
    queryStep(0, keys, commands, out, sink);
  }

  private void queryStep(int step, String[] keys, Command[] commands, Map<String, String> out, InfoSink sink) {
    if (step >= commands.length || !isConnected() || isPrinting()) {
      main.post(() -> sink.onInfo(out));
      return;
    }
    AtomicBoolean done = new AtomicBoolean(false);
    Runnable next = () -> queryStep(step + 1, keys, commands, out, sink);
    // Some firmware never answers a reading; move on after a short wait.
    main.postDelayed(() -> {
      if (done.compareAndSet(false, true)) {
        next.run();
      }
    }, 1600);
    try {
      printer.addTask(commands[step], null, false, new TaskCallback() {
        @Override
        public void sendStatus(TaskCallBean bean) {
          if (bean.status != PrinterConstantPool.Status.OK && done.compareAndSet(false, true)) {
            main.post(next);
          }
        }

        @Override
        public void readCall(TaskCallBean bean) {
          if (!done.compareAndSet(false, true)) {
            return;
          }
          if (bean.status != PrinterConstantPool.Status.TIMEOUT) {
            String value = "battery".equals(keys[step]) ? batteryOf(bean.data) : safeStatus(bean);
            if (value != null && !value.trim().isEmpty()) {
              out.put(keys[step], value.trim());
            }
          }
          main.post(next);
        }

        @Override
        public int timeOut() {
          return 1200;
        }
      });
    } catch (RuntimeException error) {
      if (done.compareAndSet(false, true)) {
        main.post(next);
      }
    }
  }

  /** Minutes of idle time before the printer switches itself off. */
  public void setAutoOff(int minutes, Result result) {
    Op op = new Op(result);
    if (!isConnected()) {
      op.failed("Connect the printer first.");
      return;
    }
    if (directActive) {
      direct.send(DirectProtocol.autoOff(Math.max(0, minutes)), 1000, resultOf(op, null));
      return;
    }
    try {
      printer.addTask(Command.set_ShutTime(Math.max(0, minutes)), null, false, new TaskCallback() {
        @Override
        public void sendStatus(TaskCallBean bean) {
          if (bean.status != PrinterConstantPool.Status.OK) {
            op.failed(bean.msg == null ? "The printer did not take the setting." : bean.msg);
          } else {
            op.done(null);
          }
        }

        @Override
        public void readCall(TaskCallBean bean) {
          op.done(null);
        }

        @Override
        public int timeOut() {
          return 2000;
        }
      });
    } catch (RuntimeException error) {
      op.failed(error.getMessage() == null ? "The printer did not take the setting." : error.getMessage());
    }
  }

  /**
   * Moves the paper to its next gap or black mark and up to the tear bar, by printing a short blank page. The printer
   * does that at the end of every printed page (vendor Printer_A80: fixedPoint, forwardPaper). The SDK's LEARN_LABEL,
   * and the same two commands sent without a page, did nothing for testers, and the vendor demo never sends either.
   * Done with EDGE_FOUND when the printer says the page is out, or EDGE_UNSURE when it does not say.
   */
  public void learnSheets(boolean blackMark, Result result) {
    if (isConnected() && connectedModel == Model.TSPL) {
      new Op(result).failed("This is only for the A4 printers.");
      return;
    }
    PrintOptions options = new PrintOptions();
    options.search = true;
    options.paperType = blackMark ? PrinterConstantPool.PaperType.BLACK : PrinterConstantPool.PaperType.GAP;
    options.sheets = !blackMark;
    options.feedDots = 0;
    Bitmap blank = Bitmap.createBitmap(pageWidthDots(), SEARCH_ROWS, Bitmap.Config.RGB_565);
    blank.eraseColor(android.graphics.Color.WHITE);
    printBitmap(blank, 1, options, new Result() {
      @Override
      public void onDone(String message) {
        result.onDone(options.confirmed ? EDGE_FOUND : EDGE_UNSURE);
      }

      @Override
      public void onFailed(String message) {
        result.onFailed(PAGE_ERROR.equals(message) ? edgeMissing(blackMark) : message);
      }
    });
  }

  static String edgeMissing(boolean blackMark) {
    return blackMark
        ? "The printer did not find a black mark. Check that the paper has a black line at each tear line and that this side faces the way the printer expects, then try again."
        : "The printer did not find the end of the sheet. Put in a sheet, then try again.";
  }

  private Result resultOf(Op op, String message) {
    return new Result() {
      @Override
      public void onDone(String ignored) {
        op.done(message);
      }

      @Override
      public void onFailed(String error) {
        op.failed(error);
      }
    };
  }

  private void endSheetWait() {
    main.removeCallbacks(sheetPoll);
    if (sheetWaitSince == 0) {
      return;
    }
    sheetWaitSince = 0;
    tellWaiting(false);
  }

  private void tellWaiting(boolean waiting) {
    WaitSink sink = jobOptions.waitSink;
    if (sink != null) {
      main.post(() -> sink.onWaiting(waiting));
    }
  }

  private void printFinished() {
    main.removeCallbacks(tsplNext);
    main.removeCallbacks(printWatchdog);
    main.removeCallbacks(donePoll);
    checkingDone = false;
    Op job = printOp;
    printOp = null;
    // Between the pages of one job the SDK's queue is left alone, as in the vendor demo: clearing it there can drop
    // the first command of the next page.
    if (jobOptions.lastPage) {
      stopHelper();
    }
    if (job != null) {
      job.done("Printed");
    }
  }

  private void printFailed(String message) {
    endSheetWait();
    main.removeCallbacks(tsplNext);
    main.removeCallbacks(printWatchdog);
    main.removeCallbacks(donePoll);
    checkingDone = false;
    Op job = printOp;
    printOp = null;
    stopHelper();
    if (job != null) {
      job.failed(message);
    }
  }

  private void stopHelper() {
    try {
      if (helper != null) {
        helper.stopPrint();
      }
    } catch (RuntimeException ignored) {
    }
  }

  /**
   * 0 ready, -1 printing, -2 cover open, -3 out of paper, -4 low battery, -5 overheated.
   * Ready, low battery and printing may continue (vendor demo).
   */
  private final TaskCallback statusCall = new TaskCallback() {
    @Override
    public void sendStatus(TaskCallBean bean) {
      if (bean.status != PrinterConstantPool.Status.OK) {
        printFailed(bean.msg == null ? "Could not read the printer status." : bean.msg);
      }
    }

    @Override
    public void readCall(TaskCallBean bean) {
      if (printOp == null) {
        return;
      }
      String status = isLateDone(bean.data) ? null : safeStatus(bean);
      if (status == null) {
        statusSilence++;
        // While waiting for a sheet, keep looking: a quiet printer is not a sheet.
        boolean waiting = sheetWaitSince != 0 && System.currentTimeMillis() - sheetWaitSince < SHEET_WAIT_MS;
        if (waiting || statusSilence < (statusUnanswered ? 1 : STATUS_TRIES)) {
          main.postDelayed(sheetPoll, STATUS_RETRY_MS);
          return;
        }
        if (sheetWaitSince != 0) {
          printFailed("No sheet was put in. Put in a sheet, then print again.");
          return;
        }
        sendPage();
        return;
      }
      statusSilence = 0;
      statusUnanswered = false;
      if (jobOptions.sheets && !jobOptions.search && "-3".equals(status)) {
        // The next sheet is not in yet.
        if (sheetWaitSince == 0) {
          sheetWaitSince = System.currentTimeMillis();
          tellWaiting(true);
        }
        if (System.currentTimeMillis() - sheetWaitSince < SHEET_WAIT_MS) {
          main.postDelayed(sheetPoll, SHEET_POLL_MS);
        } else {
          printFailed("No sheet was put in. Put in a sheet, then print again.");
        }
        return;
      }
      if (sheetWaitSince != 0 && ("0".equals(status) || "-4".equals(status) || "-1".equals(status))) {
        // A sheet is in: let the printer take hold of it, then line it up.
        endSheetWait();
        sheetReloaded = true;
        main.postDelayed(sheetPoll, SHEET_SETTLE_MS);
        return;
      }
      if (!status.equals("0") && !status.equals("-4") && !status.equals("-1")) {
        printFailed(statusMessage(status));
        return;
      }
      sendPage();
    }

    private void sendPage() {
      try {
        printNext();
      } catch (RuntimeException error) {
        printFailed(error.getMessage() == null ? "Could not send the page." : error.getMessage());
      }
    }

    @Override
    public int timeOut() {
      return 1000;
    }
  };

  /** "Page done" (AA or OK) from the page before, arriving late: not an answer to the status question. */
  private static boolean isLateDone(byte[] data) {
    return data != null && data.length > 0
        && (data[0] == (byte) 0xAA || (data.length == 3 && data[2] == (byte) 0xAA)
            || (data.length >= 2 && data[0] == 'O' && data[1] == 'K'));
  }

  /** Longest wait for one page. Grows with the image height (vendor demo). */
  private int pageWaitMs() {
    // Finding an edge can take a whole sheet, however short the page is.
    return jobOptions.search ? EDGE_WAIT_MS : Math.max(imageHeight * 30, 10 * 1000);
  }

  /** This page is out and at its edge, going by the printer's own "done". */
  private boolean edgeDone(byte[] data) {
    return DirectProtocol.atEdge(data, jobOptions.paperType, imageHeight, System.currentTimeMillis() - pageStartedAt);
  }

  /** What "ER" means for the page being printed: see {@link DirectProtocol#edgeLost}. */
  private String pageError() {
    boolean lost = !jobOptions.search
        && DirectProtocol.edgeLost(jobOptions.paperType, imageHeight, System.currentTimeMillis() - pageStartedAt, printedOnly);
    return lost ? NO_EDGE : PAGE_ERROR;
  }

  /** "ER" for the page being printed. The page may be out, or still coming out: ask the printer before calling it failed. */
  private void errorReply() {
    String problem = pageError();
    if (jobOptions.search || NO_EDGE.equals(problem)) {
      printFailed(problem);
      return;
    }
    if (errorAfterMs < 0) {
      errorAfterMs = System.currentTimeMillis() - pageStartedAt;
    }
    checkingDone = true;
    readyAnswers = 0;
    quietAnswers = 0;
    main.removeCallbacks(donePoll);
    main.postDelayed(donePoll, DONE_POLL_MS);
  }

  /** The printer has stopped after "ER": the page is out, or it was refused. */
  private void settleError() {
    if (!DirectProtocol.printedDespiteError(errorAfterMs, imageHeight, busyAfterError)) {
      printFailed(PAGE_ERROR);
    } else if (DirectProtocol.edgeMissed(jobOptions.paperType, errorAfterMs, imageHeight)) {
      printFailed(NO_EDGE);
    } else {
      pageOut();
    }
  }

  private void logAnswer(String from, TaskCallBean bean) {
    android.util.Log.i("A4Printer", from + " " + DirectProtocol.hex(bean.data) + " status=" + bean.status + " after="
        + (System.currentTimeMillis() - pageStartedAt) + "ms rows=" + imageHeight + " paper=" + jobOptions.paperType
        + " density=" + jobOptions.density);
  }

  /** One copy is out: finish, or go on with the next one. */
  private void pageOut() {
    if (printOp == null) {
      return;
    }
    main.removeCallbacks(donePoll);
    checkingDone = false;
    if (statusSilence > 0) {
      statusUnanswered = true;
    }
    statusSilence = 0;
    if (index >= copies) {
      printFinished();
      return;
    }
    try {
      // Copy done; check status again, then send the next copy.
      printer.addTask(Command.get_status(), null, false, statusCall);
    } catch (RuntimeException error) {
      printFailed(error.getMessage() == null ? "Could not send the page." : error.getMessage());
    }
  }

  /** The answer to "are you ready?" after a page that was not reported as done. */
  private final TaskCallback doneCall = new TaskCallback() {
    @Override
    public void sendStatus(TaskCallBean bean) {
      if (checkingDone && bean.status != PrinterConstantPool.Status.OK) {
        printFailed(bean.msg == null ? "Could not read the printer status." : bean.msg);
      }
    }

    @Override
    public void readCall(TaskCallBean bean) {
      if (printOp == null || !checkingDone) {
        return;
      }
      logAnswer("asked", bean);
      if ((isLateDone(bean.data) && edgeDone(bean.data)) || (jobOptions.sheets && sheetRanOut)) {
        jobOptions.confirmed = true;
        pageOut();
        return;
      }
      boolean errorAgain = bean.data != null && DirectProtocol.isError(bean.data);
      if (errorAgain && errorAfterMs < 0) {
        errorReply();
        return;
      }
      String status = errorAgain ? null : safeStatus(bean);
      if (errorAfterMs >= 0 && !errorAgain && (status == null || "-1".equals(status))) {
        busyAfterError = true;
      }
      if ("0".equals(status) || "-4".equals(status)) {
        quietAnswers = 0;
        // "Ready" while the paper still moves to the edge does not count.
        if (System.currentTimeMillis() - pageStartedAt >= (long) imageHeight * DirectProtocol.READY_MS_PER_ROW && ++readyAnswers >= 2) {
          if (errorAfterMs >= 0) {
            settleError();
          } else {
            pageOut();
          }
          return;
        }
      } else if (jobOptions.sheets && "-3".equals(status)) {
        // The sheet has left the printer.
        jobOptions.confirmed = true;
        pageOut();
        return;
      } else if ("-2".equals(status) || "-3".equals(status) || "-5".equals(status)) {
        printFailed(statusMessage(status));
        return;
      } else {
        readyAnswers = 0;
        if (status == null) {
          quietAnswers++;
          if (printedOnly && quietAnswers >= 4) {
            // The picture is out and it answers nothing more: go on.
            pageOut();
            return;
          }
          if (errorAfterMs >= 0 && quietAnswers >= 6
              && System.currentTimeMillis() - pageStartedAt >= (long) imageHeight * DirectProtocol.READY_MS_PER_ROW) {
            settleError();
            return;
          }
        }
      }
      if (System.currentTimeMillis() - pageStartedAt >= pageWaitMs()) {
        printFailed(quietAnswers > 0
            ? "The printer is not answering. Turn it off and on, connect again, then print."
            : "The printer timed out while printing.");
        return;
      }
      main.postDelayed(donePoll, DONE_POLL_MS);
    }

    @Override
    public int timeOut() {
      return 1000;
    }
  };

  private final TaskCallback printCall = new TaskCallback() {
    @Override
    public void sendStatus(TaskCallBean bean) {
      if (bean.status != PrinterConstantPool.Status.OK) {
        printFailed(bean.msg == null ? "Sending the page failed." : bean.msg);
      }
    }

    @Override
    public void readCall(TaskCallBean bean) {
      if (printOp == null) {
        return;
      }
      logAnswer("page", bean);
      // Loose sheets: the sheet has left the printer, so there was no next edge to find and answer "OK" for.
      boolean sheetDone = jobOptions.sheets && sheetRanOut;
      if (bean.status == PrinterConstantPool.Status.TIMEOUT && !sheetDone) {
        // No "page done" yet. Not every printer sends it: ask whether it is ready instead.
        checkingDone = true;
        readyAnswers = 0;
        quietAnswers = 0;
        main.post(donePoll);
        return;
      }
      if (bean.status != PrinterConstantPool.Status.OK && !sheetDone) {
        // "ER": not always a page that did not print.
        errorReply();
        return;
      }
      if (!sheetDone && !edgeDone(bean.data)) {
        // Printed, but not at the edge yet: wait for "OK", or ask.
        checkingDone = true;
        printedOnly = true;
        readyAnswers = 0;
        quietAnswers = 0;
        long now = System.currentTimeMillis();
        main.postDelayed(donePoll, Math.max(DONE_POLL_MS,
            DirectProtocol.askAfterPrinted(pageStartedAt, now, imageHeight, jobOptions.search) - now));
        return;
      }
      // The SDK answers a page once, when it sees 0xAA or "OK" (other bytes go to taskCallback), and then
      // forgets the task: waiting for a second answer here would wait for ever.
      jobOptions.confirmed = true;
      pageOut();
    }

    @Override
    public int timeOut() {
      if (jobOptions.sheets && sheetRanOut) {
        // Counted from the start of the page, not from now.
        return (int) (sheetRanOutAt - pageStartedAt) + SHEET_OUT_MS;
      }
      // About as long as printing the page takes; after that doneCall asks.
      return DirectProtocol.quietMs(jobOptions.paperType, imageHeight, jobOptions.search);
    }
  };

  /** Bytes nobody asked for. Printers report trouble as FF 01..04 (vendor YXSDK.proactivelyReport). */
  private final TaskCallback taskCallback = new TaskCallback() {
    @Override
    public void sendStatus(TaskCallBean bean) {}

    @Override
    public void readCall(TaskCallBean bean) {
      byte[] data = bean.data;
      if (printOp != null && checkingDone && isLateDone(data) && edgeDone(data)) {
        jobOptions.confirmed = true;
        pageOut();
        return;
      }
      if (printOp == null || data == null || data.length != 2 || data[0] != (byte) 0xFF) {
        return;
      }
      // Each report also restarts the SDK's own timeout, so end the page here. 04 (low battery) may go on.
      if (data[1] == 1 && jobOptions.sheets) {
        // The sensor sits before the print head: this is the end of the sheet being printed, not a fault.
        if (!sheetRanOut) {
          sheetRanOutAt = System.currentTimeMillis();
          sheetRanOut = true;
        }
      } else if (data[1] == 1) {
        printFailed(statusMessage("-3"));
      } else if (data[1] == 2) {
        printFailed(statusMessage("-2"));
      } else if (data[1] == 3) {
        printFailed(statusMessage("-5"));
      }
    }

    @Override
    public int timeOut() {
      return 1000;
    }
  };

  /** The percentage is the last byte of the answer ("00 64" = 100%). Anything else is an answer to another question. */
  private static String batteryOf(byte[] data) {
    if (data == null || data.length == 0 || data.length > 4) return null;
    int value = data[data.length - 1] & 0xFF;
    return value >= 1 && value <= 100 ? String.valueOf(value) : null;
  }

  private String safeStatus(TaskCallBean bean) {
    try {
      return printer.data2Str(bean);
    } catch (Exception error) {
      return null;
    }
  }

  private String statusMessage(String status) {
    if ("-2".equals(status)) return "The paper cover is open.";
    if ("-3".equals(status)) return "The printer is out of paper.";
    if ("-5".equals(status)) return "The print head is too hot. Let it cool, then try again.";
    return "The printer is not ready (" + status + ").";
  }

  public void release() {
    abortAttempt("Closed.");
    stopScan();
    dropConnection(false);
    direct.release();
    if (sppPrinter != null) {
      sppPrinter.release();
    }
    if (blePrinter != null && blePrinter != sppPrinter) {
      blePrinter.release();
    }
    printer = null;
    helper = null;
    sppPrinter = null;
    blePrinter = null;
  }

  // ---------------------------------------------------------------------------
  // Bitmaps

  /** Scales to the printable width on a white background. Returns the source if it already fits. */
  static Bitmap fitToPaper(Bitmap source, int width) {
    if (source.getWidth() == width && !source.hasAlpha()) {
      return source;
    }
    float scale = width / (float) source.getWidth();
    int targetHeight = Math.max(1, Math.round(source.getHeight() * scale));
    Bitmap page = Bitmap.createBitmap(width, targetHeight, Bitmap.Config.ARGB_8888);
    page.setHasAlpha(false);
    Canvas canvas = new Canvas(page);
    canvas.drawColor(Color.WHITE);
    Matrix matrix = new Matrix();
    matrix.setScale(scale, scale);
    canvas.drawBitmap(source, matrix, new android.graphics.Paint(android.graphics.Paint.FILTER_BITMAP_FLAG));
    return page;
  }

  static Bitmap transform(Bitmap source, boolean mirrored, boolean landscape) {
    Bitmap current = source;
    if (landscape) {
      Matrix matrix = new Matrix();
      matrix.postRotate(90);
      Bitmap next = Bitmap.createBitmap(current, 0, 0, current.getWidth(), current.getHeight(), matrix, true);
      if (next != current) {
        current.recycle();
      }
      current = next;
    }
    if (mirrored) {
      Matrix matrix = new Matrix();
      matrix.preScale(-1f, 1f);
      Bitmap next = Bitmap.createBitmap(current, 0, 0, current.getWidth(), current.getHeight(), matrix, true);
      if (next != current) {
        current.recycle();
      }
      current = next;
    }
    return current;
  }

  private static boolean isBlank(String value) {
    return value == null || value.trim().isEmpty();
  }
}
