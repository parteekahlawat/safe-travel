export function calculateConfidence(report, reporterReliability = 5) {
  const baseScore = 0.5;
  const reliabilityFactor = reporterReliability / 10;
  const verificationFactor =
    1 + report.upvotes * 0.1 - report.downvotes * 0.15;
  const minutesElapsed =
    (Date.now() - new Date(report.created_at).getTime()) / 60000;
  const expiryMinutes =
    (new Date(report.expires_at).getTime() -
      new Date(report.created_at).getTime()) /
    60000;
  const timeDecay = Math.max(0, 1 - minutesElapsed / expiryMinutes);

  return Math.min(
    1,
    Math.max(0, baseScore * reliabilityFactor * verificationFactor * timeDecay)
  );
}

export function isReportVisible(report) {
  return (
    new Date(report.expires_at) > new Date() &&
    calculateConfidence(report) > 0.1
  );
}
