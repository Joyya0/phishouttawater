
function AnalysisResults({ result }) {

  // Determine risk level styling
  const riskClass = (risk) => {
    const value = String(risk || "").toLowerCase();

    if (value.includes("high") || value.includes("critical")) {
      return "bg-[#f8e7e7] text-[#a83e43]";
    }

    if (value.includes("medium") || value.includes("suspicious")) {
      return "bg-[#f7efdf] text-[#94651d]";
    }

    if (value.includes("low") || value.includes("safe")) {
      return "bg-[#e5f2ea] text-[#327354]";
    }

    return "bg-[#e9e9ed] text-navy";
  };

  // Convert API response into a list
  const asList = (items) => {
    if (Array.isArray(items)) return items;

    if (typeof items === "string" && items.trim()) {
      return [items];
    }

    return [];
  };

  // Get readable text from result items
  const itemText = (item) => {
    if (typeof item === "string") return item;

    return (
      item.description ||
      item.message ||
      item.name ||
      item.title ||
      JSON.stringify(item)
    );
  };

  // Render result lists
  const renderList = (items) => (
    <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed">
      {items.map((item, index) => (
        <li key={index}>
          {itemText(item)}
        </li>
      ))}
    </ul>
  );

  const indicators = asList(result.indicators);
  const recommendations = asList(result.recommendations);

  return (
    <section
      aria-live="polite"
      className="mt-12 rounded-2xl border border-[#e5e5e8] bg-[#fbfbfc] p-5 sm:p-8"
    >

      {/* Results Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">

        <div>
          <p className="mb-2 text-[11px] font-bold tracking-[1.7px] text-navy">
            ANALYSIS RESULTS
          </p>

          <h2 className="text-2xl font-semibold">
            Your email analysis
          </h2>
        </div>

        <span
          className={`rounded-full px-4 py-2 text-xs font-bold ${riskClass(result.riskLevel)}`}
        >
          {result.riskLevel || "Analysis complete"}
        </span>

      </div>

      {/* Summary */}
      <p className="my-5 leading-relaxed">
        {result.summary || "The analysis is complete."}
      </p>

      {/* Findings and Recommendations */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">

        <div className="rounded-xl border border-[#e5e5e8] bg-white p-5">

          <h3 className="mb-3 text-[15px] font-bold">
            What we noticed
          </h3>

          {indicators.length > 0 ? (
            renderList(indicators)
          ) : (
            <p className="text-sm text-[#707078]">
              No specific indicators were returned.
            </p>
          )}

        </div>

        <div className="rounded-xl border border-[#e5e5e8] bg-white p-5">

          <h3 className="mb-3 text-[15px] font-bold">
            What you should do
          </h3>

          {recommendations.length > 0 ? (
            renderList(recommendations)
          ) : (
            <p className="text-sm text-[#707078]">
              No recommendations were returned.
            </p>
          )}

        </div>

      </div>

      {/* Disclaimer */}
      <p className="mt-5 text-xs leading-relaxed text-[#707078]">
        This tool can make mistakes. Verify suspicious emails through
        an official website or trusted contact.
      </p>

    </section>
  );
}

export default AnalysisResults;
