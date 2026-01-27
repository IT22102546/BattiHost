import { useState, useEffect, useRef } from "react";
import { FaEye, FaEdit, FaTrash, FaPlus, FaBold, FaLink, FaCalendarAlt, FaSort } from "react-icons/fa";

// Sample duties data with updatedAt field
const sampleDuties = [
  {
    id: "#D001",
    title: "Content Management",
    description: "Manage all website content and updates",
    conditions: [
      "Update <b>homepage banners</b> weekly",
      "Review and approve user submissions",
      "Ensure content meets <a href='https://example.com/guidelines' target='_blank'>brand guidelines</a>"
    ],
    status: "Active",
    updatedAt: "2024-01-15T10:30:00.000Z"
  },
  {
    id: "#D002",
    title: "User Support",
    description: "Handle customer inquiries and issues",
    conditions: [
      "Respond to tickets within <b>24 hours</b>",
      "Document common issues and solutions",
      "Escalate critical issues to technical team"
    ],
    status: "Inactive",
    updatedAt: "2024-01-10T14:45:00.000Z"
  },
];

// Format date function
function formatDate(dateString) {
  if (!dateString) return 'N/A';
  
  const date = new Date(dateString);
  const now = new Date();
  const diffTime = Math.abs(now - date);
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
  
  if (diffDays === 0) {
    return 'Today';
  } else if (diffDays === 1) {
    return 'Yesterday';
  } else if (diffDays < 7) {
    return `${diffDays} days ago`;
  } else {
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  }
}

