"use client";
import { useState } from "react";
import { getRoute, findThreatsOnRoute } from "@/lib/routing";

export function useRoute() {
  const [normalRoute, setNormalRoute] = useState(null);
  const [safeRoute, setSafeRoute] = useState(null);
  const [activeRoute, setActiveRoute] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [avoidFailed, setAvoidFailed] = useState(false);
  const [threatsAvoided, setThreatsAvoided] = useState(0);
  const [nearDestWarning, setNearDestWarning] = useState(null);

  const calculateRoutes = async (start, end, avoidPoints = []) => {
    setLoading(true);
    setError(null);
    setAvoidFailed(false);
    setThreatsAvoided(0);
    setNearDestWarning(null);

    try {
      const normal = await getRoute(start, end);
      setNormalRoute(normal);

      if (avoidPoints.length > 0) {
        const allThreats = findThreatsOnRoute(normal.geometry, avoidPoints);

        const nearDest = allThreats.filter((t) => {
          const dEnd = Math.sqrt((t.lat - end.lat) ** 2 + (t.lng - end.lng) ** 2) * 111;
          return dEnd <= 0.1;
        });

        const threats = allThreats.filter((t) => {
          const dStart = Math.sqrt((t.lat - start.lat) ** 2 + (t.lng - start.lng) ** 2) * 111;
          const dEnd = Math.sqrt((t.lat - end.lat) ** 2 + (t.lng - end.lng) ** 2) * 111;
          return dStart > 0.1 && dEnd > 0.1;
        });

        if (nearDest.length > 0) {
          setNearDestWarning(nearDest.length);
        }

        if (threats.length > 0) {
          try {
            const safe = await getRoute(start, end, threats);
            setSafeRoute(safe);
            setActiveRoute(safe);
            setThreatsAvoided(threats.length);
          } catch {
            setSafeRoute(null);
            setActiveRoute(normal);
            setAvoidFailed(true);
          }
        } else {
          setSafeRoute(null);
          setActiveRoute(normal);
        }
      } else {
        setSafeRoute(null);
        setActiveRoute(normal);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const selectRoute = (type) => {
    if (type === "normal") setActiveRoute(normalRoute);
    else if (type === "safe" && safeRoute) setActiveRoute(safeRoute);
  };

  const clearRoutes = () => {
    setNormalRoute(null);
    setSafeRoute(null);
    setActiveRoute(null);
    setError(null);
    setAvoidFailed(false);
    setThreatsAvoided(0);
    setNearDestWarning(null);
  };

  return {
    normalRoute,
    safeRoute,
    activeRoute,
    loading,
    error,
    avoidFailed,
    threatsAvoided,
    nearDestWarning,
    calculateRoutes,
    selectRoute,
    clearRoutes,
  };
}
