package com.brainalarm.app;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import java.util.Calendar;

/** Stores the alarm time and registers it with the system AlarmManager. */
public final class AlarmScheduler {
    static final String ACTION_FIRE = "com.brainalarm.app.FIRE";
    private static final String PREFS = "alarm";
    private static final String KEY_TIME = "time";     // "HH:MM"
    private static final String KEY_ARMED = "armed";

    private AlarmScheduler() {}

    private static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    /** Saves "HH:MM" and schedules the next occurrence. */
    public static void arm(Context c, String hhmm) {
        prefs(c).edit().putString(KEY_TIME, hhmm).putBoolean(KEY_ARMED, true).apply();
        scheduleNext(c);
    }

    public static void disarm(Context c) {
        prefs(c).edit().putBoolean(KEY_ARMED, false).apply();
        alarmManager(c).cancel(firePendingIntent(c));
    }

    public static boolean isArmed(Context c) {
        return prefs(c).getBoolean(KEY_ARMED, false);
    }

    /** Schedules the next occurrence of the saved time. */
    public static void scheduleNext(Context c) {
        scheduleNext(c, 0);
    }

    /** Schedules the next occurrence at least {@code skipMs} from now (use 60 s right after firing). */
    public static void scheduleNext(Context c, long skipMs) {
        if (!isArmed(c)) return;
        String hhmm = prefs(c).getString(KEY_TIME, null);
        if (hhmm == null) return;
        long at = nextOccurrence(hhmm, System.currentTimeMillis() + skipMs);
        AlarmManager am = alarmManager(c);
        PendingIntent fire = firePendingIntent(c);
        PendingIntent show = PendingIntent.getActivity(c, 1,
                new Intent(c, MainActivity.class), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        try {
            // setAlarmClock is exact, survives Doze and shows the alarm icon in the status bar.
            am.setAlarmClock(new AlarmManager.AlarmClockInfo(at, show), fire);
        } catch (SecurityException e) {
            // Android 12 with the exact-alarm permission revoked: fall back to an inexact alarm.
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, fire);
        }
    }

    public static boolean canScheduleExact(Context c) {
        return Build.VERSION.SDK_INT < Build.VERSION_CODES.S || alarmManager(c).canScheduleExactAlarms();
    }

    /** Next time-of-day "HH:MM" strictly after {@code now}. Pure function, unit-tested. */
    public static long nextOccurrence(String hhmm, long now) {
        String[] parts = hhmm.split(":");
        int h = Integer.parseInt(parts[0].trim());
        int m = Integer.parseInt(parts[1].trim());
        Calendar cal = Calendar.getInstance();
        cal.setTimeInMillis(now);
        cal.set(Calendar.HOUR_OF_DAY, h);
        cal.set(Calendar.MINUTE, m);
        cal.set(Calendar.SECOND, 0);
        cal.set(Calendar.MILLISECOND, 0);
        if (cal.getTimeInMillis() <= now) cal.add(Calendar.DAY_OF_YEAR, 1);
        return cal.getTimeInMillis();
    }

    private static AlarmManager alarmManager(Context c) {
        return (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
    }

    private static PendingIntent firePendingIntent(Context c) {
        Intent i = new Intent(c, AlarmReceiver.class).setAction(ACTION_FIRE);
        return PendingIntent.getBroadcast(c, 0, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }
}
