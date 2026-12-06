
function ScanHistory() {
  return (
    <section className="text-center">

      <h1 className="text-4xl font-bold">
        My Scan History
      </h1>

      <p className="mt-3 text-[#707078]">
        View your previously analyzed emails and their results.
      </p>

      <div className="mt-10 rounded-2xl border border-[#e5e5e8] bg-[#fbfbfc] p-10">

        <div className="mb-4 text-4xl">
          <span role="img" aria-label="History">
          </span>
        </div>

        <h2 className="text-xl font-semibold">
          No scan history yet
        </h2>

        <p className="mt-2 text-sm text-[#707078]">
          Your analyzed emails will appear here once scan history
          is connected.
        </p>

      </div>

    </section>
  );
}

export default ScanHistory;
