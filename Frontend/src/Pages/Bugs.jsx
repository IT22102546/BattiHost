import { useState, useEffect, useRef } from "react";
import { FaEye, FaCheck, FaTimes, FaTrash, FaChevronDown, FaSearch, FaTimes as FaTimesCircle } from "react-icons/fa";
import { GrDocumentTime } from "react-icons/gr";
import { BsDatabaseFillX } from "react-icons/bs";
import bugReport1 from "../assets/images/bug.jpg";

const API_BASE_URL = "https://bc.battiads.com/api"; // Adjust based on your backend URL

function StatusBadge({ status }) {
  const statusConfig = {
    'pending': { label: 'Pending', className: 'bg-[#FAA507] text-white' },
    'in_progress': { label: 'In Progress', className: 'bg-[#3b82f6] text-white' },
    'resolved': { label: 'Completed', className: 'bg-[#0D7F3B] text-white' }
  };

  const config = statusConfig[status] || { label: status, className: 'bg-[#EF4444] text-white' };

  return (
    <span
      className={`px-3 py-1 rounded-full text-xs font-semibold ${config.className}`}
    >
      {config.label}
    </span>
  );
}

function IconBtn({ icon, onClick, color, disabled = false }) {
  return (
    <button
      className={`p-2 rounded transition ${disabled ? 'opacity-50 cursor-not-allowed' : 'hover:bg-gray-800'} ${color}`}
      onClick={onClick}
      type="button"
      disabled={disabled}
    >
      {icon}
    </button>
  );
}

