import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  FiSearch,
  FiBell,
  FiChevronDown,
  FiUser,
  FiMenu,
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
  const navigate = useNavigate();
  
  // State for dynamic data
  const [adStats, setAdStats] = useState({
    pending: { total: 0, highPriority: 0 },
    approved: { total: 0, addedToday: 0 },
    rejected: { total: 0, last30Days: 0 }
  });
  const [userStats, setUserStats] = useState({
    totalUsers: 0,
    unverifiedUsers: 0,
    verifiedUsers: 0,
    newUsers: 0
  });
  const [recentActivities, setRecentActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [adTypeStats, setAdTypeStats] = useState({
    regular: { count: 0, percentage: 0 },
    digital: { count: 0, percentage: 0 },
    total: 0
  });

  // New state to store all ads for accurate counting
  const [allAds, setAllAds] = useState([]);

  // Fetch data on component mount
  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      
      // Fetch advertisement statistics
      const adStatsResponse = await fetch('https://bc.battiads.com/api/advertisements/stats');
      const adStatsData = await adStatsResponse.json();
      if (adStatsData.success) {
        setAdStats(adStatsData.stats);
      }

      // Fetch user statistics
      const userStatsResponse = await fetch('https://bc.battiads.com/api/users/stats');
      const userStatsData = await userStatsResponse.json();
      if (userStatsData) {
        setUserStats(userStatsData);
      }

      // Fetch recent activities
      const activitiesResponse = await fetch('https://bc.battiads.com/api/advertisements/activities?limit=5');
      const activitiesData = await activitiesResponse.json();
      if (activitiesData.success) {
        setRecentActivities(activitiesData.activities);
      }

      // Fetch ad type statistics (Regular vs Digital)
      const adTypeResponse = await fetch('https://bc.battiads.com/api/advertisements/ad-type-stats');
      const adTypeData = await adTypeResponse.json();
      if (adTypeData.success) {
        setAdTypeStats(adTypeData.stats);
      }

      // Fetch all ads to get accurate counts (same as AdsDirectory)
      await fetchAllAdsForAccurateCounts();

    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  // Function to fetch all ads like in AdsDirectory for accurate counting
  const fetchAllAdsForAccurateCounts = async () => {
    try {
      // Fetch regular advertisements
      const regularResponse = await fetch("https://bc.battiads.com/api/advertisements/list", {
        credentials: "include",
      });

      if (!regularResponse.ok) {
        throw new Error("Failed to fetch regular advertisements");
      }

      const regularData = await regularResponse.json();
      const regularAds = regularData.advertisements || [];

      // Fetch digital advertisements
      const digitalResponse = await fetch("https://bc.battiads.com/api/digitaladvertisements/list", {
        credentials: "include",
      });

      let digitalAds = [];
      if (digitalResponse.ok) {
        const digitalData = await digitalResponse.json();
        digitalAds = digitalData.data || [];
        
        // Add isDigital flag and format digital ads to match regular ad structure
        const formattedDigitalAds = digitalAds.map(ad => ({
          ...ad,
          _id: ad._id,
          heading: ad.groupName || 'Digital Ad',
          details: ad.groupIntro || '',
          username: ad.username,
          phone1: ad.whatsapp || ad.verifiedContact,
          postingDate: ad.createdAt || ad.postingDate,
          status: ad.status,
          adType: 'digital',
          isDigital: true,
          images: ad.image ? [ad.image] : [],
          district: 'Digital',
          category: 'Digital Advertisement',
          paymentId: ad.paymentId,
          paidAt: ad.paidAt,
          paymentStatus: ad.paymentStatus,
          rejectionReason: ad.rejectionReason
        }));
        
        digitalAds = formattedDigitalAds;
      }

      // Combine both types of ads (same as AdsDirectory)
      const allAdsCombined = [...regularAds, ...digitalAds];
      setAllAds(allAdsCombined);

    } catch (err) {
      console.error("Error fetching ads for counts:", err);
    }
  };

  // Calculate accurate counts based on all ads (ONLY "pending" status, excluding "pending_payment")
  const getAccuratePendingCount = () => {
    return allAds.filter((ad) => ad.status === "pending").length;
  };

  const getAccuratePendingPaymentCount = () => {
    return allAds.filter((ad) => ad.status === "pending_payment").length;
  };

  const getAccurateApprovedCount = () => {
    return allAds.filter((ad) => ad.status === "approved").length;
  };

  const getAccurateRejectedCount = () => {
    return allAds.filter((ad) => ad.status === "rejected").length;
  };

  const getAccurateTotalCount = () => {
    return allAds.length;
  };

  // Navigation functions
  const navigateToPendingAds = () => {
    navigate('/app/ads-directory', { 
      state: { statusFilter: 'pending' } 
    });
  };

  const navigateToPendingPaymentAds = () => {
    navigate('/app/ads-directory', { 
      state: { statusFilter: 'pending_payment' } 
    });
  };

  const navigateToApprovedAds = () => {
    navigate('/app/ads-directory', { 
      state: { statusFilter: 'approved' } 
    });
  };

  const navigateToRejectedAds = () => {
    navigate('/app/ads-directory', { 
      state: { statusFilter: 'rejected' } 
    });
  };

  const navigateToVerifyAdvertisers = () => {
    navigate('/app/user-management', { 
      state: { statusFilter: 'unverified' } 
    });
  };

  const navigateToAllAds = () => {
    navigate('/app/ads-directory');
  };

  // Helper function to format time ago
  const formatTimeAgo = (timestamp) => {
    const now = new Date();
    const time = new Date(timestamp);
    const diffInSeconds = Math.floor((now - time) / 1000);
    
    if (diffInSeconds < 60) return `${diffInSeconds} sec ago`;
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} min ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} hours ago`;
    return `${Math.floor(diffInSeconds / 86400)} days ago`;
  };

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

  return (
    <div className="space-y-6 px-4 sm:px-6 lg:px-0 ml-4 mr-4 mt-4">
      {/* Header with search and user info */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 mb-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold">Dashboard Over View</h1>
          <p className="text-sm text-gray-400 mt-1">
            Monitor key metrics, optimize workflows, and drive business growth
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto">
          <div className="relative flex-1 sm:flex-none">
            <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500" />
            <input
              type="text"
              placeholder="Search for..."
              className="pl-10 pr-4 py-2 bg-gray-800 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 w-full sm:w-64"
            />
          </div>
          <div className="flex items-center justify-between sm:justify-normal gap-3">
            <button className="p-2 relative">
              <FiBell className="text-xl" />
              <span className="absolute top-1 right-1 h-2 w-2 bg-red-500 rounded-full"></span>
            </button>
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-full bg-gray-700 flex items-center justify-center text-sm font-medium">
                A
              </div>
              <span className="hidden sm:inline">Admin</span>
              <FiChevronDown className="hidden sm:block" />
            </div>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Pending Ads Card - ONLY "pending" status */}
        <div 
          className="relative overflow-hidden rounded-xl p-5 shadow-[0_8px_24px_rgba(0,0,0,0.35)] ring-1 ring-white/10 bg-gradient-to-r from-[#894A1D] to-[#FFA800] cursor-pointer hover:opacity-90 transition-opacity"
          onClick={navigateToPendingAds}
        >
          {/* Background circles */}
          <div className="pointer-events-none absolute -right-32 -top-16 h-48 w-48 rounded-full opacity-90 bg-[#F29E04]" />
          <div
            className="pointer-events-none absolute -right-24 -top-8 h-56 w-56 rounded-full"
            style={{
              boxShadow: "inset 0 0 0 2px #8a4b1f",
              opacity: 0.75,
            }}
          />
          <div
            className="pointer-events-none absolute -right-24 -top-10 h-48 w-48 rounded-full"
            style={{
              boxShadow: "inset 0 0 0 2px #8a4b1f",
              opacity: 0.75,
            }}
          />

          {/* content row */}
          <div className="flex items-center justify-between gap-4">
            <div className="space-y-2 pr-2 flex-1">
              <h3 className="font-semibold tracking-wide text-sm sm:text-base">Pending Ads</h3>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                {loading ? '...' : getAccuratePendingCount()}
              </h2>
              <p className="text-xs text-[#fde720]">
                {loading ? '...' : adStats.pending.highPriority} High Priority
              </p>
            </div>

            <div className="relative z-10 shrink-0">
              <div className="grid h-12 w-12 sm:h-16 sm:w-16 place-items-center rounded-full bg-[#8a4b1f] backdrop-blur-sm">
                <CgSandClock className="text-2xl sm:text-4xl text-white" />
              </div>
            </div>
          </div>
        </div>

        {/* Pending Payment Ads Card */}
        <div 
          className="relative overflow-hidden rounded-xl p-5 shadow-[0_8px_24px_rgba(0,0,0,0.35)] ring-1 ring-white/10 bg-gradient-to-r from-[#7c2d12] to-[#fdba74] cursor-pointer hover:opacity-90 transition-opacity"
          onClick={navigateToPendingPaymentAds}
        >
          {/* Background circles */}
          <div className="pointer-events-none absolute -right-32 -top-16 h-48 w-48 rounded-full opacity-90 bg-[#ea580c]" />
          <div
            className="pointer-events-none absolute -right-24 -top-8 h-56 w-56 rounded-full"
            style={{
              boxShadow: "inset 0 0 0 2px #9a3412",
              opacity: 0.75,
            }}
          />
          <div
            className="pointer-events-none absolute -right-24 -top-10 h-48 w-48 rounded-full"
            style={{
              boxShadow: "inset 0 0 0 2px #9a3412",
              opacity: 0.75,
            }}
          />

          {/* content row */}
          <div className="flex items-center justify-between gap-4">
            <div className="space-y-2 pr-2 flex-1">
              <h3 className="font-semibold tracking-wide text-sm sm:text-base">Pending Payment</h3>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                {loading ? '...' : getAccuratePendingPaymentCount()}
              </h2>
              <p className="text-xs text-[#fed7aa]">
                Awaiting Payment
              </p>
            </div>

            <div className="relative z-10 shrink-0">
              <div className="grid h-12 w-12 sm:h-16 sm:w-16 place-items-center rounded-full bg-[#9a3412] backdrop-blur-sm">
                <IoMdLock className="text-2xl sm:text-4xl text-white" />
              </div>
            </div>
          </div>
        </div>

        {/* Approved Ads Card */}
        <div 
          className="relative overflow-hidden rounded-xl p-5 shadow-[0_8px_24px_rgba(0,0,0,0.35)] ring-1 ring-white/10 bg-gradient-to-r from-[#016C65] to-[#0BDDCF] cursor-pointer hover:opacity-90 transition-opacity"
          onClick={navigateToApprovedAds}
        >
          {/* Background circles */}
          <div className="pointer-events-none absolute -right-32 -top-16 h-48 w-48 rounded-full opacity-90 bg-[#06AEA3]" />
          <div
            className="pointer-events-none absolute -right-24 -top-8 h-56 w-56 rounded-full"
            style={{
              boxShadow: "inset 0 0 0 2px #0B7451",
              opacity: 0.75,
            }}
          />
          <div
            className="pointer-events-none absolute -right-24 -top-10 h-48 w-48 rounded-full"
            style={{
              boxShadow: "inset 0 0 0 2px #0B7451",
              opacity: 0.75,
            }}
          />

          {/* content row */}
          <div className="flex items-center justify-between gap-4">
            <div className="space-y-2 pr-2 flex-1">
              <h3 className="font-semibold tracking-wide text-sm sm:text-base">Approved Ads</h3>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                {loading ? '...' : getAccurateApprovedCount()}
              </h2>
              <p className="text-xs text-[#16FFE8]">
                {loading ? '...' : adStats.approved.addedToday} Added Today
              </p>
            </div>

            <div className="relative z-10 shrink-0">
              <div className="grid h-12 w-12 sm:h-16 sm:w-16 place-items-center rounded-full bg-[#0B7451] backdrop-blur-sm">
                <FaCircleCheck className="text-2xl sm:text-4xl text-white" />
              </div>
            </div>
          </div>
        </div>

        {/* Verify Advertisers Card */}
        <div 
          className="relative overflow-hidden rounded-xl p-5 shadow-[0_8px_24px_rgba(0,0,0,0.35)] ring-1 ring-white/10 bg-gradient-to-r from-[#013FA8] to-[#01B0FD] cursor-pointer hover:opacity-90 transition-opacity"
          onClick={navigateToVerifyAdvertisers}
        >
          {/* Background circles */}
          <div className="pointer-events-none absolute -right-32 -top-16 h-48 w-48 rounded-full opacity-90 bg-[#0FB0EF]" />
          <div
            className="pointer-events-none absolute -right-24 -top-8 h-56 w-56 rounded-full"
            style={{
              boxShadow: "inset 0 0 0 2px #0FB0EF",
              opacity: 0.75,
            }}
          />
          <div
            className="pointer-events-none absolute -right-24 -top-10 h-48 w-48 rounded-full"
            style={{
              boxShadow: "inset 0 0 0 2px #0FB0EF",
              opacity: 0.75,
            }}
          />

          {/* content row */}
          <div className="flex items-center justify-between gap-4">
            <div className="space-y-2 pr-2 flex-1">
              <h3 className="font-semibold tracking-wide text-sm sm:text-base">Verify Advertiser</h3>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                {loading ? '...' : userStats.unverifiedUsers}
              </h2>
              <p className="text-xs text-[#C4E9F9]">
                {loading ? '...' : userStats.newUsers} New Today
              </p>
            </div>

            <div className="relative z-10 shrink-0">
              <div className="grid h-12 w-12 sm:h-16 sm:w-16 place-items-center rounded-full bg-[#0C226A] backdrop-blur-sm">
                <FaUsers className="text-2xl sm:text-4xl text-white" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Additional Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Rejected Ads Card */}
        <div 
          className="relative overflow-hidden rounded-xl p-5 shadow-[0_8px_24px_rgba(0,0,0,0.35)] ring-1 ring-white/10 bg-gradient-to-r from-[#A90924] to-[#F982B6] cursor-pointer hover:opacity-90 transition-opacity"
          onClick={navigateToRejectedAds}
        >
          {/* Background circles */}
          <div className="pointer-events-none absolute -right-32 -top-16 h-48 w-48 rounded-full opacity-90 bg-[#FF2F4A]" />
          <div
            className="pointer-events-none absolute -right-24 -top-8 h-56 w-56 rounded-full"
            style={{
              boxShadow: "inset 0 0 0 2px #D32728",
              opacity: 0.75,
            }}
          />
          <div
            className="pointer-events-none absolute -right-24 -top-10 h-48 w-48 rounded-full"
            style={{
              boxShadow: "inset 0 0 0 2px #D32728",
              opacity: 0.75,
            }}
          />

          {/* content row */}
          <div className="flex items-center justify-between gap-4">
            <div className="space-y-2 pr-2 flex-1">
              <h3 className="font-semibold tracking-wide text-sm sm:text-base">Rejected Ads</h3>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                {loading ? '...' : getAccurateRejectedCount()}
              </h2>
              <p className="text-xs text-[#DFDAF0]">
                {loading ? '...' : adStats.rejected.last30Days} last 30 days
              </p>
            </div>

            <div className="relative z-10 shrink-0">
              <div className="grid h-12 w-12 sm:h-16 sm:w-16 place-items-center rounded-full bg-[#D32728] backdrop-blur-sm">
                <IoCloseCircle className="text-2xl sm:text-4xl text-white" />
              </div>
            </div>
          </div>
        </div>

        {/* Total Ads Card */}
        <div 
          className="relative overflow-hidden rounded-xl p-5 shadow-[0_8px_24px_rgba(0,0,0,0.35)] ring-1 ring-white/10 bg-gradient-to-r from-[#7e22ce] to-[#c084fc] cursor-pointer hover:opacity-90 transition-opacity"
          onClick={navigateToAllAds}
        >
          {/* Background circles */}
          <div className="pointer-events-none absolute -right-32 -top-16 h-48 w-48 rounded-full opacity-90 bg-[#a855f7]" />
          <div
            className="pointer-events-none absolute -right-24 -top-8 h-56 w-56 rounded-full"
            style={{
              boxShadow: "inset 0 0 0 2px #7e22ce",
              opacity: 0.75,
            }}
          />
          <div
            className="pointer-events-none absolute -right-24 -top-10 h-48 w-48 rounded-full"
            style={{
              boxShadow: "inset 0 0 0 2px #7e22ce",
              opacity: 0.75,
            }}
          />

          {/* content row */}
          <div className="flex items-center justify-between gap-4">
            <div className="space-y-2 pr-2 flex-1">
              <h3 className="font-semibold tracking-wide text-sm sm:text-base">Total Ads</h3>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                {loading ? '...' : getAccurateTotalCount()}
              </h2>
              <p className="text-xs text-[#e9d5ff]">
                All Regular & Digital Ads
              </p>
            </div>

            <div className="relative z-10 shrink-0">
              <div className="grid h-12 w-12 sm:h-16 sm:w-16 place-items-center rounded-full bg-[#7e22ce] backdrop-blur-sm">
                <BiSolidPackage className="text-2xl sm:text-4xl text-white" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Rest of your component remains the same */}
      {/* Activity and Analytics Section */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Recent Activities */}
        <div className="bg-[#1F2027] p-4 sm:p-6 rounded-lg">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-medium text-lg">Recent Activities</h3>
            <button 
              onClick={navigateToAllAds}
              className="text-sm text-blue-400 hover:underline"
            >
              View All
            </button>
          </div>
          <div className="space-y-4">
            {loading ? (
              <div className="text-center text-gray-400 py-4">Loading activities...</div>
            ) : recentActivities.length === 0 ? (
              <div className="text-center text-gray-400 py-4">No recent activities</div>
            ) : (
              recentActivities.map((activity) => (
                <div key={activity.id} className="flex items-start gap-3">
                  <div className={`h-8 w-8 rounded-full flex items-center justify-center mt-1 ${
                    activity.type === 'approved' ? 'bg-green-600' : 'bg-red-600'
                  }`}>
                    {activity.type === 'approved' ? (
                      <FaCircleCheck size={16} />
                    ) : (
                      <IoCloseCircle size={16} />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm truncate">
                      <span className="font-medium">
                        {activity.message}
                      </span>
                    </p>
                    <p className="text-xs text-gray-400 mt-1">
                      {formatTimeAgo(activity.timestamp)}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Ads Submitted Pie Chart */}
        <div className="bg-[#1F2027] p-4 sm:p-6 rounded-lg">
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
          <div className="h-48 sm:h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  outerRadius={60}
                  innerRadius={30}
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
          <div className="flex flex-wrap justify-center gap-3 sm:gap-6 mt-4">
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
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Revenue Chart */}
        <div className="bg-[#1F2027] p-4 sm:p-6 rounded-lg">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-2">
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
          <div className="h-48 sm:h-64">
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
        <div className="bg-[#1F2027] p-4 sm:p-6 rounded-lg">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-medium text-lg">This month Progress</h3>
          </div>
          <div className="flex flex-col items-center justify-center h-48 sm:h-64">
            <div style={{ width: 140, height: 140 }} className="sm:w-48 sm:h-48">
              <CircularProgressbar
                value={loading ? 0 : (adTypeStats.total > 0 ? 100 : 0)}
                text={loading ? '...' : adTypeStats.total.toString()}
                strokeWidth={10}
                styles={buildStyles({
                  textSize: "16px",
                  textColor: "#fff",
                  pathColor: "#fde720",
                  trailColor: "#2a2d3a",
                })}
              />
            </div>

            <div className="mt-6 sm:mt-8 w-full max-w-xs">
              <div className="flex justify-between items-center mb-2">
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 bg-yellow-500 rounded-full"></span>
                  <span className="text-sm">Regular Ads</span>
                </div>
                <span className="text-sm">{loading ? '...' : `${adTypeStats.regular.percentage}%`}</span>
              </div>

              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 bg-blue-500 rounded-full"></span>
                  <span className="text-sm">Digital Ads</span>
                </div>
                <span className="text-sm">{loading ? '...' : `${adTypeStats.digital.percentage}%`}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}