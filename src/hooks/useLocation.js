"use client";
import { useState, useEffect, useRef } from "react";
import { BANGALORE_CENTER } from "@/lib/geo";

function generateFingerprint() {
  const nav = navigator;
  const screen = window.screen;
  const raw = [
    nav.userAgent,
    nav.language,
    screen.width,
    screen.height,
    screen.colorDepth,
    new Date().getTimezoneOffset(),
    nav.hardwareConcurrency || 0,
    nav.deviceMemory || 0,
  ].join("|");

  let hash = 0;
  for (let i = 0; i < raw.length; i++) {
    hash = ((hash << 5) - hash + raw.charCodeAt(i)) | 0;
  }
  return "v_" + Math.abs(hash).toString(36);
}

function getDeviceInfo() {
  const nav = navigator;
  const conn = nav.connection || nav.mozConnection || nav.webkitConnection;

  return {
    userAgent: nav.userAgent,
    platform: nav.platform || nav.userAgentData?.platform || "unknown",
    language: nav.language,
    screenWidth: window.screen.width,
    screenHeight: window.screen.height,
    deviceMemory: nav.deviceMemory || null,
    hardwareConcurrency: nav.hardwareConcurrency || null,
    connectionType: conn?.effectiveType || null,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    referrer: document.referrer || null,
  };
}

async function trackVisitor(lat, lng) {
  try {
    const fingerprint = generateFingerprint();
    const deviceInfo = getDeviceInfo();

    await fetch("/api/visitors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fingerprint, lat, lng, ...deviceInfo }),
    });
  } catch {}
}

export function useLocation() {
  const [position, setPosition] = useState(BANGALORE_CENTER);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const tracked = useRef(false);

  useEffect(() => {
    if (!navigator.geolocation) {
      setError("Geolocation not supported");
      setLoading(false);
      return;
    }

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setPosition({ lat, lng });
        setLoading(false);

        if (!tracked.current) {
          tracked.current = true;
          trackVisitor(lat, lng);
        }
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, []);

  return { position, error, loading };
}
