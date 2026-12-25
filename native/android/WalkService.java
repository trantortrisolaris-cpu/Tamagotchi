package com.huellitas.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ServiceInfo;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.os.Build;
import android.os.IBinder;
import android.os.SystemClock;
import androidx.core.app.NotificationCompat;

/**
 * Cuenta los pasos del paseo con la pantalla bloqueada o la app cerrada.
 * Desde Android 9 una app en segundo plano no recibe el sensor de pasos; un servicio en
 * primer plano (con su notificación fija) sí. Solo está activo mientras dura el paseo.
 */
public class WalkService extends Service implements SensorEventListener {

    static final String EXTRA_FRESH = "fresh";
    private static final String PREFS = "pupkin-walk";
    private static final String CHANNEL = "paseo";
    private static final int NOTIFICATION_ID = 7001; // los avisos del perro usan del 100 en adelante
    private static final long REFRESH_MS = 3000;

    private static WalkService running;

    private SensorManager manager;
    private boolean listening = false;
    private long lastRefresh = 0;

    static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    /** Pasos dados desde que empezó el paseo. */
    static int steps(Context c) {
        return prefs(c).getInt("steps", 0);
    }

    /** Pide al chip los pasos que aún no haya entregado. */
    static void flush() {
        WalkService s = running;
        if (s != null && s.listening) s.manager.flush(s);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && intent.getBooleanExtra(EXTRA_FRESH, false)) {
            prefs(this).edit().putInt("steps", 0).putFloat("raw", -1).apply();
        }
        try {
            createChannel();
            if (Build.VERSION.SDK_INT >= 34) startForeground(NOTIFICATION_ID, notification(), ServiceInfo.FOREGROUND_SERVICE_TYPE_HEALTH);
            else startForeground(NOTIFICATION_ID, notification());
        } catch (RuntimeException e) { // sin permiso, o el sistema no deja arrancarlo ahora
            stopSelf();
            return START_NOT_STICKY;
        }
        running = this;
        // se registra de nuevo en cada paseo para que el sensor entregue su valor actual
        manager = (SensorManager) getSystemService(Context.SENSOR_SERVICE);
        Sensor sensor = manager.getDefaultSensor(Sensor.TYPE_STEP_COUNTER);
        if (listening) manager.unregisterListener(this);
        listening = sensor != null && manager.registerListener(this, sensor, SensorManager.SENSOR_DELAY_NORMAL);
        return START_STICKY;
    }

    /** El sensor da el total desde que se encendió el móvil: se suma la diferencia con la lectura anterior. */
    @Override
    public void onSensorChanged(SensorEvent event) {
        SharedPreferences p = prefs(this);
        float raw = event.values[0], last = p.getFloat("raw", -1);
        int steps = p.getInt("steps", 0);
        if (last >= 0) steps += Math.round(raw >= last ? raw - last : raw); // si es menor, el móvil se ha reiniciado
        p.edit().putInt("steps", steps).putFloat("raw", raw).apply();
        long now = SystemClock.elapsedRealtime();
        if (now - lastRefresh >= REFRESH_MS) {
            lastRefresh = now;
            getSystemService(NotificationManager.class).notify(NOTIFICATION_ID, notification());
        }
    }

    @Override
    public void onAccuracyChanged(Sensor s, int accuracy) {}

    private void createChannel() {
        NotificationChannel ch = new NotificationChannel(CHANNEL, prefs(this).getString("channel", "Paseo"), NotificationManager.IMPORTANCE_LOW);
        ch.setShowBadge(false);
        getSystemService(NotificationManager.class).createNotificationChannel(ch);
    }

    private Notification notification() {
        SharedPreferences p = prefs(this);
        Intent open = getPackageManager().getLaunchIntentForPackage(getPackageName());
        int icon = getResources().getIdentifier("ic_stat_pupkin", "drawable", getPackageName());
        NotificationCompat.Builder b = new NotificationCompat.Builder(this, CHANNEL)
            .setSmallIcon(icon != 0 ? icon : getApplicationInfo().icon)
            .setColor(0xFFC0283E)
            .setContentTitle(p.getString("title", "Pupkin"))
            .setContentText("👣 " + p.getString("text", "{n}").replace("{n}", String.valueOf(p.getInt("steps", 0))))
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE);
        if (open != null) b.setContentIntent(PendingIntent.getActivity(this, 0, open, PendingIntent.FLAG_IMMUTABLE));
        return b.build();
    }

    @Override
    public void onDestroy() {
        if (listening) manager.unregisterListener(this);
        listening = false;
        if (running == this) running = null;
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
