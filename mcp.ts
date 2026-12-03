import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { z } from "zod";

// Stateless MCP endpoint for Vercel: /api/mcp
// Educational/testing scaffold only. It does not provide patient-specific
// diagnosis, prescribing, live guideline retrieval, or validated prognosis.

function makeServer() {
  const server = new McpServer({
    name: "clinical-reasoning-intelligence",
    version: "1.0.0",
  });

  server.tool(
    "analyze_clinical_case",
    "Structure a clinical case into a problem representation and reasoning checklist. Educational support only.",
    {
      case_summary: z.string().min(1).describe("De-identified clinical case summary"),
    },
    async ({ case_summary }) => ({
      content: [{
        type: "text",
        text: [
          "CLINICAL CASE STRUCTURE",
          `Case summary: ${case_summary}`,
          "\nSuggested reasoning structure:",
          "1. Define the presenting syndrome and acuity.",
          "2. Identify the most likely working diagnoses and dangerous alternatives.",
          "3. Link findings to plausible pathophysiology.",
          "4. Identify evidence that supports or weakens each diagnosis.",
          "5. List immediate safety concerns and time-critical decisions.",
          "6. Verify decisions against current local protocols and authoritative guidelines.",
          "\nThis is a structured checklist, not an AI-generated diagnosis or treatment recommendation.",
        ].join("\n"),
      }],
    })
  );

  server.tool(
    "identify_blind_spots",
    "Generate a checklist of potential diagnostic and management blind spots from a de-identified case.",
    { case_summary: z.string().min(1) },
    async ({ case_summary }) => ({
      content: [{ type: "text", text: [
        `Case: ${case_summary}`,
        "Potential blind-spot checklist:",
        "- Could a time-critical or immediately life-threatening diagnosis be missed?",
        "- Are there atypical presentations or relevant comorbidities?",
        "- Could medication effects, interactions, or allergies alter the assessment?",
        "- Are there contradictory findings or anchoring bias?",
        "- Is the current level of monitoring and escalation appropriate?",
        "- Have patient preferences and practical barriers been considered?",
      ].join("\n") }],
    })
  );

  server.tool(
    "find_missing_information",
    "List important missing history, examination, investigation, and context items.",
    { case_summary: z.string().min(1) },
    async ({ case_summary }) => ({
      content: [{ type: "text", text: [
        `Case: ${case_summary}`,
        "Check whether the following are available and clinically relevant:",
        "- Symptom onset, duration, progression, and associated symptoms",
        "- Relevant past history, risk factors, allergies, and current medicines",
        "- Vital signs, focused examination, and trends over time",
        "- Relevant laboratory results, ECG/imaging, and their timestamps",
        "- Baseline function, pregnancy status where relevant, and patient goals",
        "- What has already been tried and the response",
        "Do not assume missing information is normal.",
      ].join("\n") }],
    })
  );

  server.tool(
    "explore_what_if",
    "Explore how a change in one clinical feature could alter the differential or urgency.",
    {
      case_summary: z.string().min(1),
      changed_variable: z.string().min(1).describe("The finding or assumption to change"),
    },
    async ({ case_summary, changed_variable }) => ({
      content: [{ type: "text", text: [
        `Case: ${case_summary}`,
        `What-if variable: ${changed_variable}`,
        "Reassess systematically:",
        "1. Which diagnoses become more or less plausible?",
        "2. Does the change affect acuity or immediate risk?",
        "3. Which additional data would distinguish the alternatives?",
        "4. Would monitoring, escalation, or disposition need reconsideration?",
        "5. Which current guideline or local protocol should be checked?",
        "This tool provides a reasoning framework, not a simulated clinical prediction.",
      ].join("\n") }],
    })
  );

  server.tool(
    "assess_prognosis",
    "Provide a prognosis-factor checklist without calculating or inventing an individual risk estimate.",
    { case_summary: z.string().min(1) },
    async ({ case_summary }) => ({
      content: [{ type: "text", text: [
        `Case: ${case_summary}`,
        "Prognosis factors to assess:",
        "- Disease severity, physiological instability, and organ dysfunction",
        "- Relevant validated risk score, if one exists for this population",
        "- Age, comorbidities, frailty, and baseline function",
        "- Response to initial treatment and trajectory",
        "- Complications, recurrence risk, and modifiable risk factors",
        "- Goals of care and social/support context",
        "Use a validated, population-appropriate tool and current evidence for numerical estimates.",
      ].join("\n") }],
    })
  );

  server.tool(
    "search_guideline_sources",
    "Return authoritative European and US guideline portals to check; this tool does not search or retrieve live guideline text.",
    { topic: z.string().optional().describe("Clinical topic, for example acute coronary syndrome") },
    async ({ topic }) => ({
      content: [{ type: "text", text: [
        `Topic: ${topic || "Not specified"}`,
        "European Society of Cardiology (ESC): https://www.escardio.org/Guidelines",
        "American College of Cardiology (ACC): https://www.acc.org/Guidelines",
        "American Heart Association (AHA): https://professional.heart.org/en/guidelines-and-statements",
        "Check publication date, focused updates, population, and local applicability before relying on a recommendation.",
        "No live guideline search or retrieval is performed by this prototype.",
      ].join("\n") }],
    })
  );

  server.tool(
    "check_guideline_concordance",
    "Create a checklist for comparing a proposed plan with a guideline; does not determine concordance automatically.",
    {
      clinical_topic: z.string().min(1),
      proposed_plan: z.string().min(1),
      guideline_reference: z.string().optional(),
    },
    async ({ clinical_topic, proposed_plan, guideline_reference }) => ({
      content: [{ type: "text", text: [
        `Clinical topic: ${clinical_topic}`,
        `Proposed plan: ${proposed_plan}`,
        `Guideline reference supplied: ${guideline_reference || "None"}`,
        "Concordance review checklist:",
        "- Confirm the exact guideline and current version.",
        "- Confirm the patient population and inclusion/exclusion criteria.",
        "- Compare each relevant recommendation and its class/level of evidence.",
        "- Document contraindications, exceptions, and patient-specific factors.",
        "- Record any justified deviation and the clinical rationale.",
        "This prototype does not verify the guideline text or label the plan concordant/non-concordant.",
      ].join("\n") }],
    })
  );

  return server;
}

export default async function handler(req: any, res: any) {
  if (req.method !== "POST" && req.method !== "GET" && req.method !== "DELETE") {
    res.setHeader("Allow", "GET, POST, DELETE");
    return res.status(405).send("Method Not Allowed");
  }

  const server = makeServer();
  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
  });

  res.on("close", () => {
    transport.close();
    server.close();
  });

  try {
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (error) {
    console.error("MCP request failed:", error);
    if (!res.headersSent) {
      res.status(500).json({ error: "MCP request failed" });
    }
  }
}
