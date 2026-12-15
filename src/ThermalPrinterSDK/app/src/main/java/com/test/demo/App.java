package com.test.demo;

import android.app.Application;

import com.test.demo.print.A80;

public class App extends Application {
    @Override
    public void onCreate() {
        super.onCreate();
        A80.intSDK(this);
    }
}
