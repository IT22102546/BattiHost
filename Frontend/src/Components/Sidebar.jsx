import React, { useState } from "react";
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
  FiMenu,
  FiX,
} from "react-icons/fi";
import logo from "../assets/images/logo.png";

export default function Sidebar({ onLogout }) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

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

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  const closeMobileMenu = () => {
    setIsMobileMenuOpen(false);
  };

  return (
    <>
      {/* Mobile Header - Always visible on mobile */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-50 bg-[#141519] border-b border-gray-800 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src={logo} alt="Logo" className="h-10 w-auto object-cover" />
            <span className="text-white font-medium">Admin Panel</span>
          </div>
          <button
            onClick={toggleMobileMenu}
            className="text-gray-300 hover:text-white p-2 rounded-lg hover:bg-gray-800 transition-colors"
            aria-label="Toggle menu"
          >
            {isMobileMenuOpen ? (
              <FiX className="h-6 w-6" />
            ) : (
              <FiMenu className="h-6 w-6" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Overlay */}
      {isMobileMenuOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black bg-opacity-70 z-40"
          onClick={closeMobileMenu}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          h-screen w-64 text-gray-300 flex flex-col border-r border-gray-800 
          bg-[#141519] z-50
          transform transition-transform duration-300 ease-in-out
          lg:translate-x-0 lg:static
          ${isMobileMenuOpen ? "translate-x-0" : "-translate-x-full"}
          fixed lg:relative
        `}
      >
        {/* Header - Logo - Desktop only */}
        <div className="px-6 py-6 border-b border-gray-800 hidden lg:block">
          <div className="flex items-center gap-3">
            <img src={logo} alt="Logo" className="h-16 w-full object-cover" />
          </div>
        </div>

        {/* Scrollable Navigation menu - Hide scrollbar */}
        <nav className="flex-1 overflow-y-auto py-6 space-y-1 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
          {items.map(({ name, to, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={closeMobileMenu}
              className={({ isActive }) =>
                `flex items-center gap-4 px-4 py-3 text-sm font-normal transition-all duration-200 mx-2 ${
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
            onClick={() => {
              closeMobileMenu();
              onLogout();
            }}
            className="flex items-center gap-4 px-4 py-3 rounded-lg w-full text-left text-sm font-normal text-gray-300 hover:bg-gray-800 hover:text-white transition-all duration-200"
          >
            <FiLogOut className="h-5 w-5 flex-shrink-0" />
            <span>Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
}