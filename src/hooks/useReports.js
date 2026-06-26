"use client";
import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/lib/supabase";

export function useReports() {
  const [reports, setReports] = useState([]);
  const [cameras, setCameras] = useState([]);
  const [hotspots, setHotspots] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchReports = useCallback(async () => {
    if (!supabase) return;
    const { data, error } = await supabase
      .from("reports")
      .select("*")
      .gt("expires_at", new Date().toISOString())
      .order("created_at", { ascending: false });

    if (!error && data) setReports(data);
  }, []);

  const fetchCameras = useCallback(async () => {
    if (!supabase) return;
    const { data, error } = await supabase
      .from("cameras")
      .select("*")
      .eq("active", true);

    if (!error && data) setCameras(data);
  }, []);

  const fetchHotspots = useCallback(async () => {
    if (!supabase) return;
    const { data, error } = await supabase.from("hotspots").select("*");

    if (!error && data) setHotspots(data);
  }, []);

  useEffect(() => {
    Promise.all([fetchReports(), fetchCameras(), fetchHotspots()]).then(() =>
      setLoading(false)
    );
  }, [fetchReports, fetchCameras, fetchHotspots]);

  useEffect(() => {
    if (!supabase) return;

    const channel = supabase
      .channel("reports-realtime")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "reports" },
        (payload) => {
          setReports((prev) => [payload.new, ...prev]);
        }
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "reports" },
        (payload) => {
          setReports((prev) =>
            prev.map((r) => (r.id === payload.new.id ? payload.new : r))
          );
        }
      )
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "reports" },
        (payload) => {
          setReports((prev) => prev.filter((r) => r.id !== payload.old.id));
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const createReport = async (reportData) => {
    if (!supabase) throw new Error("Database not configured");

    const optimistic = {
      id: `temp-${Date.now()}`,
      location: `POINT(${reportData.lng} ${reportData.lat})`,
      report_type: reportData.type,
      description: reportData.description || null,
      upvotes: 0,
      downvotes: 0,
      confidence: 0.5,
      created_at: new Date().toISOString(),
      expires_at: new Date(Date.now() + 3600000).toISOString(),
    };
    setReports((prev) => [optimistic, ...prev]);

    const reporterId = null;

    const { data, error } = await supabase
      .from("reports")
      .insert({
        reporter_id: reporterId,
        location: `POINT(${reportData.lng} ${reportData.lat})`,
        report_type: reportData.type,
        description: reportData.description || null,
      })
      .select()
      .single();

    if (error) {
      setReports((prev) => prev.filter((r) => r.id !== optimistic.id));
      throw error;
    }

    setReports((prev) =>
      prev.map((r) => (r.id === optimistic.id ? data : r))
    );
    return data;
  };

  const vote = async (reportId, voteType) => {
    if (!supabase) throw new Error("Database not configured");

    const field = voteType === "up" ? "upvotes" : "downvotes";
    const report = reports.find((r) => r.id === reportId);
    if (report) {
      const { error } = await supabase
        .from("reports")
        .update({ [field]: report[field] + 1 })
        .eq("id", reportId);
      if (error) throw error;
    }
  };

  return {
    reports,
    cameras,
    hotspots,
    loading,
    createReport,
    vote,
    refetch: fetchReports,
  };
}
