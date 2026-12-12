package com.heytools.app;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import androidx.core.app.NotificationCompat;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Quick-save for the Clipboard Manager. Android only lets an app read the clipboard while it is on screen, so the
 * app cannot watch it in the background. Instead the person can turn on a notification button: tapping it opens a
 * see-through screen for a moment (which is allowed to read the clipboard), saves the text to a small private queue
 * inside the app's own storage, and closes. The tool moves the queue into its history the next time it opens.
 */
@CapacitorPlugin(name = "ClipQueue")
public class ClipboardQueuePlugin extends Plugin {
  static final String PREFS = "heytools_clipq";
  static final String KEY_ITEMS = "items";
  static final String KEY_ON = "on";
  static final String CHANNEL = "heytools_clip";
  static final int NOTE_ID = 4207;
  static final int MAX_ITEMS = 1000;
  static final int MAX_CHARS = 200000;
  static volatile boolean appVisible = false;

  @Override protected void handleOnResume() { appVisible = true; ClipWatchService.clearAlert(getContext()); }
  @Override protected void handleOnPause() { appVisible = false; }


  /** Reads the text on the clipboard right now (Android only allows this while the app is on screen). */
  @PluginMethod
  public void readText(PluginCall call) {
    JSObject r = new JSObject();
    try {
      ClipboardManager cm = (ClipboardManager) getContext().getSystemService(Context.CLIPBOARD_SERVICE);
      ClipData d = cm == null ? null : cm.getPrimaryClip();
      String t = "";
      if (d != null) {
        for (int i = 0; i < d.getItemCount() && t.isEmpty(); i++) {
          CharSequence c = d.getItemAt(i).coerceToText(getContext());
          if (c != null) t = c.toString();
        }
      }
      if (t.length() > MAX_CHARS) t = t.substring(0, MAX_CHARS);
      r.put("value", t);
      call.resolve(r);
    } catch (Exception e) {
      r.put("value", "");
      call.resolve(r);
    }
  }

  /** Adds text to the queue. Returns the queue size, or -1 when it repeats the last saved text. */
  static synchronized int add(Context c, String text) {
    try {
      if (text == null) return 0;
      if (text.length() > MAX_CHARS) text = text.substring(0, MAX_CHARS);
      SharedPreferences sp = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
      JSONArray arr = new JSONArray(sp.getString(KEY_ITEMS, "[]"));
      if (arr.length() > 0 && text.equals(arr.getJSONObject(arr.length() - 1).optString("t"))) return -1;
      JSONObject o = new JSONObject();
      o.put("t", text);
      o.put("ts", System.currentTimeMillis());
      arr.put(o);
      while (arr.length() > MAX_ITEMS) arr.remove(0);
      sp.edit().putString(KEY_ITEMS, arr.toString()).apply();
      return arr.length();
    } catch (Exception e) { return 0; }
  }

  static synchronized JSONArray drainAll(Context c) {
    try {
      SharedPreferences sp = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
      JSONArray arr = new JSONArray(sp.getString(KEY_ITEMS, "[]"));
      sp.edit().putString(KEY_ITEMS, "[]").apply();
      return arr;
    } catch (Exception e) { return new JSONArray(); }
  }

  static synchronized int pending(Context c) {
    try { return new JSONArray(c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY_ITEMS, "[]")).length(); }
    catch (Exception e) { return 0; }
  }

  static void showNotification(Context c) {
    NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
    if (nm == null) return;
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      NotificationChannel ch = new NotificationChannel(CHANNEL, "Clipboard quick save", NotificationManager.IMPORTANCE_LOW);
      ch.setDescription("A button that saves what you just copied");
      ch.setShowBadge(false);
      nm.createNotificationChannel(ch);
    }
    Intent i = new Intent(c, ClipCaptureActivity.class);
    i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_NO_ANIMATION | Intent.FLAG_ACTIVITY_EXCLUDE_FROM_RECENTS);
    PendingIntent pi = PendingIntent.getActivity(c, NOTE_ID, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    int icon = c.getResources().getIdentifier("ic_stat_hey", "drawable", c.getPackageName());
    if (icon == 0) icon = android.R.drawable.ic_menu_edit;
    NotificationCompat.Builder b = new NotificationCompat.Builder(c, CHANNEL)
      .setSmallIcon(icon)
      .setContentTitle("Save what you just copied")
      .setContentText("Tap to add it to HeyTools Clipboard")
      .setContentIntent(pi)
      .setOngoing(true)
      .setOnlyAlertOnce(true)
      .setShowWhen(false)
      .setPriority(NotificationCompat.PRIORITY_LOW)
      .setVisibility(NotificationCompat.VISIBILITY_SECRET);
    nm.notify(NOTE_ID, b.build());
  }

  static void hideNotification(Context c) {
    NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
    if (nm != null) nm.cancel(NOTE_ID);
  }

  @PluginMethod
  public void enable(PluginCall call) {
    Boolean on = call.getBoolean("on", true);
    Context c = getContext();
    c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putBoolean(KEY_ON, on).apply();
    hideNotification(c);                                   // the old always-visible button is gone
    Intent svc = new Intent(c, ClipWatchService.class);
    try {
      if (on) { if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(svc); else c.startService(svc); }
      else { c.stopService(svc); ClipWatchService.clearAlert(c); }
    } catch (Exception ignored) {}
    call.resolve();
  }

  @PluginMethod
  public void status(PluginCall call) {
    Context c = getContext();
    JSObject o = new JSObject();
    o.put("enabled", c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getBoolean(KEY_ON, false));
    o.put("pending", pending(c));
    call.resolve(o);
  }

  /** Returns everything waiting in the queue, oldest first, and empties it. */
  @PluginMethod
  public void drain(PluginCall call) {
    JSONArray arr = drainAll(getContext());
    JSArray out = new JSArray();
    for (int i = 0; i < arr.length(); i++) out.put(arr.opt(i));
    JSObject o = new JSObject();
    o.put("items", out);
    call.resolve(o);
  }
}
