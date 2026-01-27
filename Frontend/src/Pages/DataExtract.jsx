import { useState, useEffect } from "react";
import {
  FiDownload,
  FiFilter,
  FiCalendar,
  FiFileText,
  FiImage,
  FiDatabase,
  FiBarChart2,
  FiRefreshCw,
  FiCheckCircle,
  FiAlertCircle,
  FiClock,
  FiUsers,
} from "react-icons/fi";

export default function DataExtract() {
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState(null);
  const [filters, setFilters] = useState({
    type: "all", // all, advertisements, banners
    format: "excel", // excel, json
    dateFrom: "",
    dateTo: "",
    status: "all", // all, pending, approved, rejected (for ads) or Active, Inactive (for banners)
  });
  const [downloading, setDownloading] = useState(false);

  // Fetch statistics on component mount
  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      setLoading(true);
      const response = await fetch("https://bc.battiads.com/api/data-extract/stats", {
        credentials: "include",
      });
      const data = await response.json();
      if (data.success) {
        setStats(data.stats);
      }
    } catch (error) {
      console.error("Failed to fetch stats:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleExtract = async () => {
    try {
      setDownloading(true);
      
      const queryParams = new URLSearchParams();
      Object.keys(filters).forEach(key => {
        if (filters[key]) {
          queryParams.append(key, filters[key]);
        }
      });

      const response = await fetch(`https://bc.battiads.com/api/data-extract/data?${queryParams.toString()}`, {
        credentials: "include",
      });

      if (filters.format === "excel") {
        // Handle Excel download
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        
        // Get filename from response headers or create default
        const contentDisposition = response.headers.get("content-disposition");
        let filename = `data_extract_${new Date().toISOString().split('T')[0]}.xlsx`;
        if (contentDisposition) {
          const filenameMatch = contentDisposition.match(/filename="?([^"]+)"?/);
          if (filenameMatch) {
            filename = filenameMatch[1];
          }
        }
        
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
      } else {
        // Handle JSON response
        const data = await response.json();
        if (data.success) {
          // Download JSON as file
          const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
          const url = window.URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = `data_extract_${new Date().toISOString().split('T')[0]}.json`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          window.URL.revokeObjectURL(url);
        }
      }
    } catch (error) {
      console.error("Failed to extract data:", error);
      alert("Failed to extract data. Please try again.");
    } finally {
      setDownloading(false);
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

const getStatusOptions = () => {
  if (filters.type === "advertisements") {
    return [
      { value: "all", label: "All Status" },
      { value: "pending", label: "Pending" },
      { value: "approved", label: "Approved" },
      { value: "rejected", label: "Rejected" },
    ];
  } else if (filters.type === "digital") {
    return [
      { value: "all", label: "All Status" },
      { value: "pending", label: "Pending" },
      { value: "approved", label: "Approved" },
      { value: "rejected", label: "Rejected" },
    ];
  } else if (filters.type === "banners") {
    return [
      { value: "all", label: "All Status" },
      { value: "Active", label: "Active" },
      { value: "Inactive", label: "Inactive" },
    ];
  } else {
    return [
      { value: "all", label: "All Status" },
      { value: "pending", label: "Pending (Ads)" },
      { value: "approved", label: "Approved (Ads)" },
      { value: "rejected", label: "Rejected (Ads)" },
      { value: "Active", label: "Active (Banners)" },
      { value: "Inactive", label: "Inactive (Banners)" },
    ];
  }
};

  return (
    <div className="p-8 min-h-screen text-gray-100 ">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2 text-white">Data Extract</h1>
        <p className="text-gray-400">Export advertisements and banner ads data with complete information including images</p>
      </div>

      {/* Statistics Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-gradient-to-r from-blue-600 to-blue-700 rounded-lg p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-blue-100 text-sm font-medium">Total Advertisements</p>
                <p className="text-3xl font-bold text-white">{stats.advertisements.total}</p>
              </div>
              <FiFileText className="text-3xl text-blue-200" />
            </div>
            <div className="mt-4 flex gap-4 text-xs text-blue-100">
              <span className="flex items-center gap-1">
                <FiClock className="text-yellow-300" />
                {stats.advertisements.pending} Pending
              </span>
              <span className="flex items-center gap-1">
                <FiCheckCircle className="text-green-300" />
                {stats.advertisements.approved} Approved
              </span>
              <span className="flex items-center gap-1">
                <FiAlertCircle className="text-red-300" />
                {stats.advertisements.rejected} Rejected
              </span>
            </div>
          </div>

          <div className="bg-gradient-to-r from-purple-600 to-purple-700 rounded-lg p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-purple-100 text-sm font-medium">Banner Ads</p>
                <p className="text-3xl font-bold text-white">{stats.banners.total}</p>
              </div>
              <FiImage className="text-3xl text-purple-200" />
            </div>
            <div className="mt-4 flex gap-4 text-xs text-purple-100">
              <span className="flex items-center gap-1">
                <FiCheckCircle className="text-green-300" />
                {stats.banners.active} Active
              </span>
              <span className="flex items-center gap-1">
                <FiAlertCircle className="text-gray-300" />
                {stats.banners.inactive} Inactive
              </span>
            </div>
          </div>

          <div className="bg-gradient-to-r from-green-600 to-green-700 rounded-lg p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-green-100 text-sm font-medium">Total Users</p>
                <p className="text-3xl font-bold text-white">{stats.users.total}</p>
              </div>
              <FiUsers className="text-3xl text-green-200" />
            </div>
          </div>

          <div className="bg-gradient-to-r from-orange-600 to-orange-700 rounded-lg p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-orange-100 text-sm font-medium">Total Records</p>
                <p className="text-3xl font-bold text-white">
                  {stats.advertisements.total + stats.banners.total}
                </p>
              </div>
              <FiDatabase className="text-3xl text-orange-200" />
            </div>
          </div>
        </div>
      )}

      {/* Extract Configuration */}
      <div className="bg-gray-900 rounded-lg border border-gray-800 p-6 mb-6">
        <div className="flex items-center gap-2 mb-6">
          <FiFilter className="text-xl" />
          <h2 className="text-xl font-semibold">Export Configuration</h2>
          <button
            onClick={fetchStats}
            className="ml-auto text-gray-400 hover:text-white transition-colors"
            disabled={loading}
          >
            <FiRefreshCw className={`text-lg ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Data Type */}
          <div>
            <label className="block text-sm font-medium mb-2 text-gray-300">
              Data Type
            </label>
          <select
  value={filters.type}
  onChange={(e) => handleFilterChange("type", e.target.value)}
  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
>
  <option value="all">All Data</option>
  <option value="advertisements">Regular Advertisements</option>
  <option value="digital">Digital Advertisements</option>
  <option value="banners">Banner Ads Only</option>
</select>
          </div>

          {/* Export Format */}
          <div>
            <label className="block text-sm font-medium mb-2 text-gray-300">
              Export Format
            </label>
            <select
              value={filters.format}
              onChange={(e) => handleFilterChange("format", e.target.value)}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="excel">Excel (.xlsx)</option>
              <option value="json">JSON (.json)</option>
            </select>
          </div>

          {/* Status Filter */}
          <div>
            <label className="block text-sm font-medium mb-2 text-gray-300">
              Status Filter
            </label>
            <select
              value={filters.status}
              onChange={(e) => handleFilterChange("status", e.target.value)}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              {getStatusOptions().map(option => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          {/* Date Range */}
          <div>
            <label className="block text-sm font-medium mb-2 text-gray-300">
              <FiCalendar className="inline mr-1" />
              Date Range (Optional)
            </label>
            <div className="space-y-2">
              <input
                type="date"
                value={filters.dateFrom}
                onChange={(e) => handleFilterChange("dateFrom", e.target.value)}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                placeholder="From"
              />
              <input
                type="date"
                value={filters.dateTo}
                onChange={(e) => handleFilterChange("dateTo", e.target.value)}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                placeholder="To"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Export Action */}
      <div className="bg-gray-900 rounded-lg border border-gray-800 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold mb-2">Ready to Export</h3>
            <p className="text-gray-400 text-sm">
              {filters.type === "all" 
                ? "Exporting all advertisements and banner ads" 
                : filters.type === "advertisements" 
                ? "Exporting advertisements data"
                : "Exporting banner ads data"
              } in {filters.format.toUpperCase()} format
              {filters.status !== "all" && ` with status: ${filters.status}`}
              {filters.dateFrom && ` from ${filters.dateFrom}`}
              {filters.dateTo && ` to ${filters.dateTo}`}
            </p>
          </div>
          <button
            onClick={handleExtract}
            disabled={downloading}
            className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 text-white px-6 py-3 rounded-lg font-medium flex items-center gap-2 transition-colors"
          >
            {downloading ? (
              <>
                <FiRefreshCw className="animate-spin" />
                Extracting...
              </>
            ) : (
              <>
                <FiDownload />
                Extract Data
              </>
            )}
          </button>
        </div>
      </div>

      {/* Information Section */}
      {/* <div className="bg-gray-900 rounded-lg border border-gray-800 p-6 mt-6">
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <FiBarChart2 />
          Export Information
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm text-gray-300">
          <div>
            <h4 className="font-medium text-white mb-2">Advertisements Include:</h4>
            <ul className="space-y-1">
              <li>• User information (name, email, phone)</li>
              <li>• Ad details (category, heading, description)</li>
              <li>• Contact information (phones, WhatsApp)</li>
              <li>• Location (address, district)</li>
              <li>• Images (filenames and count)</li>
              <li>• Status and dates</li>
              <li>• View statistics</li>
            </ul>
          </div>
          <div>
            <h4 className="font-medium text-white mb-2">Banner Ads Include:</h4>
            <ul className="space-y-1">
              <li>• Banner information (name, description)</li>
              <li>• Image filename</li>
              <li>• Placement details</li>
              <li>• Schedule (start/end dates)</li>
              <li>• Status and views</li>
              <li>• Creation and update timestamps</li>
            </ul>
          </div>
        </div>
      </div> */}
    </div>
  );
}