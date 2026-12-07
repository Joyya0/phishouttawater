import { NavLink } from "react-router-dom";
export default function Navbar({ onLogout }) {
  const links = [["dashboard","Dashboard"],["analyzer","Analyzer"],["history","Scan History"],["account","Account"]];
  return <nav aria-label="Main navigation" className="flex flex-wrap items-center gap-3">
    {links.map(([path,label]) => <NavLink key={path} to={`/${path}`} className={({isActive}) => `rounded-lg px-4 py-2 font-medium ${isActive ? "bg-navy text-white" : "hover:bg-gray-100"}`}>{label}</NavLink>)}
    <button className="rounded-lg border border-red-600 px-4 py-2 text-red-600" onClick={onLogout}>Log Out</button>
  </nav>;
}
