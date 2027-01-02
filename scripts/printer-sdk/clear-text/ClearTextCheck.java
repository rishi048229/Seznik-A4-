package expo.modules.thermalprinter;

import java.nio.file.*;

/** Reads raw grey pages and writes the dots ClearText.java makes of them: see check.ts. */
public class ClearTextCheck {
  public static void main(String[] a) throws Exception {
    for (int i = 0; i + 2 < a.length; i += 3) {
      byte[] grey = Files.readAllBytes(Path.of(a[i]));
      int w = Integer.parseInt(a[i + 1]);
      Files.write(Path.of(a[i] + ".dots"), ClearText.dots(grey, w, grey.length / w, Integer.parseInt(a[i + 2])));
    }
  }
}
