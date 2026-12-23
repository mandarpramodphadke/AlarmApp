package com.brainalarm.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.media.AudioAttributes;
import android.media.MediaPlayer;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.provider.Settings;

/**
 * Foreground service that lives for a whole wake-up session (from the alarm firing until
 * 3 problems are solved). It plays the alarm sound on the ALARM audio stream and vibrates
 * whenever the session is "ringing", and stays silent in between.
 *
 * Keeping it in the foreground for the whole session lets the app start ringing again
 * when the user leaves the app (Home button, screen off) without solving the problems.
 */
public class AlarmService extends Service {
    private static final String ACTION_SESSION = "session";
    private static final String ACTION_RING = "ring";
    private static final String ACTION_SILENCE = "silence";
    private static final String ACTION_END = "end";
    private static final String EXTRA_REASON = "reason";

    private static final String CH_ALARM = "alarm";
    private static final String CH_SESSION = "session";
    private static final int NOTIF_ID = 42;

    static volatile boolean sessionActive = false;
    static volatile boolean ringing = false;
    static volatile String reason = "";

    private MediaPlayer player;
    private Vibrator vibrator;

    // ------------------------------------------------------------ commands

    /** Starts a session; rings immediately when {@code ring} is true (alarm fired). */
    static void startSession(Context c, boolean ring) {
        Intent i = new Intent(c, AlarmService.class).setAction(ACTION_SESSION);
        if (ring) i.putExtra(EXTRA_REASON, "alarm");
        c.startForegroundService(i);
        sessionActive = true;
    }

    static void ring(Context c, String why) {
        Intent i = new Intent(c, AlarmService.class).setAction(ACTION_RING).putExtra(EXTRA_REASON, why);
        // While a session runs the service is already in the foreground, so a plain startService
        // is allowed even after the user has left the app.
        if (sessionActive) c.startService(i);
        else c.startForegroundService(i);
    }

    static void silence(Context c) {
        if (!sessionActive) return;
        c.startService(new Intent(c, AlarmService.class).setAction(ACTION_SILENCE));
    }

    static void end(Context c) {
        if (!sessionActive && !ringing) return;
        c.startService(new Intent(c, AlarmService.class).setAction(ACTION_END));
    }

    // ------------------------------------------------------------ service

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        String action = intent != null ? intent.getAction() : ACTION_SESSION;
        String why = intent != null ? intent.getStringExtra(EXTRA_REASON) : null;
        if (action == null) action = ACTION_SESSION;

        switch (action) {
            case ACTION_END:
                stopSound();
                sessionActive = false;
                stopForeground(STOP_FOREGROUND_REMOVE);
                stopSelf();
                return START_NOT_STICKY;
            case ACTION_SILENCE:
                stopSound();
                goForeground();
                return START_STICKY;
            case ACTION_RING:
                sessionActive = true;
                startSound(why != null ? why : "alarm");
                goForeground();
                return START_STICKY;
            case ACTION_SESSION:
            default:
                sessionActive = true;
                if (why != null) {
                    startSound(why);
                    goForeground();
                    launchWelcome();
                } else {
                    goForeground();
                }
                return START_STICKY;
        }
    }

    @Override
    public void onDestroy() {
        stopSound();
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    // ------------------------------------------------------------ sound

    private void startSound(String why) {
        reason = why;
        if (ringing) return;
        ringing = true;
        try {
            player = new MediaPlayer();
            player.setAudioAttributes(new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_ALARM)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                    .build());
            player.setDataSource(this, alarmUri());
            player.setLooping(true);
            player.setWakeMode(this, PowerManager.PARTIAL_WAKE_LOCK);
            player.prepare();
            player.start();
        } catch (Exception e) {
            if (player != null) player.release();
            player = null;
        }
        vibrator = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
        if (vibrator != null && vibrator.hasVibrator()) {
            long[] pattern = {0, 600, 400, 600, 400};
            AudioAttributes attrs = new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).build();
            vibrator.vibrate(VibrationEffect.createWaveform(pattern, 1), attrs);
        }
    }

    private void stopSound() {
        ringing = false;
        reason = "";
        if (player != null) {
            try { player.stop(); } catch (Exception ignored) { }
            player.release();
            player = null;
        }
        if (vibrator != null) vibrator.cancel();
    }

    private Uri alarmUri() {
        Uri uri = RingtoneManager.getActualDefaultRingtoneUri(this, RingtoneManager.TYPE_ALARM);
        if (uri == null) uri = Settings.System.DEFAULT_ALARM_ALERT_URI;
        if (uri == null) uri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE);
        return uri;
    }

    // ------------------------------------------------------- notification

    private void launchWelcome() {
        // Works when the app is visible; otherwise the full-screen intent shows the welcome
        // screen over the lock screen (or as a heads-up notification while the phone is in use).
        try {
            startActivity(welcomeIntent().addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        } catch (Exception ignored) { }
    }

    private Intent welcomeIntent() {
        return new Intent(this, MainActivity.class)
                .putExtra(MainActivity.EXTRA_FROM_ALARM, true)
                .addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP);
    }

    private void goForeground() {
        NotificationManager nm = getSystemService(NotificationManager.class);
        createChannels(nm);
        PendingIntent open = PendingIntent.getActivity(this, 2, welcomeIntent(),
                PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);

        Notification.Builder b = new Notification.Builder(this, ringing ? CH_ALARM : CH_SESSION)
                .setSmallIcon(R.drawable.ic_stat_alarm)
                .setContentIntent(open)
                .setOngoing(true)
                .setCategory(Notification.CATEGORY_ALARM)
                .setVisibility(Notification.VISIBILITY_PUBLIC);
        if (ringing) {
            b.setContentTitle(getString(R.string.notif_ringing_title))
                    .setContentText(getString(R.string.notif_ringing_text))
                    .setFullScreenIntent(open, true);
        } else {
            b.setContentTitle(getString(R.string.notif_session_title))
                    .setContentText(getString(R.string.notif_session_text));
        }
        Notification n = b.build();
        if (Build.VERSION.SDK_INT >= 34) {
            // "systemExempted" is the type Android 14+ reserves for alarm clock apps that hold
            // USE_EXACT_ALARM (granted at install on Android 13+), as this app does.
            startForeground(NOTIF_ID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_SYSTEM_EXEMPTED);
        } else {
            // Before Android 14 the type is not checked for this use; the manifest's type applies.
            startForeground(NOTIF_ID, n);
        }
    }

    private void createChannels(NotificationManager nm) {
        if (nm.getNotificationChannel(CH_ALARM) == null) {
            NotificationChannel alarm = new NotificationChannel(CH_ALARM,
                    getString(R.string.channel_alarm), NotificationManager.IMPORTANCE_HIGH);
            alarm.setSound(null, null); // the service plays the sound itself, on the alarm stream
            alarm.enableVibration(false);
            alarm.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            alarm.setBypassDnd(true);
            nm.createNotificationChannel(alarm);
        }
        if (nm.getNotificationChannel(CH_SESSION) == null) {
            NotificationChannel session = new NotificationChannel(CH_SESSION,
                    getString(R.string.channel_session), NotificationManager.IMPORTANCE_LOW);
            session.setSound(null, null);
            nm.createNotificationChannel(session);
        }
    }
}
