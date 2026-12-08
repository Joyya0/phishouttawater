import { useState } from "react";
import AnalysisResults from "./AnalysisResults";
import AIResults from "./AIResults";

function EmailAnalyzer({ user }) {

import { useState } from "react";
import AnalysisResults from "./AnalysisResults";

function EmailAnalyzer() {
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  const [aiResult, setAiResult] = useState(null);
  const [aiError, setAiError] = useState("");

  // Clear input and results
  const handleClear = () => {
    setMessage("");
    setResult(null);
    setError("");
    setAiResult(null);
    setAiError("");
  };

  // Submit email for analysis
  const handleSubmit = async (event) => {
    event.preventDefault();

    if (message.trim().length < 10) {
      setError(
        "Please paste a little more of the email before analyzing it."
      );
      return;
    }

    setLoading(true);
    setResult(null);
    setError("");
    setAiResult(null);
    setAiError("");

    try {
      // Rule-based analysis

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          message: message.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Unable to analyze email."
        );
        throw new Error(data.error || "Unable to analyze email.");
      }

      setResult(data);

      // AI Agent analysis
      try {
        const aiResponse = await fetch("/api/ai/analyze", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            emailText: message.trim(),
          }),
        });

        const aiData = await aiResponse.json();

        if (!aiResponse.ok) {
          throw new Error(
            aiData.error || "AI analysis unavailable."
          );
        }

        setAiResult(aiData);
      } catch (err) {
        setAiError(
          err.message || "AI analysis unavailable."
        );
      }

    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section>

      {/* Page Heading */}
      <section className="mb-6 text-center">
        <h1 className="font-display text-[34px] font-bold leading-tight tracking-[-1.5px] sm:text-5xl lg:text-[56px]">
          Paste a Suspicious Email Here
        </h1>

        <p className="mt-2 font-display text-xl leading-snug sm:text-2xl lg:text-4xl">
          Our Agent will check for common phishing indicators.
        </p>
      </section>

      {/* Email Input */}
      <form onSubmit={handleSubmit} className="text-center">

        <label htmlFor="email-message" className="sr-only">
          Suspicious email content
        </label>

        <textarea
          id="email-message"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          placeholder="Paste the email's subject and message here..."
          minLength={10}
          maxLength={10000}
          required
          spellCheck={true}
          disabled={loading}
          required
          spellCheck={true}
          className="block min-h-[300px] w-full resize-y rounded-[22px] border-[5px] border-navy bg-[#eaeaec] p-[18px] text-left text-base leading-relaxed outline-none transition placeholder:text-[#85858c] focus:border-[#53649c] focus:ring-4 focus:ring-navy/10 sm:min-h-[380px] sm:rounded-[30px] sm:border-[7px] sm:p-[25px] sm:text-[17px]"
        />

        {/* Character Counter */}
        <div className="flex min-h-[35px] items-center justify-between px-2 pt-1 text-xs text-[#707078]">

          <span>
            {message.length}{" "}
            {message.length === 1 ? "character" : "characters"}
          </span>

          <button
            type="button"
            onClick={handleClear}
            disabled={loading}
            className="py-1 pl-3 text-navy hover:underline"
          >
            Clear text
          </button>

        </div>

        <div className="h-px bg-[#e5e5e8]"></div>

        {/* Analyze Button */}
        <button
          type="submit"
          disabled={loading}
          className="mx-auto mt-7 inline-flex min-h-[60px] min-w-[220px] items-center justify-center gap-3 rounded-full bg-navy px-8 py-4 font-display text-xl text-white transition hover:-translate-y-0.5 hover:bg-navy-dark disabled:cursor-wait disabled:opacity-75 sm:mt-10 sm:min-h-[69px] sm:min-w-[232px]"
        >
          {loading ? "Analyzing..." : "Analyze Message"}

          {loading && (
            <span className="h-[17px] w-[17px] animate-spin rounded-full border-2 border-white/40 border-t-white"></span>
          )}
        </button>

        <p className="mt-3 text-xs text-[#707078]">
          Don't include passwords, payment details, or other
          sensitive information.
          Don't include passwords, payment details, or other sensitive information.
        </p>

      </form>

      {/* Error Message */}
      {error && (
        <p
          className="mt-5 text-center text-sm text-red-600"
          role="alert"
        >
          {error}
        </p>
      )}

      {result && <p role="status" className="mt-4 text-center">{result.saved ? "Scan saved to your history." : user?.isGuest ? "Guest scan: not saved." : "Scan was not saved."}</p>}
      {result?.warnings?.map(w => <p key={w} role="status" className="mt-2 text-center text-amber-800">{w}</p>)}
      {/* Rule-Based Analysis Results */}
      {/* Analysis Results */}
      {result && (
        <AnalysisResults result={result} />
      )}

      {/* AI Error Message */}
      {aiError && (
        <p
          className="mt-5 text-center text-sm text-red-600"
          role="alert"
        >
          AI analysis unavailable: {aiError}
        </p>
      )}

      {/* AI Agent Results */}
      {aiResult && (
        <AIResults result={aiResult} />
      )}

    </section>
  );
}

export default EmailAnalyzer;
export default EmailAnalyzer;
