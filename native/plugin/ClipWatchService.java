package com.heytools.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.media.AudioAttributes;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;
import android.os.IBinder;
import androidx.core.app.NotificationCompat;

/**
 * Runs while the Clipboard quick-save is on. Android tells a running app THAT something was copied (it hides WHAT),
 * so each new copy pops one alert with a tone: tap it and the text is saved. Once saved (or tapped away) the alert is gone
 * until the next copy. The service's own notice is silent and minimal; Android requires one while it runs.
 */
public class ClipWatchService extends Service {
  static final String ALERT_CHANNEL = "heytools_clip_alert";
  static final String QUIET_CHANNEL = "heytools_clip_watch";
  static final int QUIET_ID = 4208, ALERT_ID = 4209;
  private ClipboardManager cm;
  private ClipboardManager.OnPrimaryClipChangedListener listener;
  private long lastAlert = 0;

  @Override public IBinder onBind(Intent i) { return null; }

  @Override public int onStartCommand(Intent intent, int flags, int startId) {
    NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
    if (Build.VERSION.SDK_INT >= 26 && nm != null) {
      NotificationChannel q = new NotificationChannel(QUIET_CHANNEL, "Clipboard quick save (running)", NotificationManager.IMPORTANCE_MIN);
      q.setShowBadge(false);
      nm.createNotificationChannel(q);
      NotificationChannel a = new NotificationChannel(ALERT_CHANNEL, "New copy: save it", NotificationManager.IMPORTANCE_DEFAULT);
      Uri tone = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION);
      a.setSound(tone, new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION).build());
      a.setShowBadge(false);
      nm.createNotificationChannel(a);
    }
    int icon = icon(this);
    Notification n = new NotificationCompat.Builder(this, QUIET_CHANNEL)
      .setSmallIcon(icon).setContentTitle("Clipboard quick-save is on").setOngoing(true).setShowWhen(false)
      .setPriority(NotificationCompat.PRIORITY_MIN).setVisibility(NotificationCompat.VISIBILITY_SECRET).build();
    try {
      if (Build.VERSION.SDK_INT >= 34) startForeground(QUIET_ID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
      else startForeground(QUIET_ID, n);
    } catch (Exception e) { stopSelf(); return START_NOT_STICKY; }
    if (listener == null) {
      cm = (ClipboardManager) getSystemService(CLIPBOARD_SERVICE);
      listener = new ClipboardManager.OnPrimaryClipChangedListener() {
        @Override public void onPrimaryClipChanged() { onCopied(); }
      };
      try { cm.addPrimaryClipChangedListener(listener); } catch (Exception ignored) {}
    }
    return START_STICKY;
  }

  private void onCopied() {
    if (ClipboardQueuePlugin.appVisible) return;           // the Clipboard tool already captures while the app is open
    long now = System.currentTimeMillis();
    if (now - lastAlert < 1500) return;                    // some apps set the clip twice
    lastAlert = now;
    showAlert(this);
  }

  static int icon(Context c) {
    int i = c.getResources().getIdentifier("ic_stat_hey", "drawable", c.getPackageName());
    return i == 0 ? android.R.drawable.ic_menu_edit : i;
  }

  static void showAlert(Context c) {
    NotificationManager nm = (NotificationManager) c.getSystemService(NOTIFICATION_SERVICE);
    if (nm == null) return;
    Intent i = new Intent(c, ClipCaptureActivity.class);
    i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_NO_ANIMATION | Intent.FLAG_ACTIVITY_EXCLUDE_FROM_RECENTS);
    PendingIntent pi = PendingIntent.getActivity(c, ALERT_ID, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    Notification n = new NotificationCompat.Builder(c, ALERT_CHANNEL)
      .setSmallIcon(icon(c)).setContentTitle("You copied something").setContentText("Tap to save it to HeyTools Clipboard")
      .setContentIntent(pi).setAutoCancel(true).setTimeoutAfter(90000).setShowWhen(true)
      .setPriority(NotificationCompat.PRIORITY_DEFAULT).setCategory(NotificationCompat.CATEGORY_MESSAGE)
      .setVisibility(NotificationCompat.VISIBILITY_SECRET).build();
    nm.notify(ALERT_ID, n);
  }

  static void clearAlert(Context c) {
    NotificationManager nm = (NotificationManager) c.getSystemService(NOTIFICATION_SERVICE);
    if (nm != null) nm.cancel(ALERT_ID);
  }

  @Override public void onDestroy() {
    try { if (cm != null && listener != null) cm.removePrimaryClipChangedListener(listener); } catch (Exception ignored) {}
    listener = null;
    super.onDestroy();
  }
}
