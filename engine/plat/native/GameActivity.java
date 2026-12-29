// The window of a game on Android: SDL's, with the start picture over it until the first picture of the game is finished. platform.c says when that is and calls `uncover`.
// The thread of the window draws it, not that of the game, so it moves while the game stands still for its shaders. tools/agent/android.mjs compiles this file and writes the pictures.
package bones;

import android.content.Context;
import android.content.pm.ApplicationInfo;
import android.content.res.ColorStateList;
import android.graphics.Color;
import android.os.Bundle;
import android.system.ErrnoException;
import android.system.Os;
import android.util.Log;
import android.view.Gravity;
import android.view.SurfaceHolder;
import android.view.View;
import android.view.ViewGroup;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.ProgressBar;
import java.io.File;
import org.libsdl.app.SDLActivity;
import org.libsdl.app.SDLSurface;

public class GameActivity extends SDLActivity {
    // Longer than this and something moves, so that nobody thinks the game hangs.
    private static final int PATIENCE_MS = 1500;
    private static View cover;
    // An app to try is not installed again for each change: its new program and the files that changed are laid here (tools/agent/android.mjs), and the system empties the folder at every install.
    private String laid;

    @Override protected void attachBaseContext(Context base) {
        super.attachBaseContext(base);
        if ((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) == 0) return; // one from a store never looks
        File program = new File(getCodeCacheDir(), "libmain.so"), files = new File(getCodeCacheDir(), "fresh");
        if (program.exists()) laid = program.getPath();
        try { if (files.exists()) Os.setenv("BONES_FRESH", files.getPath(), true); } catch (ErrnoException e) { Log.w("bones", e); }
    }
    @Override public void loadLibraries() {
        super.loadLibraries();
        if (laid != null) try { System.load(laid); } catch (UnsatisfiedLinkError e) {
            Log.w("bones", "the program beside the app: " + e.getMessage()); // then it is installed whole
            throw e;
        }
    }
    @Override protected String[] getLibraries() { return laid == null ? super.getLibraries() : new String[] { "SDL3" }; }
    @Override protected String getMainSharedObject() { return laid == null ? super.getMainSharedObject() : laid; }

    // The system frees the window as soon as `surfaceDestroyed` returns, so the game lets go of it first (window_android.h), and only then SDL.
    static native void windowHere(boolean here);
    @Override protected SDLSurface createSDLSurface(Context context) {
        return new SDLSurface(context) {
            @Override public void surfaceCreated(SurfaceHolder h) { super.surfaceCreated(h); windowHere(true); }
            @Override public void surfaceDestroyed(SurfaceHolder h) { windowHere(false); super.surfaceDestroyed(h); }
        };
    }

    @Override protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        if (mBrokenLibraries || mLayout == null) return;
        FrameLayout f = new FrameLayout(this);
        f.setBackgroundResource(id("start", "drawable"));
        // Without a picture of its own the icon stays where the system showed it, in the same size.
        if (id("start_picture", "drawable") == 0) {
            ImageView icon = new ImageView(this);
            icon.setImageDrawable(getPackageManager().getApplicationIcon(getApplicationInfo()));
            f.addView(icon, at(160, Gravity.CENTER, 0));
        }
        int start = getColor(id("start", "color"));
        ProgressBar turns = new ProgressBar(this);
        turns.setIndeterminateTintList(ColorStateList.valueOf(Color.luminance(start) > 0.4f ? 0xb0000000 : 0xd0ffffff));
        turns.setAlpha(0f);
        turns.animate().alpha(1f).setStartDelay(PATIENCE_MS).setDuration(400);
        f.addView(turns, at(36, Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL, 36));
        mLayout.addView(f, new ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        cover = f;
    }

    static void uncover() {
        if (mSingleton != null) mSingleton.runOnUiThread(() -> {
            View v = cover;
            cover = null;
            if (v != null) v.animate().alpha(0f).setStartDelay(0).setDuration(200).withEndAction(() -> ((ViewGroup) v.getParent()).removeView(v));
        });
    }

    private int id(String name, String kind) { return getResources().getIdentifier(name, kind, getPackageName()); }

    private FrameLayout.LayoutParams at(int size, int gravity, int below) {
        float d = getResources().getDisplayMetrics().density;
        FrameLayout.LayoutParams p = new FrameLayout.LayoutParams(Math.round(size * d), Math.round(size * d), gravity);
        p.bottomMargin = Math.round(below * d);
        return p;
    }
}
