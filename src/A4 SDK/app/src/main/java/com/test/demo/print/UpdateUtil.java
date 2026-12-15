package com.test.demo.print;

import android.app.Activity;
import android.view.View;

import com.print.base.bean.PrinterConstantPool;
import com.print.base.bean.TaskCallBean;
import com.print.base.listen.UpdateCallback;
import com.print.printer.Command;
import com.print.printer.Printer;
import com.test.demo.R;
import com.test.demo.base.UpdateProgress;

import java.io.InputStream;

public class UpdateUtil {
    private byte[] readResources(Activity activity,int resId) {
        try {
            InputStream in = activity.getResources().openRawResource(resId);
            int length = in.available();
            byte[] buffer = new byte[length];
            in.read(buffer);
            in.close();
            return buffer;
        } catch (Exception e) {
            e.printStackTrace();
        }
        return null;
    }



    /**
     * update dialog
     */
    public void showUpdateDialog(Activity activity,Printer printer) {
//        Command update = Command.update(PrinterConstantPool.Command.UPDATE_2, new File(""));
        Command update = Command.update(PrinterConstantPool.Command.UPDATE_2, readResources(activity,-1));
        printer.addTask(update, "", false, new UpdateCallback() {
            @Override
            public void sendStatus(TaskCallBean bean) {
                System.out.println("sendStatus : "+bean.msg);
            }

            @Override
            public void onProgress(int progress) {
                UpdateProgress.updatePD(progress);
            }
        });
        UpdateProgress.showPD(activity, "ck2_104t.app");
    }
}
