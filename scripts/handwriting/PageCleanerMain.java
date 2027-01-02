package expo.modules.thermalprinter;

import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;

/** Runs PageCleaner.java on a raw RGBA file, for check.ts --java. Not part of the app. */
public final class PageCleanerMain {
  public static void main(String[] args) throws Exception {
    byte[] rgba = Files.readAllBytes(Paths.get(args[0]));
    int w = Integer.parseInt(args[1]);
    int h = Integer.parseInt(args[2]);
    long first = System.nanoTime();
    PageCleaner done = new PageCleaner(rgba, w, h);
    long once = System.nanoTime();
    done = new PageCleaner(rgba, w, h);
    long twice = System.nanoTime();
    Path out = Paths.get(args[3]);
    Files.write(out.resolve("page.raw"), done.page);
    Files.write(out.resolve("map.raw"), done.map);
    System.out.println((once - first) / 1000000 + " ms cold, " + (twice - once) / 1000000 + " ms warm");
  }
}
