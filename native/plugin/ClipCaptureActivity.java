package com.heytools.app;

import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.os.Bundle;
import android.widget.Toast;

/** See-through screen shown for a moment so Android lets us read the clipboard. Saves the text to the queue and closes. */
public class ClipCaptureActivity extends Activity {
  private boolean handled = false;

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
  }

  @Override public void onWindowFocusChanged(boolean hasFocus) {
    super.onWindowFocusChanged(hasFocus);
    if (!hasFocus || handled) return;
    handled = true;
    String msg;
    try {
      ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
      ClipData d = cm == null ? null : cm.getPrimaryClip();
      CharSequence t = (d != null && d.getItemCount() > 0) ? d.getItemAt(0).coerceToText(this) : null;
      if (t == null || t.toString().trim().length() == 0) {
        msg = "Nothing copied to save";
      } else {
        int n = ClipboardQueuePlugin.add(this, t.toString());
        msg = n < 0 ? "Already saved" : "Saved to HeyTools Clipboard";
      }
    } catch (Exception e) {
      msg = "Could not read the clipboard";
    }
    ClipWatchService.clearAlert(this);
    Toast.makeText(this, msg, Toast.LENGTH_SHORT).show();
    finish();
    overridePendingTransition(0, 0);
  }
}
