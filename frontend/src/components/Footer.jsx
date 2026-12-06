
function Footer({ onNavigate }) {
  return (
    <footer className="mx-auto mt-12 flex min-h-[115px] w-[90%] max-w-[1440px] flex-wrap items-center gap-x-8 gap-y-4 border-t border-[#e5e5e8] py-7 lg:w-[93.8%]">

      <button
        onClick={() => onNavigate("dashboard")}
        className="font-bold text-black"
      >
        🚫 Phish Outta Water
      </button>

      <span className="text-xs text-[#707078] sm:ml-auto">
        A student project for learning email security.
      </span>

    </footer>
  );
}

export default Footer;
