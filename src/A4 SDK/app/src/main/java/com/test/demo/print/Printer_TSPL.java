package com.test.demo.print;

import android.os.Handler;
import android.os.Looper;

import com.print.base.bean.PrinterConstantPool;
import com.print.printer.PrintImgHelper;

public class Printer_TSPL extends YXSDK {
    private final Handler mHandler;

    public Printer_TSPL() {
        mHandler = new Handler(Looper.getMainLooper());
    }

    @Override
    public void nextPrint() {
        mHandler.removeCallbacksAndMessages(null);
        mHandler.post(runnable);
    }

    Runnable runnable = new Runnable() {
        @Override
        public void run() {
            if (callBack!=null){
                callBack.Printing(printIndex);
            }
            printIndex++;
            PrintImgHelper.PrintBuild build = helper.build()
                    .CreatePage(paperW, paperH)
                    .paperType(paperType)
                    .density(density)
                    .speed(speed);

            build.cls().printImg(imgNames.remove(0));
            if (paperType == PrinterConstantPool.PaperType.GAP) {
                build.fixedPoint();
            }
            helper.run(build);
            if (imgNames.isEmpty()) {
                callBack.sendEnd();
                return;
            }
            mHandler.postDelayed(this, Math.max(paperH* 30L/speed, 30000));//这里可以根据打印速度调整延迟时间
        }
    };

}
