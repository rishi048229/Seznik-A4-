package expo.modules.thermalprinter;

import android.bluetooth.BluetoothAdapter;
import android.bluetooth.BluetoothDevice;
import android.bluetooth.BluetoothSocket;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.os.Build;
import android.os.ParcelUuid;

import com.print.base.utils.SDKUtils;

import java.io.IOException;
import java.lang.reflect.Method;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;

/**
 * Opens the classic port the vendor SDK then prints through.
 *
 * The vendor SDK (PrintSDK-36) is patched so its SPP connect calls {@link #open}
 * instead of createRfcommSocketToServiceRecord, and {@link #finish} instead of
 * BluetoothSocket.connect. The SDK's own secure lookup fails immediately on this
 * printer, so several socket kinds are tried in turn.
 *
 * Attempts can be cancelled. The SDK runs every connect twice (a first try, then
 * a retry 1.5s later) on its own thread, so without cancellation a connect the
 * app had already given up on could still succeed in the background.
 */
public final class RfcommSockets {
  private static final UUID SPP = UUID.fromString("00001101-0000-1000-8000-00805F9B34FB");
  /** Most attempts fail within a few seconds; this only caps a connect that hangs. */
  private static final int ATTEMPT_TIMEOUT_MS = 12000;

  private static final int KIND_INSECURE_SERVICE = 0;
  private static final int KIND_INSECURE_SPP = 1;
  private static final int KIND_SECURE_SPP = 2;
  private static final int KIND_CHANNEL_1 = 3;

  private static volatile boolean exemptionsApplied;
  private static volatile BluetoothSocket current;
  private static volatile IOException lastError;
  /** Bumped on every cancel, so an open() already running knows to stop. */
  private static volatile int generation;
  /** Set by cancel(), cleared by begin(): blocks the SDK's automatic retry. */
  private static volatile boolean blocked = true;
  /** The socket kind that last worked, per printer address, tried first next time. */
  private static final Map<String, Integer> preferred = new ConcurrentHashMap<>();

  private RfcommSockets() {}

  /** Allow the next connect. Call right before handing a device to the SDK. */
  public static void begin() {
    blocked = false;
  }

  /** Stop the connect in progress and refuse further attempts until {@link #begin}. */
  public static void cancel() {
    blocked = true;
    generation++;
    close();
  }

  public static void close() {
    BluetoothSocket socket = current;
    current = null;
    if (socket == null) {
      return;
    }
    try {
      socket.close();
    } catch (IOException ignored) {
    }
  }

  /**
   * Called by the SDK instead of createRfcommSocketToServiceRecord.
   * Returns a socket that is already connected.
   */
  public static BluetoothSocket open(BluetoothDevice device, UUID uuid) throws IOException {
    if (device == null) {
      throw new IOException("Missing Bluetooth device");
    }
    int gen = generation;
    checkActive(gen);
    stopDiscovery();
    waitUntilIdle();
    checkActive(gen);
    refreshServiceRecords(device);
    UUID service = uuid == null ? SPP : uuid;
    lastError = null;

    List<Integer> order = new ArrayList<>();
    Integer known = preferred.get(device.getAddress());
    if (known != null) {
      order.add(known);
    }
    for (int kind : new int[] {KIND_INSECURE_SERVICE, KIND_INSECURE_SPP, KIND_SECURE_SPP, KIND_CHANNEL_1}) {
      if (kind == KIND_INSECURE_SPP && SPP.equals(service)) {
        continue; // same socket as KIND_INSECURE_SERVICE
      }
      if (!order.contains(kind)) {
        order.add(kind);
      }
    }

    for (int kind : order) {
      checkActive(gen);
      BluetoothSocket socket = connect(() -> create(device, service, kind), ATTEMPT_TIMEOUT_MS);
      if (socket != null) {
        if (gen != generation) {
          closeQuiet(socket);
          throw new IOException("Connection cancelled");
        }
        preferred.put(device.getAddress(), kind);
        return socket;
      }
    }
    checkActive(gen);
    IOException error = lastError;
    if (error == null) {
      error = new IOException("The printer did not answer. Turn it off and on, then try again.");
    }
    throw error;
  }

  private static void checkActive(int gen) throws IOException {
    if (blocked || gen != generation) {
      throw new IOException("Connection cancelled");
    }
  }

  private static BluetoothSocket create(BluetoothDevice device, UUID service, int kind) throws IOException {
    switch (kind) {
      case KIND_INSECURE_SERVICE:
        return device.createInsecureRfcommSocketToServiceRecord(service);
      case KIND_INSECURE_SPP:
        return device.createInsecureRfcommSocketToServiceRecord(SPP);
      case KIND_SECURE_SPP:
        return device.createRfcommSocketToServiceRecord(SPP);
      default:
        return insecureChannel(device);
    }
  }

  /**
   * Called by the SDK instead of BluetoothSocket.connect.
   * The socket from {@link #open} is already connected, so this must not open it again.
   */
  public static void finish(BluetoothSocket socket) throws IOException {
    if (socket == null) {
      throw new IOException("Missing Bluetooth socket");
    }
    if (socket.isConnected()) {
      return;
    }
    socket.connect();
  }

  private interface Opener {
    BluetoothSocket open() throws Exception;
  }

