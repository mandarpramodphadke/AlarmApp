package com.brainalarm.app;

import static org.junit.Assert.assertEquals;

import java.util.Calendar;
import org.junit.Test;

public class AlarmSchedulerTest {
    private static long at(int y, int mo, int d, int h, int mi) {
        Calendar c = Calendar.getInstance();
        c.clear();
        c.set(y, mo - 1, d, h, mi, 0);
        return c.getTimeInMillis();
    }

    @Test public void laterToday() {
        assertEquals(at(2026, 12, 6, 7, 0), AlarmScheduler.nextOccurrence("07:00", at(2026, 12, 6, 6, 30)));
    }

    @Test public void alreadyPassedGoesToTomorrow() {
        assertEquals(at(2026, 12, 7, 7, 0), AlarmScheduler.nextOccurrence("07:00", at(2026, 12, 6, 7, 1)));
    }

    @Test public void exactlyNowGoesToTomorrow() {
        assertEquals(at(2026, 12, 7, 7, 0), AlarmScheduler.nextOccurrence("07:00", at(2026, 12, 6, 7, 0)));
    }

    @Test public void skipAheadAfterEarlyDelivery() {
        // Delivered 200 ms early; scheduling with a 60 s skip must not pick today again.
        long early = at(2026, 12, 6, 7, 0) - 200;
        assertEquals(at(2026, 12, 7, 7, 0), AlarmScheduler.nextOccurrence("07:00", early + 60_000));
    }

    @Test public void crossesMonthAndYear() {
        assertEquals(at(2027, 1, 1, 6, 15), AlarmScheduler.nextOccurrence("06:15", at(2026, 12, 31, 23, 0)));
    }
}
