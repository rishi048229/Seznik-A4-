package com.test.demo.print;

import android.util.Log;

import com.print.base.bean.PrinterConstantPool;
import com.print.base.bean.TaskCallBean;
import com.print.base.listen.TaskCallback;
import com.print.printer.PrintImgHelper;

public class Printer_A80 extends YXSDK {

    protected void nextPrint() {
        if (sendIndex >= allCount) {
            return;
        }
        sendIndex++;
        Log.e("print", "打印中，正在发送第 " + sendIndex + " 张图片");
        boolean isGap = paperType != PrinterConstantPool.PaperType.CONTINUOUS;
        PrintImgHelper.PrintBuild build = helper.build(printCall);
        build.enable();
        build.paperType(paperType);
        //paperW必须设置为实际纸张尺寸，否则会导致打印偏移
        //A80图片宽度必须比纸张宽度小（200dpi的设备小8mm，300dpi的设备小4mm）
        build.CreatePage(paperW, 0);//8寸的设备，高度可以随便填写，SDK中不会用到高度
        if (paperType != PrinterConstantPool.PaperType.TATTOO){//纹身纸，每次打印都不用退纸
            if ((isGap && sendIndex == 1)
                    || paperType == PrinterConstantPool.PaperType.BLACK) {//黑标纸需要每次退纸
                build.backoffPaper();
            }
        }
        build.printImg(imgNames.remove(0));
        if (isGap) {
            build.fixedPoint();
            if (sendIndex == allCount) {
                build.forwardPaper();
            }
        } else {
            build.printLinedots((sendIndex == allCount ? 10 : 5) * dpi);//走纸5mm
        }
        build.disenable();
        helper.run(build);
    }

}
