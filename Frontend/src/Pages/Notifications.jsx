import { useState, useEffect } from "react";
import { FaEye, FaEdit, FaTrash, FaLink, FaCalendarAlt, FaFilter, FaBell, FaPlus, FaSearch, FaImage, FaExternalLinkAlt, FaBars, FaTimes } from "react-icons/fa";

function StatusBadge({ status }) {
    const getStatusColor = (status) => {
        switch (status) {
            case "Active":
                return "bg-green-700 text-green-100";
            case "Inactive":
                return "bg-yellow-700 text-yellow-100";
            case "Expired":
                return "bg-red-700 text-red-100";
            default:
                return "bg-gray-700 text-gray-100";
        }
    };

    return (
        <span className={`px-2 py-1 rounded-full text-xs font-semibold ${getStatusColor(status)}`}>
            {status}
        </span>
    );
}

function PriorityBadge({ priority }) {
    const getPriorityColor = (priority) => {
        switch (priority) {
            case "Critical":
                return "bg-red-600 text-white animate-pulse";
            case "High":
                return "bg-orange-600 text-white";
            case "Medium":
                return "bg-blue-600 text-white";
            case "Low":
                return "bg-gray-600 text-white";
            default:
                return "bg-gray-700 text-gray-100";
        }
    };

    return (
        <span className={`px-2 py-1 rounded-full text-xs font-semibold ${getPriorityColor(priority)}`}>
            {priority}
        </span>
    );
}

function IconBtn({ icon, onClick, color, title, size = "md" }) {
    const sizeClasses = {
        sm: "p-1",
        md: "p-2",
        lg: "p-3"
    };

    return (
        <button
            className={`${sizeClasses[size]} rounded hover:bg-gray-800 transition ${color}`}
            onClick={onClick}
            type="button"
            title={title}
        >
            {icon}
        </button>
    );
}

