// The window of a game on Android: SDL's, with the start picture over it until the first picture of the game is finished. platform.c says when that is and calls `uncover`.
// The thread of the window draws it, not that of the game, so it moves while the game stands still for its shaders. tools/agent/android.mjs compiles this file and writes the pictures.
package bones;

import android.content.res.ColorStateList;
import android.graphics.Color;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.ProgressBar;
import org.libsdl.app.SDLActivity;

public class GameActivity extends SDLActivity {
    // Longer than this and something moves, so that nobody thinks the game hangs.
    private static final int PATIENCE_MS = 1500;
    private static View cover;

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
