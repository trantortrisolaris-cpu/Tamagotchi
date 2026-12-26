package com.huellitas.app;

import android.content.ClipData;
import android.content.Intent;
import android.net.Uri;
import android.util.Base64;
import androidx.core.content.FileProvider;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;

/**
 * Comparte una foto del álbum con el menú «Compartir» de Android. El WebView no tiene
 * navigator.share ni descarga enlaces blob:, así que el juego manda aquí el JPEG en base64.
 */
@CapacitorPlugin(name = "SharePhoto")
public class SharePhotoPlugin extends Plugin {

    private static final long KEEP_MS = 24L * 60 * 60 * 1000;

    @PluginMethod
    public void share(PluginCall call) {
        String data = call.getString("data");
        if (data == null) {
            call.reject("Falta la foto");
            return;
        }
        try {
            File dir = new File(getContext().getCacheDir(), "shared");
            if (!dir.isDirectory() && !dir.mkdirs()) throw new java.io.IOException("Sin carpeta temporal");
            // las copias de días anteriores ya no hacen falta (las recientes puede estar leyéndolas otra app)
            File[] old = dir.listFiles();
            if (old != null) for (File f : old) if (System.currentTimeMillis() - f.lastModified() > KEEP_MS) f.delete();

            File file = new File(dir, "pupkin-" + System.currentTimeMillis() + ".jpg");
            try (FileOutputStream out = new FileOutputStream(file)) {
                out.write(Base64.decode(data, Base64.DEFAULT));
            }

            // FileProvider de la plantilla de Capacitor (res/xml/file_paths.xml incluye la caché)
            Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", file);
            Intent send = new Intent(Intent.ACTION_SEND);
            send.setType("image/jpeg");
            send.putExtra(Intent.EXTRA_STREAM, uri);
            String text = call.getString("text");
            if (text != null) send.putExtra(Intent.EXTRA_TEXT, text);
            send.setClipData(ClipData.newRawUri("Pupkin", uri)); // miniatura y permiso de lectura
            send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            getActivity().startActivity(Intent.createChooser(send, null));
            call.resolve();
        } catch (Exception e) {
            call.reject("No se ha podido compartir la foto", e);
        }
    }
}
