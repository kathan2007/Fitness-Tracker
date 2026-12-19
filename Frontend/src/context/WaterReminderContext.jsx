import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useApp } from './AppContext';

const WaterReminderContext = createContext(null);

/**
 * Plays a crisp Web Audio API alarm chime (no external MP3 needed).
 */
export function playWaterBeep() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const tones = [880, 1174.66, 987.77, 1318.51];

    tones.forEach((freq, i) => {
      const start = ctx.currentTime + i * 0.16;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.28, start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.15);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.16);
    });
  } catch {
    // Audio playback blocked or unsupported
  }
}

export function WaterReminderProvider({ children }) {
  const { notify } = useApp();

  const [intervalValue, setIntervalValue] = useState(30);
  const [intervalUnit, setIntervalUnit] = useState('minutes'); // 'minutes' | 'hours'
  const [isRunning, setIsRunning] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [secondsRemaining, setSecondsRemaining] = useState(0);
  const [lastTriggeredAt, setLastTriggeredAt] = useState(null);
  const [permission, setPermission] = useState(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return Notification.permission;
  });

  const timerRef = useRef(null);
  const mutedRef = useRef(isMuted);
  useEffect(() => {
    mutedRef.current = isMuted;
  }, [isMuted]);

  const computeTotalSeconds = useCallback(() => {
    const safe = Math.max(1, Number(intervalValue) || 1);
    return intervalUnit === 'hours' ? safe * 3600 : safe * 60;
  }, [intervalValue, intervalUnit]);

  const requestNotificationPermission = useCallback(async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setPermission('unsupported');
      return 'unsupported';
    }
    try {
      const result = await Notification.requestPermission();
      setPermission(result);
      return result;
    } catch {
      return permission;
    }
  }, [permission]);

  const fireReminder = useCallback(() => {
    if (!mutedRef.current) {
      playWaterBeep();
    }
    const timeLabel = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    setLastTriggeredAt(timeLabel);

    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification('Fitness Tracker — Hydration Reminder', {
          body: 'Time to drink 250 ml of water to stay on target!',
          icon: '/pwa-192x192.png',
        });
      } catch {
        // Fallback handled via toast
      }
    }

    notify({
      type: 'info',
      title: 'Water Alarm',
      message: 'Time to drink a glass of water (+250 ml)!',
      duration: 6000,
    });
  }, [notify]);

  const stopReminder = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setIsRunning(false);
    setSecondsRemaining(0);
  }, []);

  const startReminder = useCallback(async () => {
    stopReminder();

    const totalSec = computeTotalSeconds();
    setSecondsRemaining(totalSec);
    setIsRunning(true);

    if (!mutedRef.current) {
      playWaterBeep();
    }

    timerRef.current = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          fireReminder();
          return totalSec;
        }
        return prev - 1;
      });
    }, 1000);

    // Request permission non-blockingly so timer starts immediately even if browser defers prompt
    const permPromise = requestNotificationPermission();
    const perm = await Promise.race([
      permPromise,
      new Promise((resolve) => setTimeout(() => resolve(permission), 600)),
    ]);

    notify({
      type: perm === 'denied' ? 'warning' : 'success',
      title: 'Water Reminder Active',
      message:
        perm === 'denied'
          ? `Notifications blocked by browser — audible beep & in-app alerts will run every ${intervalValue} ${intervalUnit}.`
          : `Notification + alarm scheduled every ${intervalValue} ${intervalUnit}.`,
    });
  }, [stopReminder, requestNotificationPermission, permission, computeTotalSeconds, intervalValue, intervalUnit, notify, fireReminder]);

  const toggleMute = useCallback(() => setIsMuted((m) => !m), []);

  // Clean timer cleanup on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  return (
    <WaterReminderContext.Provider
      value={{
        intervalValue,
        intervalUnit,
        isRunning,
        isMuted,
        permission,
        secondsRemaining,
        lastTriggeredAt,
        setIntervalValue,
        setIntervalUnit,
        requestNotificationPermission,
        startReminder,
        stopReminder,
        toggleMute,
        testAlarmNow: fireReminder,
      }}
    >
      {children}
    </WaterReminderContext.Provider>
  );
}

export function useWaterReminder() {
  const ctx = useContext(WaterReminderContext);
  if (!ctx) throw new Error('useWaterReminder must be used inside WaterReminderProvider');
  return ctx;
}
