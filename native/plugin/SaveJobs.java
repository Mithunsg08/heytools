package com.heytools.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.media.MediaScannerConnection;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import androidx.core.app.NotificationCompat;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.OutputStream;

/**
 * Every "download" button in a tool ends up here. The pieces are first written to a private temporary file, so a failed
 * copy into Downloads/Pictures can be retried from its notification without the tool being open.
 * Notifications: Saving... (progress) -> Saved, tap to open -> or Could not save, with a Try again button.
 */
final class SaveJobs {
  static final String CHANNEL = "heytools_downloads";
  private SaveJobs() {}

  static File dir(Context c) { File d = new File(c.getCacheDir(), "saves"); d.mkdirs(); return d; }
  static File part(Context c, String id) { return new File(dir(c), id + ".part"); }
  static File meta(Context c, String id) { return new File(dir(c), id + ".meta"); }
  static int nid(String id) { return 5000 + (id.hashCode() & 0x3fff); }

  static void channel(Context c) {
    if (Build.VERSION.SDK_INT < 26) return;
    NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
    if (nm == null) return;
    NotificationChannel ch = new NotificationChannel(CHANNEL, "Downloads and saves", NotificationManager.IMPORTANCE_LOW);
    ch.setShowBadge(false);
    nm.createNotificationChannel(ch);
  }

  static NotificationManager nm(Context c) { return (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE); }

  static void writeMeta(Context c, String id, String name, String mime) {
    try {
      FileOutputStream o = new FileOutputStream(meta(c, id));
      o.write((name.replace("\n", " ") + "\n" + mime).getBytes("UTF-8"));
      o.close();
    } catch (Exception ignored) {}
  }

  static String[] readMeta(Context c, String id) {
    try {
      java.io.ByteArrayOutputStream b = new java.io.ByteArrayOutputStream();
      FileInputStream in = new FileInputStream(meta(c, id));
      byte[] buf = new byte[512]; int n;
      while ((n = in.read(buf)) > 0) b.write(buf, 0, n);
      in.close();
      String[] p = b.toString("UTF-8").split("\n", 2);
      return new String[]{p[0], p.length > 1 ? p[1] : "application/octet-stream"};
    } catch (Exception e) { return null; }
  }

  static void progress(Context c, String id, String name) {
    channel(c);
    Notification n = new NotificationCompat.Builder(c, CHANNEL).setSmallIcon(ClipWatchService.icon(c))
      .setContentTitle("Saving " + name).setContentText("Please wait").setOngoing(true).setOnlyAlertOnce(true)
      .setProgress(0, 0, true).setPriority(NotificationCompat.PRIORITY_LOW).build();
    try { nm(c).notify(nid(id), n); } catch (Exception ignored) {}
  }