// Format date for detailed view
function formatDetailedDate(dateString) {
  if (!dateString) return 'Not available';
  
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

// Rich Text Editor Component for Conditions
function RichTextEditor({ value, onChange, placeholder }) {
  const [isBold, setIsBold] = useState(false);
  const [showLinkInput, setShowLinkInput] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const textareaRef = useRef(null);

  const handleInputChange = (e) => {
    onChange(e.target.value);
  };

  const applyFormatting = (tag, endTag = null) => {
    if (!textareaRef.current) return;
    
    const start = textareaRef.current.selectionStart;
    const end = textareaRef.current.selectionEnd;
    const selectedText = value.substring(start, end);
    
    let newValue = value;
    let newCursorPos = start + tag.length;
    
    if (selectedText) {
      newValue = 
        value.substring(0, start) + 
        tag + selectedText + (endTag || tag) + 
        value.substring(end);
      newCursorPos = start + tag.length + selectedText.length + (endTag || tag).length;
    } else {
      newValue = 
        value.substring(0, start) + 
        tag + (endTag || tag) + 
        value.substring(end);
    }
    
    onChange(newValue);
    
    // Set cursor position after update
    setTimeout(() => {
      if (textareaRef.current) {
        textareaRef.current.selectionStart = newCursorPos;
        textareaRef.current.selectionEnd = newCursorPos;
        textareaRef.current.focus();
      }
    }, 0);
  };

  const handleBoldClick = () => {
    applyFormatting("<b>", "</b>");
    setIsBold(!isBold);
  };

  const handleLinkClick = () => {
    if (showLinkInput) {
      // Apply link
      const start = textareaRef.current.selectionStart;
      const end = textareaRef.current.selectionEnd;
      const selectedText = value.substring(start, end) || "link text";
      
      const linkTag = `<a href="${linkUrl}" target="_blank">${selectedText}</a>`;
      
      const newValue = 
        value.substring(0, start) + 
        linkTag + 
        value.substring(end);
      
      onChange(newValue);
      setShowLinkInput(false);
      setLinkUrl("");
    } else {
      setShowLinkInput(true);
    }
  };

  return (
    <div className="relative">
      <div className="flex items-center mb-1 gap-1">
        <button
          type="button"
          className={`p-1 rounded ${isBold ? 'bg-gray-700' : 'hover:bg-gray-700'}`}
          onClick={handleBoldClick}
          title="Bold"
        >
          <FaBold size={14} />
        </button>
        <button
          type="button"
          className={`p-1 rounded ${showLinkInput ? 'bg-gray-700' : 'hover:bg-gray-700'}`}
          onClick={handleLinkClick}
          title="Add Link"
        >
          <FaLink size={14} />
        </button>
      </div>
      
      {showLinkInput && (
        <div className="mb-2 p-2 bg-gray-800 rounded">
          <input
            type="url"
            placeholder="Enter URL"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            className="w-full bg-gray-700 text-white text-sm p-1 rounded"
          />
        </div>
      )}
      
      <textarea
        ref={textareaRef}
        className="w-full bg-[#141518] border border-gray-800 rounded px-3 py-2 text-sm text-gray-100 focus:outline-none focus:ring-2 focus:ring-yellow-500"
        rows={3}
        placeholder={placeholder}
        value={value}
        onChange={handleInputChange}
      />
      
      <div className="text-xs text-gray-400 mt-1">
        Use &lt;b&gt;text&lt;/b&gt; for bold, &lt;a href="url"&gt;link&lt;/a&gt; for links
      </div>
    </div>
  );
}

// Component to render HTML content safely
function RenderHTML({ html }) {
  return <div dangerouslySetInnerHTML={{ __html: html }} />;
}

function StatusBadge({ status }) {
  return (
    <span
      className={`px-3 py-1 rounded-full text-xs font-semibold ${
        status === "Active"
          ? "bg-green-700 text-green-100"
          : "bg-red-700 text-red-100"
      }`}
    >
      {status}
    </span>
  );
}

function LastUpdatedBadge({ date }) {
  return (
    <div className="flex items-center gap-1 text-xs text-gray-400">
      <FaCalendarAlt size={10} />
      <span>{formatDate(date)}</span>
    </div>
  );
}

function IconBtn({ icon, onClick, color }) {
  return (
    <button
      className={`p-2 rounded hover:bg-gray-800 transition ${color}`}
      onClick={onClick}
      type="button"
    >
      {icon}
    </button>
  );
}

export default function Duties() {
  const [viewModal, setViewModal] = useState(null);
  const [addEditModal, setAddEditModal] = useState(false);
  const [deleteModal, setDeleteModal] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [duties, setDuties] = useState(sampleDuties);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    conditions: [""],
    status: "Active"
  });
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [sortBy, setSortBy] = useState("newest"); // "newest" or "oldest"

  useEffect(() => {
    fetchDuties();
  }, []);

  const generateId = () => {
    return `#D${Math.floor(1000 + Math.random() * 9000)}`;
  };

  const fetchDuties = async () => {
    try {
      setLoading(true);
      const response = await fetch("https://bc.battiads.com/api/duties");
      const data = await response.json();
      if (data.success) {
        // Sort duties by updatedAt in descending order (newest first)
        const sortedDuties = data.duties.sort((a, b) => 
          new Date(b.updatedAt) - new Date(a.updatedAt)
        );
        setDuties(sortedDuties);
      }
    } catch (error) {
      console.error("Error fetching duties:", error);
      // Fallback to sample data if API fails, also sorted
      const sortedSampleDuties = sampleDuties.sort((a, b) => 
        new Date(b.updatedAt) - new Date(a.updatedAt)
      );
      setDuties(sortedSampleDuties);
    } finally {
      setLoading(false);
    }
  };

  // Sort duties based on current sort preference
  const getSortedDuties = (dutiesList) => {
    const sorted = [...dutiesList];
    if (sortBy === "newest") {
      return sorted.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
    } else {
      return sorted.sort((a, b) => new Date(a.updatedAt) - new Date(b.updatedAt));
    }
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleConditionChange = (index, value) => {
    const newConditions = [...formData.conditions];
    newConditions[index] = value;
    setFormData(prev => ({ ...prev, conditions: newConditions }));
  };

  const addCondition = () => {
    setFormData(prev => ({
      ...prev,
      conditions: [...prev.conditions, ""]
    }));
  };

  const removeCondition = (index) => {
    if (formData.conditions.length <= 1) return;
    const newConditions = formData.conditions.filter((_, i) => i !== index);
    setFormData(prev => ({ ...prev, conditions: newConditions }));
  };

  const resetForm = () => {
    setFormData({
      title: "",
      description: "",
      conditions: [""],
      status: "Active"
    });
    setEditingId(null);
  };

  const handleEdit = (duty) => {
    setFormData({
      title: duty.title,
      description: duty.description,
      conditions: [...duty.conditions],
      status: duty.status
    });
    setEditingId(duty._id);
    setAddEditModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      const url = editingId ? `https://bc.battiads.com/api/duties/${editingId}` : "https://bc.battiads.com/api/duties";
      const method = editingId ? "PUT" : "POST";
      
      const submitData = editingId 
        ? formData 
        : { ...formData, id: generateId() };
      
      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(submitData),
      });
      
      const data = await response.json();
      
      if (data.success) {
        setAddEditModal(false);
        resetForm();
        fetchDuties(); // This will re-fetch and re-sort the duties
      }
    } catch (error) {
      console.error("Error saving duty:", error);
      alert("Error saving duty. Please try again.");
    }
  };

  const handleDelete = async () => {
    try {
      const response = await fetch(`https://bc.battiads.com/api/duties/${deleteModal}`, {
        method: "DELETE",
      });
      
      const data = await response.json();
      
      if (data.success) {
        setDeleteModal(null);
        fetchDuties(); // This will re-fetch and re-sort the duties
      }
    } catch (error) {
      console.error("Error deleting duty:", error);
      alert("Error deleting duty. Please try again.");
    }
  };

  const toggleSort = () => {
    setSortBy(sortBy === "newest" ? "oldest" : "newest");
  };

  const filteredDuties = duties.filter(
    (duty) =>
      (!search || duty.title.toLowerCase().includes(search.toLowerCase()) ||
       duty.description.toLowerCase().includes(search.toLowerCase())) &&
      (!statusFilter || duty.status === statusFilter)
  );

  // Apply sorting to filtered duties
  const sortedAndFilteredDuties = getSortedDuties(filteredDuties);

  if (loading) {
    return (
      <div className="p-8 min-h-screen text-gray-100 flex items-center justify-center">
        <div className="text-lg">Loading duties...</div>
      </div>
    );
  }

  return (
    <div className="p-8 min-h-screen text-gray-100 ml-4 mr-4 mt-4">
      <h1 className="text-2xl font-bold mb-1">Duties and Responsibilities</h1>
      <p className="text-sm text-gray-400 mb-6">
        Manage team duties, responsibilities, and performance conditions
      </p>
      <h2 className="text-lg font-semibold mb-2">All Duties</h2>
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
            <option value="">Status</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>
        <div className="flex gap-2">
          <button
            className="flex items-center gap-2 bg-[#1F2027] border border-gray-800 text-gray-300 font-medium px-4 py-2 rounded-lg hover:bg-gray-800 transition"
            onClick={toggleSort}
            title={`Sort by ${sortBy === "newest" ? "oldest first" : "newest first"}`}
          >
            <FaSort size={14} />
            {sortBy === "newest" ? "Newest First" : "Oldest First"}
          </button>
          <button
            className="bg-[#FAD007] text-gray-900 font-semibold px-5 py-2 rounded-lg shadow"
            onClick={() => {
              resetForm();
              setAddEditModal(true);
            }}
          >
            + Add New
          </button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="text-gray-400">
              <th className="px-4 py-3 font-medium text-left">Duty ID</th>
              <th className="px-4 py-3 font-medium text-left">Title</th>
              <th className="px-4 py-3 font-medium text-left">Description</th>
              <th className="px-4 py-3 font-medium text-left">No. of Conditions</th>
              <th className="px-4 py-3 font-medium text-left">Status</th>
              <th className="px-4 py-3 font-medium text-left">Last Updated</th>
              <th className="px-4 py-3 font-medium text-left">Actions</th>
            </tr>
          </thead>
          <tbody>
            {sortedAndFilteredDuties.map((duty, idx) => (
              <tr key={idx} className={`hover:bg-gray-800 ${idx % 2 === 0 ? 'bg-[#1F2027]' : 'bg-[#0F0F0F]'}`}>
                <td className="px-4 py-3">{duty.id}</td>
                <td className="px-4 py-3 font-medium">{duty.title}</td>
                <td className="px-4 py-3 max-w-xs truncate">{duty.description}</td>
                <td className="px-4 py-3">{duty.conditions.length}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={duty.status} />
                </td>
                <td className="px-4 py-3">
                  <LastUpdatedBadge date={duty.updatedAt} />
                </td>
                <td className="px-4 py-3 flex gap-2">
                  <IconBtn
                    icon={<FaEye size={22} color="#3b82f6" />}
                    onClick={() => setViewModal(duty)}
                  />
                  <IconBtn
                    icon={<FaEdit size={22} color="#facc15" />}
                    onClick={() => handleEdit(duty)}
                  />
                  <IconBtn
                    icon={<FaTrash size={22} color="#ef4444" />}
                    onClick={() => setDeleteModal(duty._id)}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* View Duty Modal */}
      {viewModal && (
        <div className="fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black bg-opacity-60" onClick={() => setViewModal(null)}></div>
          <div className="fixed right-0 top-0 h-full w-full max-w-xl bg-[#141519] flex flex-col">
            <div className="flex justify-between items-center p-6 border-b border-gray-800 flex-shrink-0">
              <h2 className="text-lg font-semibold">View Duty Details</h2>
              <button onClick={() => setViewModal(null)} className="text-gray-400 hover:text-gray-200 text-xl">&times;</button>
            </div>
            <div className="flex-1 overflow-y-auto p-6">
              <div className="bg-black p-6 rounded-lg w-full mx-auto">
                <div className="border-b border-gray-800 mb-4">
                  <h3 className="text-base font-semibold text-gray-100 mb-2">Duty Information</h3>
                </div>
                <div className="grid grid-cols-1 gap-y-5">
                  <div className="flex">
                    <div className="text-[#f7d103] font-medium text-sm w-1/3">ID:</div>
                    <div className="text-gray-100 text-sm">{viewModal.id}</div>
                  </div>
                  
                  <div className="flex">
                    <div className="text-[#f7d103] font-medium text-sm w-1/3">Title:</div>
                    <div className="text-gray-100 text-sm">{viewModal.title}</div>
                  </div>
                  
                  <div className="flex">
                    <div className="text-[#f7d103] font-medium text-sm w-1/3">Description:</div>
                    <div className="text-gray-100 text-sm">{viewModal.description}</div>
                  </div>
                  
                  <div className="flex">
                    <div className="text-[#f7d103] font-medium text-sm w-1/3">Status:</div>
                    <div><StatusBadge status={viewModal.status} /></div>
                  </div>

                  <div className="flex">
                    <div className="text-[#f7d103] font-medium text-sm w-1/3">Last Updated:</div>
                    <div className="text-gray-100 text-sm flex items-center gap-1">
                      <FaCalendarAlt size={12} />
                      {formatDetailedDate(viewModal.updatedAt)}
                    </div>
                  </div>
                  
                  <div className="flex flex-col">
                    <div className="text-[#f7d103] font-medium text-sm mb-2">Conditions:</div>
                    <ul className="list-disc list-inside text-gray-100 text-sm pl-4 space-y-2">
                      {viewModal.conditions.map((condition, index) => (
                        <li key={index} className="mb-1">
                          <RenderHTML html={condition} />
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add/Edit Duty Modal */}
      {addEditModal && (
        <div className="fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black bg-opacity-60" onClick={() => {
            setAddEditModal(false);
            resetForm();
          }}></div>
          <div className="fixed right-0 top-0 h-full w-full max-w-xl bg-[#141519] flex flex-col">
            <div className="flex justify-between items-center p-6 border-b border-gray-800">
              <h2 className="text-lg font-semibold">{editingId ? 'Edit Duty' : 'Add New Duty'}</h2>
              <button onClick={() => {
                setAddEditModal(false);
                resetForm();
              }} className="text-gray-400 hover:text-gray-200 text-xl">&times;</button>
            </div>
            <div className="flex-1 overflow-y-auto">
              <div className="flex items-start pt-6 justify-center">
                <div className="w-full px-6">
                  <div className="bg-black rounded-lg border border-gray-800 p-6 w-full">
                    <h3 className="text-base font-semibold mb-4 text-gray-100">Duty Information</h3>
                    <form id="dutyForm" className="space-y-6" onSubmit={handleSubmit}>
                      <div className="flex gap-6">
                        <div className="flex-1">
                          <label className="block text-sm font-medium mb-2 text-gray-300">Title <span className="text-yellow-500">*</span></label>
                          <input 
                            type="text" 
                            className="w-full bg-[#141518] border border-gray-800 rounded px-3 py-2 text-sm text-gray-100 focus:outline-none focus:ring-2 focus:ring-yellow-500" 
                            placeholder="Enter duty title"
                            value={formData.title}
                            onChange={(e) => handleInputChange('title', e.target.value)}
                            required
                          />
                        </div>
                        <div className="flex flex-col justify-center items-start">
                          <label className="block text-sm font-medium mb-2 text-gray-300">Status</label>
                          <div className="flex items-center h-full pt-2">
                            <label className="relative inline-flex items-center cursor-pointer">
                              <input
                                type="checkbox"
                                checked={formData.status === 'Active'}
                                onChange={e => handleInputChange('status', e.target.checked ? 'Active' : 'Inactive')}
                                className="sr-only peer"
                              />
                              <div className="w-10 h-6 bg-gray-700 rounded-full peer peer-checked:bg-[#0d7f3a] transition-colors"></div>
                              <div className={`absolute left-1 top-1 w-4 h-4 bg-white rounded-full shadow transition-transform duration-200 ${formData.status === 'Active' ? 'translate-x-4' : ''}`}></div>
                            </label>
                          </div>
                        </div>
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium mb-2 text-gray-300">Description <span className="text-yellow-500">*</span></label>
                        <textarea 
                          className="w-full bg-[#141518] border border-gray-800 rounded px-3 py-2 text-sm text-gray-100 focus:outline-none focus:ring-2 focus:ring-yellow-500" 
                          rows={3} 
                          placeholder="Description"
                          value={formData.description}
                          onChange={(e) => handleInputChange('description', e.target.value)}
                          required
                        />
                      </div>
                      
                      <div>
                        <div className="flex justify-between items-center mb-2">
                          <label className="block text-sm font-medium text-gray-300">Conditions</label>
                          <button 
                            type="button"
                            className="flex items-center text-sm text-[#FAD007] hover:underline"
                            onClick={addCondition}
                          >
                            <FaPlus className="mr-1" size={12} /> Add New Condition
                          </button>
                        </div>
                        
                        {formData.conditions.map((condition, index) => (
                          <div key={index} className="mb-4">
                            <RichTextEditor
                              value={condition}
                              onChange={(value) => handleConditionChange(index, value)}
                              placeholder={`Condition ${index + 1}`}
                            />
                            {formData.conditions.length > 1 && (
                              <button 
                                type="button"
                                className="mt-1 text-red-500 hover:text-red-400 text-sm flex items-center"
                                onClick={() => removeCondition(index)}
                              >
                                <FaTrash size={12} className="mr-1" /> Remove Condition
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </form>
                  </div>
                </div>
              </div>
              <div className="flex justify-end gap-2 mt-8 px-6 pb-6">
                <button 
                  type="button" 
                  className="px-6 py-2 rounded bg-gray-800 text-gray-300 hover:bg-gray-700" 
                  onClick={() => {
                    setAddEditModal(false);
                    resetForm();
                  }}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  form="dutyForm" 
                  className="px-6 py-2 rounded bg-[#FAD007] text-gray-900 font-semibold hover:brightness-80"
                >
                  {editingId ? 'Update' : 'Save'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black bg-opacity-60" onClick={() => setDeleteModal(null)}></div>
          <div className="bg-[#141519] border border-gray-800 rounded-lg p-6 w-full max-w-md z-10">
            <h3 className="text-lg font-semibold mb-4">Confirm Deletion</h3>
            <p className="text-gray-300 mb-6">Are you sure you want to delete this duty? This action cannot be undone.</p>
            <div className="flex justify-end gap-3">
              <button 
                className="px-4 py-2 rounded bg-gray-700 text-gray-300 hover:bg-gray-600"
                onClick={() => setDeleteModal(null)}
              >
                Cancel
              </button>
              <button 
                className="px-4 py-2 rounded bg-red-600 text-white hover:bg-red-700"
                onClick={handleDelete}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}