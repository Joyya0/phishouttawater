
function AccountSettings({ user, onLogout }) {
  return (
    <section className="mx-auto max-w-xl rounded-2xl border border-[#e5e5e8] p-8">

      <h1 className="mb-6 text-3xl font-bold">
        Account Settings
      </h1>

      <div className="space-y-4">

        <div>
          <p className="text-sm text-[#707078]">
            Username
          </p>

          <p className="font-semibold">
            {user.username || "Not available"}
          </p>
        </div>

        <div>
          <p className="text-sm text-[#707078]">
            Account type
          </p>

          <p className="font-semibold">
            {user.isGuest ? "Guest" : "Registered"}
          </p>
        </div>

      </div>

      <button
        onClick={onLogout}
        className="mt-8 rounded-full bg-navy px-6 py-3 text-white hover:bg-navy-dark"
      >
        Log Out
      </button>

    </section>
  );
}

export default AccountSettings;
