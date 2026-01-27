import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { 
  FiArrowLeft, 
  FiUser, 
  FiMail, 
  FiPhone, 
  FiCalendar, 
  FiCheck, 
  FiX, 
  FiEdit2, 
  FiTrash2,
  FiCheckSquare,
  FiAlertTriangle,
  FiXOctagon
} from "react-icons/fi";

export default function UserDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [adStats, setAdStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [formData, setFormData] = useState({
    username: "",
    email: "",
    mobile: "",
    isAdmin: false,
    isVerified: true,
    password: ""
  });

  useEffect(() => {
    const fetchUserData = async () => {
      try {
        setLoading(true);
        
        // Make the actual API call to get user details
        const response = await fetch(`https://bc.battiads.com/api/users/${id}`, {
          credentials: 'include' // Include cookies for authentication
        });
        
        if (!response.ok) {
          throw new Error('Failed to fetch user data');
        }
        
        const data = await response.json();
        
        // Set the user data
        setUser(data.user);
        
        // Set advertisement stats if available
        if (data.adStats) {
          setAdStats(data.adStats);
        }
        
        // Initialize the form data with the user's current values
        setFormData({
          username: data.user.username,
          email: data.user.email,
          mobile: data.user.mobile || '',
          isAdmin: data.user.isAdmin,
          isVerified: data.user.isVerified,
          password: ""
        });
        
        setLoading(false);
      } catch (err) {
        console.error('Error fetching user data:', err);
        setError(err.message || "Failed to fetch user data");
        setLoading(false);
      }
    };

    fetchUserData();
  }, [id]);

  const handleDelete = async () => {
    try {
      // Make the actual API call to delete the user
      const response = await fetch(`https://bc.battiads.com/api/users/${id}`, { 
        method: 'DELETE',
        credentials: 'include' // Include cookies for authentication
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to delete user');
      }
      
      setShowDeleteModal(false);
      navigate('/app/users');
    } catch (err) {
      console.error('Error deleting user:', err);
      setError(err.message || 'Failed to delete user. Please try again.');
    }
  };

  const handleUpdate = async () => {
    try {
      // Prepare the update data
      const updateData = {
        username: formData.username,
        email: formData.email,
        mobile: formData.mobile,
        isAdmin: formData.isAdmin,
        isVerified: formData.isVerified
      };
      
      // Only include password if a new one was provided
      if (formData.password) {
        updateData.password = formData.password;
      }
      
      // Make the actual API call to update the user
      const response = await fetch(`https://bc.battiads.com/api/users/${id}`, { 
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include', // Include cookies for authentication
        body: JSON.stringify(updateData)
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to update user');
      }
      
      // Get the updated user data
      const updatedUser = await response.json();
      
      // Update the local user state with the returned data
      setUser(updatedUser);
      
      setShowEditModal(false);
    } catch (err) {
      console.error('Error updating user:', err);
      setError(err.message || 'Failed to update user. Please try again.');
    }
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ 
      ...prev, 
      [field]: field === 'isAdmin' || field === 'isVerified' ? value === 'true' : value 
    }));
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#fde720]"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-500 text-white p-4 rounded-lg">
        {error}
      </div>
    );
  }

  if (!user) {
    return (
      <div className="text-white">User not found</div>
    );
  }

  return (
    <div className="space-y-6 text-gray-200 ml-4 mr-4 mt-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <button 
            onClick={() => navigate('/app/users')}
            className="p-2 rounded-lg hover:bg-gray-700"
          >
            <FiArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-white">User Details</h1>
            <p className="text-gray-400 text-sm mt-1">{user.isAdmin ? 'Admin User' : 'Advertiser'} Profile</p>
          </div>
        </div>
        
        <div className="flex space-x-2">
          <button
            onClick={() => setShowEditModal(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700"
          >
            <FiEdit2 /> Edit
          </button>
          <button
            onClick={() => setShowDeleteModal(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 text-white font-semibold hover:bg-red-700"
          >
            <FiTrash2 /> Delete
          </button>
        </div>
      </div>

      {/* User Info Card */}
      <div className="rounded-lg p-6 border border-gray-700" style={{ backgroundColor: '#1a1b20' }}>
        <div className="flex items-start space-x-6">
          {/* Avatar */}
          <div className="w-24 h-24 rounded-full overflow-hidden">
            {user.profilePicture ? (
              <img 
                src={user.profilePicture} 
                alt={user.username} 
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-[#fde720] flex items-center justify-center">
                <FiUser className="w-12 h-12 text-black" />
              </div>
            )}
          </div>
          
          {/* User Info */}
          <div className="flex-1">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center space-x-3">
                <h2 className="text-2xl font-bold text-white">{user.name || user.username}</h2>
                <span className={`px-3 py-1 text-xs font-medium rounded-full ${
                  user.isVerified 
                    ? "bg-green-500 text-white" 
                    : "bg-red-500 text-white"
                }`}>
                  {user.isVerified ? 'Active' : 'Inactive'}
                </span>
                {user.isAdmin && (
                  <span className="px-3 py-1 text-xs font-medium rounded-full bg-blue-500 text-white">
                    Admin
                  </span>
                )}
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
              <div className="space-y-3">
                <div className="flex items-center space-x-2">
                  <FiUser className="w-5 h-5 text-gray-400" />
                  <span className="text-gray-400">Username:</span>
                  <span className="text-white">{user.username}</span>
                </div>
                
                <div className="flex items-center space-x-2">
                  <FiMail className="w-5 h-5 text-gray-400" />
                  <span className="text-gray-400">Email:</span>
                  <span className="text-white">{user.email}</span>
                </div>
                
                <div className="flex items-center space-x-2">
                  <FiPhone className="w-5 h-5 text-gray-400" />
                  <span className="text-gray-400">Mobile:</span>
                  <span className="text-white">{user.mobile || 'Not set'}</span>
                </div>
              </div>
              
              <div className="space-y-3">
                <div className="flex items-center space-x-2">
                  <FiCalendar className="w-5 h-5 text-gray-400" />
                  <span className="text-gray-400">Join Date:</span>
                  <span className="text-white">{new Date(user.joinDate).toLocaleDateString()}</span>
                </div>
                
                <div className="flex items-center space-x-2">
                  <FiCheck className="w-5 h-5 text-gray-400" />
                  <span className="text-gray-400">Verified:</span>
                  <span className="text-white">{user.isVerified ? 'Yes' : 'No'}</span>
                </div>
                
                <div className="flex items-center space-x-2">
                  <FiUser className="w-5 h-5 text-gray-400" />
                  <span className="text-gray-400">Account Type:</span>
                  <span className="text-white">{user.isAdmin ? 'Admin' : 'Advertiser'}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      {/* Advertisements Stats for Advertisers */}
      {!user.isAdmin && adStats && (
        <div className="rounded-lg p-6 border border-gray-700" style={{ backgroundColor: '#1a1b20' }}>
          <h3 className="text-xl font-semibold text-white mb-4">Advertisement Statistics</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-lg p-4" style={{ backgroundColor: '#2a2b30' }}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-gray-300">Approved Ads</span>
                <div className="w-10 h-10 rounded-full bg-green-500 flex items-center justify-center">
                  <FiCheckSquare className="text-white" />
                </div>
              </div>
              <div className="text-2xl font-bold text-white">{adStats.approved}</div>
            </div>
            
            <div className="rounded-lg p-4" style={{ backgroundColor: '#2a2b30' }}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-gray-300">Pending Ads</span>
                <div className="w-10 h-10 rounded-full bg-yellow-500 flex items-center justify-center">
                  <FiAlertTriangle className="text-white" />
                </div>
              </div>
              <div className="text-2xl font-bold text-white">{adStats.pending}</div>
            </div>
            
            <div className="rounded-lg p-4" style={{ backgroundColor: '#2a2b30' }}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-gray-300">Rejected Ads</span>
                <div className="w-10 h-10 rounded-full bg-red-500 flex items-center justify-center">
                  <FiXOctagon className="text-white" />
                </div>
              </div>
              <div className="text-2xl font-bold text-white">{adStats.rejected}</div>
            </div>
          </div>
        </div>
      )}
      
      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="rounded-lg p-6 w-full max-w-md border border-gray-700" style={{ backgroundColor: '#1a1b20' }}>
            <h3 className="text-xl font-semibold text-white mb-4">Confirm Deletion</h3>
            <p className="text-gray-300 mb-6">
              Are you sure you want to delete this user? This action cannot be undone.
            </p>
            
            <div className="flex space-x-3">
              <button
                onClick={handleDelete}
                className="flex-1 bg-red-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-red-700"
              >
                Delete
              </button>
              <button
                onClick={() => setShowDeleteModal(false)}
                className="flex-1 px-4 py-2 rounded-lg font-semibold text-white hover:brightness-90 transition-colors"
                style={{ backgroundColor: '#2a2b30' }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
      
      {/* Edit User Modal */}
      {showEditModal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="rounded-lg p-6 w-full max-w-md border border-gray-700" style={{ backgroundColor: '#1a1b20' }}>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-semibold text-white">Edit User</h3>
              <button
                onClick={() => setShowEditModal(false)}
                className="text-gray-400 hover:text-white transition-colors"
              >
                <FiX className="w-5 h-5" />
              </button>
            </div>
            
            {/* Form */}
            <div className="space-y-4">
              {/* Username */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Username
                </label>
                <input
                  type="text"
                  value={formData.username}
                  onChange={(e) => handleInputChange('username', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#fde720] focus:border-transparent"
                  style={{ backgroundColor: '#2a2b30' }}
                />
              </div>
              
              {/* Email */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Email
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleInputChange('email', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#fde720] focus:border-transparent"
                  style={{ backgroundColor: '#2a2b30' }}
                />
              </div>
              
              {/* Mobile */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Mobile
                </label>
                <input
                  type="tel"
                  value={formData.mobile}
                  onChange={(e) => handleInputChange('mobile', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#fde720] focus:border-transparent"
                  style={{ backgroundColor: '#2a2b30' }}
                />
              </div>
              
              {/* Password (optional) */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Password (leave empty to keep current)
                </label>
                <input
                  type="password"
                  value={formData.password}
                  onChange={(e) => handleInputChange('password', e.target.value)}
                  placeholder="Enter new password"
                  className="w-full px-3 py-2 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#fde720] focus:border-transparent"
                  style={{ backgroundColor: '#2a2b30' }}
                />
              </div>
              
              {/* Role */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Role
                </label>
                <select
                  value={formData.isAdmin.toString()}
                  onChange={(e) => handleInputChange('isAdmin', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-[#fde720] focus:border-transparent"
                  style={{ backgroundColor: '#2a2b30' }}
                >
                  <option value="true">Admin</option>
                  <option value="false">Advertiser</option>
                </select>
              </div>
              
              {/* Status */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Status
                </label>
                <select
                  value={formData.isVerified.toString()}
                  onChange={(e) => handleInputChange('isVerified', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-[#fde720] focus:border-transparent"
                  style={{ backgroundColor: '#2a2b30' }}
                >
                  <option value="true">Active</option>
                  <option value="false">Inactive</option>
                </select>
              </div>
            </div>
            
            {/* Modal Footer */}
            <div className="flex space-x-3 mt-6">
              <button
                onClick={handleUpdate}
                className="flex-1 bg-[#fde720] text-black px-4 py-2 rounded-lg font-semibold hover:brightness-95 transition-all"
              >
                Save Changes
              </button>
              <button
                onClick={() => setShowEditModal(false)}
                className="flex-1 px-4 py-2 rounded-lg font-semibold text-white hover:brightness-90 transition-colors"
                style={{ backgroundColor: '#2a2b30' }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
