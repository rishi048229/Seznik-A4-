package com.test.demo.print;

import android.graphics.Bitmap;
import android.util.Log;

import com.print.base.bean.DeviceItem;
import com.print.base.bean.ImgData;
import com.print.base.bean.PrinterConstantPool;
import com.print.base.bean.TaskCallBean;
import com.print.base.listen.ConnectListener;
import com.print.base.listen.TaskCallback;
import com.print.printer.Command;
import com.print.printer.PrintImgHelper;
import com.print.printer.Printer;
import com.print.printer.PrinterManage;

public abstract class PrinterHelper {
    Printer printer = PrinterManage.getInstance().getPrinter(1);
    PrintImgHelper helper;
    public static DeviceItem item;
    public int w;
    public int h;
    int count = 2;
    int index = 0;
    String imgName = "";
    int threshold = 128;//阈值

    public void init(){
        printer.setListener(connectListener);
        printer.setTaskCallback(taskCallback);
        helper = printer.getHelper();
    }

    public Printer getPrinter() {
        return printer;
    }

    /**
     * 打印
     * print
     */
    public void print(Bitmap bitmap,String imgName){
        this.imgName =imgName;
        index = 0;
        //imgName 为对应图片的引用名称，打印的时候使用这个引用去调用对应的数据
        helper.setImgData(threshold, new ImgData(imgName, bitmap));
        getPrinterStatus();
    }

    abstract void print();


    /**
     * 获取打印机信息
     * Get printer information
     */
    public abstract void getInfo();

    /**
     * 打印自检页
     * Print self check page
     */
    public void testPage() {
        printer.addTask(Command.print_SELFTEST(), false);
    }

    /**
     * 添加任务
     * add task
     */
    void addTask(Command command) {
        printer.addTask(command, "", true, null);
    }

    /**
     * 停止打印
     * stop printing
     */
    public void stopPrint() {
        Log.e("test", "停止打印 stopPrint");
        helper.stopPrint();
    }

    protected boolean check() {
        return printer.isConnect();
    }



    /**
     * 获取打印机状态
     */
    protected void getPrinterStatus() {
        printer.addTask(Command.get_status(), null, false, statusCall);
    }
    /**
     * 打印机状态回调
     * printer status callback
     */
    TaskCallback statusCall = new TaskCallback() {
        @Override
        public void sendStatus(TaskCallBean bean) {
            if (bean.status != PrinterConstantPool.Status.OK) {
                System.out.println("打印机状态回调 ： 发送异常 >>> " + bean.msg);
            }
        }

        @Override
        public void readCall(TaskCallBean bean) {
            startPrint(bean);
        }

        @Override
        public int timeOut() {
            return 1000;
        }
    };

    /**
     * 0x00 表示空闲状态，
     * 0x01 表示正在打印状态
     * 0x02表示纸仓打开状态，
     * 0x04 表示缺纸状态，
     * 0x08 表示电池缺电状态,
     * 0x10表示打印头过热状态
     * @return 良好 0,正在打印中 -1, 开盖 -2, 缺纸 -3, 缺电 -4, 过热 -5
     */
    void startPrint(TaskCallBean bean) {
        System.out.println("status call : "+byte2Hex(bean.data));
        try {
            String s = printer.data2Str(bean);
            System.out.println("Data :  " + s);
            if (s == null
                    || (!s.equals("0")
                    && !s.equals("-4")
                    && !s.equals("-1"))) {
                stopPrint();
                return;
            }
            //准备就绪、低电量和打印中可以继续下发
            print();
        } catch (Exception e) {
            stopPrint();
            e.printStackTrace();
        }
    }


    /**
     * 全局回调
     * Global callback
     */
    TaskCallback taskCallback = new TaskCallback() {
        @Override
        public void sendStatus(TaskCallBean taskCallBean) {
            super.sendStatus(taskCallBean);
        }

        @Override
        public void readCall(TaskCallBean taskCallBean) {
            try {
                String s = printer.data2Str(taskCallBean);
                System.out.println("全局回调 Data :  " + s);
            } catch (Exception e) {
                e.printStackTrace();
            }
        }

        @Override
        public int timeOut() {
            return 1000;
        }
    };
    /**
     * 连接监听
     * Connection Listener
     */
    ConnectListener connectListener = new ConnectListener() {
        @Override
        public void onConneted() {
            System.out.println(" onConneted ");
            if (call!=null){
                call.onCall(0,item.name);
            }
        }

        @Override
        public void onConnetFailed(String s) {
            System.out.println(" onConnetFailed : " + s);
        }

        @Override
        public void closed() {
            System.out.println(" closed ");
        }
    };

    private Call call;

    public void setCall(Call call) {
        this.call = call;
    }

    public void connect() {
        //twins指明当前设备使用SDK中已对接过的打印逻辑
        // （由于新设备的动态加入，SDK无法提前知晓新设备的打印逻辑，所以这里要指明新设备的打印逻辑类型）
        item.twins = PrinterConstantPool.Model.C80;
        printer.connect(item);
    }

    public void disconnect() {
        printer.disconnect();
    }

    public interface Call{
        void onCall(int type, Object o);
    }



    public String byte2Hex(byte[] inBytArr) {
        if (inBytArr == null) {
            return "";
        }
        StringBuilder strBuilder = new StringBuilder();
        for (byte b : inBytArr) {
            String hex = Integer.toHexString(b & 0xFF);
            hex = hex.toUpperCase();
            if (hex.length() == 1) {
                hex = '0' + hex;
            }
            strBuilder.append("0X" + hex + " ");
        }
        return strBuilder.toString();
    }


}
