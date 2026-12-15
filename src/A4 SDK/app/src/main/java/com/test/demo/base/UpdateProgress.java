package com.test.demo.base;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.Dialog;
import android.content.Context;
import android.os.Bundle;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.View;
import android.view.Window;
import android.widget.ProgressBar;
import android.widget.RelativeLayout;
import android.widget.TextView;

import androidx.annotation.NonNull;

import com.print.base.bean.PrinterConstantPool;
import com.print.base.bean.TaskCallBean;
import com.print.base.listen.UpdateCallback;
import com.print.printer.Command;
import com.print.printer.Printer;
import com.test.demo.R;

import java.io.File;
import java.io.InputStream;

public class UpdateProgress extends Dialog {
    private static UpdateProgress dialog;
    private TextView tv;
    private String msg;
    private ProgressBar pb;
    private TextView pbNum;


    public UpdateProgress(@NonNull Context context,String msg) {
        super(context, R.style.dialog);
        this.msg = msg;
    }

    protected void onCreate(Bundle var1) {
        super.onCreate(var1);
        this.setCancelable(true);
        this.setCanceledOnTouchOutside(false);

        @SuppressLint("InflateParams") View view = this.getLayoutInflater().inflate(R.layout.layout_update, null);
        tv = view.findViewById(R.id.progress_msg);
        tv.setText(msg);
        pb = findViewById(R.id.progress);
        pbNum = findViewById(R.id.progress_num);
        this.setContentView(view);
        Window window = this.getWindow();
        if (window != null) {
            window.setLayout(RelativeLayout.LayoutParams.MATCH_PARENT, RelativeLayout.LayoutParams.WRAP_CONTENT);
            window.setGravity(Gravity.CENTER);
        }
    }


    public static boolean isShow() {
        return dialog != null && dialog.isShowing();
    }



    public static void showPD(Activity act, String s) {
        if (act == null) return;
        dismissPD();
        dialog = new UpdateProgress(act,s);
        dialog.show();
    }


    public static void updatePD(int progress) {
        if (isShow()) {
            dialog.updateProgress(progress);
        }
    }

    public static void dismissPD() {
        try {
            if (isShow()) {
                dialog.dismiss();
            }
        } catch (Exception ignored) {
        } finally {
            if (dialog!=null){
                dialog.tv = null;
            }
            dialog = null;
        }
    }

    private void updateProgress(int progress) {
        if (pb==null){
            pb = findViewById(R.id.progress);
            pbNum = findViewById(R.id.progress_num);
        }
        if (pb==null){
            return;
        }
        pb.setProgress(progress);
        String s = progress + "%";
        pbNum.setText(s);
        if (progress == 100) {
            dialog.tv.postDelayed(new Runnable() {
                @Override
                public void run() {
                    dismissPD();
                }
            }, 500);
        }
    }

}

