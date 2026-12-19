# Step Counter PWA — Frontend Implementation Guide

## Overview

This document explains how to implement a client-side pedometer in the GYM PWA using the **DeviceMotion API**. The goal is to count steps without a native app by processing accelerometer data in the browser.

---

## How It Works — Accelerometer Physics

The device's accelerometer reports `accelerationIncludingGravity` in m/s² on three axes (x, y, z). At rest, the magnitude of this vector ≈ **9.8 m/s²** (Earth's gravity). Walking creates oscillating *dynamic acceleration* on top of that baseline.

### Step Detection Algorithm

```
1. Read accelerationIncludingGravity {x, y, z}
2. Subtract gravity baseline using a low-pass filter
3. Compute magnitude of dynamic acceleration
4. Apply threshold + minimum inter-peak interval (250–300 ms)
5. Each peak above threshold → 1 step
```

---

## Implementation in JavaScript

### 1. iOS Permission (Required)

```javascript
async function requestMotionPermission() {
  if (typeof DeviceMotionEvent !== 'undefined' &&
      typeof DeviceMotionEvent.requestPermission === 'function') {
    try {
      const permission = await DeviceMotionEvent.requestPermission();
      if (permission !== 'granted') {
        throw new Error('Motion permission denied');
      }
    } catch (err) {
      console.warn('DeviceMotion permission error:', err);
    }
  }
  // Android and most browsers: permission not required
}
```

> **IMPORTANT**: `requestPermission()` must be called directly from a user gesture (button click), not on page load.

---

### 2. Low-Pass Filter — Isolating Dynamic Acceleration

A low-pass filter smooths out gravity so only dynamic movement remains:

```javascript
// Tunable constants
const ALPHA = 0.8;            // Low-pass filter coefficient (0=smooth, 1=raw)
const STEP_THRESHOLD = 1.2;   // m/s² above which a peak is a step
const MIN_STEP_INTERVAL_MS = 270; // Minimum ms between steps (~3 steps/sec max)
const BATCH_SYNC_INTERVAL_MS = 30_000; // Sync to server every 30s

// State
let gravity = { x: 0, y: 0, z: 0 };
let lastStepTime = 0;
let stepCount = 0;
let pendingSteps = 0;

function onDeviceMotion(event) {
  const { x, y, z } = event.accelerationIncludingGravity;
  if (x == null || y == null || z == null) return;

  // === Low-pass filter for gravity ===
  gravity.x = ALPHA * gravity.x + (1 - ALPHA) * x;
  gravity.y = ALPHA * gravity.y + (1 - ALPHA) * y;
  gravity.z = ALPHA * gravity.z + (1 - ALPHA) * z;

  // === Dynamic (linear) acceleration ===
  const dynX = x - gravity.x;
  const dynY = y - gravity.y;
  const dynZ = z - gravity.z;

  // === Magnitude of dynamic acceleration ===
  const magnitude = Math.sqrt(dynX * dynX + dynY * dynY + dynZ * dynZ);

  // === Peak detection ===
  const now = Date.now();
  if (magnitude > STEP_THRESHOLD && (now - lastStepTime) > MIN_STEP_INTERVAL_MS) {
    lastStepTime = now;
    stepCount++;
    pendingSteps++;
    updateStepDisplay(stepCount);
  }
}

window.addEventListener('devicemotion', onDeviceMotion);
```

---

### 3. Handling Stationary Noise

When the device is sitting still, `magnitude` will oscillate around **0** (after gravity removal). However, table vibrations or typing may occasionally cause small spikes. The threshold `1.2 m/s²` filters these out.

**Stationary test**: if `magnitude` stays below `0.5 m/s²` for 5+ seconds, the user is not moving.

```javascript
let isStationary = false;

function detectStationary() {
  // Called every 5s
  const recentPeaks = getRecentPeakCount(5000); // peaks in last 5 seconds
  isStationary = recentPeaks === 0;
}
```

