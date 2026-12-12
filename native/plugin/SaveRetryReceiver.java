package com.heytools.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** "Try again" on a failed save notification. */
public class SaveRetryReceiver extends BroadcastReceiver {
  @Override public void onReceive(Context c, Intent i) {
    String id = i == null ? null : i.getStringExtra("id");
    if (id != null) SaveJobs.run(c.getApplicationContext(), id);
  }
}
