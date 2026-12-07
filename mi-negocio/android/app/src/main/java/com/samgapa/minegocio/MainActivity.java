package com.samgapa.minegocio;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Debe registrarse antes de que BridgeActivity construya el puente Capacitor.
        registerPlugin(UbicacionNativaPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
