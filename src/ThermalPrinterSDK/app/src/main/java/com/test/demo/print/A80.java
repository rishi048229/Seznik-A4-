package com.test.demo.print;

import android.app.Application;
import android.util.Log;

import com.print.base.bean.PrinterConstantPool;
import com.print.base.bean.TaskCallBean;
import com.print.base.listen.TaskCallback;
import com.print.base.utils.SDKUtils;
import com.print.printer.Command;
import com.print.printer.PrintImgHelper;

public class A80 extends PrinterHelper {
    private int paperType = PrinterConstantPool.PaperType.CONTINUOUS;
    private int paperW = 216;
    private int h1 = 50;
    private int dpi = 12;

    public A80() {
        w = (paperW-8) * dpi;//图片的宽度不能大于纸张宽度-8mm，
        h = h1 * dpi;
    }
//    public C80() {
//        w = 208 * dpi;//图片的宽度不能大于纸张宽度-4mm，
//        h = 48 * dpi;
//    }
    public static void intSDK(Application application) {
        SDKUtils.init(application, "APq5NUYwSLrx5w5734qgpQ==");
    }

    public void getInfo() {
        addTask(Command.get_deviceName());
        addTask(Command.get_btName());
        addTask(Command.get_version());
        addTask(Command.get_DENSITY());
        addTask(Command.get_shutTime());
        addTask(Command.get_battervol());
        addTask(Command.get_btMAC());
        addTask(Command.get_SN());
        addTask(Command.get_LID());
        addTask(Command.get_status());
    }

    public void print() {
        index++;
        Log.e("test", "打印 index = "+index);
        boolean isGap = paperType != PrinterConstantPool.PaperType.CONTINUOUS;
        PrintImgHelper.PrintBuild build = helper.build(printCall);
        build.enable();
        build.paperType(paperType);
        //paperW必须设置为实际纸张尺寸，否则会导致打印偏移
        //A80连续纸高度无需设置且设置无效，可以随便填写数值
        build.CreatePage(216, 0);
        if ((isGap && index == 1)
                ||paperType==PrinterConstantPool.PaperType.BLACK) {//黑标纸需要每次退纸
            build.backoffPaper();
        }
        build.printImg(imgName);
        if (isGap) {
            build.fixedPoint();
            if (index == count) {
                build.forwardPaper();
            }
        } else {
            build.printLinedots(20 * 8);
        }

        build.disenable();
        helper.run(build);

    }

    TaskCallback printCall = new TaskCallback() {
        @Override
        public void sendStatus(TaskCallBean bean) {
            if (bean.status != PrinterConstantPool.Status.OK) {
                Log.e("Print Test", "发送失败,自动结束打印 Sending failed, automatic end of printing " + bean.msg);
            }
        }

        @Override
        public void readCall(TaskCallBean bean) {
            try {
                if (bean.data == null) {
                    return;
                }
                if ( index >= count){
                    Log.e("test", "打印结束");
                    stopPrint();
                    return;
                }
                if (bean.status == PrinterConstantPool.Status.TIMEOUT) {
                    Log.e("test", "打印超时停止打印");
                    stopPrint();
                    return;
                }
                if (paperType == PrinterConstantPool.PaperType.CONTINUOUS
                        && bean.data[0] == (byte) 0XAA) {
                    Log.e("test", "打印完成,开始打印下一张");
                    getPrinterStatus();
                    return;
                }

                if (paperType != PrinterConstantPool.PaperType.CONTINUOUS
                        && bean.data[0] == (byte) 0X4F
                        && bean.data[1] == (byte) 0X4B) {
                    Log.e("test", "打印完成,开始打印下一张");
                    getPrinterStatus();
                    return;
                }
            } catch (Exception ignored) {
            }
            stopPrint();

        }

        @Override
        public int timeOut() {
            //根据图片高度来配置等待耗时 Configure waiting time based on image height
            return Math.max(h * 30, 10 * 1000);
        }
    };


}
