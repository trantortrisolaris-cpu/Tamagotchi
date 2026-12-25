package com.huellitas.app;

import android.Manifest;
import android.content.Context;
import android.content.Intent;
import android.hardware.Sensor;
import android.hardware.SensorManager;
import android.os.Build;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

/**
 * Podómetro por hardware (Sensor.TYPE_STEP_COUNTER). Los pasos los cuenta WalkService,
 * que sigue activo con el móvil bloqueado; el juego lee los del paseo y suma la diferencia.
 */
@CapacitorPlugin(
    name = "StepCounter",
    permissions = { @Permission(alias = "activity", strings = { Manifest.permission.ACTIVITY_RECOGNITION }) }
)
public class StepCounterPlugin extends Plugin {

    private boolean hasSensor() {
        SensorManager m = (SensorManager) getContext().getSystemService(Context.SENSOR_SERVICE);
        return m != null && m.getDefaultSensor(Sensor.TYPE_STEP_COUNTER) != null;
    }

    private boolean permitted() {
        return Build.VERSION.SDK_INT < 29 || getPermissionState("activity") == PermissionState.GRANTED;
    }

    private JSObject status(boolean available) {
        JSObject r = new JSObject();
        r.put("available", available);
        r.put("granted", permitted());
        r.put("steps", WalkService.steps(getContext()));
        return r;
    }

    /** Empieza un paseo (fresh: true) o retoma el que estaba a medias. */
    @PluginMethod
    public void start(PluginCall call) {
        if (!hasSensor() || permitted()) begin(call);
        else requestPermissionForAlias("activity", call, "permissionResult");
    }

    @PermissionCallback
    private void permissionResult(PluginCall call) {
        begin(call);
    }

    private void begin(PluginCall call) {
        boolean ok = hasSensor();
        if (ok && permitted()) {
            boolean fresh = Boolean.TRUE.equals(call.getBoolean("fresh", false));
            android.content.SharedPreferences.Editor e = WalkService.prefs(getContext()).edit();
            for (String k : new String[] { "title", "text", "channel" }) if (call.getString(k) != null) e.putString(k, call.getString(k));
            if (fresh) e.putInt("steps", 0).putFloat("raw", -1);
            e.apply();
            try {
                ContextCompat.startForegroundService(getContext(), new Intent(getContext(), WalkService.class).putExtra(WalkService.EXTRA_FRESH, fresh));
            } catch (RuntimeException ex) {
                ok = false; // el juego usará el acelerómetro con la pantalla encendida
            }
        }
        call.resolve(status(ok));
    }

    @PluginMethod
    public void getSteps(PluginCall call) {
        WalkService.flush();
        call.resolve(status(hasSensor()));
    }

    @PluginMethod
    public void stop(PluginCall call) {
        getContext().stopService(new Intent(getContext(), WalkService.class));
        call.resolve(status(hasSensor()));
    }
}
