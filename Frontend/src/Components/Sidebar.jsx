import React from "react";
import { NavLink } from "react-router-dom";
import {
  FiHome,
  FiBell,
  FiFileText,
  FiUsers,
  FiPackage,
  FiDownload,
  FiImage,
  FiAlertOctagon,
  FiLogOut,
  FiShield,
} from "react-icons/fi";
import logo from "../assets/images/logo.png";


export default function Sidebar({ onLogout }) {
  const items = [
    { name: "Dashboard", to: "/app/dashboard", icon: FiHome },
    { name: "Common Notification", to: "/app/notifications", icon: FiBell },
    { name: "Submitted Ads Directory", to: "/app/ads-directory", icon: FiFileText },
    { name: "User Management", to: "/app/users", icon: FiUsers },
    { name: "Package Management", to: "/app/packages", icon: FiPackage },
    { name: "Data Extract", to: "/app/data-extract", icon: FiDownload },
    { name: "Banner Ads", to: "/app/banners", icon: FiImage },
    { name: "Bug Reports", to: "/app/bugs", icon: FiAlertOctagon },
    { name: "Duties and Responsibilities", to: "/app/duties", icon: FiShield },
  ];

  return (
    <aside className="h-screen w-64 text-gray-300 flex flex-col border-r border-gray-800 sticky top-0 bg-[#141519]" >
      {/* Header - Logo */}
      <div className="px-6 py-6 border-b border-gray-800">
        <div className="flex items-center gap-3 mb-2">
          <img src={logo} alt="Logo" className="h-16 w-full object-cover " />
          {/* <div className="text-orange-400 text-sm font-medium">Batti Ads</div> */}
        </div>
        {/* <div className="text-gray-400 text-sm">Admin Panel</div> */}
      </div>

      {/* Navigation menu */}
      <nav className="flex-1 pl-4 py-6 space-y-1">
        {items.map(({ name, to, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex items-center gap-4 px-4 py-3 text-sm font-normal transition-all duration-200 ${
                isActive
                  ? "bg-[#0D0D0D] text-[#FAD007] font-medium border-l-4 border-[#FAD007] rounded-l-sm"
                  : "text-gray-300 hover:bg-gray-800 hover:text-white"
              }`
            }
          >
            <Icon className="h-5 w-5 flex-shrink-0" />
            <span className="font-normal">{name}</span>
          </NavLink>
        ))}
      </nav>

      {/* Logout footer */}
      <div className="px-4 py-6 border-t border-gray-800">
        <button
          type="button"
          onClick={onLogout}
          className="flex items-center gap-4 px-4 py-3 rounded-lg w-full text-left text-sm font-normal text-gray-300 hover:bg-gray-800 hover:text-white transition-all duration-200"
        >
          <FiLogOut className="h-5 w-5 flex-shrink-0" />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
}
