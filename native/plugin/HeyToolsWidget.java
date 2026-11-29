package com.heytools.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.widget.RemoteViews;

/**
 * Home-screen widget: a clock and date plus one-tap buttons that open a tool.
 * It shows no private data and makes no network requests.
 */
public class HeyToolsWidget extends AppWidgetProvider {
  public static final String ACTION_OPEN_TOOL = "com.heytools.OPEN_TOOL";
  public static final String EXTRA_TOOL = "tool";

  private static void bind(Context c, RemoteViews v, int viewId, String tool) {
    Intent i = new Intent(c, MainActivity.class);
    i.setAction(ACTION_OPEN_TOOL);
    i.putExtra(EXTRA_TOOL, tool);
    i.setData(Uri.parse("heytools://tool/" + tool));           // unique data keeps each PendingIntent separate
    i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
    int flags = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0);
    v.setOnClickPendingIntent(viewId, PendingIntent.getActivity(c, tool.hashCode(), i, flags));
  }

  @Override
  public void onUpdate(Context c, AppWidgetManager mgr, int[] ids) {
    for (int id : ids) {
      RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.hey_widget);
      bind(c, v, R.id.hw_notes, "notes-to-do-list");
      bind(c, v, R.id.hw_timer, "focus-timer");
      bind(c, v, R.id.hw_alarm, "alarm-clock");
      bind(c, v, R.id.hw_scan, "document-scanner");
      Intent open = new Intent(c, MainActivity.class);
      open.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
      int flags = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0);
      v.setOnClickPendingIntent(R.id.hw_clock, PendingIntent.getActivity(c, 7, open, flags));
      mgr.updateAppWidget(id, v);
    }
  }
}
