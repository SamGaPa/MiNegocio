package com.samgapa.minegocio;

import android.location.Address;
import android.location.Geocoder;
import android.os.Build;

import androidx.annotation.NonNull;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.PluginMethod;

import java.io.IOException;
import java.util.List;
import java.util.Locale;

/** Traduce coordenadas a una ciudad mediante el Geocoder disponible en Android. */
@CapacitorPlugin(name = "UbicacionNativa")
public class UbicacionNativaPlugin extends Plugin {
    @PluginMethod
    public void obtenerCiudad(PluginCall call) {
        Double latitud = call.getDouble("latitud");
        Double longitud = call.getDouble("longitud");
        if (latitud == null || longitud == null || Math.abs(latitud) > 90 || Math.abs(longitud) > 180) {
            call.reject("Las coordenadas recibidas no son válidas.");
            return;
        }
        if (!Geocoder.isPresent()) {
            call.reject("El geocodificador no está disponible en este dispositivo.");
            return;
        }

        Geocoder geocoder = new Geocoder(getContext(), Locale.getDefault());
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            geocoder.getFromLocation(latitud, longitud, 1, new Geocoder.GeocodeListener() {
                @Override
                public void onGeocode(@NonNull List<Address> direcciones) {
                    responderConCiudad(call, direcciones);
                }

                @Override
                public void onError(@NonNull String mensaje) {
                    rechazar(call, "No fue posible obtener la ciudad desde la ubicación.");
                }
            });
            return;
        }

        new Thread(() -> {
            try {
                responderConCiudad(call, geocoder.getFromLocation(latitud, longitud, 1));
            } catch (IOException error) {
                rechazar(call, "No fue posible obtener la ciudad desde la ubicación.");
            }
        }).start();
    }

    private void responderConCiudad(PluginCall call, List<Address> direcciones) {
        if (direcciones == null || direcciones.isEmpty()) {
            rechazar(call, "No se encontró una ciudad para tu ubicación actual.");
            return;
        }
        Address direccion = direcciones.get(0);
        String ciudad = primerValor(direccion.getLocality(), direccion.getSubAdminArea(), direccion.getAdminArea());
        if (ciudad == null) {
            rechazar(call, "No se encontró una ciudad para tu ubicación actual.");
            return;
        }
        JSObject resultado = new JSObject();
        resultado.put("ciudad", ciudad);
        ponerSiExiste(resultado, "estado", direccion.getAdminArea());
        ponerSiExiste(resultado, "pais", direccion.getCountryName());
        getActivity().runOnUiThread(() -> call.resolve(resultado));
    }

    private void rechazar(PluginCall call, String mensaje) {
        getActivity().runOnUiThread(() -> call.reject(mensaje));
    }

    private String primerValor(String... valores) {
        for (String valor : valores) {
            if (valor != null && !valor.trim().isEmpty()) return valor;
        }
        return null;
    }

    private void ponerSiExiste(JSObject resultado, String llave, String valor) {
        if (valor != null && !valor.trim().isEmpty()) resultado.put(llave, valor);
    }
}
