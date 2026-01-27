import React from "react";
import { Outlet, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import Sidebar from "./Sidebar";
import { signOut } from "../redux/user/userSlice";

export default function Layout() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      // Call API if available, otherwise just clear state
      await fetch("https://bc.battiads.com/api/user/signout").catch(() => {});
    } catch {}
    dispatch(signOut());
    navigate("/");
  };

  return (
    <div className="h-screen flex bg-black overflow-hidden">
      {/* Sidebar - Always rendered for mobile functionality */}
      <Sidebar onLogout={handleLogout} />
      
      {/* Main Content - Full width on mobile */}
      <main className="flex-1 overflow-y-auto bg-black text-white w-full">
        {/* Add top padding for mobile to account for fixed header */}
        <div className="pt-16 lg:pt-0 lg:pl-0 min-h-full">
          <Outlet />
        </div>
      </main>
    </div>
  );
}