  private static BluetoothSocket connect(Opener opener, int timeoutMs) {
    BluetoothSocket socket = null;
    try {
      socket = opener.open();
    } catch (Exception error) {
      remember(error);
      return null;
    }
    if (socket == null) {
      remember(new IOException("Could not open the printer port."));
      return null;
    }
    final BluetoothSocket connecting = socket;
    current = connecting;
    ExecutorService pool = Executors.newSingleThreadExecutor();
    Future<Boolean> task = pool.submit(new Callable<Boolean>() {
      @Override
      public Boolean call() throws Exception {
        connecting.connect();
        return Boolean.TRUE;
      }
    });
    try {
      task.get(timeoutMs, TimeUnit.MILLISECONDS);
      if (connecting.isConnected()) {
        return connecting;
      }
      remember(new IOException("The printer did not accept the connection."));
    } catch (TimeoutException error) {
      task.cancel(true);
      remember(new IOException("The printer did not answer. Turn it off and on, then try again."));
    } catch (Exception error) {
      remember(error);
    } finally {
      pool.shutdownNow();
    }
    closeQuiet(connecting);
    if (current == connecting) {
      current = null;
    }
    return null;
  }

  private static void remember(Throwable error) {
    IOException next = asIo(error);
    if (next == null) {
      return;
    }
    if (lastError == null || isTimeout(lastError)) {
      lastError = next;
    }
  }

  private static IOException asIo(Throwable error) {
    if (error == null) {
      return null;
    }
    Throwable cause = error.getCause();
    if (cause instanceof IOException) {
      return (IOException) cause;
    }
    if (error instanceof IOException) {
      return (IOException) error;
    }
    String message = error.getMessage();
    return new IOException(message == null || message.trim().isEmpty() ? "Could not connect." : message, error);
  }

  private static boolean isTimeout(IOException error) {
    String message = error.getMessage();
    return message != null && message.toLowerCase().contains("did not answer");
  }

  private static void closeQuiet(BluetoothSocket socket) {
    try {
      socket.close();
    } catch (IOException ignored) {
    }
  }

  private static void waitUntilIdle() {
    BluetoothAdapter adapter = BluetoothAdapter.getDefaultAdapter();
    if (adapter == null) {
      return;
    }
    for (int i = 0; i < 20; i++) {
      try {
        if (!adapter.isDiscovering()) {
          break;
        }
      } catch (SecurityException error) {
        break;
      }
      pause(100);
    }
    pause(300);
  }

  private static void refreshServiceRecords(BluetoothDevice device) {
    try {
      ParcelUuid[] cached = device.getUuids();
      if (cached != null) {
        for (ParcelUuid id : cached) {
          if (id != null && SPP.equals(id.getUuid())) {
            return;
          }
        }
      }
    } catch (SecurityException ignored) {
    }
    Context context;
    try {
      context = SDKUtils.getContext();
    } catch (Throwable error) {
      return;
    }
    if (context == null) {
      return;
    }
    CountDownLatch found = new CountDownLatch(1);
    BroadcastReceiver receiver = new BroadcastReceiver() {
      @Override
      public void onReceive(Context ctx, Intent intent) {
        if (intent != null && BluetoothDevice.ACTION_UUID.equals(intent.getAction())) {
          found.countDown();
        }
      }
    };
    IntentFilter filter = new IntentFilter(BluetoothDevice.ACTION_UUID);
    try {
      if (Build.VERSION.SDK_INT >= 33) {
        context.registerReceiver(receiver, filter, Context.RECEIVER_EXPORTED);
      } else {
        context.registerReceiver(receiver, filter);
      }
      try {
        device.fetchUuidsWithSdp();
      } catch (SecurityException ignored) {
        return;
      }
      found.await(2500, TimeUnit.MILLISECONDS);
    } catch (InterruptedException error) {
      Thread.currentThread().interrupt();
    } finally {
      try {
        context.unregisterReceiver(receiver);
      } catch (IllegalArgumentException ignored) {
      }
    }
  }

  private static void stopDiscovery() {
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

  private static void pause(int millis) {
    try {
      Thread.sleep(millis);
    } catch (InterruptedException error) {
      Thread.currentThread().interrupt();
    }
  }

  private static BluetoothSocket insecureChannel(BluetoothDevice device) throws IOException {
    allowHiddenBluetooth();
    BluetoothSocket socket = invokeChannel(device, "createInsecureRfcommSocket");
    if (socket != null) {
      return socket;
    }
    socket = invokeChannel(device, "createRfcommSocket");
    if (socket != null) {
      return socket;
    }
    throw new IOException("Could not open classic Bluetooth channel 1.");
  }

  private static BluetoothSocket invokeChannel(BluetoothDevice device, String methodName) {
    try {
      Method method = device.getClass().getMethod(methodName, int.class);
      Object socket = method.invoke(device, Integer.valueOf(1));
      if (socket instanceof BluetoothSocket) {
        return (BluetoothSocket) socket;
      }
    } catch (Throwable ignored) {
    }
    return null;
  }

  private static void allowHiddenBluetooth() {
    if (exemptionsApplied) {
      return;
    }
    synchronized (RfcommSockets.class) {
      if (exemptionsApplied) {
        return;
      }
      try {
        Class<?> runtimeClass = Class.forName("dalvik.system.VMRuntime");
        Method getRuntime = runtimeClass.getDeclaredMethod("getRuntime");
        Object runtime = getRuntime.invoke(null);
        Method setExemptions = runtimeClass.getDeclaredMethod("setHiddenApiExemptions", String[].class);
        setExemptions.invoke(runtime, (Object) new String[] {"Landroid/bluetooth/BluetoothDevice;"});
      } catch (Throwable ignored) {
      }
      exemptionsApplied = true;
    }
  }
}
