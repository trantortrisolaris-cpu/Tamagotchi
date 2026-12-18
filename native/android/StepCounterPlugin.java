package com.huellitas.app;

import android.Manifest;
import android.content.Context;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.os.Build;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

/**
 * Podómetro por hardware (Sensor.TYPE_STEP_COUNTER).
 * El chip del móvil sigue contando pasos con la pantalla bloqueada o la app cerrada;
 * el juego lee el total acumulado y suma la diferencia.
 */
@CapacitorPlugin(
    name = "StepCounter",
    permissions = { @Permission(alias = "activity", strings = { Manifest.permission.ACTIVITY_RECOGNITION }) }
)
public class StepCounterPlugin extends Plugin implements SensorEventListener {

    private SensorManager manager;
    private Sensor sensor;
    private boolean listening = false;
    private double total = -1;

    @Override
    public void load() {
        manager = (SensorManager) getContext().getSystemService(Context.SENSOR_SERVICE);
        sensor = manager != null ? manager.getDefaultSensor(Sensor.TYPE_STEP_COUNTER) : null;
    }

    private boolean permitted() {
        return Build.VERSION.SDK_INT < 29 || getPermissionState("activity") == PermissionState.GRANTED;
    }

    private void listen() {
        if (!listening && sensor != null && permitted()) {
            listening = manager.registerListener(this, sensor, SensorManager.SENSOR_DELAY_NORMAL);
        }
    }

    private JSObject status() {
        JSObject r = new JSObject();
        r.put("available", sensor != null);
        r.put("granted", permitted());
        r.put("steps", total);
        return r;
    }

    @PluginMethod
    public void start(PluginCall call) {
        if (sensor == null || permitted()) {
            listen();
            call.resolve(status());
        } else {
            requestPermissionForAlias("activity", call, "permissionResult");
        }
    }

    @PermissionCallback
    private void permissionResult(PluginCall call) {
        listen();
        call.resolve(status());
    }

    @PluginMethod
    public void getSteps(PluginCall call) {
        listen();
        call.resolve(status());
    }

    @Override
    protected void handleOnResume() {
        listen();
    }

    @Override
    public void onSensorChanged(SensorEvent event) {
        total = event.values[0];
    }

    @Override
    public void onAccuracyChanged(Sensor s, int accuracy) {}
}
