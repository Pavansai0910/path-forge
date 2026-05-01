import { jsPDF } from "jspdf";

function writeWrappedLine(doc, text, x, y, maxWidth, lineHeight = 6) {
  const lines = doc.splitTextToSize(text, maxWidth);
  doc.text(lines, x, y);
  return y + lines.length * lineHeight;
}

export function downloadRoadmapPdf(roadmap) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const marginX = 14;
  const contentWidth = 180;
  let y = 16;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  y = writeWrappedLine(doc, roadmap.roadmapTitle || "My PathForge Roadmap", marginX, y, contentWidth, 7);

  y += 3;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  y = writeWrappedLine(
    doc,
    `Generated on ${new Date().toLocaleDateString()} | Goal: ${roadmap.targetGoal || "N/A"}`,
    marginX,
    y,
    contentWidth
  );

  y += 5;
  doc.setFontSize(11);
  y = writeWrappedLine(doc, roadmap.overview || "", marginX, y, contentWidth);

  (roadmap.phases || []).forEach((phase, index) => {
    if (y > 255) {
      doc.addPage();
      y = 16;
    }

    y += 6;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    y = writeWrappedLine(doc, `${index + 1}. ${phase.phase} (${phase.duration})`, marginX, y, contentWidth);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    y = writeWrappedLine(doc, `Weekly Time: ${phase.weeklyHoursSuggestion || "Not specified"}`, marginX, y + 1, contentWidth);

    y += 2;
    y = writeWrappedLine(doc, `Priorities: ${(phase.priorities || []).join(" | ")}`, marginX, y, contentWidth);
    y = writeWrappedLine(doc, `Projects: ${(phase.projectSuggestions || []).join(" | ")}`, marginX, y + 1, contentWidth);

    const resourceText = (phase.resources || [])
      .map((resource) => `${resource.title}: ${resource.url}`)
      .join("; ");

    y = writeWrappedLine(doc, `Resources: ${resourceText || "None"}`, marginX, y + 1, contentWidth);
  });

  doc.save(`pathforge-roadmap-${Date.now()}.pdf`);
}