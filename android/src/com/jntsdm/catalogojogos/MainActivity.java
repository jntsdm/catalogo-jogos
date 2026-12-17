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
        openSite();
        finish();
    }

    // Se o Android reaproveitar a tela invisível (toque no ícone com ela ainda viva), abre o site de novo.
    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        openSite();
        finish();
    }

    /**
     * Abre o site numa tarefa própria do navegador (FLAG_ACTIVITY_NEW_TASK). Antes a aba ficava
     * presa à tarefa desta tela invisível (que some na hora), e em alguns celulares o toque no ícone
     * só trazia de volta essa tarefa vazia — por isso às vezes precisava tocar várias vezes.
     */
    private void openSite() {
        Uri uri = Uri.parse(SITE);
        try {
            // "Custom Tab" do Chrome (sem biblioteca: só os extras do protocolo)
            Intent tab = new Intent(Intent.ACTION_VIEW, uri);
            Bundle extras = new Bundle();
            extras.putBinder("android.support.customtabs.extra.SESSION", null);
            tab.putExtras(extras);
            tab.putExtra("android.support.customtabs.extra.TOOLBAR_COLOR", 0xFF2CB3CD);
            tab.putExtra("android.support.customtabs.extra.TITLE_VISIBILITY", 1);
            tab.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(tab);
        } catch (Exception e) {
            try {
                Intent view = new Intent(Intent.ACTION_VIEW, uri);
                view.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(view);
            } catch (Exception ignored) { }
        }
    }
}
