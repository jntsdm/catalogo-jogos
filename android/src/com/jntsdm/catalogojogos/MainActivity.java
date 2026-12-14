package com.jntsdm.catalogojogos;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;

/** Abre o site do catálogo (versão normal, sem editor) numa aba do navegador com cara de app. */
public class MainActivity extends Activity {
    static final String SITE = "https://jntsdm.github.io/catalogo-jogos/";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        Uri uri = Uri.parse(SITE);
        try {
            // "Custom Tab" do Chrome (sem biblioteca: só os extras do protocolo)
            Intent tab = new Intent(Intent.ACTION_VIEW, uri);
            Bundle extras = new Bundle();
            extras.putBinder("android.support.customtabs.extra.SESSION", null);
            tab.putExtras(extras);
            tab.putExtra("android.support.customtabs.extra.TOOLBAR_COLOR", 0xFF2CB3CD);
            tab.putExtra("android.support.customtabs.extra.TITLE_VISIBILITY", 1);
            startActivity(tab);
        } catch (Exception e) {
            try {
                startActivity(new Intent(Intent.ACTION_VIEW, uri));
            } catch (Exception ignored) { }
        }
        finish();
    }
}
