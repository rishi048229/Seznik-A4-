# Printer SDK

`modules/thermal-printer/android/libs/print-sdk.jar` is the vendor PrintSDK (`com.yx.print:PrintSDK`,
now 70.1) with one change: its classic Bluetooth connect calls
`expo.modules.thermalprinter.RfcommSockets.open/finish` instead of
`createRfcommSocketToServiceRecord` / `BluetoothSocket.connect`. That swap makes the
connect reliable on the Seznik printers and lets the app cancel it.

The untouched vendor AAR sits next to it (`libs/PrintSDK-70.1.aar`). Its native
libraries are copied into `src/main/jniLibs/`.

## Updating to a new SDK version

1. Download `PrintSDK-<v>.aar` from
   `https://gitee.com/it_space/bluetooth-sdk/raw/master/com/yx/print/PrintSDK/<v>/`.
2. Unzip it. Then patch its `classes.jar`:
   `java scripts/printer-sdk/PatchSdk.java <unzipped>/classes.jar modules/thermal-printer/android/libs/print-sdk.jar`
   The tool fails if it does not find exactly one connect method to patch.
3. Copy `jni/<abi>/libPrinterNative.so` into `src/main/jniLibs/<abi>/`.
4. If the vendor demo has a new key, update `LICENSE` in `A80Printer.java`. The key lists
   the printer Bluetooth names the SDK accepts.
