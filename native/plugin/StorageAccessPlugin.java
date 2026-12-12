package com.heytools.app;

import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.Settings;
import android.util.Base64;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import android.system.Os;
import android.system.OsConstants;
import android.system.StructStat;
import java.io.File;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.io.RandomAccessFile;
import java.security.MessageDigest;

/**
 * Optional "All files access" for the Storage Analyzer. Nothing works until the person turns the permission on
 * in Android settings. Reads only names, sizes and dates (and file bytes for duplicate checks); deleting is
 * only ever called after the person confirms in the tool. Paths are limited to shared storage.
 */
@CapacitorPlugin(name = "StorageAccess")
public class StorageAccessPlugin extends Plugin {
  private boolean allowed() {
    return Build.VERSION.SDK_INT >= Build.VERSION_CODES.R && Environment.isExternalStorageManager();
  }

  private File checked(String path) throws Exception {
    if (!allowed()) throw new Exception("All files access is not allowed");
    if (path == null) throw new Exception("No path");
    File root = Environment.getExternalStorageDirectory().getCanonicalFile();
    File f = new File(path).getCanonicalFile();
    String r = root.getPath();
    if (!f.getPath().equals(r) && !f.getPath().startsWith(r + File.separator)) throw new Exception("Outside shared storage");
    return f;
  }

  @PluginMethod
  public void status(PluginCall call) {
    JSObject o = new JSObject();
    o.put("supported", Build.VERSION.SDK_INT >= Build.VERSION_CODES.R);
    o.put("granted", allowed());
    o.put("root", Environment.getExternalStorageDirectory().getAbsolutePath());
    try {
      android.os.StatFs sf = new android.os.StatFs(Environment.getExternalStorageDirectory().getAbsolutePath());
      o.put("total", sf.getTotalBytes());
      o.put("free", sf.getAvailableBytes());
    } catch (Exception ignored) {}
    call.resolve(o);
  }

