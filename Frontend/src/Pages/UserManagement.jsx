import { useMemo, useState, useEffect } from "react";
import {
  FiSearch,
  FiPlus,
  FiTrash2,
  FiMail,
  FiPhone,
  FiCalendar,
  FiUser,
  FiX,
  FiUserPlus,
  FiEye,
  FiFilter,
  FiDownload,
} from "react-icons/fi";
import { BiDotsHorizontalRounded } from "react-icons/bi";
import { FaSort, FaTrash } from "react-icons/fa";
import { FaUserGroup } from "react-icons/fa6";
import { useNavigate } from "react-router-dom";

export default function UserManagement() {
  const [actionMenuOpen, setActionMenuOpen] = useState(null);
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [selectedUser, setSelectedUser] = useState(null);
  const [isSlideOpen, setIsSlideOpen] = useState(false);
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    username: "",
    mobile: "",
    password: "",
    confirmPassword: "",
    role: "Manager",
  });

  const [formErrors, setFormErrors] = useState({});
  const [advertisers, setAdvertisers] = useState([]);
  const [totalUsers, setTotalUsers] = useState(0);
  const [selectedUsers, setSelectedUsers] = useState(new Set());

  // Format date function
  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    const date = new Date(dateString);
    return `${date.getDate()} ${date.toLocaleString("default", {
      month: "short",
    })}, ${date.getFullYear()}`;
  };

  // Function to navigate to ads directory with filters using user ID
  const navigateToAdsDirectory = (userId, username, status) => {
    // Store the filter data in sessionStorage or pass as state
    const filterData = {
      userId: userId,
      username: username,
      status: status,
      timestamp: Date.now()
    };
    
    sessionStorage.setItem('adsDirectoryFilters', JSON.stringify(filterData));
    
    // Navigate to ads directory
    navigate('/app/ads-directory', { 
      state: { 
        userId: userId,
        userFilter: username,
        statusFilter: status
      }
    });
  };

  // Fetch users
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        setLoading(true);
        const advResponse = await fetch("https://bc.battiads.com/api/users?role=advertiser", {
          credentials: "include",
        });
        if (!advResponse.ok) {
          throw new Error("Failed to fetch advertisers");
        }
        const advData = await advResponse.json();

        setAdvertisers(
          advData.users.map((user) => ({
            ...user,
            approved: user.adStats?.approved || 0,
            pending: user.adStats?.pending || 0,
            rejected: user.adStats?.rejected || 0,
            total:
              (user.adStats?.approved || 0) +
              (user.adStats?.pending || 0) +
              (user.adStats?.rejected || 0),
          }))
        );

        setTotalUsers(advData.users.length);
        setLoading(false);
      } catch (err) {
        console.error("Error fetching users:", err);
        setError("Failed to load users. Please try again.");
        setLoading(false);
      }
    };

    fetchUsers();
  }, []);

  // Clear success message after 5 seconds
  useEffect(() => {
    if (success) {
      const timer = setTimeout(() => {
        setSuccess(null);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [success]);

  // Filter users
  const filtered = useMemo(() => {
    const q = query.toLowerCase();
    return advertisers.filter(
      (u) =>
        u.name?.toLowerCase().includes(q) ||
        u.username.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q) ||
        u.mobile?.toLowerCase().includes(q) ||
        u._id?.toLowerCase().includes(q)
    );
  }, [query, advertisers]);

  // User selection functions
  const toggleUserSelection = (userId) => {
    setSelectedUsers(prev => {
      const newSelected = new Set(prev);
      if (newSelected.has(userId)) {
        newSelected.delete(userId);
      } else {
        newSelected.add(userId);
      }
      return newSelected;
    });
  };

  const toggleSelectAll = () => {
    if (selectedUsers.size === filtered.length) {
      setSelectedUsers(new Set());
    } else {
      const allUserIds = new Set(filtered.map(user => user._id));
      setSelectedUsers(allUserIds);
    }
  };

  const allSelected = filtered.length > 0 && filtered.every(user => selectedUsers.has(user._id));

  // Bulk operations
  const handleBulkDelete = async () => {
    if (selectedUsers.size === 0) {
      setError("Please select at least one user to delete.");
      return;
    }

    if (!window.confirm(
      `Are you sure you want to delete ${selectedUsers.size} user(s)? This action cannot be undone.`
    )) {
      return;
    }

    try {
      setLoading(true);
      
      const response = await fetch("https://bc.battiads.com/api/users/bulk-delete", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ 
          userIds: Array.from(selectedUsers) 
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to delete users");
      }

      const result = await response.json();

      setAdvertisers(prev => prev.filter(user => !selectedUsers.has(user._id)));
      setTotalUsers(prev => prev - selectedUsers.size);
      setSelectedUsers(new Set());
      
      setSuccess(`${selectedUsers.size} user(s) deleted successfully`);
    } catch (err) {
      console.error("Error deleting users:", err);
      setError("Failed to delete users. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleBulkExport = async () => {
    const userIdsToExport = selectedUsers.size > 0 
      ? Array.from(selectedUsers) 
      : filtered.map(user => user._id);

    if (userIdsToExport.length === 0) {
      setError("No users to export.");
      return;
    }

    try {
      setLoading(true);
      
      const response = await fetch("https://bc.battiads.com/api/users/bulk-export", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ 
          userIds: userIdsToExport,
          format: "csv"
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to export users");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      
      const contentDisposition = response.headers.get('content-disposition');
      let filename = `users_export_${new Date().toISOString().split('T')[0]}.csv`;
      
      if (contentDisposition) {
        const filenameMatch = contentDisposition.match(/filename="?(.+)"?/);
        if (filenameMatch) filename = filenameMatch[1];
      }
      
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      setSuccess(`${userIdsToExport.length} user(s) exported successfully`);
    } catch (err) {
      console.error("Error exporting users:", err);
      setError("Failed to export users. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // User detail functions
  const viewUserDetails = (user) => {
    setSelectedUser(user);
    setIsSlideOpen(true);
  };

  const closeDetailView = () => {
    setIsSlideOpen(false);
    setTimeout(() => {
      setSelectedUser(null);
    }, 300);
  };

  // Single user delete
  const removeUser = async (id) => {
    if (!window.confirm("Are you sure you want to delete this user? This action cannot be undone.")) {
      return;
    }

    try {
      const response = await fetch(`https://bc.battiads.com/api/users/${id}`, {
        method: "DELETE",
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error("Failed to delete user");
      }

      setAdvertisers(advertisers.filter((u) => u._id !== id));
      setTotalUsers((prev) => prev - 1);
      
      setSelectedUsers(prev => {
        const newSelected = new Set(prev);
        newSelected.delete(id);
        return newSelected;
      });

      if (selectedUser && selectedUser._id === id) {
        closeDetailView();
      }

      setSuccess("User deleted successfully");
    } catch (err) {
      console.error("Error deleting user:", err);
      setError("Failed to delete user. Please try again.");
    }
  };

  // Form validation
  const validateForm = () => {
    const errors = {};

    if (!formData.email) {
      errors.email = "Email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      errors.email = "Invalid email format";
    }

    if (!formData.username) {
      errors.username = "Username is required";
    } else if (formData.username.length < 5 || formData.username.length > 20) {
      errors.username = "Username must be between 5 and 20 characters";
    }

    if (!formData.mobile) {
      errors.mobile = "Mobile number is required";
    } else if (!/^(071|076|077|075|078|070|074|072)\d{7}$/.test(formData.mobile)) {
      errors.mobile = "Invalid mobile number format";
    }

    if (!formData.firstName) {
      errors.firstName = "First name is required";
    }

    if (!formData.lastName) {
      errors.lastName = "Last name is required";
    }

    if (!formData.password) {
      errors.password = "Password is required";
    } else if (!/^(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+])[A-Za-z\d!@#$%^&*()_+]{5,}$/.test(formData.password)) {
      errors.password = "Password should be at least 5 characters with at least one uppercase letter, one digit, and one symbol";
    }

    if (formData.password !== formData.confirmPassword) {
      errors.confirmPassword = "Passwords do not match";
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Add user
  const handleAddUser = async () => {
    if (!validateForm()) return;

    try {
      const response = await fetch("https://bc.battiads.com/api/users/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          username: formData.username,
          email: formData.email,
          password: formData.password,
          mobile: formData.mobile,
          firstName: formData.firstName,
          lastName: formData.lastName,
          role: formData.role,
          isAdmin: true,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to create user");
      }

      const newUser = await response.json();

      setSuccess("Admin user created successfully!");
      setFormData({
        firstName: "",
        lastName: "",
        email: "",
        username: "",
        mobile: "",
        password: "",
        confirmPassword: "",
        role: "Manager",
      });
      setFormErrors({});
      setShowModal(false);
    } catch (err) {
      console.error("Error creating user:", err);
      setError(err.message || "Failed to create user. Please try again.");
    }
  };

  const handleInputChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (formErrors[field]) {
      setFormErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  return (
    <div className="space-y-6 text-gray-200 ml-4 mr-4 mt-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">User Management</h1>
          <p className="text-gray-400 text-sm mt-1">
            Monitor key metrics, optimize workflows, and drive business growth
          </p>
        </div>
        {/* Add User Button 
          <button
          onClick={() => setShowModal(true)}
          className="px-4 py-2 bg-[#fde720] text-black rounded-lg font-medium hover:bg-yellow-500 flex items-center gap-2"
        >
          <FiUserPlus className="w-4 h-4" />
          Add User
        </button>
        */}
        
      </div>

      {/* Total Users Card */}
      <div className="bg-[#1c171d] border border-[#54125d] rounded-lg p-6 max-w-xs">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-medium text-gray-400">Total Users</h2>
            <p className="text-2xl font-bold text-white mt-1">{totalUsers}</p>
            {selectedUsers.size > 0 && (
              <p className="text-sm text-[#fde720] mt-1">
                {selectedUsers.size} user(s) selected
              </p>
            )}
          </div>
          <div className="bg-[#e000fe] rounded-full w-10 h-10 flex items-center justify-center">
            <FaUserGroup className="text-white text-xl" />
          </div>
        </div>
      </div>

      {/* Users Information */}
      <h2 className="text-xl font-bold text-white">Users Information</h2>

      {/* Search and Filter Bar */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-grow">
          <div className="relative w-64">
            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search for..."
              className="w-full pl-10 pr-3 py-2 rounded-lg text-gray-200 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-[#fde720] focus:border-transparent"
              style={{ backgroundColor: "#1F2027" }}
            />
          </div>
        
          <div className="relative">
            <select className="px-3 py-2 rounded-lg border-none bg-[#1F2027] text-[#fde720] focus:text-[white] focus:outline-none">
              <option className="rounded-t-lg" value="">Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="pending">Pending</option>
            </select>
          </div>
        </div>
        
        {/* Bulk Action Buttons */}
        <div className="flex items-center gap-2">
          <button 
            onClick={handleBulkExport}
            disabled={loading}
            className="px-3 py-2 bg-[#1F2027] text-[#fde720] rounded-lg font-medium flex items-center gap-1 hover:bg-gray-700 disabled:opacity-50"
          >
            <FiDownload className="w-4 h-4" />
            Export {selectedUsers.size > 0 ? `(${selectedUsers.size})` : ''}
          </button>
          <button 
            onClick={handleBulkDelete}
            disabled={selectedUsers.size === 0 || loading}
            className="px-3 py-2 bg-red-600 text-white rounded-lg font-medium flex items-center gap-1 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <FaTrash className="w-4 h-4" />
            Delete {selectedUsers.size > 0 ? `(${selectedUsers.size})` : ''}
          </button>
        </div>
      </div>

      {/* Loading State */}
      {loading && (
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#fde720]"></div>
        </div>
      )}

      {/* Error State */}
      {error && !loading && (
        <div className="bg-red-900/20 border border-red-500 text-red-300 p-4 rounded-lg">
          {error}
        </div>
      )}

      {/* Success State */}
      {success && !loading && (
        <div className="bg-green-900/20 border border-green-500 text-green-300 p-4 rounded-lg mb-4">
          {success}
        </div>
      )}

      {/* Users Table */}
      {!loading && !error && (
        <div className="overflow-x-auto">
          <table className="w-full divide-y divide-gray-700 rounded-lg">
            <thead className="">
              <tr>
                <th
                  scope="col"
                  className="px-3 py-3.5 text-left text-sm font-semibold text-gray-300 w-8"
                >
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={toggleSelectAll}
                    className="rounded border-gray-600 text-[#fde720] focus:ring-[#fde720] focus:ring-offset-gray-800"
                  />
                </th>
                <th
                  scope="col"
                  className="px-4 py-3.5 text-left text-sm font-semibold text-gray-300"
                >
                  <div className="flex items-center gap-1">
                    User ID
                    <FaSort className="text-gray-500" />
                  </div>
                </th>
                <th
                  scope="col"
                  className="px-4 py-3.5 text-left text-sm font-semibold text-gray-300"
                >
                  <div className="flex items-center gap-1">
                    User Name
                    <FaSort className="text-gray-500" />
                  </div>
                </th>
                <th
                  scope="col"
                  className="px-4 py-3.5 text-left text-sm font-semibold text-gray-300"
                >
                  <div className="flex items-center gap-1">
                    Verified Mobile Number
                    <FaSort className="text-gray-500" />
                  </div>
                </th>
                <th
                  scope="col"
                  className="px-4 py-3.5 text-left text-sm font-semibold text-gray-300"
                >
                  <div className="flex items-center gap-1">
                    Registered Date
                    <FaSort className="text-gray-500" />
                  </div>
                </th>
                <th
                  scope="col"
                  className="px-4 py-3.5 text-left text-sm font-semibold text-gray-300"
                >
                  Approved Ads
                </th>
                <th
                  scope="col"
                  className="px-4 py-3.5 text-left text-sm font-semibold text-gray-300"
                >
                  Pending Ads
                </th>
                <th
                  scope="col"
                  className="px-4 py-3.5 text-left text-sm font-semibold text-gray-300"
                >
                  Rejected Ads
                </th>
                <th
                  scope="col"
                  className="px-4 py-3.5 text-center text-sm font-semibold text-gray-300"
                >
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-700 bg-gray-800">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan="9"
                    className="px-4 py-8 text-center text-gray-400"
                  >
                    No users found matching your search criteria
                  </td>
                </tr>
              ) : (
                filtered.map((user, idx) => (
                  <tr key={user._id} className={`hover:bg-gray-700/50 ${idx % 2 === 0 ? 'bg-[#1F2027]' : 'bg-[#0F0F0F]'}`}>
                    <td className="px-3 py-4 whitespace-nowrap">
                      <input
                        type="checkbox"
                        checked={selectedUsers.has(user._id)}
                        onChange={() => toggleUserSelection(user._id)}
                        className="rounded border-gray-600 text-[#fde720] focus:ring-[#fde720] focus:ring-offset-gray-800"
                      />
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-300">
                      #{user._id?.substring(0, 8) || 'N/A'}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-sm">
                      {user.username || "N/A"}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-300">
                      {user.mobile || "N/A"}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-300">
                      {formatDate(user.createdAt)}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <button
                        onClick={() => navigateToAdsDirectory(user._id, user.username, 'approved')}
                        className="inline-flex items-center justify-center w-10 h-7 text-sm font-bold rounded bg-[#0D7F3B] text-white hover:bg-[#0a6a30] transition-colors cursor-pointer"
                        title={`View ${user.approved || 0} approved ads for ${user.username}`}
                      >
                        {user.approved || 0}
                      </button>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <button
                        onClick={() => navigateToAdsDirectory(user._id, user.username, 'pending')}
                        className="inline-flex items-center justify-center w-10 h-7 text-sm font-bold rounded bg-[#A36C12] text-white hover:bg-[#8a5a0f] transition-colors cursor-pointer"
                        title={`View ${user.pending || 0} pending ads for ${user.username}`}
                      >
                        {user.pending || 0}
                      </button>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <button
                        onClick={() => navigateToAdsDirectory(user._id, user.username, 'rejected')}
                        className="inline-flex items-center justify-center w-10 h-7 text-sm font-bold rounded bg-[#A30E0E] text-white hover:bg-[#8a0b0b] transition-colors cursor-pointer"
                        title={`View ${user.rejected || 0} rejected ads for ${user.username}`}
                      >
                        {user.rejected || 0}
                      </button>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-center">
                      <div className="relative flex justify-center">
                        <button
                          className="p-1 rounded-md hover:bg-gray-600 text-gray-300 hover:text-white"
                          title="More actions"
                          onClick={() =>
                            setActionMenuOpen(
                              actionMenuOpen === user._id ? null : user._id
                            )
                          }
                        >
                          <BiDotsHorizontalRounded className="w-6 h-6" />
                        </button>
                        {actionMenuOpen === user._id && (
                          <div className="absolute right-0 mt-2 w-32 bg-black rounded-lg shadow-lg z-10">
                            <button
                              className="w-full flex items-center gap-2 px-4 py-2 text-sm hover:bg-gray-800 rounded-t-lg"
                              onClick={() => {
                                viewUserDetails(user);
                                setActionMenuOpen(null);
                              }}
                            >
                              <FiEye className="w-4 h-4 text-[#eecd3b]" /> View
                            </button>
                            <button
                              className="w-full flex items-center gap-2 px-4 py-2 text-sm hover:bg-gray-800 rounded-b-lg"
                              onClick={() => {
                                removeUser(user._id);
                                setActionMenuOpen(null);
                              }}
                            >
                              <FiTrash2 className="w-4 h-4 text-[#eecd3b]" />{" "}
                              Delete
                            </button>
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {!loading && filtered.length > 0 && (
        <div className="flex justify-between items-center text-sm text-gray-400 mt-4">
          <div>
            Showing 1 to {Math.min(10, filtered.length)} of {filtered.length}{" "}
            entries
          </div>
          <div className="flex space-x-1">
            <button className="px-2 py-1 rounded-md text-gray-400 hover:bg-gray-700">
              «
            </button>
            <button className="px-2 py-1 rounded-md text-gray-400 hover:bg-gray-700">
              ‹
            </button>
            <button className="px-2 py-1 rounded-md bg-[#fde720] text-black">
              1
            </button>
            <button className="px-2 py-1 rounded-md text-gray-400 hover:bg-gray-700">
              2
            </button>
            <button className="px-2 py-1 rounded-md text-gray-400 hover:bg-gray-700">
              ›
            </button>
            <button className="px-2 py-1 rounded-md text-gray-400 hover:bg-gray-700">
              »
            </button>
          </div>
        </div>
      )}

      {/* User Detail Modal */}
      {selectedUser && (
        <div className={`fixed inset-0 z-50 transition-opacity duration-300 ${isSlideOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
          <div
            className="absolute inset-0 bg-black bg-opacity-60"
            onClick={closeDetailView}
          ></div>
          <div className={`fixed right-0 top-0 h-full w-full max-w-lg bg-[#141519] flex flex-col transform transition-transform duration-300 ${isSlideOpen ? 'translate-x-0' : 'translate-x-full'}`}>
            <div className="flex flex-col w-full top-0">
              <div className="flex justify-between items-center px-6 py-4">
                <h2 className="text-lg font-semibold text-white">
                  View User Information
                </h2>
                <button
                  onClick={closeDetailView}
                  className="text-gray-400 hover:text-white text-xl"
                >
                  &times;
                </button>
              </div>
              <div className="flex flex-1 items-center justify-center">
                <div className="bg-black m-6 p-6 rounded-lg w-full max-w-md pr-10">
                  <h3 className="text-base font-semibold text-gray-100 mb-4">
                    User Information
                  </h3>
                  <div className="grid grid-cols-2 gap-y-4 gap-x-6">
                    <div className="text-yellow-400 font-medium text-sm flex items-center">
                      User ID :
                    </div>
                    <div className="text-gray-100 text-sm">
                      #{selectedUser._id?.substring(0, 8) || 'N/A'}
                    </div>

                    <div className="text-yellow-400 font-medium text-sm flex items-center">
                      User Name :
                    </div>
                    <div className="text-gray-100 text-sm">
                      {selectedUser.username || "N/A"}
                    </div>

                    <div className="text-yellow-400 font-medium text-sm flex items-center">
                      Verified Mobile Number :
                    </div>
                    <div className="text-gray-100 text-sm">
                      {selectedUser.mobile || "N/A"}
                    </div>

                    <div className="text-yellow-400 font-medium text-sm flex items-center">
                      Registration Date :
                    </div>
                    <div className="text-gray-100 text-sm">
                      {formatDate(selectedUser.createdAt)}
                    </div>

                    <div className="text-yellow-400 font-medium text-sm flex items-center">
                      Approved Ads :
                    </div>
                    <button
                      onClick={() => navigateToAdsDirectory(selectedUser._id, selectedUser.username, 'approved')}
                      className="inline-flex items-center justify-center w-10 h-7 text-sm font-bold rounded bg-[#0D7F3B] text-white hover:bg-[#0a6a30] transition-colors cursor-pointer"
                    >
                      {selectedUser.approved || 0}
                    </button>

                    <div className="text-yellow-400 font-medium text-sm flex items-center">
                      Pending Ads :
                    </div>
                    <button
                      onClick={() => navigateToAdsDirectory(selectedUser._id, selectedUser.username, 'pending')}
                      className="inline-flex items-center justify-center w-10 h-7 text-sm font-bold rounded bg-[#A36C12] text-white hover:bg-[#8a5a0f] transition-colors cursor-pointer"
                    >
                      {selectedUser.pending || 0}
                    </button>

                    <div className="text-yellow-400 font-medium text-sm flex items-center">
                      Rejected Ads :
                    </div>
                    <button
                      onClick={() => navigateToAdsDirectory(selectedUser._id, selectedUser.username, 'rejected')}
                      className="inline-flex items-center justify-center w-10 h-7 text-sm font-bold rounded bg-[#A30E0E] text-white hover:bg-[#8a0b0b] transition-colors cursor-pointer"
                    >
                      {selectedUser.rejected || 0}
                    </button>

                    <div className="text-yellow-400 font-medium text-sm flex items-center">
                      Mobile Number 2 (Optional) :
                    </div>
                    <div className="text-gray-100 text-sm">
                      {selectedUser.mobile2 || "-"}
                    </div>

                    <div className="text-yellow-400 font-medium text-sm flex items-center">
                      WhatsApp Number (Optional) :
                    </div>
                    <div className="text-gray-100 text-sm">
                      {selectedUser.whatsapp || "-"}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add User Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div
            className="absolute inset-0 bg-black bg-opacity-60"
            onClick={() => setShowModal(false)}
          ></div>
          <div className="relative bg-[#141519] rounded-lg w-full max-w-md p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold text-white">Add New User</h2>
              <button
                onClick={() => setShowModal(false)}
                className="text-gray-400 hover:text-white"
              >
                <FiX className="w-6 h-6" />
              </button>
            </div>
            
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">
                    First Name
                  </label>
                  <input
                    type="text"
                    value={formData.firstName}
                    onChange={(e) => handleInputChange("firstName", e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#1F2027] text-gray-200 focus:outline-none focus:ring-2 focus:ring-[#fde720]"
                  />
                  {formErrors.firstName && (
                    <p className="text-red-400 text-xs mt-1">{formErrors.firstName}</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">
                    Last Name
                  </label>
                  <input
                    type="text"
                    value={formData.lastName}
                    onChange={(e) => handleInputChange("lastName", e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#1F2027] text-gray-200 focus:outline-none focus:ring-2 focus:ring-[#fde720]"
                  />
                  {formErrors.lastName && (
                    <p className="text-red-400 text-xs mt-1">{formErrors.lastName}</p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">
                  Email
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleInputChange("email", e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#1F2027] text-gray-200 focus:outline-none focus:ring-2 focus:ring-[#fde720]"
                />
                {formErrors.email && (
                  <p className="text-red-400 text-xs mt-1">{formErrors.email}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">
                  Username
                </label>
                <input
                  type="text"
                  value={formData.username}
                  onChange={(e) => handleInputChange("username", e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#1F2027] text-gray-200 focus:outline-none focus:ring-2 focus:ring-[#fde720]"
                />
                {formErrors.username && (
                  <p className="text-red-400 text-xs mt-1">{formErrors.username}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">
                  Mobile Number
                </label>
                <input
                  type="text"
                  value={formData.mobile}
                  onChange={(e) => handleInputChange("mobile", e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#1F2027] text-gray-200 focus:outline-none focus:ring-2 focus:ring-[#fde720]"
                />
                {formErrors.mobile && (
                  <p className="text-red-400 text-xs mt-1">{formErrors.mobile}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">
                  Role
                </label>
                <select
                  value={formData.role}
                  onChange={(e) => handleInputChange("role", e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#1F2027] text-gray-200 focus:outline-none focus:ring-2 focus:ring-[#fde720]"
                >
                  <option value="Manager">Manager</option>
                  <option value="Admin">Admin</option>
                  <option value="Moderator">Moderator</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">
                  Password
                </label>
                <input
                  type="password"
                  value={formData.password}
                  onChange={(e) => handleInputChange("password", e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#1F2027] text-gray-200 focus:outline-none focus:ring-2 focus:ring-[#fde720]"
                />
                {formErrors.password && (
                  <p className="text-red-400 text-xs mt-1">{formErrors.password}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">
                  Confirm Password
                </label>
                <input
                  type="password"
                  value={formData.confirmPassword}
                  onChange={(e) => handleInputChange("confirmPassword", e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#1F2027] text-gray-200 focus:outline-none focus:ring-2 focus:ring-[#fde720]"
                />
                {formErrors.confirmPassword && (
                  <p className="text-red-400 text-xs mt-1">{formErrors.confirmPassword}</p>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => setShowModal(false)}
                className="px-4 py-2 text-gray-300 hover:text-white"
              >
                Cancel
              </button>
              <button
                onClick={handleAddUser}
                className="px-4 py-2 bg-[#fde720] text-black rounded-lg font-medium hover:bg-yellow-500"
              >
                Add User
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}