import React, { useState } from "react";
import {
  FiSearch,
  FiBell,
  FiChevronDown,
  FiUser,
} from "react-icons/fi";
import { FaCircleCheck } from "react-icons/fa6";
import { CgSandClock } from "react-icons/cg";
import { IoCloseCircle } from "react-icons/io5";
import { FaUsers } from "react-icons/fa6";
import { BiSolidPackage } from "react-icons/bi";
import { IoMdLock } from "react-icons/io";
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { CircularProgressbar, buildStyles } from "react-circular-progressbar";
import "react-circular-progressbar/dist/styles.css";

export default function DashboardHome() {
  // Data for charts
  const [selectedTimeframe, setSelectedTimeframe] = useState("week");

  // Pie chart data
  const pieData = [
    { name: "Land sale", value: 40 },
    { name: "House sale", value: 30 },
    { name: "Vacancies", value: 20 },
    { name: "Others", value: 10 },
  ];
  const COLORS = ["#3b82f6", "#8b5cf6", "#fbbf24", "#6b7280"];

  // Bar chart data
  const revenueData = [
    { name: "JAN", value: 40 },
    { name: "FEB", value: 30 },
    { name: "MAR", value: 45 },
    { name: "APR", value: 25 },
    { name: "MAY", value: 35 },
    { name: "JUN", value: 50 },
    { name: "JUL", value: 15 },
    { name: "AUG", value: 25 },
    { name: "SEP", value: 25 },
    { name: "OCT", value: 25 },
    { name: "NOV", value: 25 },
    { name: "DEC", value: 25 },
  ];

  // Progress data
  const progressValue = 75;
  const regularAds = 30;
  const digitalAds = 50;

  // Reusable card style helpers
  const statCardBase =
    "relative overflow-hidden rounded-xl p-5 shadow-sm ring-1 ring-white/5";
  const iconBadgeBase =
    "relative z-10 h-10 w-10 grid place-items-center rounded-full";
  const cornerGlow =
    "pointer-events-none absolute -right-6 -top-6 h-28 w-28 rounded-full opacity-25 blur-2xl";
  const softRing =
    "pointer-events-none absolute right-6 top-6 h-10 w-10 rounded-full opacity-60";

  return (
    <div className="space-y-6 ">
      {/* Header with search and user info */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold">Dashboard Over View</h1>
          <p className="text-sm text-gray-400">
            Monitor key metrics, optimize workflows, and drive business growth
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className="relative">
            <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500" />
            <input
              type="text"
              placeholder="Search for..."
              className="pl-10 pr-4 py-2 bg-gray-800 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 w-64"
            />
          </div>
          <button className="p-2 relative">
            <FiBell className="text-xl" />
            <span className="absolute top-1 right-1 h-2 w-2 bg-red-500 rounded-full"></span>
          </button>
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-full bg-gray-700 flex items-center justify-center text-sm font-medium">
              YA
            </div>
            <span>Yoosuf Aathil</span>
            <FiChevronDown />
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Pending Ads Card */}
        <div className="relative overflow-hidden rounded-xl p-5 shadow-[0_8px_24px_rgba(0,0,0,0.35)] ring-1 ring-white/10 bg-gradient-to-r from-[#894A1D] to-[#FFA800]">
          {/* 1) Yellow filled circle behind icon */}
          <div
            className="pointer-events-none absolute -right-32 -top-16 h-48 w-48 rounded-full opacity-90 bg-[#F29E04]"
          />

          {/* 2) First arc (outer) */}
          <div
            className="pointer-events-none absolute -right-24 -top-8 h-56 w-56 rounded-full"
            style={{
              boxShadow: "inset 0 0 0 2px #8a4b1f", // thin stroke
              opacity: 0.75,
            }}
          />

          {/* 3) Second arc (inner) */}
          <div
            className="pointer-events-none absolute -right-24 -top-10 h-48 w-48 rounded-full"
            style={{
              boxShadow: "inset 0 0 0 2px #8a4b1f", // thin stroke
              opacity: 0.75,
            }}
          />

          {/* content row */}
          <div className="flex items-center justify-between gap-6">
            <div className="space-y-2 pr-2">
              <h3 className="font-semibold tracking-wide">Pending Ads</h3>
              <h2 className="text-3xl font-extrabold tracking-tight">10</h2>
              <p className="text-xs text-[#fde720]">5 High Priority</p>
            </div>

            <div className="relative z-10 shrink-0">
              <div className="grid h-16 w-16 place-items-center rounded-full bg-[#8a4b1f] backdrop-blur-sm">
                <CgSandClock className="text-4xl text-white" />
              </div>
            </div>
          </div>
        </div>

        {/* Approved Ads Card */}
        <div className="relative overflow-hidden rounded-xl p-5 shadow-[0_8px_24px_rgba(0,0,0,0.35)] ring-1 ring-white/10 bg-gradient-to-r from-[#016C65] to-[#0BDDCF]">
          {/* 1) Yellow filled circle behind icon */}
          <div
            className="pointer-events-none absolute -right-32 -top-16 h-48 w-48 rounded-full opacity-90 bg-[#06AEA3]"
          />

          {/* 2) First arc (outer) */}
          <div
            className="pointer-events-none absolute -right-24 -top-8 h-56 w-56 rounded-full"
            style={{
              boxShadow: "inset 0 0 0 2px #0B7451", // thin stroke
              opacity: 0.75,
            }}
          />

          {/* 3) Second arc (inner) */}
          <div
            className="pointer-events-none absolute -right-24 -top-10 h-48 w-48 rounded-full"
            style={{
              boxShadow: "inset 0 0 0 2px #0B7451", // thin stroke
              opacity: 0.75,
            }}
          />

          {/* content row */}
          <div className="flex items-center justify-between gap-6">
            <div className="space-y-2 pr-2">
              <h3 className="font-semibold tracking-wide">Approved Ads</h3>
              <h2 className="text-3xl font-extrabold tracking-tight">50</h2>
              <p className="text-xs text-[#16FFE8]">7 Added Today</p>
            </div>

            <div className="relative z-10 shrink-0">
              <div className="grid h-16 w-16 place-items-center rounded-full bg-[#0B7451] backdrop-blur-sm">
                <FaCircleCheck className="text-4xl text-white" />
              </div>
            </div>
          </div>
        </div>

        {/* Rejected Ads Card */}
         <div className="relative overflow-hidden rounded-xl p-5 shadow-[0_8px_24px_rgba(0,0,0,0.35)] ring-1 ring-white/10 bg-gradient-to-r from-[#A90924] to-[#F982B6]">
          {/* 1) Yellow filled circle behind icon */}
          <div
            className="pointer-events-none absolute -right-32 -top-16 h-48 w-48 rounded-full opacity-90 bg-[#FF2F4A]"
          />

          {/* 2) First arc (outer) */}
          <div
            className="pointer-events-none absolute -right-24 -top-8 h-56 w-56 rounded-full"
            style={{
              boxShadow: "inset 0 0 0 2px #D32728", // thin stroke
              opacity: 0.75,
            }}
          />

          {/* 3) Second arc (inner) */}
          <div
            className="pointer-events-none absolute -right-24 -top-10 h-48 w-48 rounded-full"
            style={{
              boxShadow: "inset 0 0 0 2px #D32728", // thin stroke
              opacity: 0.75,
            }}
          />

          {/* content row */}
          <div className="flex items-center justify-between gap-6">
            <div className="space-y-2 pr-2">
              <h3 className="font-semibold tracking-wide">Rejected Ads</h3>
              <h2 className="text-3xl font-extrabold tracking-tight">17</h2>
              <p className="text-xs text-[#DFDAF0]">11 last 30 days</p>
            </div>

            <div className="relative z-10 shrink-0">
              <div className="grid h-16 w-16 place-items-center rounded-full bg-[#D32728] backdrop-blur-sm">
                <IoCloseCircle  className="text-4xl text-white" />
              </div>
            </div>
          </div>
        </div>

        {/* Verify Advertisers Card */}
        <div className="relative overflow-hidden rounded-xl p-5 shadow-[0_8px_24px_rgba(0,0,0,0.35)] ring-1 ring-white/10 bg-gradient-to-r from-[#013FA8] to-[#01B0FD]">
          {/* 1) Yellow filled circle behind icon */}
          <div
            className="pointer-events-none absolute -right-32 -top-16 h-48 w-48 rounded-full opacity-90 bg-[#0FB0EF]"
          />

          {/* 2) First arc (outer) */}
          <div
            className="pointer-events-none absolute -right-24 -top-8 h-56 w-56 rounded-full"
            style={{
              boxShadow: "inset 0 0 0 2px #0FB0EF", // thin stroke
              opacity: 0.75,
            }}
          />

          {/* 3) Second arc (inner) */}
          <div
            className="pointer-events-none absolute -right-24 -top-10 h-48 w-48 rounded-full"
            style={{
              boxShadow: "inset 0 0 0 2px #0FB0EF", // thin stroke
              opacity: 0.75,
            }}
          />

          {/* content row */}
          <div className="flex items-center justify-between gap-6">
            <div className="space-y-2 pr-2">
              <h3 className="font-semibold tracking-wide">Verify Advertiser</h3>
              <h2 className="text-3xl font-extrabold tracking-tight">15</h2>
              <p className="text-xs text-[#C4E9F9]">10 New Today</p>
            </div>

            <div className="relative z-10 shrink-0">
              <div className="grid h-16 w-16 place-items-center rounded-full bg-[#0C226A] backdrop-blur-sm">
                <FaUsers  className="text-4xl text-white " />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Activity and Analytics Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
        {/* Recent Activities */}
        <div className="bg-[#1F2027] p-6 rounded-lg">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-medium text-lg">Recent Activities</h3>
            <a href="#" className="text-sm text-blue-400 hover:underline">
              View All
            </a>
          </div>
          <div className="space-y-4">
            <div className="flex items-start gap-4">
              <div className="h-8 w-8 rounded-full bg-green-600 flex items-center justify-center mt-1">
                <FiUser size={16} />
              </div>
              <div>
                <p className="text-sm">
                  <span className="font-medium">
                    Ad 'Toyota Corolla 2020' has been approved.
                  </span>{" "}
                  Corollas approved
                </p>
                <p className="text-xs text-gray-400 mt-1">2 min ago</p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="h-8 w-8 rounded-full bg-yellow-600 flex items-center justify-center mt-1">
                <BiSolidPackage size={16} />
              </div>
              <div>
                <p className="text-sm">
                  <span className="font-medium">
                    Project "CRM Upgrade" moved to In Progress by Project
                    Manager
                  </span>
                </p>
                <p className="text-xs text-gray-400 mt-1">2 min ago</p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="h-8 w-8 rounded-full bg-red-600 flex items-center justify-center mt-1">
                <IoMdLock size={16} />
              </div>
              <div>
                <p className="text-sm">
                  <span className="font-medium">
                    Project "CRM Upgrade" moved to In Progress by Project
                    Manager
                  </span>
                </p>
                <p className="text-xs text-gray-400 mt-1">2 min ago</p>
              </div>
            </div>
          </div>
        </div>

        {/* Ads Submitted Pie Chart */}
        <div className="bg-[#1F2027] p-6 rounded-lg">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-medium text-lg">Ads Submitted</h3>
            <select
              className="bg-gray-800 text-sm rounded px-2 py-1 border border-gray-700"
              value={selectedTimeframe}
              onChange={(e) => setSelectedTimeframe(e.target.value)}
            >
              <option value="week">This Week</option>
              <option value="month">This Month</option>
              <option value="year">This Year</option>
            </select>
          </div>
          <div className="flex justify-center items-center h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  outerRadius={80}
                  innerRadius={40}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={COLORS[index % COLORS.length]}
                    />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-center gap-6 mt-4">
            {pieData.map((entry, index) => (
              <div key={entry.name} className="flex items-center gap-2">
                <span
                  className="h-3 w-3 rounded-full"
                  style={{ backgroundColor: COLORS[index % COLORS.length] }}
                ></span>
                <span className="text-sm">{entry.name}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Revenue and Monthly Progress Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
        {/* Revenue Chart */}
        <div className="bg-[#1F2027] p-6 rounded-lg">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-medium text-lg">Revenue</h3>
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1">
                <span className="h-3 w-3 bg-yellow-500 rounded-full"></span>
                <span className="text-xs">Sales</span>
              </span>
              <select className="bg-gray-800 text-xs rounded px-2 py-1 border border-gray-700">
                <option>Jan 2024 - Dec 2024</option>
              </select>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={revenueData}
                margin={{ top: 5, right: 5, bottom: 5, left: 5 }}
              >
                <XAxis
                  dataKey="name"
                  tick={{ fill: "#9CA3AF", fontSize: 10 }}
                  axisLine={{ stroke: "#374151" }}
                  tickLine={false}
                />
                <YAxis hide={true} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#1F2937",
                    border: "none",
                    borderRadius: "4px",
                    color: "white",
                  }}
                  cursor={{ fill: "rgba(255, 255, 255, 0.1)" }}
                />
                <Bar dataKey="value" fill="#fbbf24" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Monthly Progress */}
        <div className="bg-[#1F2027] p-6 rounded-lg">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-medium text-lg">This month Progress</h3>
          </div>
          <div className="flex flex-col items-center justify-center h-64">
            <div style={{ width: 180, height: 180 }}>
              <CircularProgressbar
                value={progressValue}
                text="569"
                strokeWidth={10}
                styles={buildStyles({
                  textSize: "20px",
                  textColor: "#fff",
                  pathColor: "#fde720",
                  trailColor: "#2a2d3a",
                })}
              />
            </div>

            <div className="mt-8 w-full">
              <div className="flex justify-between items-center mb-2">
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 bg-yellow-500 rounded-full"></span>
                  <span className="text-sm">Regular Ads</span>
                </div>
                <span className="text-sm">{regularAds}%</span>
              </div>

              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 bg-blue-500 rounded-full"></span>
                  <span className="text-sm">Digital Ads</span>
                </div>
                <span className="text-sm">{digitalAds}%</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
