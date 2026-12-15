package com.test.demo;

import androidx.appcompat.app.AppCompatActivity;
import android.graphics.Bitmap;
import android.graphics.Matrix;
import android.graphics.drawable.BitmapDrawable;
import android.os.Bundle;
import android.view.View;
import android.widget.TextView;

import com.print.base.utils.SDKUtils;
import com.test.demo.print.PrinterHelper;
import com.test.demo.print.A80;

import java.io.InputStream;

public class MainActivity extends AppCompatActivity {

    private TextView tv;
    private PrinterHelper printer;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setContentView(R.layout.activity_main);
        tv = findViewById(R.id.name_tv);
        initPrinter();
    }

    private void initPrinter() {
        printer = new A80();
        printer.init();
        printer.setCall(new PrinterHelper.Call() {
            @Override
            public void onCall(int type, Object o) {
                if (type == 0) {
                    tv.setText((String) o);
                }
            }
        });
    }

    public void disconnect(View view) {
        printer.disconnect();
    }

    public void connect(View view) {
        printer.connect();
    }

    public void getInfo(View view) {
        printer.getInfo();
    }

    public void testPage(View view) {
        printer.testPage();
    }

    public void print(View view) {
        InputStream is = SDKUtils.getContext().getResources().openRawResource(R.raw.test2);
        BitmapDrawable bmpDraw = new BitmapDrawable(is);
        Bitmap bitmap = bmpDraw.getBitmap();
        bitmap = zoomImg(bitmap, printer.w, printer.h);//不加这一行，就是原图打印，加了就是缩放
        printer.print(bitmap,"test name");
    }

    public static Bitmap zoomImg(Bitmap bm, int newWidth, int newHeight) {
        int width = bm.getWidth();
        int height = bm.getHeight();
        float scaleWidth = ((float) newWidth) / width;
        float scaleHeight = ((float) newHeight) / height;
        Matrix matrix = new Matrix();
        matrix.postScale(scaleWidth, scaleHeight);
        return Bitmap.createBitmap(bm, 0, 0, width, height, matrix, true);
    }

    @Override
    protected void onDestroy() {
        printer.getPrinter().release();
        super.onDestroy();
    }


}