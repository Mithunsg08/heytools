package com.heytools.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.media.AudioAttributes;
import android.media.MediaPlayer;
import android.content.res.AssetFileDescriptor;
import java.io.File;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;
import androidx.core.app.NotificationCompat;

public class AlarmRingingService extends Service {
  static final String CHANNEL="heytools_alarm_ringing";
  static final String ACTION_STOP="com.heytools.ALARM_STOP_RING";
  private static final int NOTIFICATION_ID=82001;
  private MediaPlayer player;
  private PowerManager.WakeLock wakeLock;
  private int alarmId=-1;
  /** What is ringing right now, so the app can show Stop / Snooze when it is opened. */
  static volatile int ringingId=-1;static volatile String ringingTitle="Alarm";static volatile int ringingSnooze=10;static volatile boolean ringing=false;
  private long ringStartedAt=0;
  private final android.content.BroadcastReceiver screenOff=new android.content.BroadcastReceiver(){
    @Override public void onReceive(android.content.Context c,Intent i){
      /* the power button turns the screen off: treat it as Snooze (ignore the first moments, while the ring screen is still waking the display) */
      if(!ringing||System.currentTimeMillis()-ringStartedAt<4000)return;
      try{if(ringingId>=0)AlarmScheduler.snooze(AlarmRingingService.this,ringingId,ringingSnooze);AlarmScheduler.note(AlarmRingingService.this,"snoozed with the power button");}catch(Exception ignored){}
      stopSelf();
    }
  };
  private boolean screenOffRegistered=false;
  private final android.os.Handler timeout=new android.os.Handler(android.os.Looper.getMainLooper());
  private final Runnable autoStop=new Runnable(){@Override public void run(){AlarmScheduler.note(AlarmRingingService.this,"stopped by itself after 5 minutes");stopSelf();}};

