import { capacityBudgetReport, operationalReport } from "./engine.js";
export type RequestData = { text: string; parameter: number; capacityRequests?: number };
export type Reply = { report: ReturnType<typeof operationalReport> | ReturnType<typeof capacityBudgetReport> } | { error: string };
export function handle({ text, parameter, capacityRequests }: RequestData): Reply {
  try {
    return { report: capacityRequests === undefined ? operationalReport(text, parameter) : capacityBudgetReport(text, parameter, capacityRequests) };
  } catch (e) {
    return {
      error:
        e instanceof SyntaxError
          ? "Invalid JSON. Check brackets and commas."
          : e instanceof Error
            ? e.message
            : "Analysis failed",
    };
  }
}
self.onmessage = (event: MessageEvent<RequestData>) =>
  self.postMessage(handle(event.data));