export default function Bugs() {
  const [viewModal, setViewModal] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [bugReports, setBugReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionDropdown, setActionDropdown] = useState(null);
  const [confirmModal, setConfirmModal] = useState({ show: false, type: '', bugId: null });
  const [enlargedImage, setEnlargedImage] = useState(null);

  // Fetch bug reports from API
  const fetchBugReports = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const token = localStorage.getItem('token'); // If you're using authentication
      const headers = {
        'Content-Type': 'application/json',
      };
      
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch(`${API_BASE_URL}/bugreports/list`, {
        method: 'GET',
        headers: headers,
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch bug reports: ${response.status}`);
      }

      const result = await response.json();
      
      if (result.success) {
        setBugReports(result.data);
      } else {
        throw new Error(result.message || 'Failed to fetch bug reports');
      }
    } catch (err) {
      console.error('Error fetching bug reports:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Update bug report status
  const updateBugStatus = async (bugId, status, resolutionNotes = '') => {
    try {
      const token = localStorage.getItem('token');
      const headers = {
        'Content-Type': 'application/json',
      };
      
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const updateData = { status };
      if (status === 'resolved' && resolutionNotes) {
        updateData.resolutionNotes = resolutionNotes;
      }

      const response = await fetch(`${API_BASE_URL}/bugreports/${bugId}/status`, {
        method: 'PUT',
        headers: headers,
        body: JSON.stringify(updateData),
      });

      if (!response.ok) {
        throw new Error(`Failed to update bug report: ${response.status}`);
      }

      const result = await response.json();
      
      if (result.success) {
        // Update local state
        setBugReports(prev => 
          prev.map(bug => 
            bug._id === bugId ? { ...bug, status, resolutionNotes } : bug
          )
        );
        return true;
      } else {
        throw new Error(result.message || 'Failed to update bug report');
      }
    } catch (err) {
      console.error('Error updating bug report:', err);
      setError(err.message);
      return false;
    }
  };

  // Delete bug report
// Delete bug report - WITH DEBUGGING
const deleteBugReport = async (bugId) => {
  try {
    console.log('Attempting to delete bug report:', bugId);
    
    const token = localStorage.getItem('token');
    const headers = {
      'Content-Type': 'application/json',
    };
    
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE_URL}/bugreports/${bugId}`, {
      method: 'DELETE',
      headers: headers,
    });

    console.log('Delete response status:', response.status);
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error('Delete failed with response:', errorText);
      throw new Error(`Failed to delete bug report: ${response.status}`);
    }

    const result = await response.json();
    console.log('Delete result:', result);
    
    if (result.success) {
      // Remove from local state
      setBugReports(prev => prev.filter(bug => bug._id !== bugId));
      return true;
    } else {
      throw new Error(result.message || 'Failed to delete bug report');
    }
  } catch (err) {
    console.error('Error deleting bug report:', err);
    setError(err.message);
    return false;
  }
};
  // Close dropdown when clicking outside or on escape
  useEffect(() => {
    function handleClickOutside(event) {
      if (!event.target.closest('.action-dropdown')) {
        setActionDropdown(null);
      }
    }

    function handleEscape(event) {
      if (event.key === 'Escape') {
        setActionDropdown(null);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  // Fetch bug reports on component mount
  useEffect(() => {
    fetchBugReports();
  }, []);

  const filteredBugs = bugReports.filter(
    (bug) =>
      (!search || 
       bug.description.toLowerCase().includes(search.toLowerCase()) || 
       bug.issue.toLowerCase().includes(search.toLowerCase()) ||
       bug.username.toLowerCase().includes(search.toLowerCase())) &&
      (!statusFilter || bug.status === statusFilter)
  );

  const handleApprove = async (bugId) => {
    const success = await updateBugStatus(bugId, 'resolved', 'Issue has been resolved');
    if (success) {
      setConfirmModal({ show: false, type: '', bugId: null });
      setActionDropdown(null);
    }
  };

  const handleReject = async (bugId) => {
    const success = await updateBugStatus(bugId, 'resolved', 'Issue marked as rejected');
    if (success) {
      setConfirmModal({ show: false, type: '', bugId: null });
      setActionDropdown(null);
    }
  };

  const handleDelete = async (bugId) => {
    const success = await deleteBugReport(bugId);
    if (success) {
      setConfirmModal({ show: false, type: '', bugId: null });
    }
  };

  const openConfirmModal = (type, bugId) => {
    setConfirmModal({ show: true, type, bugId });
    setActionDropdown(null);
  };

  // Get full image URL
 // Get full image URL - FIXED VERSION
const getImageUrl = (imagePath) => {
  console.log('Original image path:', imagePath); // Debug log
  
  if (!imagePath) {
    console.log('No image path provided, using fallback');
    return bugReport1;
  }
  
  // If it's already a full URL, return as is
  if (imagePath.startsWith('http')) {
    return imagePath;
  }
  
  // Handle different path formats
  let cleanPath = imagePath;
  
  // Remove leading slash if it causes double slashes
  if (cleanPath.startsWith('/')) {
    cleanPath = cleanPath.slice(1);
  }
  
  // Construct the URL - IMPORTANT: Use your actual domain
  const baseUrl = 'https://bc.battiads.com'; // Your actual domain
  const fullUrl = `${baseUrl}/${cleanPath}`;
  
  console.log('Constructed image URL:', fullUrl); // Debug log
  return fullUrl;
};

  if (loading) {
    return (
      <div className="p-8 min-h-screen text-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-yellow-500 mx-auto mb-4"></div>
          <p>Loading bug reports...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 min-h-screen text-gray-100 flex items-center justify-center">
        <div className="text-center text-red-400">
          <p>Error loading bug reports: {error}</p>
          <button 
            onClick={fetchBugReports}
            className="mt-4 px-4 py-2 bg-yellow-500 text-black rounded hover:bg-yellow-600"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 min-h-screen text-gray-100 ml-4 mr-4 mt-4">
      <h1 className="text-2xl font-bold mb-1">Bug Reports</h1>
      <p className="text-sm text-gray-400 mb-6">
        Monitor key metrics, optimize workflows, and drive business growth
      </p>
      
      <h2 className="text-lg font-semibold mb-2">Bug Report Table</h2>
      
      <div className="flex items-center justify-between mb-4">
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Search for..."
            className="bg-[#1F2027] border border-gray-800 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-500"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ width: 180 }}
          />
          <select
            className="bg-[#1F2027] border border-gray-800 rounded-lg px-3 py-2 text-sm text-[#f7d103] focus:outline-none focus:text-white"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Status</option>
            <option value="pending">Pending</option>
            <option value="in_progress">In Progress</option>
            <option value="resolved">Completed</option>
          </select>
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="text-gray-400">
              <th className="px-4 py-3 font-medium text-left">
                <input type="checkbox" className="rounded" />
              </th>
              <th className="px-4 py-3 font-medium text-left">Report ID</th>
              <th className="px-4 py-3 font-medium text-left">Issue Type</th>
              <th className="px-4 py-3 font-medium text-left">Description</th>
              <th className="px-4 py-3 font-medium text-left">User Contact</th>
              <th className="px-4 py-3 font-medium text-left">Status</th>
              <th className="px-4 py-3 font-medium text-left">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredBugs.length === 0 ? (
              <tr>
                <td colSpan="7" className="px-4 py-8 text-center text-gray-400">
                  No bug reports found
                </td>
              </tr>
            ) : (
              filteredBugs.map((bug, idx) => (
                <tr key={bug._id} className={`hover:bg-gray-800 ${idx % 2 === 0 ? 'bg-[#1F2027]' : 'bg-[#0F0F0F]'}`}>
                  <td className="px-4 py-3">
                    <input type="checkbox" className="rounded" />
                  </td>
                  <td className="px-4 py-3">#{bug._id.slice(-6)}</td>
                  <td className="px-4 py-3">{bug.issue}</td>
                  <td className="px-4 py-3 max-w-xs truncate">{bug.description}</td>
                  <td className="px-4 py-3">{bug.contactNumber}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={bug.status} />
                  </td>
                  <td className="px-4 py-3 flex gap-2 relative">
                    <IconBtn
                      icon={<FaEye size={18} color="#3b82f6" />}
                      onClick={() => setViewModal(bug)}
                    />
                    
                    {/* Always show approve/reject button but disable for non-pending status */}
                    <div className="relative action-dropdown">
                      <button
                        className={`p-2 rounded transition flex items-center gap-1 ${
                          bug.status === 'pending' 
                            ? 'hover:bg-gray-800 cursor-pointer' 
                            : 'cursor-not-allowed opacity-50'
                        }`}
                        onClick={(e) => {
                          if (bug.status === 'pending') {
                            e.stopPropagation();
                            setActionDropdown(actionDropdown === bug._id ? null : bug._id);
                          }
                        }}
                        disabled={bug.status !== 'pending'}
                      >
                        <GrDocumentTime size={18} color={bug.status === 'pending' ? "#10b981" : "#6b7280"} />
                        <FaChevronDown size={12} color={bug.status === 'pending' ? "#10b981" : "#6b7280"} />
                      </button>
                      
                      {actionDropdown === bug._id && bug.status === 'pending' && (
                        <div className="absolute top-full left-0 mt-1 bg-black rounded-lg shadow-lg z-50 min-w-[120px]">
                          <button
                            className="w-full px-4 py-2 text-left hover:bg-gray-700 text-white flex items-center gap-2 rounded-t-lg"
                            onClick={(e) => {
                              e.stopPropagation();
                              openConfirmModal('approve', bug._id);
                            }}
                          >
                            <FaCheck size={14} className="text-[#FAD007] border border-[#FAD007] rounded-full p-1" />
                            Approve
                          </button>
                          <button
                            className="w-full px-4 py-2 text-left hover:bg-gray-700 text-white flex items-center gap-2 rounded-b-lg"
                            onClick={(e) => {
                              e.stopPropagation();
                              openConfirmModal('reject', bug._id);
                            }}
                          >
                            <FaTimes size={14} className="text-[#FAD007] border border-[#FAD007] rounded-full p-1" />
                            Reject
                          </button>
                        </div>
                      )}
                    </div>
                    
                    <IconBtn
                      icon={<FaTrash size={18} color="#ef4444" />}
                      onClick={() => openConfirmModal('delete', bug._id)}
                    />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* View Bug Report Modal */}
      {viewModal && (
        <div className="fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black bg-opacity-60" onClick={() => setViewModal(null)}></div>
          <div className="fixed right-0 top-0 h-full w-full max-w-xl bg-[#141519] flex flex-col">
            <div className="flex justify-between items-center p-6 border-b border-gray-800">
              <h2 className="text-lg font-semibold">View Bug Report</h2>
              <button onClick={() => setViewModal(null)} className="text-gray-400 hover:text-gray-200 text-xl">&times;</button>
            </div>
            <div className="bg-black m-6 p-6 rounded-lg w-full max-w-lg mx-auto">
              <div className="border-b border-gray-800 mb-4">
                <h3 className="text-base font-semibold text-gray-100 mb-2">Bug Report Information</h3>
              </div>
              <div className="grid grid-cols-2 gap-y-5 gap-x-2 items-start">
                <div className="text-[#f7d103] font-medium text-sm flex items-center">Username :</div>
                <div className="text-gray-100 text-sm">{viewModal.username}</div>

                <div className="text-[#f7d103] font-medium text-sm flex items-center">Issue Type :</div>
                <div className="text-gray-100 text-sm">{viewModal.issue}</div>

                <div className="text-[#f7d103] font-medium text-sm flex items-center">Description :</div>
                <div className="text-gray-100 text-sm">{viewModal.description}</div>

                <div className="text-[#f7d103] font-medium text-sm flex items-center">User Contact :</div>
                <div className="text-gray-100 text-sm">{viewModal.contactNumber}</div>

                <div className="text-[#f7d103] font-medium text-sm flex items-center">Status :</div>
                <div><StatusBadge status={viewModal.status} /></div>

                {viewModal.resolutionNotes && (
                  <>
                    <div className="text-[#f7d103] font-medium text-sm flex items-start mt-2">Resolution Notes :</div>
                    <div className="text-gray-100 text-sm">{viewModal.resolutionNotes}</div>
                  </>
                )}

                <div className="text-[#f7d103] font-medium text-sm flex items-start mt-2">Images :</div>
                <div className="flex gap-2 flex-wrap">
                  {viewModal.images && viewModal.images.length > 0 ? (
                    viewModal.images.map((image, idx) => (
                      <div key={idx} className="relative w-16 h-12 group cursor-pointer">
                        <img 
                          src={getImageUrl(image)} 
                          alt={`Bug report ${idx + 1}`} 
                          className="w-16 h-12 object-cover rounded" 
                          onError={(e) => {
                            e.target.src = bugReport1; // Fallback image
                          }}
                        />
                        <div 
                          className="absolute inset-0 bg-black bg-opacity-50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity rounded"
                          onClick={() => setEnlargedImage(getImageUrl(image))}
                        >
                          <FaEye className="text-white" />
                        </div>
                      </div>
                    ))
                  ) : (
                    <span className="text-gray-400 text-sm">No images</span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modals */}
      {confirmModal.show && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black bg-opacity-60" onClick={() => setConfirmModal({ show: false, type: '', bugId: null })}></div>
          <div className="bg-[#141518] rounded-lg p-6 max-w-md w-full mx-4 relative z-10">
            <div className="text-center">
              <div className="mb-4">
                {confirmModal.type === 'delete' ? (
                  <div className="w-16 h-16 mx-auto border-2 border-[#D32728] rounded-full flex items-center justify-center mb-4">
                    <FaTimes className="w-8 h-8 text-[#D32728]" />
                  </div>
                ) : confirmModal.type === 'approve' ? (
                  <div className="w-16 h-16 mx-auto bg-[#FAD007] rounded-full flex items-center justify-center mb-4">
                    <FaCheck className="w-8 h-8 text-[#141518]" />
                  </div>
                ) : (
                  <div className="w-16 h-16 mx-auto flex items-center justify-center mb-4">
                    <BsDatabaseFillX className="w-12 h-12 text-[#FAD007]" />
                  </div>
                )}
              </div>
              
              <h3 className="text-lg font-semibold text-gray-100 mb-2">Are you sure?</h3>
              
              <p className="text-gray-400 mb-6">
                {confirmModal.type === 'delete' 
                  ? "Do you really want to delete this bug report? This process cannot be undone."
                  : confirmModal.type === 'approve'
                  ? "Do you really want to mark this bug as resolved? Once approved, the status will be updated."
                  : "Do you really want to reject this bug report? Once rejected, the status will be updated."
                }
              </p>
              
              <div className="flex gap-3 justify-center">
                <button
                  className="px-6 py-2 rounded bg-gray-600 text-gray-200 hover:bg-gray-700"
                  onClick={() => setConfirmModal({ show: false, type: '', bugId: null })}
                >
                  Cancel
                </button>
                <button
                  className={`px-6 py-2 rounded font-semibold ${
                    confirmModal.type === 'delete' 
                      ? "bg-[#D32728] text-white hover:bg-red-700"
                      : confirmModal.type === 'approve'
                      ? "bg-[#FAD007] text-gray-900 hover:brightness-90"
                      : "bg-[#FAD007] text-gray-900 hover:brightness-90"
                  }`}
                  onClick={() => {
                    if (confirmModal.type === 'delete') {
                      handleDelete(confirmModal.bugId);
                    } else if (confirmModal.type === 'approve') {
                      handleApprove(confirmModal.bugId);
                    } else {
                      handleReject(confirmModal.bugId);
                    }
                  }}
                >
                  {confirmModal.type === 'delete' ? 'Delete' : confirmModal.type === 'approve' ? 'Approve' : 'Reject'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Enlarged Image Modal */}
      {enlargedImage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black bg-opacity-90" onClick={() => setEnlargedImage(null)}></div>
          <div className="relative z-10 max-w-4xl max-h-[90vh] w-auto h-auto">
            <button 
              className="absolute -top-10 right-0 text-white hover:text-gray-300" 
              onClick={() => setEnlargedImage(null)}
            >
              <FaTimesCircle size={24} />
            </button>
            <img 
              src={enlargedImage} 
              alt="Enlarged view" 
              className="max-w-full max-h-[80vh] object-contain rounded shadow-2xl" 
              onError={(e) => {
                e.target.src = bugReport1; // Fallback image
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}