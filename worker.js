import { capacityBudgetReport, operationalReport } from "./engine.js";
export function handle({ text, parameter, capacityRequests }) {
    try {
        return { report: capacityRequests === undefined ? operationalReport(text, parameter) : capacityBudgetReport(text, parameter, capacityRequests) };
    }
    catch (e) {
        return {
            error: e instanceof SyntaxError
                ? "Invalid JSON. Check brackets and commas."
                : e instanceof Error
                    ? e.message
                    : "Analysis failed",
        };
    }
}
self.onmessage = (event) => self.postMessage(handle(event.data));