  @Override public IBinder onBind(Intent i){return null;}
  @Override public void onCreate(){
    super.onCreate();
    PowerManager pm=(PowerManager)getSystemService(POWER_SERVICE);
    if(pm!=null){wakeLock=pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK,"HeyTools:Alarm");wakeLock.acquire(10*60*1000L);}
    NotificationManager nm=(NotificationManager)getSystemService(NOTIFICATION_SERVICE);
    if(Build.VERSION.SDK_INT>=26&&nm!=null){
      NotificationChannel ch=new NotificationChannel(CHANNEL,"Alarms",NotificationManager.IMPORTANCE_HIGH);
      ch.setDescription("Ringing alarms and alarm controls");ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
      ch.enableVibration(true);ch.setSound(null,null);nm.createNotificationChannel(ch);
    }
  }
  @Override public int onStartCommand(Intent intent,int flags,int startId){
    if(intent!=null&&ACTION_STOP.equals(intent.getAction())){stopSelf();return START_NOT_STICKY;}
    alarmId=intent==null?-1:intent.getIntExtra("alarmId",-1);
    String title=intent==null?"Alarm":intent.getStringExtra("title");
    String tone=intent==null?"classic":intent.getStringExtra("tone");
    int snooze=intent==null?10:intent.getIntExtra("snooze",10);
    try{startForeground(NOTIFICATION_ID,buildNotification(title,snooze));}catch(Exception e){AlarmScheduler.note(this,"ring notification failed: "+e);}
    ringStartedAt=System.currentTimeMillis();
    if(!screenOffRegistered){try{registerReceiver(screenOff,new android.content.IntentFilter(Intent.ACTION_SCREEN_OFF));screenOffRegistered=true;}catch(Exception ignored){}}
    ringingId=alarmId;ringingTitle=title==null||title.trim().isEmpty()?"Alarm":title;ringingSnooze=snooze;ringing=true;
    timeout.removeCallbacks(autoStop);timeout.postDelayed(autoStop,5*60*1000L);
    playTone(tone);
    return START_NOT_STICKY;
  }
  private Notification buildNotification(String title,int snooze){
    Intent open=new Intent(this,AlarmRingActivity.class).setAction("com.heytools.ALARM_RING").setData(android.net.Uri.parse("heytools://alarm/ringing/"+alarmId)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK|Intent.FLAG_ACTIVITY_CLEAR_TOP);
    PendingIntent content=PendingIntent.getActivity(this,alarmId,open,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
    Intent stop=new Intent(this,AlarmActionReceiver.class).setAction("com.heytools.ALARM_STOP").putExtra("alarmId",alarmId);
    PendingIntent stopPi=PendingIntent.getBroadcast(this,alarmId+300000,stop,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
    Intent snoozeI=new Intent(this,AlarmActionReceiver.class).setAction("com.heytools.ALARM_SNOOZE").putExtra("alarmId",alarmId).putExtra("minutes",snooze);
    PendingIntent snoozePi=PendingIntent.getBroadcast(this,alarmId+400000,snoozeI,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
    int icon=getResources().getIdentifier("ic_stat_hey","drawable",getPackageName());if(icon==0)icon=android.R.drawable.ic_lock_idle_alarm;
    NotificationCompat.Builder b=new NotificationCompat.Builder(this,CHANNEL)
      .setSmallIcon(icon).setContentTitle(title==null||title.trim().isEmpty()?"Alarm":title)
      .setContentText("Your alarm is ringing").setCategory(NotificationCompat.CATEGORY_ALARM)
      .setPriority(NotificationCompat.PRIORITY_MAX).setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
      .setOngoing(true).setAutoCancel(false).setOnlyAlertOnce(true).setContentIntent(content)
      .addAction(android.R.drawable.ic_lock_idle_alarm,"Snooze "+snooze+" min",snoozePi)
      .addAction(android.R.drawable.ic_menu_close_clear_cancel,"Stop",stopPi);
    b.setFullScreenIntent(content,true);
    return b.build();
  }
  /** An alarm that is turned all the way down is not an alarm. Raise the alarm volume to at least half if it is lower. */
  private void ensureAudible(){
    try{
      android.media.AudioManager am=(android.media.AudioManager)getSystemService(AUDIO_SERVICE);
      if(am==null)return;
      int max=am.getStreamMaxVolume(android.media.AudioManager.STREAM_ALARM);
      int want=Math.max(1,max/2);
      if(am.getStreamVolume(android.media.AudioManager.STREAM_ALARM)<want)am.setStreamVolume(android.media.AudioManager.STREAM_ALARM,want,0);
    }catch(Exception ignored){}
  }
  private void playTone(String name){
    ensureAudible();
    stopPlayer();
    String safe=(name==null?"classic":name).replaceAll("[^a-z0-9_]","");
    /* a tone the person added: a copy lives in the app's private files (alarm_tones/custom_xxxx) */
    File customFile=safe.startsWith("custom_")?new File(new File(getFilesDir(),"alarm_tones"),safe):null;
    boolean useFile=customFile!=null&&customFile.isFile()&&customFile.length()>0;
    int res=0;
    if(!useFile){
      res=getResources().getIdentifier("tone_"+safe,"raw",getPackageName());
      if(res==0)res=getResources().getIdentifier("tone_classic","raw",getPackageName());
    }
    try{
      player=new MediaPlayer();
      player.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build());
      if(useFile){
        player.setDataSource(customFile.getAbsolutePath());
      }else{
        AssetFileDescriptor afd=getResources().openRawResourceFd(res);
        if(afd==null)throw new IllegalStateException("Alarm tone resource is unavailable");
        try { player.setDataSource(afd.getFileDescriptor(),afd.getStartOffset(),afd.getLength()); }
        finally { afd.close(); }
      }
      player.setLooping(true);player.setVolume(1f,1f);player.prepare();player.start();
      AlarmScheduler.note(this,"ringing with tone "+safe);
    }catch(Exception e){
      AlarmScheduler.note(this,"tone failed: "+e);stopPlayer();
      /* the added tone could not be played (deleted or damaged): ring the built-in one rather than stay silent */
      if(useFile)playTone("classic");
    }
  }
  private void stopPlayer(){if(player!=null){try{if(player.isPlaying())player.stop();player.release();}catch(Exception ignored){}player=null;}}
  @Override public void onDestroy(){
    if(screenOffRegistered){try{unregisterReceiver(screenOff);}catch(Exception ignored){}screenOffRegistered=false;}
    ringing=false;ringingId=-1;timeout.removeCallbacks(autoStop);
    stopPlayer();
    NotificationManager nm=(NotificationManager)getSystemService(NOTIFICATION_SERVICE);if(nm!=null)nm.cancel(NOTIFICATION_ID);
    if(wakeLock!=null&&wakeLock.isHeld())try{wakeLock.release();}catch(Exception ignored){}
    super.onDestroy();
  }
}
