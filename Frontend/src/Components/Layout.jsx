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
      await fetch("/api/user/signout").catch(() => {});
    } catch {}
    dispatch(signOut());
    navigate("/");
  };

  return (
    <div className="h-screen flex bg-black   overflow-hidden" >
      {/* Fixed Sidebar */}
      <div className="flex-shrink-0">
        <Sidebar onLogout={handleLogout} />
      </div>
      
      {/* Scrollable Main Content */}
      <main className="flex-1 overflow-y-auto bg-black text-white scrollbar-thin" >
        <div className="p-6">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
