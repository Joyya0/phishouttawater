function AIResults({ result }) {
  if (!result) return null;

  return (
    <section
      aria-live="polite"
      className="mt-8 rounded-2xl border border-[#e5e5e8] bg-[#fbfbfc] p-5 sm:p-8"
    >
      <p className="mb-2 text-xs font-bold tracking-wider text-navy">
        {result.aiGenerated
          ? "AI-GENERATED ANALYSIS"
          : "SIMULATED AI ANALYSIS — MOCK MODE"}
      </p>

      <h2 className="text-2xl font-semibold">
        AI Agent Analysis
      </h2>

      <p className="mt-4 font-bold">
        Risk Level: {result.riskLevel}
      </p>

      <p className="my-4">
        {result.explanation}
      </p>

      <h3 className="mt-5 font-bold">
        AI Findings
      </h3>

      <ul className="mt-2 list-disc space-y-2 pl-5">
        {result.indicators?.map((indicator, index) => (
          <li key={index}>{indicator}</li>
        ))}
      </ul>

      <div className="mt-6 rounded-xl border bg-white p-5">
        <h3 className="font-bold">Tools Used</h3>

        {result.toolsUsed?.length > 0 ? (
          <ul className="mt-2 list-disc pl-5">
            {result.toolsUsed.map((tool, index) => (
              <li key={index}>{tool}</li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm">
            No tools were called.
          </p>
        )}

        <h3 className="mt-4 font-bold">
          Referenced Demo Scan IDs
        </h3>

        <p className="mt-2 text-sm">Historical context comes from seeded demo records, not your private scan history.</p>
        {result.referencedScanIds?.length > 0 ? (
          <ul className="mt-2 list-disc pl-5">
            {result.referencedScanIds.map((id) => (
              <li key={id}>{id}</li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm">
            No scan records referenced.
          </p>
        )}
      </div>

      <p className="mt-5 text-xs text-[#707078]">
        AI analysis can make mistakes. Always verify
        suspicious emails through trusted sources.
      </p>
    </section>
  );
}

export default AIResults;