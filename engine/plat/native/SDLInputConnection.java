// Between a game and the keyboard on the screen of Android. It stands in place of the class of the same name in SDL 3.4.14, which loses the thread of the text in two ways:
// - What the keyboard deletes, SDL sends as Backspaces but leaves in its own copy. The next word chosen from the suggestions then lands in the middle of what is long gone.
// - Since Android 14 a chosen word comes through `replaceText`, which SDL does not know: the change waits unseen until the next key.
// Here every change goes into the copy first, and then the game hears how it differs from what it knows: Backspaces, one for each code point, and the new letters.
// tools/agent/android.mjs compiles this file. When a newer SDL does the same, take it away there and here.
package org.libsdl.app;

import android.text.Editable;
import android.text.Selection;
import android.view.KeyEvent;
import android.view.View;
import android.view.inputmethod.BaseInputConnection;
import android.view.inputmethod.TextAttribute;
import android.widget.EditText;

class SDLInputConnection extends BaseInputConnection {
    private final EditText copy;
    private String told = "";

    SDLInputConnection(View view, boolean full) {
        super(view, full);
        copy = new EditText(SDL.getContext());
    }

    @Override public Editable getEditable() { return copy.getEditableText(); }

    @Override public boolean sendKeyEvent(KeyEvent e) {
        return e.getKeyCode() == KeyEvent.KEYCODE_ENTER && SDLActivity.onNativeSoftReturnKey() || super.sendKeyEvent(e);
    }

    @Override public boolean commitText(CharSequence t, int cursor) { return tell(super.commitText(t, cursor)); }
    @Override public boolean setComposingText(CharSequence t, int cursor) { return tell(super.setComposingText(t, cursor)); }
    @Override public boolean replaceText(int start, int end, CharSequence t, int cursor, TextAttribute a) { return tell(super.replaceText(start, end, t, cursor, a)); }

    @Override public boolean deleteSurroundingText(int before, int after) { return emptyHanded(before) || tell(super.deleteSurroundingText(before, after)); }
    @Override public boolean deleteSurroundingTextInCodePoints(int before, int after) { return emptyHanded(before) || tell(super.deleteSurroundingTextInCodePoints(before, after)); }

    // A field may hold more than was typed since the keyboard came. Of that the keyboard knows nothing, and its Backspaces go to the game as they are.
    private boolean emptyHanded(int before) {
        if (before <= 0 || Selection.getSelectionStart(getEditable()) > 0) return false;
        while (before-- > 0) nativeGenerateScancodeForUnichar('\b');
        return true;
    }

    private boolean tell(boolean done) {
        if (!done) return false;
        String now = getEditable().toString();
        int same = 0;
        while (same < Math.min(now.length(), told.length()) && now.codePointAt(same) == told.codePointAt(same)) same += Character.charCount(now.codePointAt(same));
        for (int i = told.codePointCount(Math.min(same, told.length()), told.length()); i > 0; i--) nativeGenerateScancodeForUnichar('\b');
        String more = now.substring(Math.min(same, now.length()));
        told = now;
        if (more.isEmpty()) return true;
        if (!SDLActivity.dispatchingKeyEvent()) for (char c : more.toCharArray()) {
            if (c == '\n' && SDLActivity.onNativeSoftReturnKey()) return true;
            if (c > 0 && c < 128) nativeGenerateScancodeForUnichar(c); // signs beyond these have no key
        }
        nativeCommitText(more, 0);
        return true;
    }

    // SDL gives these two their bodies.
    public static native void nativeCommitText(String text, int cursor);
    public static native void nativeGenerateScancodeForUnichar(char c);
}