  static void done(Context c, String id, String name, String mime, Uri uri, String where) {
    channel(c);
    NotificationCompat.Builder b = new NotificationCompat.Builder(c, CHANNEL).setSmallIcon(ClipWatchService.icon(c))
      .setContentTitle("Saved: " + name).setContentText("Tap to open  ·  " + where).setAutoCancel(true)
      .setPriority(NotificationCompat.PRIORITY_DEFAULT).setCategory(NotificationCompat.CATEGORY_STATUS);
    if (uri != null) {
      Intent v = new Intent(Intent.ACTION_VIEW);
      v.setDataAndType(uri, mime == null || mime.isEmpty() ? "*/*" : mime);
      v.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_GRANT_READ_URI_PERMISSION);
      b.setContentIntent(PendingIntent.getActivity(c, nid(id), v, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
    }
    try { nm(c).notify(nid(id), b.build()); } catch (Exception ignored) {}
  }

  static void failed(Context c, String id, String name, String why) {
    channel(c);
    Intent r = new Intent(c, SaveRetryReceiver.class).putExtra("id", id);
    PendingIntent pi = PendingIntent.getBroadcast(c, nid(id), r, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    Notification n = new NotificationCompat.Builder(c, CHANNEL).setSmallIcon(ClipWatchService.icon(c))
      .setContentTitle("Could not save " + name).setContentText(why == null || why.isEmpty() ? "Tap Try again" : why)
      .addAction(0, "Try again", pi).setContentIntent(pi).setAutoCancel(true).setPriority(NotificationCompat.PRIORITY_DEFAULT).build();
    try { nm(c).notify(nid(id), n); } catch (Exception ignored) {}
  }

  /** Copies the finished temporary file into Downloads / Pictures / Movies / Music. Returns the "where" text, or throws. */
  static String publish(final Context c, final String id, final String name, final String mime) throws Exception {
    File src = part(c, id);
    if (!src.exists()) throw new Exception("The file is no longer available. Download it again from the tool.");
    String dir; Uri collection = null;
    if (mime.startsWith("image/")) { dir = Environment.DIRECTORY_PICTURES; collection = MediaStore.Images.Media.EXTERNAL_CONTENT_URI; }
    else if (mime.startsWith("video/")) { dir = Environment.DIRECTORY_MOVIES; collection = MediaStore.Video.Media.EXTERNAL_CONTENT_URI; }
    else if (mime.startsWith("audio/")) { dir = Environment.DIRECTORY_MUSIC; collection = MediaStore.Audio.Media.EXTERNAL_CONTENT_URI; }
    else dir = Environment.DIRECTORY_DOWNLOADS;
    String where = dir + "/HeyTools/" + name;
    if (Build.VERSION.SDK_INT >= 29) {
      if (collection == null) collection = MediaStore.Downloads.EXTERNAL_CONTENT_URI;
      ContentValues v = new ContentValues();
      v.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
      v.put(MediaStore.MediaColumns.MIME_TYPE, mime);
      v.put(MediaStore.MediaColumns.RELATIVE_PATH, dir + "/HeyTools");
      v.put(MediaStore.MediaColumns.IS_PENDING, 1);
      Uri uri = c.getContentResolver().insert(collection, v);
      if (uri == null) throw new Exception("The phone would not create the file");
      try {
        OutputStream os = c.getContentResolver().openOutputStream(uri);
        if (os == null) throw new Exception("The phone would not open the file");
        copy(src, os);
        ContentValues v2 = new ContentValues(); v2.put(MediaStore.MediaColumns.IS_PENDING, 0);
        c.getContentResolver().update(uri, v2, null, null);
      } catch (Exception e) { try { c.getContentResolver().delete(uri, null, null); } catch (Exception ignored) {} throw e; }
      finish(c, id, name, mime, uri, where);
    } else {
      File base = new File(Environment.getExternalStoragePublicDirectory(dir), "HeyTools"); base.mkdirs();
      final File out = new File(base, name);
      OutputStream os = new FileOutputStream(out); copy(src, os);
      MediaScannerConnection.scanFile(c, new String[]{out.getAbsolutePath()}, new String[]{mime}, new MediaScannerConnection.OnScanCompletedListener() {
        @Override public void onScanCompleted(String path, Uri uri) { finish(c, id, name, mime, uri, "Saved in " + out.getParent()); }
      });
    }
    return where;
  }

  private static void finish(Context c, String id, String name, String mime, Uri uri, String where) {
    part(c, id).delete(); meta(c, id).delete();
    done(c, id, name, mime, uri, where);
  }

  private static void copy(File src, OutputStream os) throws Exception {
    FileInputStream in = new FileInputStream(src);
    try { byte[] b = new byte[65536]; int n; while ((n = in.read(b)) > 0) os.write(b, 0, n); os.flush(); }
    finally { try { in.close(); } catch (Exception ignored) {} try { os.close(); } catch (Exception ignored) {} }
  }

  /** Runs publish() and posts the right notification either way. */
  static void run(final Context c, final String id) {
    final String[] m = readMeta(c, id);
    if (m == null) { nm(c).cancel(nid(id)); return; }
    progress(c, id, m[0]);
    new Thread(new Runnable() {
      @Override public void run() {
        try { publish(c, id, m[0], m[1]); }
        catch (Exception e) { failed(c, id, m[0], e.getMessage()); }
      }
    }, "heytools-save").start();
  }
}
