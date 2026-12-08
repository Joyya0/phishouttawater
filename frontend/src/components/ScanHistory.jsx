
import { useEffect, useState } from "react";

function ScanHistory({ user }) {
  const [scans, setScans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [editingId, setEditingId] = useState(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadHistory() {
      setLoading(true);
      setError("");
      setScans([]);

      if (!user || user.isGuest) {
        setLoading(false);
        return;
      }

      try {
        const response = await fetch("/api/history", {
          credentials: "include",
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(
            data.error || "Unable to load scan history."
          );
        }

        if (!Array.isArray(data)) {
          throw new Error("The server returned an invalid history response.");
        }

        if (active) {
          setScans(data);
        }
      } catch (error) {
        if (active) {
          setError(error.message);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadHistory();

    return () => {
      active = false;
    };
  }, [user?.id, user?.isGuest]);

  const handleEdit = (scan) => {
    setEditingId(scan.id);
    setNote(scan.note || "");
    setError("");
    setSuccess("");
  };

  const handleCancel = () => {
    setEditingId(null);
    setNote("");
  };

  const handleSave = async (id) => {
    if (note.length > 200) {
      setError("Notes cannot exceed 200 characters.");
      return;
    }

    setBusy(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(`/api/history/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          note: note.trim(),
        }),
      });

      const data = response.status === 204
        ? null
        : await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data?.error || "Unable to update scan."
        );
      }

      setScans((previous) =>
        previous.map((scan) =>
          scan.id === id
            ? { ...scan, note: note.trim() }
            : scan
        )
      );

      setEditingId(null);
      setNote("");
      setSuccess("Scan note updated successfully.");
    } catch (error) {
      setError(error.message);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this saved scan?")) {
      return;
    }

    setBusy(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(`/api/history/${encodeURIComponent(id)}`, {
        method: "DELETE",
        credentials: "include",
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));

        throw new Error(
          data.error || "Unable to delete scan."
        );
      }

      setScans((previous) =>
        previous.filter((scan) => scan.id !== id)
      );

      if (editingId === id) {
        handleCancel();
      }

      setSuccess("Scan deleted successfully.");
    } catch (error) {
      setError(error.message);
    } finally {
      setBusy(false);
    }
  };

  const riskColor = (risk) => {
    switch (risk) {
      case "High":
        return "bg-red-100 text-red-700";

      case "Medium":
        return "bg-yellow-100 text-yellow-700";

      default:
        return "bg-green-100 text-green-700";
    }
  };

  return (
    <section>
      <h1 className="text-center text-4xl font-bold">
        My Scan History
      </h1>

      <p className="mt-3 text-center text-[#707078]">
        View and manage your previously analyzed emails.
      </p>

      {error && (
        <p
          role="alert"
          className="mt-5 text-center text-red-600"
        >
          {error}
        </p>
      )}

      {success && (
        <p
          role="status"
          className="mt-5 text-center text-green-700"
        >
          {success}
        </p>
      )}

      {loading && (
        <p className="mt-10 text-center">
          Loading scan history...
        </p>
      )}

      {!loading && user?.isGuest && (
        <div className="mt-10 rounded-2xl border p-10 text-center">
          <h2 className="text-xl font-semibold">
            Guest Account
          </h2>

          <p className="mt-2 text-[#707078]">
            Log in or create an account to save your scans.
          </p>
        </div>
      )}

      {!loading &&
        !user?.isGuest &&
        !error &&
        scans.length === 0 && (
          <div className="mt-10 rounded-2xl border p-10 text-center">
            <h2 className="text-xl font-semibold">
              No scan history yet
            </h2>

            <p className="mt-2 text-[#707078]">
              Your analyzed emails will appear here.
            </p>
          </div>
        )}

      <div className="mt-10 space-y-5">
        {scans.map((scan) => (
          <article
            key={scan.id}
            className="rounded-2xl border border-[#e5e5e8] bg-[#fbfbfc] p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span
                className={`rounded-full px-4 py-2 font-semibold ${riskColor(scan.riskLevel)}`}
              >
                {scan.riskLevel} Risk
              </span>

              <span className="text-sm text-[#707078]">
                {scan.createdAt
                  ? new Date(scan.createdAt).toLocaleString()
                  : "Date unavailable"}
              </span>
            </div>

            <p className="mt-4 font-semibold">
              Risk Score: {scan.score}
            </p>

            <h3 className="mt-4 font-semibold">
              Detected Indicators
            </h3>

            {scan.indicators?.length > 0 ? (
              <ul className="ml-5 mt-2 list-disc">
                {scan.indicators.map((indicator, index) => (
                  <li key={`${scan.id}-${index}`}>
                    {String(indicator).replaceAll("_", " ")}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-[#707078]">
                No suspicious indicators detected.
              </p>
            )}

            <h3 className="mt-4 font-semibold">
              Scan Note
            </h3>

            {editingId === scan.id ? (
              <div className="mt-2">
                <textarea
                  aria-label="Edit scan note"
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  maxLength={200}
                  disabled={busy}
                  className="w-full rounded-lg border p-3"
                  placeholder="Add a note about this scan..."
                />

                <p className="text-sm text-[#707078]">
                  {note.length}/200 characters
                </p>

                <div className="mt-3 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => handleSave(scan.id)}
                    disabled={busy}
                    className="rounded-lg bg-navy px-4 py-2 text-white disabled:opacity-50"
                  >
                    {busy ? "Saving..." : "Save Note"}
                  </button>

                  <button
                    type="button"
                    onClick={handleCancel}
                    disabled={busy}
                    className="rounded-lg border px-4 py-2"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <p className="mt-2 text-[#707078]">
                {scan.note || "No note added."}
              </p>
            )}

            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => handleEdit(scan)}
                disabled={busy}
                className="rounded-lg border border-navy px-4 py-2 text-navy"
              >
                Edit Note
              </button>

              <button
                type="button"
                onClick={() => handleDelete(scan.id)}
                disabled={busy}
                className="rounded-lg bg-red-600 px-4 py-2 text-white disabled:opacity-50"
              >
                Delete Scan
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

export default ScanHistory;
