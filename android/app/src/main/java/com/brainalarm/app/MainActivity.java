package com.brainalarm.app;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.NotificationManager;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

/**
 * Hosts the alarm UI (assets/www, the same web app as in the repository root) in a WebView
 * and connects it to the native alarm through the "AndroidAlarm" JavaScript bridge.
 */
public class MainActivity extends Activity {
    static final String EXTRA_FROM_ALARM = "fromAlarm";

    private WebView web;
    private boolean pageLoaded = false;
    private final Handler main = new Handler(Looper.getMainLooper());

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        showOverLockScreen();

        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        web.setBackgroundColor(0xFF0F1222);
        web.addJavascriptInterface(new Bridge(), "AndroidAlarm");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageFinished(WebView view, String url) {
                pageLoaded = true;
                syncJs();
            }
        });
        setContentView(web);
        web.loadUrl("file:///android_asset/www/index.html");

        askNotificationPermission();
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        showOverLockScreen();
        syncJs();
    }

    @Override
    protected void onResume() {
        super.onResume();
        syncJs();
    }

    @Override
    protected void onStop() {
        super.onStop();
        // Leaving the app (Home, recent apps, screen off) before solving everything rings again.
        if (AlarmService.sessionActive && !isChangingConfigurations()) {
            AlarmService.ring(this, "background");
        }
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        if (AlarmService.sessionActive) {
            Toast.makeText(this, R.string.no_escape, Toast.LENGTH_SHORT).show();
            return;
        }
        super.onBackPressed();
    }

    /** Tells the page about the native alarm state (alarm fired / still ringing). */
    private void syncJs() {
        if (!pageLoaded) return;
        String js = "window.brainAlarm && brainAlarm.syncNative("
                + AlarmService.sessionActive + "," + AlarmService.ringing + ")";
        web.evaluateJavascript(js, null);
    }

    @SuppressWarnings("deprecation")
    private void showOverLockScreen() {
        if (Build.VERSION.SDK_INT >= 27) {
            setShowWhenLocked(true);
            setTurnScreenOn(true);
        } else {
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED
                    | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON);
        }
    }

    private void askNotificationPermission() {
        if (Build.VERSION.SDK_INT >= 33
                && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 1);
        }
    }

    /** Opens system settings if something the alarm depends on is switched off. */
    private void checkAlarmPermissions() {
        if (!AlarmScheduler.canScheduleExact(this) && Build.VERSION.SDK_INT >= 31) {
            Toast.makeText(this, R.string.need_exact, Toast.LENGTH_LONG).show();
            startActivity(new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:" + getPackageName())));
            return;
        }
        if (Build.VERSION.SDK_INT >= 34) {
            NotificationManager nm = getSystemService(NotificationManager.class);
            if (!nm.canUseFullScreenIntent()) {
                Toast.makeText(this, R.string.need_fullscreen, Toast.LENGTH_LONG).show();
                startActivity(new Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, Uri.parse("package:" + getPackageName())));
            }
        }
    }

    private void keepScreenOn(boolean on) {
        if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    }

    /** Methods callable from JavaScript as window.AndroidAlarm.*. Called on a binder thread. */
    private class Bridge {
        @JavascriptInterface
        public void schedule(String hhmm) {
            main.post(() -> {
                AlarmScheduler.arm(MainActivity.this, hhmm);
                checkAlarmPermissions();
            });
        }

        @JavascriptInterface
        public void cancel() {
            main.post(() -> AlarmScheduler.disarm(MainActivity.this));
        }

        @JavascriptInterface
        public void setSessionActive(boolean active) {
            main.post(() -> {
                keepScreenOn(active);
                if (active) {
                    if (!AlarmService.sessionActive) AlarmService.startSession(MainActivity.this, false);
                } else {
                    AlarmService.end(MainActivity.this);
                }
            });
        }

        @JavascriptInterface
        public void startRing(String why) {
            main.post(() -> AlarmService.ring(MainActivity.this, why));
        }

        @JavascriptInterface
        public void stopRing() {
            main.post(() -> AlarmService.silence(MainActivity.this));
        }
    }
}
