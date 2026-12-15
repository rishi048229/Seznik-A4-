import java.io.ByteArrayOutputStream;
import java.io.DataOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Enumeration;
import java.util.zip.ZipEntry;
import java.util.zip.ZipFile;
import java.util.zip.ZipOutputStream;

/**
 * Patches the vendor PrintSDK classes.jar so its classic Bluetooth (SPP) connect goes through
 * expo.modules.thermalprinter.RfcommSockets:
 *
 *   BluetoothDevice.createRfcommSocketToServiceRecord(uuid)  ->  RfcommSockets.open(device, uuid)
 *   BluetoothSocket.connect()                                ->  RfcommSockets.finish(socket)
 *
 * Both swaps keep the stack shape (invokevirtual with a receiver becomes invokestatic with the
 * receiver as the first argument), so no stack-map frames change. The class is found by
 * scanning for the call, not by its obfuscated name, which changes between SDK versions.
 *
 * Usage: java PatchSdk.java <vendor classes.jar> <patched output.jar>
 */
public class PatchSdk {
  static final String TARGET = "expo/modules/thermalprinter/RfcommSockets";

  public static void main(String[] args) throws IOException {
    if (args.length != 2) {
      System.err.println("Usage: java PatchSdk.java <classes.jar> <out.jar>");
      System.exit(2);
    }
    int patched = 0;
    try (ZipFile in = new ZipFile(args[0]);
         ZipOutputStream out = new ZipOutputStream(Files.newOutputStream(Path.of(args[1])))) {
      Enumeration<? extends ZipEntry> entries = in.entries();
      while (entries.hasMoreElements()) {
        ZipEntry entry = entries.nextElement();
        byte[] data;
        try (InputStream stream = in.getInputStream(entry)) {
          data = stream.readAllBytes();
        }
        if (entry.getName().endsWith(".class")) {
          byte[] next = patchClass(data);
          if (next != null) {
            System.out.println("patched " + entry.getName());
            data = next;
            patched++;
          }
        }
        ZipEntry copy = new ZipEntry(entry.getName());
        copy.setTime(entry.getTime());
        out.putNextEntry(copy);
        out.write(data);
        out.closeEntry();
      }
    }
    if (patched != 1) {
      Files.deleteIfExists(Path.of(args[1]));
      throw new IllegalStateException("Expected exactly one class to patch, found " + patched);
    }
  }

  /** Returns the patched class, or null if this class has no SPP connect call. */
  static byte[] patchClass(byte[] b) throws IOException {
    int count = u2(b, 8);
    String[] utf8 = new String[count];
    int[] tag = new int[count];
    int[] a = new int[count];
    int[] c = new int[count];
    int p = 10;
    for (int i = 1; i < count; i++) {
      int t = b[p] & 0xff;
      tag[i] = t;
      switch (t) {
        case 1: {
          int len = u2(b, p + 1);
          utf8[i] = new String(b, p + 3, len, StandardCharsets.UTF_8);
          p += 3 + len;
          break;
        }
        case 3: case 4: p += 5; break;
        case 5: case 6: p += 9; i++; break;
        case 7: case 8: case 16: case 19: case 20: a[i] = u2(b, p + 1); p += 3; break;
        case 9: case 10: case 11: case 12: case 17: case 18:
          a[i] = u2(b, p + 1); c[i] = u2(b, p + 3); p += 5; break;
        case 15: p += 4; break;
        default: throw new IOException("Unknown constant tag " + t);
      }
    }
    int cpEnd = p;

    int createRef = findMethodref(tag, a, c, utf8, "android/bluetooth/BluetoothDevice",
        "createRfcommSocketToServiceRecord", "(Ljava/util/UUID;)Landroid/bluetooth/BluetoothSocket;");
    int connectRef = findMethodref(tag, a, c, utf8, "android/bluetooth/BluetoothSocket", "connect", "()V");
    if (createRef < 0 || connectRef < 0) {
      return null;
    }

    // Append the RfcommSockets method references to the constant pool.
    ByteArrayOutputStream extra = new ByteArrayOutputStream();
    DataOutputStream cp = new DataOutputStream(extra);
    int n = count;
    int classUtf = n++; utf(cp, TARGET);
    int classRef = n++; cp.writeByte(7); cp.writeShort(classUtf);
    int openRef = methodref(cp, n, classRef, "open",
        "(Landroid/bluetooth/BluetoothDevice;Ljava/util/UUID;)Landroid/bluetooth/BluetoothSocket;");
    n += 4;
    int finishRef = methodref(cp, n, classRef, "finish", "(Landroid/bluetooth/BluetoothSocket;)V");
    n += 4;
    cp.flush();

    byte[] rest = java.util.Arrays.copyOfRange(b, cpEnd, b.length);
    replaceOnce(rest, createRef, openRef);
    replaceOnce(rest, connectRef, finishRef);

    ByteArrayOutputStream result = new ByteArrayOutputStream();
    result.write(b, 0, 8);
    result.write((n >> 8) & 0xff);
    result.write(n & 0xff);
    result.write(b, 10, cpEnd - 10);
    result.write(extra.toByteArray());
    result.write(rest);
    return result.toByteArray();
  }

  /** invokevirtual #from  ->  invokestatic #to. The call must appear exactly once. */
  static void replaceOnce(byte[] code, int from, int to) throws IOException {
    int hit = -1;
    for (int i = 0; i + 2 < code.length; i++) {
      if ((code[i] & 0xff) == 0xb6 && u2(code, i + 1) == from) {
        if (hit >= 0) throw new IOException("Call #" + from + " appears more than once");
        hit = i;
      }
    }
    if (hit < 0) throw new IOException("Call #" + from + " not found");
    code[hit] = (byte) 0xb8;
    code[hit + 1] = (byte) (to >> 8);
    code[hit + 2] = (byte) to;
  }

  static int findMethodref(int[] tag, int[] a, int[] c, String[] utf8, String owner, String name, String desc) {
    for (int i = 1; i < tag.length; i++) {
      if (tag[i] != 10) continue;
      int cls = a[i];
      int nat = c[i];
      if (tag[cls] != 7 || tag[nat] != 12) continue;
      if (owner.equals(utf8[a[cls]]) && name.equals(utf8[a[nat]]) && desc.equals(utf8[c[nat]])) {
        return i;
      }
    }
    return -1;
  }

  /** Writes Utf8 name, Utf8 desc, NameAndType, Methodref starting at index start; returns the Methodref index. */
  static int methodref(DataOutputStream cp, int start, int classRef, String name, String desc) throws IOException {
    utf(cp, name);
    utf(cp, desc);
    cp.writeByte(12); cp.writeShort(start); cp.writeShort(start + 1);
    cp.writeByte(10); cp.writeShort(classRef); cp.writeShort(start + 2);
    return start + 3;
  }

  static void utf(DataOutputStream cp, String s) throws IOException {
    cp.writeByte(1);
    cp.writeUTF(s);
  }

  static int u2(byte[] b, int p) {
    return ((b[p] & 0xff) << 8) | (b[p + 1] & 0xff);
  }
}