  /** Opens Android's own settings page where the person turns "Allow access to manage all files" on. */
  @PluginMethod
  public void requestAll(PluginCall call) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) { call.reject("This Android version does not have all files access"); return; }
    try {
      Intent i = new Intent(Settings.ACTION_MANAGE_APP_ALL_FILES_ACCESS_PERMISSION, Uri.parse("package:" + getContext().getPackageName()));
      i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
      getContext().startActivity(i);
      call.resolve();
    } catch (Exception e) {
      try {
        Intent j = new Intent(Settings.ACTION_MANAGE_ALL_FILES_ACCESS_PERMISSION);
        j.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(j);
        call.resolve();
      } catch (Exception e2) { call.reject("Could not open the settings page"); }
    }
  }

  /** One folder level: [{n: name, d: isDirectory, s: size, m: modified}]. Symbolic links are skipped so scans cannot loop. */
  @PluginMethod
  public void listDir(PluginCall call) {
    try {
      File dir = checked(call.getString("path"));
      File[] kids = dir.listFiles();
      JSArray arr = new JSArray();
      if (kids != null) {
        for (File k : kids) {
          try {
            File parent = k.getCanonicalFile().getParentFile();
            if (parent == null || !parent.equals(dir)) continue;
          } catch (Exception e) { continue; }
          JSObject o = new JSObject();
          o.put("n", k.getName());
          o.put("d", k.isDirectory());
          o.put("s", k.isDirectory() ? 0L : k.length());
          o.put("m", k.lastModified());
          arr.put(o);
        }
      }
      JSObject r = new JSObject();
      r.put("entries", arr);
      call.resolve(r);
    } catch (Exception e) { call.reject(String.valueOf(e.getMessage())); }
  }


  private volatile boolean scanCancel = false;
  private volatile int scanId = 0;

  /**
   * Walks a whole folder tree on its own thread and sends the files in batches ("scanBatch", "scanDone"), so one slow folder
   * never blocks the plugin queue and the web view is not asked about every folder one at a time. Uses one lstat per entry
   * and skips symbolic links, so scans cannot loop. Entries are [fullPath, size, modifiedMillis].
   */
  @PluginMethod
  public void scan(final PluginCall call) {
    final File root;
    try { root = checked(call.getString("path")); }
    catch (Exception e) { call.reject(String.valueOf(e.getMessage())); return; }
    final int id = ++scanId;
    scanCancel = false;
    JSObject started = new JSObject();
    started.put("id", id);
    call.resolve(started);
    new Thread(new Runnable() {
      @Override public void run() {
        long files = 0, skipped = 0, lastEmit = System.currentTimeMillis();
        String cur = root.getPath();
        JSArray batch = new JSArray();
        String error = "";
        JSArray skipList = new JSArray();
        try {
          ArrayDeque<String> stack = new ArrayDeque<String>();
          stack.push(root.getPath());
          java.util.concurrent.ExecutorService pool = java.util.concurrent.Executors.newCachedThreadPool();
          try {
          while (!stack.isEmpty() && !scanCancel && id == scanId) {
            final String dirPath = stack.pop();
            cur = dirPath;
            String base = dirPath.substring(dirPath.lastIndexOf('/') + 1);
            if (base.equals(".thumbnails") || base.equals(".thumbcache")) { skipped++; if (skipList.length() < 40) skipList.put(dirPath + "  (thumbnail cache, not counted)"); continue; }   // cache folders: huge, slow, and not worth listing
            /* one folder at a time, with a time limit, so a single stuck folder can never freeze the whole scan */
            java.util.concurrent.Future<ArrayList<Object[]>> fut = pool.submit(new java.util.concurrent.Callable<ArrayList<Object[]>>() {
              @Override public ArrayList<Object[]> call() throws Exception {
                ArrayList<Object[]> out = new ArrayList<Object[]>();
                String[] names = new File(dirPath).list();
                if (names == null) return null;
                for (String name : names) {
                  if (scanCancel) break;
                  String full = dirPath + "/" + name;
                  try {
                    StructStat st = Os.lstat(full);
                    if (OsConstants.S_ISLNK(st.st_mode)) continue;
                    if (OsConstants.S_ISDIR(st.st_mode)) { out.add(new Object[]{full, null, 0L}); continue; }
                    if (!OsConstants.S_ISREG(st.st_mode)) continue;
                    out.add(new Object[]{full, st.st_size, st.st_mtime * 1000L});
                  } catch (Exception ex) { /* unreadable entry */ }
                }
                return out;
              }
            });
            ArrayList<Object[]> got = null;
            long t0 = System.currentTimeMillis();
            while (true) {
              try { got = fut.get(1000, java.util.concurrent.TimeUnit.MILLISECONDS); break; }
              catch (java.util.concurrent.TimeoutException te) {
                long nowT = System.currentTimeMillis();
                if (scanCancel || id != scanId || nowT - t0 > 20000) { fut.cancel(true); skipped++; if (skipList.length() < 40) skipList.put(dirPath + "  (took too long to read)"); break; }
                JSObject hb = new JSObject();
                hb.put("id", id); hb.put("entries", new JSArray()); hb.put("dir", cur); hb.put("files", files);
                notifyListeners("scanBatch", hb);
              }
              catch (Exception ee) { skipped++; break; }
            }
            if (got == null) { if (skipList.length() < 40) skipList.put(dirPath + "  (Android does not allow reading it)"); continue; }
            for (Object[] r : got) {
              if (scanCancel || id != scanId) break;
              if (r[1] == null) { stack.push((String) r[0]); continue; }
              JSArray e = new JSArray();
              e.put((String) r[0]); e.put((Long) r[1]); e.put((Long) r[2]);
              batch.put(e); files++;
              long now = System.currentTimeMillis();
              if (batch.length() >= 1500 || now - lastEmit > 300) {
                JSObject o = new JSObject();
                o.put("id", id); o.put("entries", batch); o.put("dir", cur); o.put("files", files);
                notifyListeners("scanBatch", o);
                batch = new JSArray(); lastEmit = now;
              }
            }
            long now2 = System.currentTimeMillis();
            if (now2 - lastEmit > 1000) {
              JSObject o = new JSObject();
              o.put("id", id); o.put("entries", batch); o.put("dir", cur); o.put("files", files);
              notifyListeners("scanBatch", o);
              batch = new JSArray(); lastEmit = now2;
            }
          }
          } finally { pool.shutdownNow(); }
        } catch (Throwable t) { error = String.valueOf(t.getMessage()); }
        if (batch.length() > 0) {
          JSObject o = new JSObject();
          o.put("id", id); o.put("entries", batch); o.put("dir", cur); o.put("files", files);
          notifyListeners("scanBatch", o);
        }
        JSObject done = new JSObject();
        done.put("id", id); done.put("files", files); done.put("skipped", skipped);
        done.put("cancelled", scanCancel); done.put("skippedPaths", skipList); done.put("error", error);
        notifyListeners("scanDone", done);
      }
    }, "heytools-scan").start();
  }

  @PluginMethod
  public void cancelScan(PluginCall call) {
    scanCancel = true;
    call.resolve();
  }

  /** Reads up to {length} bytes from {offset} as base64 (used for the duplicate check). */
  @PluginMethod
  public void readChunk(PluginCall call) {
    try {
      File f = checked(call.getString("path"));
      Double off = call.getDouble("offset");
      Double len = call.getDouble("length");
      long offset = off == null ? 0L : off.longValue();
      int length = len == null ? 0 : Math.min(len.intValue(), 4 * 1024 * 1024);
      if (length <= 0) { JSObject e0 = new JSObject(); e0.put("data", ""); call.resolve(e0); return; }
      byte[] buf = new byte[length];
      int got = 0;
      RandomAccessFile raf = new RandomAccessFile(f, "r");
      try {
        raf.seek(offset);
        while (got < length) {
          int n = raf.read(buf, got, length - got);
          if (n < 0) break;
          got += n;
        }
      } finally { raf.close(); }
      JSObject r = new JSObject();
      r.put("data", Base64.encodeToString(buf, 0, got, Base64.NO_WRAP));
      call.resolve(r);
    } catch (Exception e) { call.reject(String.valueOf(e.getMessage())); }
  }

  /** Permanently deletes one file. The tool only calls this for files the person ticked and confirmed. */
  @PluginMethod
  public void deleteFile(PluginCall call) {
    try {
      File f = checked(call.getString("path"));
      if (!f.isFile()) { call.reject("Not a file"); return; }
      if (!f.delete()) { call.reject("Could not delete"); return; }
      call.resolve();
    } catch (Exception e) { call.reject(String.valueOf(e.getMessage())); }
  }

  private static String hex(byte[] b) {
    StringBuilder sb = new StringBuilder(b.length * 2);
    for (byte x : b) { sb.append(Character.forDigit((x >> 4) & 15, 16)); sb.append(Character.forDigit(x & 15, 16)); }
    return sb.toString();
  }

  private static void feed(RandomAccessFile raf, MessageDigest md, long from, long count) throws Exception {
    byte[] buf = new byte[1024 * 1024];
    raf.seek(from);
    long left = count;
    while (left > 0) {
      int n = raf.read(buf, 0, (int) Math.min(buf.length, left));
      if (n < 0) break;
      md.update(buf, 0, n);
      left -= n;
    }
  }

  /**
   * SHA-256 done on the phone, so no file data crosses into the web view. mode "quick" hashes the size plus the first and
   * last 64 KB, "edges" the size plus the first and last 4 MB, "full" the whole file. Runs on its own thread.
   */
  @PluginMethod
  public void hashFile(final PluginCall call) {
    final String path = call.getString("path");
    final String mode = call.getString("mode") == null ? "full" : call.getString("mode");
    new Thread(new Runnable() {
      @Override public void run() {
        try {
          File f = checked(path);
          long size = f.length();
          MessageDigest md = MessageDigest.getInstance("SHA-256");
          RandomAccessFile raf = new RandomAccessFile(f, "r");
          try {
            if ("full".equals(mode)) {
              feed(raf, md, 0, size);
            } else {
              long edge = "quick".equals(mode) ? 64L * 1024L : 4L * 1024L * 1024L;
              if (size <= edge * 2) {
                feed(raf, md, 0, size);
              } else {
                feed(raf, md, 0, edge);
                feed(raf, md, size - edge, edge);
                md.update(Long.toString(size).getBytes("UTF-8"));
              }
            }
          } finally { raf.close(); }
          JSObject r = new JSObject();
          r.put("h", hex(md.digest()));
          call.resolve(r);
        } catch (Exception e) { call.reject(String.valueOf(e.getMessage())); }
      }
    }, "heytools-hash").start();
  }
}