---

### 4. Batched Sync to Backend

To avoid hammering the API, batch step updates:

```javascript
// Sync on interval
setInterval(() => {
  if (pendingSteps > 0) syncSteps(pendingSteps, 'delta');
}, BATCH_SYNC_INTERVAL_MS);

// Also sync when tab is hidden (user switches app)
document.addEventListener('visibilitychange', () => {
  if (document.hidden && pendingSteps > 0) {
    syncSteps(pendingSteps, 'delta');
  }
});

async function syncSteps(steps, mode = 'delta') {
  try {
    const today = new Date().toISOString().slice(0, 10); // YYYY-MM-DD
    const res = await fetch('/api/steps/sync', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${getAccessToken()}`,
      },
      body: JSON.stringify({ steps, mode, date: today }),
    });
    if (res.ok) {
      pendingSteps = 0; // Reset only on success
    }
  } catch (err) {
    console.warn('Step sync failed, will retry:', err);
  }
}
```

---

### 5. Service Worker — Background Sync (Optional)

For battery efficiency and offline support, use Background Sync:

```javascript
// In service worker:
self.addEventListener('sync', (event) => {
  if (event.tag === 'sync-steps') {
    event.waitUntil(syncPendingSteps());
  }
});
```

Register a sync on visibility change:

```javascript
if ('serviceWorker' in navigator && 'SyncManager' in window) {
  navigator.serviceWorker.ready.then(reg => reg.sync.register('sync-steps'));
}
```

---

## Hydration Reminders

Hydration reminders are implemented **entirely client-side** using the Notifications API:

```javascript
// Request permission
const permission = await Notification.requestPermission();

// Schedule reminders using setInterval (if tab is open)
const intervalMs = profile.water_reminder_interval_minutes * 60 * 1000;

setInterval(() => {
  new Notification('💧 Hydration Reminder', {
    body: 'Time to drink a glass of water!',
    icon: '/icons/water.png',
    badge: '/icons/badge.png',
    vibrate: profile.sound_alert_enabled ? [200, 100, 200] : [],
  });
}, intervalMs);
```

**Service Worker Push (Stretch Goal)**: Use Web Push to deliver reminders even when the app is closed. Requires a VAPID key pair on the server and a subscription stored per user.

---

## Tunable Constants Summary

| Constant | Default | Description |
|---|---|---|
| `ALPHA` | `0.8` | Low-pass filter coefficient. Higher = gravity responds slower |
| `STEP_THRESHOLD` | `1.2 m/s²` | Minimum dynamic acceleration peak to count as a step |
| `MIN_STEP_INTERVAL_MS` | `270 ms` | Faster than 3.7 steps/sec is ignored (prevents double-counting) |
| `BATCH_SYNC_INTERVAL_MS` | `30,000 ms` | How often pending steps are POSTed to `/api/steps/sync` |

---

## API Contract for Step Sync

```http
POST /api/steps/sync
Authorization: Bearer <token>
Content-Type: application/json

{
  "steps": 250,
  "mode": "delta",
  "date": "2025-01-15"
}
```

**Response:**
```json
{
  "date": "2025-01-15",
  "steps": 8250,
  "step_goal": 10000,
  "calories_burned_steps": 330.0,
  "calorie_summary": {
    "calorie_target": 2200,
    "calories_consumed": 1800,
    "calories_burned_steps": 330.0,
    "net_calories": 1470.0
  }
}
```

---

## Known Limitations

1. **Browser support**: `DeviceMotionEvent` is supported on iOS Safari (with permission) and Android Chrome. Desktop browsers may not have accelerometers.
2. **Accuracy**: Step counting from accelerometers is approximate (±10–20%). For fitness tracking, this is acceptable.
3. **Background throttling**: Browsers throttle timers in background tabs — always sync on `visibilitychange`.
4. **Battery drain**: 30s batch sync interval balances accuracy vs. battery.
