package com.test.demo;

import android.graphics.Bitmap;

public class ImgBean {
    private String name;
    private Bitmap bitmap;

    public ImgBean(String name, Bitmap bitmap) {
        this.name = name;
        this.bitmap = bitmap;
    }

    public String getName() {
        return name;
    }


    public Bitmap getBitmap() {
        return bitmap;
    }

}