export default function CommonNotifications() {
    // State for notifications data
    const [notifications, setNotifications] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    
    // Filter states
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("");
    const [categoryFilter, setCategoryFilter] = useState("");
    const [priorityFilter, setPriorityFilter] = useState("");
    
    // Modal states
    const [viewModal, setViewModal] = useState(null);
    const [addModal, setAddModal] = useState(false);
    const [editModal, setEditModal] = useState(null);
    const [imageViewModal, setImageViewModal] = useState(null);
    
    // Mobile responsive states
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [isMobile, setIsMobile] = useState(false);
    
    // Form data
    const [formData, setFormData] = useState({
        title: "",
        description: "",
        linkType: "none",
        externalLink: "",
        internalLink: "",
        target: "_blank",
        startDate: new Date().toISOString().split('T')[0],
        endDate: "",
        status: "Active",
        priority: "Medium",
        category: "General",
        isPublished: true
    });
    
    const [imageFile, setImageFile] = useState(null);
    const [imagePreview, setImagePreview] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    // Check if mobile on mount and resize
    useEffect(() => {
        const checkIfMobile = () => {
            setIsMobile(window.innerWidth < 768);
        };
        
        checkIfMobile();
        window.addEventListener('resize', checkIfMobile);
        
        return () => window.removeEventListener('resize', checkIfMobile);
    }, []);

    // Fetch notifications
    const fetchNotifications = async () => {
        try {
            setLoading(true);
            setError("");
            
            const queryParams = new URLSearchParams();
            
            if (statusFilter) queryParams.append("status", statusFilter);
            if (categoryFilter) queryParams.append("category", categoryFilter);
            if (priorityFilter) queryParams.append("priority", priorityFilter);
            if (search) queryParams.append("search", search);
            
            const response = await fetch(`https://bc.battiads.com/api/notifications?${queryParams}`);
            const result = await response.json();
            
            if (result.success) {
                setNotifications(result.data);
            } else {
                setError(result.message || "Failed to fetch notifications");
            }
        } catch (error) {
            setError("Failed to load notifications. Please try again.");
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchNotifications();
    }, [statusFilter, categoryFilter, priorityFilter]);

    // Handle search with debounce
    useEffect(() => {
        const timer = setTimeout(() => {
            if (search) {
                fetchNotifications();
            }
        }, 500);

        return () => clearTimeout(timer);
    }, [search]);

    const handleInputChange = (field, value) => {
        setFormData(prev => ({ ...prev, [field]: value }));
    };

    const handleImageChange = (e) => {
        const file = e.target.files[0];
        setImageFile(file);
        
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setImagePreview(reader.result);
            };
            reader.readAsDataURL(file);
        } else {
            setImagePreview(null);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        setError("");

        try {
            const formDataToSend = new FormData();
            
            // Add all form fields
            Object.keys(formData).forEach(key => {
                if (formData[key] !== null && formData[key] !== undefined) {
                    // Convert boolean to string for FormData
                    if (typeof formData[key] === 'boolean') {
                        formDataToSend.append(key, formData[key].toString());
                    } else {
                        formDataToSend.append(key, formData[key]);
                    }
                }
            });
            
            // Add image if exists
            if (imageFile) {
                formDataToSend.append("image", imageFile);
            }

            const url = editModal 
                ? `https://bc.battiads.com/api/notifications/${editModal._id}`
                : "https://bc.battiads.com/api/notifications";
            
            const method = editModal ? "PUT" : "POST";
            
            const response = await fetch(url, {
                method,
                body: formDataToSend
            });

            const result = await response.json();
            
            if (!response.ok || !result.success) {
                throw new Error(result.message || "Failed to save notification");
            }

            // Reset form and refresh
            resetForm();
            fetchNotifications();
            
            // Show success message
            alert(`Notification ${editModal ? 'updated' : 'created'} successfully!`);
        } catch (error) {
            setError(error.message);
            alert(`Error: ${error.message}`);
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Are you sure you want to delete this notification?")) return;
        
        try {
            const response = await fetch(`https://bc.battiads.com/api/notifications/${id}`, {
                method: "DELETE"
            });
            
            const result = await response.json();
            
            if (!response.ok || !result.success) {
                throw new Error(result.message || "Failed to delete notification");
            }
            
            fetchNotifications();
            alert("Notification deleted successfully!");
        } catch (error) {
            alert(`Error: ${error.message}`);
        }
    };

    const handleEdit = (notification) => {
        setEditModal(notification);
        setFormData({
            title: notification.title,
            description: notification.description,
            linkType: notification.linkType || "none",
            externalLink: notification.externalLink || "",
            internalLink: notification.internalLink || "",
            target: notification.target || "_blank",
            startDate: new Date(notification.startDate).toISOString().split('T')[0],
            endDate: new Date(notification.endDate).toISOString().split('T')[0],
            status: notification.status,
            priority: notification.priority || "Medium",
            category: notification.category || "General",
            isPublished: notification.isPublished !== false
        });
        
        // Set image preview
        if (notification.image) {
            setImagePreview(getImageUrl(notification.image));
        } else {
            setImagePreview(null);
        }
        
        setAddModal(true);
    };

    const handleStatusChange = async (id, newStatus) => {
        try {
            const response = await fetch(`https://bc.battiads.com/api/notifications/${id}/status`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ status: newStatus })
            });
            
            const result = await response.json();
            
            if (!response.ok || !result.success) {
                throw new Error(result.message || "Failed to update status");
            }
            
            fetchNotifications();
            alert(`Status updated to ${newStatus}`);
        } catch (error) {
            alert(`Error: ${error.message}`);
        }
    };

    const resetForm = () => {
        setFormData({
            title: "",
            description: "",
            linkType: "none",
            externalLink: "",
            internalLink: "",
            target: "_blank",
            startDate: new Date().toISOString().split('T')[0],
            endDate: "",
            status: "Active",
            priority: "Medium",
            category: "General",
            isPublished: true
        });
        setImageFile(null);
        setImagePreview(null);
        setEditModal(null);
        setAddModal(false);
        setIsMobileMenuOpen(false);
    };

    const getImageUrl = (filename) => {
        return `https://bc.battiads.com/uploads/notifications/${filename}`;
    };

    const formatDate = (dateString) => {
        const date = new Date(dateString);
        return date.toLocaleDateString("en-US", {
            year: "numeric",
            month: "short",
            day: "numeric"
        });
    };

    const getDisplayLink = (notification) => {
        if (notification.linkType === "external") {
            return notification.externalLink || "No link";
        } else if (notification.linkType === "internal") {
            return notification.internalLink || "No link";
        }
        return "No link";
    };

    const closeAddModal = () => {
        resetForm();
    };

    // Filter options
    const statusOptions = ["All", "Active", "Inactive", "Expired"];
    const categoryOptions = ["All", "General", "Promotional", "System", "Update", "Alert", "Maintenance"];
    const priorityOptions = ["All", "Critical", "High", "Medium", "Low"];

    return (
        <div className="p-4 md:p-8 min-h-screen text-gray-100">
            {/* Mobile Header */}
            <div className="md:hidden flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                    <button
                        onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                        className="p-2 rounded-lg bg-gray-800 hover:bg-gray-700"
                    >
                        {isMobileMenuOpen ? <FaTimes size={20} /> : <FaBars size={20} />}
                    </button>
                    <h1 className="text-xl font-bold flex items-center gap-2">
                        <FaBell className="text-yellow-500" />
                        <span className="truncate">Notifications</span>
                    </h1>
                </div>
                <button
                    className="bg-[#FAD007] text-gray-900 font-semibold px-4 py-2 rounded-lg shadow flex items-center gap-2 hover:brightness-90 text-sm"
                    onClick={() => {
                        setEditModal(null);
                        resetForm();
                        setAddModal(true);
                    }}
                >
                    <FaPlus />
                    <span className="hidden sm:inline">Add New</span>
                </button>
            </div>

            {/* Desktop Header */}
            <div className="hidden md:block mb-6">
                <h1 className="text-2xl font-bold mb-1 flex items-center gap-2">
                    <FaBell className="text-yellow-500" />
                    Common Notifications
                </h1>
                <p className="text-sm text-gray-400">
                    Manage important announcements and updates for all users
                </p>
            </div>
            
            {error && (
                <div className="bg-red-800 text-red-100 p-3 rounded mb-4 text-sm">
                    {error}
                </div>
            )}
            
            {/* Mobile Filters Menu */}
            {isMobileMenuOpen && (
                <div className="md:hidden mb-4 bg-gray-900 rounded-lg p-4 space-y-3">
                    <div className="relative">
                        <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                        <input
                            type="text"
                            placeholder="Search notifications..."
                            className="w-full bg-gray-800 border border-gray-700 rounded-lg pl-10 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-500"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>
                    
                    <select
                        className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-500"
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                    >
                        <option value="">All Status</option>
                        {statusOptions.slice(1).map(status => (
                            <option key={status} value={status}>{status}</option>
                        ))}
                    </select>
                    
                    <select
                        className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-500"
                        value={categoryFilter}
                        onChange={(e) => setCategoryFilter(e.target.value)}
                    >
                        <option value="">All Categories</option>
                        {categoryOptions.slice(1).map(category => (
                            <option key={category} value={category}>{category}</option>
                        ))}
                    </select>
                    
                    <select
                        className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-500"
                        value={priorityFilter}
                        onChange={(e) => setPriorityFilter(e.target.value)}
                    >
                        <option value="">All Priorities</option>
                        {priorityOptions.slice(1).map(priority => (
                            <option key={priority} value={priority}>{priority}</option>
                        ))}
                    </select>
                </div>
            )}
            
            {/* Desktop Filters and Actions */}
            <div className="hidden md:flex items-center justify-between mb-6">
                <div className="flex flex-wrap gap-2">
                    <div className="relative">
                        <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                        <input
                            type="text"
                            placeholder="Search notifications..."
                            className="bg-[#1F2027] border border-gray-800 rounded-lg pl-10 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-500"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            style={{ width: 250 }}
                        />
                    </div>
                    
                    <select
                        className="bg-[#1F2027] border border-gray-800 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-500"
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                    >
                        <option value="">All Status</option>
                        {statusOptions.slice(1).map(status => (
                            <option key={status} value={status}>{status}</option>
                        ))}
                    </select>
                    
                    <select
                        className="bg-[#1F2027] border border-gray-800 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-500"
                        value={categoryFilter}
                        onChange={(e) => setCategoryFilter(e.target.value)}
                    >
                        <option value="">All Categories</option>
                        {categoryOptions.slice(1).map(category => (
                            <option key={category} value={category}>{category}</option>
                        ))}
                    </select>
                    
                    <select
                        className="bg-[#1F2027] border border-gray-800 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-500"
                        value={priorityFilter}
                        onChange={(e) => setPriorityFilter(e.target.value)}
                    >
                        <option value="">All Priorities</option>
                        {priorityOptions.slice(1).map(priority => (
                            <option key={priority} value={priority}>{priority}</option>
                        ))}
                    </select>
                </div>
                
                <button
                    className="bg-[#FAD007] text-gray-900 font-semibold px-5 py-2 rounded-lg shadow flex items-center gap-2 hover:brightness-90"
                    onClick={() => {
                        setEditModal(null);
                        resetForm();
                        setAddModal(true);
                    }}
                >
                    <FaPlus />
                    Add New Notification
                </button>
            </div>

            {loading ? (
                <div className="text-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-yellow-500 mx-auto"></div>
                    <p className="mt-2 text-gray-400">Loading notifications...</p>
                </div>
            ) : notifications.length === 0 ? (
                <div className="text-center py-12 bg-[#1F2027] rounded-lg border border-gray-800">
                    <FaBell className="text-4xl text-gray-600 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-gray-300 mb-2">No Notifications Found</h3>
                    <p className="text-gray-500 mb-4">Create your first notification to get started</p>
                    <button
                        className="bg-[#FAD007] text-gray-900 font-semibold px-4 py-2 rounded-lg shadow hover:brightness-90"
                        onClick={() => {
                            setEditModal(null);
                            resetForm();
                            setAddModal(true);
                        }}
                    >
                        Create Notification
                    </button>
                </div>
            ) : isMobile ? (
                // Mobile View - Card Layout
                <div className="space-y-3 md:hidden">
                    {notifications.map((notification) => (
                        <div
                            key={notification._id}
                            className="bg-gray-900 rounded-lg border border-gray-800 p-3 hover:bg-gray-800 transition"
                        >
                            <div className="flex items-start gap-3">
                                {/* Image */}
                                <div className="flex-shrink-0">
                                    {notification.imageUrl ? (
                                        <img
                                            src={notification.imageUrl}
                                            alt="Notification"
                                            className="w-16 h-16 object-cover rounded cursor-pointer hover:opacity-90"
                                            onClick={() => setImageViewModal(notification)}
                                        />
                                    ) : (
                                        <div className="w-16 h-16 bg-gray-800 rounded flex items-center justify-center">
                                            <FaImage className="text-gray-500" />
                                        </div>
                                    )}
                                </div>
                                
                                <div className="flex-1 min-w-0">
                                    <div className="flex justify-between items-start">
                                        <h3 className="font-semibold text-white truncate">
                                            {notification.title}
                                        </h3>
                                        <div className="flex items-center gap-1">
                                            <PriorityBadge priority={notification.priority} />
                                            <StatusBadge status={notification.status} />
                                        </div>
                                    </div>
                                    
                                    <p className="text-gray-300 text-sm line-clamp-2 mt-1">
                                        {notification.description}
                                    </p>
                                    
                                    <div className="flex items-center justify-between mt-2">
                                        <div className="text-xs text-gray-400">
                                            <span className="capitalize">{notification.category}</span>
                                            {notification.linkType !== "none" && (
                                                <span className="ml-2 text-blue-400">• Link</span>
                                            )}
                                        </div>
                                        <div className="text-xs text-gray-500">
                                            {formatDate(notification.startDate)}
                                        </div>
                                    </div>
                                    
                                    <div className="flex items-center justify-between mt-3">
                                        <div className="flex gap-1">
                                            <IconBtn
                                                icon={<FaEye size={14} color="#3b82f6" />}
                                                onClick={() => setViewModal(notification)}
                                                title="View"
                                                size="sm"
                                            />
                                            <IconBtn
                                                icon={<FaEdit size={14} color="#facc15" />}
                                                onClick={() => handleEdit(notification)}
                                                title="Edit"
                                                size="sm"
                                            />
                                            <IconBtn
                                                icon={<FaTrash size={14} color="#ef4444" />}
                                                onClick={() => handleDelete(notification._id)}
                                                title="Delete"
                                                size="sm"
                                            />
                                        </div>
                                        <select
                                            className="bg-gray-800 border border-gray-700 rounded px-2 py-1 text-xs"
                                            value={notification.status}
                                            onChange={(e) => handleStatusChange(notification._id, e.target.value)}
                                            onClick={(e) => e.stopPropagation()}
                                        >
                                            <option value="Active">Active</option>
                                            <option value="Inactive">Inactive</option>
                                            <option value="Expired">Expired</option>
                                        </select>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                // Desktop View - Table Layout
                <div className="overflow-x-auto rounded-lg border border-gray-800 hidden md:block">
                    <table className="min-w-full text-sm">
                        <thead>
                            <tr className="text-gray-400 bg-[#1F2027]">
                                <th className="px-4 py-3 font-medium text-left">Image</th>
                                <th className="px-4 py-3 font-medium text-left">Title</th>
                                <th className="px-4 py-3 font-medium text-left">Category</th>
                                <th className="px-4 py-3 font-medium text-left">Priority</th>
                                <th className="px-4 py-3 font-medium text-left">Status</th>
                                <th className="px-4 py-3 font-medium text-left">Dates</th>
                                <th className="px-4 py-3 font-medium text-left">Link</th>
                                <th className="px-4 py-3 font-medium text-left">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {notifications.map((notification) => (
                                <tr 
                                    key={notification._id} 
                                    className="hover:bg-gray-800 border-b border-gray-800"
                                >
                                    <td className="px-4 py-3">
                                        {notification.imageUrl ? (
                                            <img
                                                src={notification.imageUrl}
                                                alt="Notification"
                                                className="w-12 h-12 object-cover rounded cursor-pointer hover:opacity-90"
                                                onClick={() => setImageViewModal(notification)}
                                            />
                                        ) : (
                                            <div className="w-12 h-12 bg-gray-800 rounded flex items-center justify-center">
                                                <FaImage className="text-gray-500" />
                                            </div>
                                        )}
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="font-medium text-white">{notification.title}</div>
                                        <div className="text-xs text-gray-400 truncate max-w-xs">
                                            {notification.description.substring(0, 50)}...
                                        </div>
                                    </td>
                                    <td className="px-4 py-3">
                                        <span className="capitalize px-2 py-1 bg-gray-800 rounded text-xs">
                                            {notification.category}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3">
                                        <PriorityBadge priority={notification.priority} />
                                    </td>
                                    <td className="px-4 py-3">
                                        <StatusBadge status={notification.status} />
                                    </td>
                                    <td className="px-4 py-3 text-xs text-gray-400">
                                        <div className="flex flex-col">
                                            <span>Start: {formatDate(notification.startDate)}</span>
                                            <span>End: {formatDate(notification.endDate)}</span>
                                        </div>
                                    </td>
                                    <td className="px-4 py-3">
                                        {notification.linkType !== "none" ? (
                                            <a
                                                href={getDisplayLink(notification)}
                                                target={notification.target}
                                                rel="noopener noreferrer"
                                                className="text-blue-400 hover:text-blue-300 flex items-center gap-1 text-sm"
                                                onClick={(e) => e.stopPropagation()}
                                            >
                                                <FaExternalLinkAlt />
                                                Link
                                            </a>
                                        ) : (
                                            <span className="text-gray-500 text-sm">No link</span>
                                        )}
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="flex gap-2">
                                            <IconBtn
                                                icon={<FaEye size={18} color="#3b82f6" />}
                                                onClick={() => setViewModal(notification)}
                                                title="View"
                                            />
                                            <IconBtn
                                                icon={<FaEdit size={18} color="#facc15" />}
                                                onClick={() => handleEdit(notification)}
                                                title="Edit"
                                            />
                                            <IconBtn
                                                icon={<FaTrash size={18} color="#ef4444" />}
                                                onClick={() => handleDelete(notification._id)}
                                                title="Delete"
                                            />
                                            <select
                                                className="bg-gray-800 border border-gray-700 rounded px-2 py-1 text-xs"
                                                value={notification.status}
                                                onChange={(e) => handleStatusChange(notification._id, e.target.value)}
                                                onClick={(e) => e.stopPropagation()}
                                            >
                                                <option value="Active">Active</option>
                                                <option value="Inactive">Inactive</option>
                                                <option value="Expired">Expired</option>
                                            </select>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* View Notification Modal - Responsive */}
            {viewModal && (
                <div className="fixed inset-0 z-50">
                    <div className="absolute inset-0 bg-black bg-opacity-60" onClick={() => setViewModal(null)}></div>
                    <div className="fixed right-0 top-0 h-full w-full md:max-w-xl bg-[#141519] flex flex-col">
                        <div className="flex justify-between items-center p-4 md:p-6 border-b border-gray-800">
                            <h2 className="text-lg font-semibold">Notification Details</h2>
                            <button 
                                onClick={() => setViewModal(null)} 
                                className="text-gray-400 hover:text-gray-200 text-xl"
                            >
                                &times;
                            </button>
                        </div>
                        <div className="flex-1 overflow-y-auto p-4 md:p-6">
                            <div className="bg-black rounded-lg border border-gray-800 p-4 md:p-6">
                                {viewModal.imageUrl && (
                                    <div className="mb-4 md:mb-6 text-center">
                                        <img
                                            src={viewModal.imageUrl}
                                            alt="Notification"
                                            className="max-w-full max-h-48 md:max-h-64 object-contain rounded-lg mx-auto cursor-pointer"
                                            onClick={() => setImageViewModal(viewModal)}
                                        />
                                    </div>
                                )}
                                
                                <div className="space-y-4 md:space-y-6">
                                    <div>
                                        <h3 className="text-xl font-bold text-white mb-2">{viewModal.title}</h3>
                                        <p className="text-gray-300 whitespace-pre-line bg-gray-900 p-3 md:p-4 rounded text-sm md:text-base">
                                            {viewModal.description}
                                        </p>
                                    </div>
                                    
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4 pt-4 md:pt-6 border-t border-gray-800">
                                        <div className="text-yellow-500 font-medium text-sm md:text-base">Category:</div>
                                        <div className="text-gray-300 capitalize text-sm md:text-base">{viewModal.category}</div>
                                        
                                        <div className="text-yellow-500 font-medium text-sm md:text-base">Priority:</div>
                                        <div><PriorityBadge priority={viewModal.priority} /></div>
                                        
                                        <div className="text-yellow-500 font-medium text-sm md:text-base">Status:</div>
                                        <div><StatusBadge status={viewModal.status} /></div>
                                        
                                        <div className="text-yellow-500 font-medium text-sm md:text-base">Published:</div>
                                        <div className="text-gray-300 text-sm md:text-base">
                                            {viewModal.isPublished ? 'Yes' : 'No'}
                                        </div>
                                        
                                        <div className="text-yellow-500 font-medium text-sm md:text-base">Start Date:</div>
                                        <div className="text-gray-300 text-sm md:text-base">
                                            {formatDate(viewModal.startDate)}
                                        </div>
                                        
                                        <div className="text-yellow-500 font-medium text-sm md:text-base">End Date:</div>
                                        <div className="text-gray-300 text-sm md:text-base">
                                            {formatDate(viewModal.endDate)}
                                        </div>
                                        
                                        {viewModal.linkType !== "none" && (
                                            <>
                                                <div className="text-yellow-500 font-medium text-sm md:text-base">Link Type:</div>
                                                <div className="text-gray-300 capitalize text-sm md:text-base">{viewModal.linkType}</div>
                                                
                                                <div className="text-yellow-500 font-medium text-sm md:text-base">Link:</div>
                                                <div className="text-gray-300 text-sm md:text-base break-all">
                                                    <a
                                                        href={getDisplayLink(viewModal)}
                                                        target={viewModal.target}
                                                        rel="noopener noreferrer"
                                                        className="text-blue-400 hover:text-blue-300 break-all"
                                                    >
                                                        {getDisplayLink(viewModal)}
                                                    </a>
                                                </div>
                                                
                                                <div className="text-yellow-500 font-medium text-sm md:text-base">Target:</div>
                                                <div className="text-gray-300 text-sm md:text-base">{viewModal.target}</div>
                                            </>
                                        )}
                                        
                                        <div className="text-yellow-500 font-medium text-sm md:text-base">Created:</div>
                                        <div className="text-gray-300 text-sm md:text-base">
                                            {new Date(viewModal.createdAt).toLocaleString()}
                                        </div>
                                        
                                        <div className="text-yellow-500 font-medium text-sm md:text-base">Views:</div>
                                        <div className="text-gray-300 text-sm md:text-base">{viewModal.views || 0}</div>
                                        
                                        <div className="text-yellow-500 font-medium text-sm md:text-base">Clicks:</div>
                                        <div className="text-gray-300 text-sm md:text-base">{viewModal.clicks || 0}</div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Add/Edit Notification Modal - Responsive */}
            {addModal && (
                <div className="fixed inset-0 z-50">
                    <div className="absolute inset-0 bg-black bg-opacity-60" onClick={closeAddModal}></div>
                    <div className="fixed right-0 top-0 h-full w-full md:max-w-xl bg-[#141519] flex flex-col">
                        <div className="flex justify-between items-center p-4 md:p-6 border-b border-gray-800">
                            <h2 className="text-lg font-semibold">
                                {editModal ? "Edit Notification" : "Add New Notification"}
                            </h2>
                            <button onClick={closeAddModal} className="text-gray-400 hover:text-gray-200 text-xl">
                                &times;
                            </button>
                        </div>
                        <div className="flex-1 flex flex-col overflow-y-auto">
                            <div className="flex items-start pt-4 md:pt-6 justify-center">
                                <div className="w-full px-4 md:px-6">
                                    <div className="bg-black rounded-lg border border-gray-800 p-4 md:p-6 w-full">
                                        <h3 className="text-base font-semibold mb-4 text-gray-100">Notification Information</h3>
                                        <form id="notificationForm" className="space-y-4 md:space-y-6" onSubmit={handleSubmit}>
                                            {/* Title */}
                                            <div>
                                                <label className="block text-sm font-medium mb-2 text-gray-300">
                                                    Title <span className="text-yellow-500">*</span>
                                                </label>
                                                <input 
                                                    type="text" 
                                                    className="w-full bg-[#141518] border-gray-800 rounded px-3 py-2 text-sm text-gray-100 focus:outline-none focus:ring-2 focus:ring-yellow-500" 
                                                    placeholder="Enter notification title" 
                                                    value={formData.title}
                                                    onChange={(e) => handleInputChange("title", e.target.value)}
                                                    required
                                                />
                                            </div>
                                            
                                            {/* Description */}
                                            <div>
                                                <label className="block text-sm font-medium mb-2 text-gray-300">
                                                    Description <span className="text-yellow-500">*</span>
                                                </label>
                                                <textarea 
                                                    className="w-full bg-[#141518] border border-gray-800 rounded px-3 py-2 text-sm text-gray-100 focus:outline-none focus:ring-2 focus:ring-yellow-500" 
                                                    rows={3}
                                                    placeholder="Enter notification description" 
                                                    value={formData.description}
                                                    onChange={(e) => handleInputChange("description", e.target.value)}
                                                    required
                                                />
                                            </div>
                                            
                                            {/* Category and Priority */}
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <div>
                                                    <label className="block text-sm font-medium mb-2 text-gray-300">
                                                        Category <span className="text-yellow-500">*</span>
                                                    </label>
                                                    <select
                                                        className="w-full bg-[#141518] border-gray-800 rounded px-3 py-2 text-sm text-gray-100 focus:outline-none focus:ring-2 focus:ring-yellow-500"
                                                        value={formData.category}
                                                        onChange={(e) => handleInputChange("category", e.target.value)}
                                                        required
                                                    >
                                                        {categoryOptions.slice(1).map(category => (
                                                            <option key={category} value={category}>{category}</option>
                                                        ))}
                                                    </select>
                                                </div>
                                                <div>
                                                    <label className="block text-sm font-medium mb-2 text-gray-300">
                                                        Priority <span className="text-yellow-500">*</span>
                                                    </label>
                                                    <select
                                                        className="w-full bg-[#141518] border-gray-800 rounded px-3 py-2 text-sm text-gray-100 focus:outline-none focus:ring-2 focus:ring-yellow-500"
                                                        value={formData.priority}
                                                        onChange={(e) => handleInputChange("priority", e.target.value)}
                                                        required
                                                    >
                                                        {priorityOptions.slice(1).map(priority => (
                                                            <option key={priority} value={priority}>{priority}</option>
                                                        ))}
                                                    </select>
                                                </div>
                                            </div>
                                            
                                            {/* Status and Published */}
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <div>
                                                    <label className="block text-sm font-medium mb-2 text-gray-300">
                                                        Status <span className="text-yellow-500">*</span>
                                                    </label>
                                                    <select
                                                        className="w-full bg-[#141518] border-gray-800 rounded px-3 py-2 text-sm text-gray-100 focus:outline-none focus:ring-2 focus:ring-yellow-500"
                                                        value={formData.status}
                                                        onChange={(e) => handleInputChange("status", e.target.value)}
                                                        required
                                                    >
                                                        <option value="Active">Active</option>
                                                        <option value="Inactive">Inactive</option>
                                                        <option value="Expired">Expired</option>
                                                    </select>
                                                </div>
                                                <div>
                                                    <label className="block text-sm font-medium mb-2 text-gray-300">
                                                        Published
                                                    </label>
                                                    <div className="flex items-center h-10">
                                                        <label className="relative inline-flex items-center cursor-pointer">
                                                            <input
                                                                type="checkbox"
                                                                checked={formData.isPublished}
                                                                onChange={e => handleInputChange("isPublished", e.target.checked)}
                                                                className="sr-only peer"
                                                            />
                                                            <div className="w-10 h-6 bg-gray-700 rounded-full peer peer-checked:bg-[#0d7f3a] transition-colors"></div>
                                                            <div className={`absolute left-1 top-1 w-4 h-4 bg-white rounded-full shadow transition-transform duration-200 ${formData.isPublished ? "translate-x-4" : ""}`}></div>
                                                        </label>
                                                    </div>
                                                </div>
                                            </div>
                                            
                                            {/* Link Configuration */}
                                            <div className="space-y-4">
                                                <div>
                                                    <label className="block text-sm font-medium mb-2 text-gray-300">
                                                        Link Type
                                                    </label>
                                                    <div className="flex flex-wrap gap-3">
                                                        <label className="flex items-center">
                                                            <input
                                                                type="radio"
                                                                name="linkType"
                                                                value="none"
                                                                checked={formData.linkType === "none"}
                                                                onChange={(e) => handleInputChange("linkType", e.target.value)}
                                                                className="mr-2"
                                                            />
                                                            No Link
                                                        </label>
                                                        <label className="flex items-center">
                                                            <input
                                                                type="radio"
                                                                name="linkType"
                                                                value="external"
                                                                checked={formData.linkType === "external"}
                                                                onChange={(e) => handleInputChange("linkType", e.target.value)}
                                                                className="mr-2"
                                                            />
                                                            External
                                                        </label>
                                                        <label className="flex items-center">
                                                            <input
                                                                type="radio"
                                                                name="linkType"
                                                                value="internal"
                                                                checked={formData.linkType === "internal"}
                                                                onChange={(e) => handleInputChange("linkType", e.target.value)}
                                                                className="mr-2"
                                                            />
                                                            Internal
                                                        </label>
                                                    </div>
                                                </div>

                                                {formData.linkType === "external" && (
                                                    <div>
                                                        <label className="block text-sm font-medium mb-2 text-gray-300">
                                                            External URL
                                                        </label>
                                                        <input 
                                                            type="url" 
                                                            className="w-full bg-[#141518] border-gray-800 rounded px-3 py-2 text-sm text-gray-100 focus:outline-none focus:ring-2 focus:ring-yellow-500" 
                                                            placeholder="https://example.com" 
                                                            value={formData.externalLink}
                                                            onChange={(e) => handleInputChange("externalLink", e.target.value)}
                                                        />
                                                    </div>
                                                )}

                                                {formData.linkType === "internal" && (
                                                    <div>
                                                        <label className="block text-sm font-medium mb-2 text-gray-300">
                                                            Internal Path
                                                        </label>
                                                        <input 
                                                            type="text" 
                                                            className="w-full bg-[#141518] border-gray-800 rounded px-3 py-2 text-sm text-gray-100 focus:outline-none focus:ring-2 focus:ring-yellow-500" 
                                                            placeholder="/page/path" 
                                                            value={formData.internalLink}
                                                            onChange={(e) => handleInputChange("internalLink", e.target.value)}
                                                        />
                                                    </div>
                                                )}

                                                {formData.linkType !== "none" && (
                                                    <div>
                                                        <label className="block text-sm font-medium mb-2 text-gray-300">
                                                            Link Target
                                                        </label>
                                                        <select
                                                            className="w-full bg-[#141518] border-gray-800 rounded px-3 py-2 text-sm text-gray-100 focus:outline-none focus:ring-2 focus:ring-yellow-500"
                                                            value={formData.target}
                                                            onChange={(e) => handleInputChange("target", e.target.value)}
                                                        >
                                                            <option value="_blank">New Tab (_blank)</option>
                                                            <option value="_self">Same Tab (_self)</option>
                                                        </select>
                                                    </div>
                                                )}
                                            </div>
                                            
                                            {/* Dates */}
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <div>
                                                    <label className="block text-sm font-medium mb-2 text-gray-300">
                                                        Start Date <span className="text-yellow-500">*</span>
                                                    </label>
                                                    <input 
                                                        type="date" 
                                                        className="w-full bg-[#141518] border-gray-800 rounded px-3 py-2 text-sm text-gray-100 focus:outline-none focus:ring-2 focus:ring-yellow-500" 
                                                        value={formData.startDate}
                                                        onChange={(e) => handleInputChange("startDate", e.target.value)}
                                                        required
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-sm font-medium mb-2 text-gray-300">
                                                        End Date <span className="text-yellow-500">*</span>
                                                    </label>
                                                    <input 
                                                        type="date" 
                                                        className="w-full bg-[#141518] border-gray-800 rounded px-3 py-2 text-sm text-gray-100 focus:outline-none focus:ring-2 focus:ring-yellow-500" 
                                                        value={formData.endDate}
                                                        onChange={(e) => handleInputChange("endDate", e.target.value)}
                                                        required
                                                    />
                                                </div>
                                            </div>
                                            
                                            {/* Image Upload */}
                                            <div>
                                                <label className="block text-sm font-medium mb-2 text-gray-300">
                                                    Image
                                                </label>
                                                <input 
                                                    type="file" 
                                                    accept="image/*"
                                                    className="w-full bg-[#141518] border-gray-800 rounded px-3 py-2 text-sm text-gray-100 focus:outline-none focus:ring-2 focus:ring-yellow-500" 
                                                    onChange={handleImageChange}
                                                />
                                                {editModal && (
                                                    <p className="text-xs text-gray-400 mt-1">
                                                        Leave empty to keep current image
                                                    </p>
                                                )}
                                            </div>

                                            {/* Image Preview */}
                                            {imagePreview && (
                                                <div className="mt-4">
                                                    <label className="block text-sm font-medium mb-2 text-gray-300">
                                                        Image Preview
                                                    </label>
                                                    <div className="border border-gray-700 rounded p-2 bg-[#141518]">
                                                        <img 
                                                            src={imagePreview} 
                                                            alt="Preview" 
                                                            className="max-h-32 md:max-h-40 object-contain mx-auto"
                                                        />
                                                    </div>
                                                </div>
                                            )}
                                        </form>
                                    </div>
                                </div>
                            </div>
                            <div className="flex justify-end gap-2 mt-6 px-4 md:px-6 pb-4 md:pb-6">
                                <button 
                                    type="button" 
                                    className="px-4 md:px-6 py-2 rounded bg-gray-800 text-gray-300 hover:bg-gray-700 text-sm md:text-base" 
                                    onClick={closeAddModal}
                                >
                                    Cancel
                                </button>
                                <button 
                                    type="submit" 
                                    form="notificationForm" 
                                    className="px-4 md:px-6 py-2 rounded bg-[#FAD007] text-gray-900 font-semibold hover:brightness-80 disabled:opacity-50 disabled:cursor-not-allowed text-sm md:text-base"
                                    disabled={submitting}
                                >
                                    {submitting ? "Saving..." : editModal ? "Update" : "Create"}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Image View Modal - Responsive */}
            {imageViewModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center">
                    <div className="absolute inset-0 bg-black bg-opacity-80" onClick={() => setImageViewModal(null)}></div>
                    <div className="relative z-10 bg-[#141519] p-4 md:p-6 rounded-lg max-w-full md:max-w-4xl max-h-full mx-2 md:mx-4 overflow-auto">
                        <button 
                            onClick={() => setImageViewModal(null)} 
                            className="absolute top-2 md:top-4 right-2 md:right-4 text-white text-xl md:text-2xl bg-red-600 rounded-full w-6 h-6 md:w-8 md:h-8 flex items-center justify-center hover:bg-red-700"
                        >
                            &times;
                        </button>
                        <h2 className="text-lg md:text-xl font-semibold mb-3 md:mb-4 text-white">{imageViewModal.title}</h2>
                        <img 
                            src={imageViewModal.imageUrl} 
                            alt="Notification" 
                            className="max-w-full max-h-64 md:max-h-96 object-contain mx-auto"
                        />
                        <div className="mt-3 md:mt-4 text-center text-gray-300 text-sm">
                            <p>Click outside the image to close</p>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}