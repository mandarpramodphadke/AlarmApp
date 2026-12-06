package com.brainalarm.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Receives the alarm and re-schedules it after reboot, app update or clock changes. */
public class AlarmReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        if (AlarmScheduler.ACTION_FIRE.equals(intent.getAction())) {
            // Start ringing (foreground service + full-screen welcome screen),
            // then schedule tomorrow's alarm (skip ahead so an early delivery can't re-fire today).
            AlarmService.startSession(context, true);
            AlarmScheduler.scheduleNext(context, 60_000);
        } else {
            // Boot, app update, clock or time zone change: alarms are cleared, so register again.
            AlarmScheduler.scheduleNext(context);
        }
    }
}
