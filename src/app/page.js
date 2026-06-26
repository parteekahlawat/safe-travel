"use client";

import dynamic from "next/dynamic";
import { useState, useCallback, useEffect, useRef } from "react";
import { useLocation } from "@/hooks/useLocation";
import { useReports } from "@/hooks/useReports";
import { useRoute } from "@/hooks/useRoute";
import ReportModal from "@/components/ReportModal";
import RoutePanel from "@/components/RoutePanel";
import DirectionsPanel from "@/components/DirectionsPanel";
import Legend from "@/components/Legend";
import { parseLocation } from "@/lib/geo";

const MapView = dynamic(() => import("@/components/Map"), { ssr: false });

export default function Home() {
  const { position, loading: locationLoading } = useLocation();
  const {
    reports,
    cameras,
    hotspots,
    loading: dataLoading,
    createReport,
    vote,
  } = useReports();
  const {
    normalRoute,
    safeRoute,
    activeRoute,
    loading: routeLoading,
    error: routeError,
    avoidFailed,
    nearDestWarning,
    calculateRoutes,
    selectRoute,
    clearRoutes,
  } = useRoute();

  const [showReportModal, setShowReportModal] = useState(false);
  const [showCameras, setShowCameras] = useState(true);
  const [showHotspots, setShowHotspots] = useState(true);
  const [pickingLocation, setPickingLocation] = useState(false);
  const [pinPosition, setPinPosition] = useState(null);
  const [reportPosition, setReportPosition] = useState(null);
  const [locationMode, setLocationMode] = useState("live");
  const [navigating, setNavigating] = useState(false);
  const [reportSuccess, setReportSuccess] = useState(null);
  const [avoidFilters, setAvoidFilters] = useState({
    checkpoint: true,
    patrol: true,
    speed_trap: true,
    drunk_driving: true,
    camera_van: true,
    speed: true,
    red_light: true,
    anpr: true,
    cctv: true,
    hotspot: true,
  });
  const lastDestination = useRef(null);
  const filterChangeTimer = useRef(null);

  const buildAvoidPoints = useCallback(
    (filters) => [
      ...reports
        .filter((r) => filters[r.report_type])
        .map((r) => parseLocation(r.location))
        .filter(Boolean),
      ...cameras
        .filter((c) => filters[c.camera_type])
        .map((c) => parseLocation(c.location))
        .filter(Boolean),
      ...(filters.hotspot
        ? hotspots.map((h) => parseLocation(h.location)).filter(Boolean)
        : []),
    ],
    [reports, cameras, hotspots]
  );

  const handleRoute = (destination) => {
    lastDestination.current = destination;
    const avoidPoints = buildAvoidPoints(avoidFilters);
    calculateRoutes(position, destination, avoidPoints);
    setNavigating(true);
  };

  useEffect(() => {
    if (!navigating || !lastDestination.current || !position) return;
    clearTimeout(filterChangeTimer.current);
    filterChangeTimer.current = setTimeout(() => {
      const avoidPoints = buildAvoidPoints(avoidFilters);
      calculateRoutes(position, lastDestination.current, avoidPoints);
    }, 600);
    return () => clearTimeout(filterChangeTimer.current);
  }, [avoidFilters]);

  const handleClearRoute = () => {
    clearRoutes();
    setNavigating(false);
  };

  const handleVote = async (reportId, voteType) => {
    try {
      await vote(reportId, voteType);
    } catch (err) {
      alert(err.message);
    }
  };

  const handleReport = async (reportData) => {
    await createReport(reportData);
    setReportSuccess({ lat: reportData.lat, lng: reportData.lng });
    setTimeout(() => setReportSuccess(null), 3000);
  };

  const openReportModal = () => {
    setReportPosition({ ...position });
    setPinPosition({ ...position });
    setLocationMode("live");
    setPickingLocation(false);
    setShowReportModal(true);
  };

  const handlePickLocation = useCallback(() => {
    setLocationMode("pin");
    setPickingLocation(true);
    setShowReportModal(false);
  }, []);

  const handlePinDrag = useCallback((newPos) => {
    setPinPosition(newPos);
    setReportPosition(newPos);
  }, []);

  const handleConfirmPin = () => {
    setPickingLocation(false);
    setLocationMode("pin");
    setShowReportModal(true);
  };

  const handleSwitchToLive = useCallback(() => {
    setLocationMode("live");
    setReportPosition({ ...position });
    setPinPosition({ ...position });
  }, [position]);

  const handleCancelPin = () => {
    setPickingLocation(false);
    setPinPosition(null);
    setLocationMode("live");
    setReportPosition({ ...position });
  };

  return (
    <div className="h-screen w-screen relative">
      <MapView
        userPosition={position}
        reports={reports.filter((r) => avoidFilters[r.report_type])}
        cameras={cameras.filter((c) => avoidFilters[c.camera_type])}
        hotspots={avoidFilters.hotspot ? hotspots : []}
        normalRoute={normalRoute}
        safeRoute={safeRoute}
        activeRoute={activeRoute}
        onVote={handleVote}
        showCameras={showCameras}
        showHotspots={showHotspots}
        pickingLocation={pickingLocation}
        pinPosition={pinPosition}
        onPinDrag={handlePinDrag}
      />

      {/* Search bar OR directions panel */}
      {navigating && activeRoute ? (
        <DirectionsPanel
          route={activeRoute}
          normalRoute={normalRoute}
          safeRoute={safeRoute}
          onSelectRoute={selectRoute}
          onClose={handleClearRoute}
        />
      ) : (
        <RoutePanel
          onRoute={handleRoute}
          onClear={handleClearRoute}
          normalRoute={normalRoute}
          safeRoute={safeRoute}
          loading={routeLoading}
          avoidFilters={avoidFilters}
          onAvoidFiltersChange={setAvoidFilters}
        />
      )}

      <Legend
        showCameras={showCameras}
        showHotspots={showHotspots}
        onToggleCameras={() => setShowCameras(!showCameras)}
        onToggleHotspots={() => setShowHotspots(!showHotspots)}
        reportCount={reports.length}
      />

      {/* Route error */}
      {routeError && (
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-[500] bg-red-600 text-white px-5 py-3 rounded-xl shadow-lg text-sm font-medium max-w-sm text-center">
          Route failed: {routeError}
        </div>
      )}

      {/* Near destination police warning */}
      {nearDestWarning && navigating && (
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-[500] bg-orange-600 text-white px-5 py-3 rounded-xl shadow-lg text-sm font-medium max-w-sm text-center">
          ⚠️ {nearDestWarning} police spot{nearDestWarning > 1 ? "s" : ""} near your destination. Stop 100m before and proceed on foot.
        </div>
      )}

      {/* Avoidance failed — police on the only road */}
      {avoidFailed && !nearDestWarning && navigating && (
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-[500] bg-yellow-500 text-white px-5 py-3 rounded-xl shadow-lg text-sm font-medium max-w-sm text-center">
          Police on this route can't be bypassed — drive carefully.
        </div>
      )}

      {/* Pick location mode banner */}
      {pickingLocation && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 z-[500] bg-white shadow-lg rounded-xl px-5 py-3 flex items-center gap-3">
          <span className="text-sm text-gray-700 font-medium">
            Drag the red pin to the police location
          </span>
          <button
            onClick={handleConfirmPin}
            className="px-4 py-1.5 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700"
          >
            Confirm
          </button>
          <button
            onClick={handleCancelPin}
            className="px-4 py-1.5 bg-gray-200 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-300"
          >
            Cancel
          </button>
        </div>
      )}

      {/* Report button */}
      {!pickingLocation && !navigating && (
        <button
          onClick={openReportModal}
          className="absolute bottom-6 left-1/2 -translate-x-1/2 z-[500] bg-red-600 text-white px-6 py-3 rounded-full shadow-lg font-medium hover:bg-red-700 transition flex items-center gap-2"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-5 w-5"
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path
              fillRule="evenodd"
              d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
              clipRule="evenodd"
            />
          </svg>
          Report Police
        </button>
      )}

      {showReportModal && reportPosition && (
        <ReportModal
          position={reportPosition}
          locationMode={locationMode}
          onSubmit={handleReport}
          onClose={() => {
            setShowReportModal(false);
            setPickingLocation(false);
            setPinPosition(null);
            setLocationMode("live");
          }}
          onPickLocation={handlePickLocation}
          onSwitchToLive={handleSwitchToLive}
        />
      )}

      {reportSuccess && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 z-[600] bg-green-600 text-white px-5 py-3 rounded-xl shadow-lg flex items-center gap-2 animate-bounce">
          <span className="text-lg">&#9888;&#65039;</span>
          <span className="text-sm font-medium">Report added to map!</span>
        </div>
      )}

      {routeLoading && (
        <div className="absolute inset-0 bg-black/30 flex items-center justify-center z-[900] pointer-events-none">
          <div className="bg-white rounded-2xl px-6 py-4 shadow-xl flex items-center gap-3">
            <div className="w-6 h-6 border-3 border-green-600 border-t-transparent rounded-full animate-spin" />
            <span className="text-sm font-medium text-gray-700">Finding safest route...</span>
          </div>
        </div>
      )}

      {(locationLoading || dataLoading) && (
        <div className="absolute inset-0 bg-white/80 flex items-center justify-center z-[1000]">
          <div className="text-center">
            <div className="w-10 h-10 border-4 border-red-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-sm text-gray-600">Loading SafeRoute...</p>
          </div>
        </div>
      )}
    </div>
  );
}
