import { useState, useEffect } from "react";
import { FaEye, FaEdit, FaTrash } from "react-icons/fa";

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

export default function Banners() {
  const [ads, setAds] = useState([]);
  const [viewModal, setViewModal] = useState(null);
  const [addModal, setAddModal] = useState(false);
  const [editModal, setEditModal] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [formData, setFormData] = useState({ 
    name: "", 
    description: "", 
    startDate: "", 
    endDate: "", 
    status: "Active",
    linkType: "external",
    externalLink: "",
    internalLink: "",
    target: "_blank"
  });
  const [imageFile, setImageFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [imageViewModal, setImageViewModal] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);

  // Fetch ads from API
  const fetchAds = async () => {
    try {
      setLoading(true);
      const queryParams = new URLSearchParams();
      if (statusFilter) queryParams.append("status", statusFilter);
      if (search) queryParams.append("search", search);
      
      const response = await fetch(`https://bc.battiads.com/api/banner-ads?${queryParams}`);
      const data = await response.json();
      setAds(data);
    } catch (error) {
      setError("Failed to fetch banner ads");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAds();
  }, [statusFilter, search]);

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    setImageFile(file);
    
    // Create preview URL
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
    setLoading(true);
    setError("");

    try {
      const formDataToSend = new FormData();
      formDataToSend.append("name", formData.name);
      formDataToSend.append("description", formData.description);
      formDataToSend.append("startDate", formData.startDate);
      formDataToSend.append("endDate", formData.endDate);
      formDataToSend.append("status", formData.status);
      formDataToSend.append("linkType", formData.linkType);
      formDataToSend.append("externalLink", formData.externalLink);
      formDataToSend.append("internalLink", formData.internalLink);
      formDataToSend.append("target", formData.target);
      
      if (imageFile) {
        formDataToSend.append("image", imageFile);
      }

      const url = editModal 
        ? `https://bc.battiads.com/api/banner-ads/${editModal._id}`
        : "https://bc.battiads.com/api/banner-ads";
      
      const method = editModal ? "PUT" : "POST";
      
      const response = await fetch(url, {
        method,
        body: formDataToSend
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to save banner ad");
      }

      // Reset form and refresh data
      setFormData({ 
        name: "", 
        description: "", 
        startDate: "", 
        endDate: "", 
        status: "Active",
        linkType: "external",
        externalLink: "",
        internalLink: "",
        target: "_blank"
      });
      setImageFile(null);
      setImagePreview(null);
      setAddModal(false);
      setEditModal(null);
      fetchAds();
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this banner ad?")) return;
    
    try {
      const response = await fetch(`https://bc.battiads.com/api/banner-ads/${id}`, {
        method: "DELETE"
      });
      
      if (!response.ok) {
        throw new Error("Failed to delete banner ad");
      }
      
      fetchAds();
    } catch (error) {
      setError(error.message);
    }
  };

  const handleEdit = (ad) => {
    setEditModal(ad);
    setFormData({
      name: ad.name,
      description: ad.description,
      startDate: new Date(ad.startDate).toISOString().split('T')[0],
      endDate: new Date(ad.endDate).toISOString().split('T')[0],
      status: ad.status,
      linkType: ad.linkType || "external",
      externalLink: ad.externalLink || "",
      internalLink: ad.internalLink || "",
      target: ad.target || "_blank"
    });
    // Set preview to existing image
    setImagePreview(getImageUrl(ad.image));
    setAddModal(true);
  };

  const formatDateRange = (startDate, endDate) => {
    const start = new Date(startDate);
    const end = new Date(endDate);
    return `${start.toLocaleDateString()} – ${end.toLocaleDateString()}`;
  };

  const getImageUrl = (filename) => {
    return `https://bc.battiads.com/uploads/banner-ads/${filename}`;
  };

  const getDisplayLink = (ad) => {
    if (ad.linkType === "external") {
      return ad.externalLink || "No link";
    } else {
      return ad.internalLink || "No link";
    }
  };

  const closeAddModal = () => {
    setAddModal(false);
    setEditModal(null);
    setImagePreview(null);
    setImageFile(null);
  };

  return (
    <div className="p-8 min-h-screen text-gray-100 ml-4 mr-4 mt-4">
      <h1 className="text-2xl font-bold mb-1">Banner Ads</h1>
      <p className="text-sm text-gray-400 mb-6">
        Monitor key metrics, optimize workflows, and drive business growth
      </p>
      <h2 className="text-lg font-semibold mb-2">All Ads</h2>
      
      {error && (
        <div className="bg-red-800 text-red-100 p-3 rounded mb-4">
          {error}
        </div>
      )}
      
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
        <button
          className="bg-[#FAD007] text-gray-900 font-semibold px-5 py-2 rounded-lg shadow"
          onClick={() => {
            setEditModal(null);
            setFormData({ 
              name: "", 
              description: "", 
              startDate: "", 
              endDate: "", 
              status: "Active",
              linkType: "external",
              externalLink: "",
              internalLink: "",
              target: "_blank"
            });
            setImageFile(null);
            setImagePreview(null);
            setAddModal(true);
          }}
        >
          + Add New
        </button>
      </div>

      {loading && <div className="text-center py-4">Loading...</div>}
      
      <div className="overflow-x-auto rounded-lg">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="text-gray-400">
              <th className="px-4 py-3 font-medium text-left">Ad Id</th>
              <th className="px-4 py-3 font-medium text-left">Image</th>
              <th className="px-4 py-3 font-medium text-left">Name</th>
              <th className="px-4 py-3 font-medium text-left">Link</th>
              <th className="px-4 py-3 font-medium text-left">Display Date Range</th>
              <th className="px-4 py-3 font-medium text-left">Status</th>
              <th className="px-4 py-3 font-medium text-left">Actions</th>
            </tr>
          </thead>
          <tbody>
            {ads.map((ad, idx) => (
              <tr key={ad._id} className={`hover:bg-gray-800 ${idx % 2 === 0 ? 'bg-[#1F2027]' : 'bg-[#0F0F0F]'}`}>
                <td className="px-4 py-3">{ad._id.substring(0, 8)}</td>
                <td className="px-4 py-3">
                  <img
                    src={getImageUrl(ad.image)}
                    alt="ad"
                    className="w-14 h-10 object-cover rounded cursor-pointer"
                    onClick={() => setImageViewModal(ad)}
                  />
                </td>
                <td className="px-4 py-3">{ad.name}</td>
                <td className="px-4 py-3 max-w-xs truncate">
                  <a 
                    href={getDisplayLink(ad)} 
                    target={ad.target || "_blank"} 
                    rel="noopener noreferrer"
                    className="text-blue-400 hover:text-blue-300"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {getDisplayLink(ad)}
                  </a>
                </td>
                <td className="px-4 py-3">{formatDateRange(ad.startDate, ad.endDate)}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={ad.status} />
                </td>
                <td className="px-4 py-3 flex gap-2">
                  <IconBtn
                    icon={<FaEye size={22} color="#3b82f6" />}
                    onClick={() => setViewModal(ad)}
                  />
                  <IconBtn
                    icon={<FaEdit size={22} color="#facc15" />}
                    onClick={() => handleEdit(ad)}
                  />
                  <IconBtn
                    icon={<FaTrash size={22} color="#ef4444" />}
                    onClick={() => handleDelete(ad._id)}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Image View Modal */}
      {imageViewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black bg-opacity-80" onClick={() => setImageViewModal(null)}></div>
          <div className="relative z-10 bg-[#141519] p-6 rounded-lg max-w-4xl max-h-full overflow-auto">
            <button 
              onClick={() => setImageViewModal(null)} 
              className="absolute top-4 right-4 text-white text-2xl bg-red-600 rounded-full w-8 h-8 flex items-center justify-center"
            >
              &times;
            </button>
            <h2 className="text-xl font-semibold mb-4 text-white">{imageViewModal.name}</h2>
            <img 
              src={getImageUrl(imageViewModal.image)} 
              alt="Banner Preview" 
              className="max-w-full max-h-96 object-contain mx-auto"
            />
            <div className="mt-4 text-center text-gray-300">
              <p>Click anywhere outside the image to close</p>
            </div>
          </div>
        </div>
      )}

      {/* View Banner Ad Modal */}
      {viewModal && (
        <div className="fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black bg-opacity-60" onClick={() => setViewModal(null)}></div>
          <div className="fixed right-0 top-0 h-full w-full max-w-xl bg-[#141519] flex flex-col">
            <div className="flex justify-between items-center p-6 border-b border-gray-800">
              <h2 className="text-lg font-semibold">View Banner Ads</h2>
              <button onClick={() => setViewModal(null)} className="text-gray-400 hover:text-gray-200 text-xl">&times;</button>
            </div>
            <div className="bg-black m-6 p-6 rounded-lg w-full max-w-lg mx-auto">
              <div className="border-b border-gray-800 mb-4">
                <h3 className="text-base font-semibold text-gray-100 mb-2">Banner Ads Information</h3>
              </div>
              <div className="grid grid-cols-2 gap-y-5 gap-x-2 items-center">
                <div className="text-[#f7d103] font-medium text-sm flex items-center">Image:</div>
                <div className="flex items-center">
                  <img 
                    src={getImageUrl(viewModal.image)} 
                    alt="ad" 
                    className="w-16 h-12 object-cover rounded cursor-pointer"
                    onClick={() => setImageViewModal(viewModal)}
                  />
                </div>

                <div className="text-[#f7d103] font-medium text-sm flex items-center">Name:</div>
                <div className="text-gray-100 text-sm">{viewModal.name}</div>

                <div className="text-[#f7d103] font-medium text-sm flex items-center">Description:</div>
                <div className="text-gray-100 text-sm">{viewModal.description}</div>

                <div className="text-[#f7d103] font-medium text-sm flex items-center">Link Type:</div>
                <div className="text-gray-100 text-sm capitalize">{viewModal.linkType}</div>

                <div className="text-[#f7d103] font-medium text-sm flex items-center">
                  {viewModal.linkType === 'external' ? 'External Link:' : 'Internal Link:'}
                </div>
                <div className="text-gray-100 text-sm">
                  <a 
                    href={viewModal.linkType === 'external' ? viewModal.externalLink : viewModal.internalLink} 
                    target={viewModal.target || "_blank"} 
                    rel="noopener noreferrer"
                    className="text-blue-400 hover:text-blue-300 break-all"
                  >
                    {viewModal.linkType === 'external' ? viewModal.externalLink : viewModal.internalLink}
                  </a>
                </div>

                <div className="text-[#f7d103] font-medium text-sm flex items-center">Target:</div>
                <div className="text-gray-100 text-sm">{viewModal.target}</div>

                <div className="text-[#f7d103] font-medium text-sm flex items-center">Displaying Date:</div>
                <div className="text-gray-100 text-sm">{formatDateRange(viewModal.startDate, viewModal.endDate)}</div>

                <div className="text-[#f7d103] font-medium text-sm flex items-center">Status:</div>
                <div><StatusBadge status={viewModal.status} /></div>

                <div className="text-[#f7d103] font-medium text-sm flex items-center">Views:</div>
                <div className="text-gray-100 text-sm">{viewModal.views}</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add/Edit Banner Ad Modal */}
      {addModal && (
        <div className="fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black bg-opacity-60" onClick={closeAddModal}></div>
          <div className="fixed right-0 top-0 h-full w-full max-w-xl bg-[#141519] flex flex-col">
            <div className="flex justify-between items-center p-6 border-b border-gray-800">
              <h2 className="text-lg font-semibold">
                {editModal ? "Edit Banner Ad" : "Add New Banner Ad"}
              </h2>
              <button onClick={closeAddModal} className="text-gray-400 hover:text-gray-200 text-xl">&times;</button>
            </div>
            <div className="flex-1 flex flex-col overflow-y-auto">
              <div className="flex items-start pt-6 justify-center">
                <div className="w-full px-6">
                  <div className="bg-black rounded-lg border border-gray-800 p-6 w-full">
                    <h3 className="text-base font-semibold mb-4 text-gray-100">Ad Information</h3>
                    <form id="adForm" className="space-y-6" onSubmit={handleSubmit}>
                      <div className="flex gap-6">
                        <div className="flex-1">
                          <label className="block text-sm font-medium mb-2 text-gray-300">
                            Name <span className="text-yellow-500">*</span>
                          </label>
                          <input 
                            type="text" 
                            className="w-full bg-[#141518] border-gray-800 rounded px-3 py-2 text-sm text-gray-100 focus:outline-none focus:ring-2 focus:ring-yellow-500" 
                            placeholder="Enter name" 
                            value={formData.name}
                            onChange={(e) => handleInputChange("name", e.target.value)}
                            required
                          />
                        </div>
                        <div className="flex flex-col justify-center items-start">
                          <label className="block text-sm font-medium mb-2 text-gray-300">Status</label>
                          <div className="flex items-center h-full pt-2">
                            <label className="relative inline-flex items-center cursor-pointer">
                              <input
                                type="checkbox"
                                checked={formData.status === "Active"}
                                onChange={e => handleInputChange("status", e.target.checked ? "Active" : "Inactive")}
                                className="sr-only peer"
                              />
                              <div className="w-10 h-6 bg-gray-700 rounded-full peer peer-checked:bg-[#0d7f3a] transition-colors"></div>
                              <div className={`absolute left-1 top-1 w-4 h-4 bg-white rounded-full shadow transition-transform duration-200 ${formData.status === "Active" ? "translate-x-4" : ""}`}></div>
                            </label>
                          </div>
                        </div>
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium mb-2 text-gray-300">
                          Description <span className="text-[#FAD007]">*</span>
                        </label>
                        <textarea 
                          className="w-full bg-[#141518] border border-gray-800 rounded px-3 py-2 text-sm text-gray-100 focus:outline-none focus:ring-2 focus:ring-yellow-500" 
                          rows={4} 
                          placeholder="Description" 
                          value={formData.description}
                          onChange={(e) => handleInputChange("description", e.target.value)}
                          required
                        />
                      </div>

                      {/* Link Configuration */}
                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium mb-2 text-gray-300">
                            Link Type <span className="text-yellow-500">*</span>
                          </label>
                          <div className="flex gap-4">
                            <label className="flex items-center">
                              <input
                                type="radio"
                                name="linkType"
                                value="external"
                                checked={formData.linkType === "external"}
                                onChange={(e) => handleInputChange("linkType", e.target.value)}
                                className="mr-2"
                              />
                              External Link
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
                              Internal Link
                            </label>
                          </div>
                        </div>

                        {formData.linkType === "external" ? (
                          <div>
                            <label className="block text-sm font-medium mb-2 text-gray-300">
                              External URL <span className="text-yellow-500">*</span>
                            </label>
                            <input 
                              type="url" 
                              className="w-full bg-[#141518] border-gray-800 rounded px-3 py-2 text-sm text-gray-100 focus:outline-none focus:ring-2 focus:ring-yellow-500" 
                              placeholder="https://example.com" 
                              value={formData.externalLink}
                              onChange={(e) => handleInputChange("externalLink", e.target.value)}
                              required={formData.linkType === "external"}
                            />
                          </div>
                        ) : (
                          <div>
                            <label className="block text-sm font-medium mb-2 text-gray-300">
                              Internal Path <span className="text-yellow-500">*</span>
                            </label>
                            <input 
                              type="text" 
                              className="w-full bg-[#141518] border-gray-800 rounded px-3 py-2 text-sm text-gray-100 focus:outline-none focus:ring-2 focus:ring-yellow-500" 
                              placeholder="/products/example" 
                              value={formData.internalLink}
                              onChange={(e) => handleInputChange("internalLink", e.target.value)}
                              required={formData.linkType === "internal"}
                            />
                          </div>
                        )}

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
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4">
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
                      
                      <div>
                        <label className="block text-sm font-medium mb-2 text-gray-300">
                          Image {!editModal && <span className="text-yellow-500">*</span>}
                        </label>
                        <input 
                          type="file" 
                          accept="image/*"
                          className="w-full bg-[#141518] border-gray-800 rounded px-3 py-2 text-sm text-gray-100 focus:outline-none focus:ring-2 focus:ring-yellow-500" 
                          onChange={handleImageChange}
                          required={!editModal}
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
                              className="max-h-40 object-contain mx-auto"
                            />
                          </div>
                        </div>
                      )}
                    </form>
                  </div>
                </div>
              </div>
              <div className="flex justify-end gap-2 mt-8 px-6 pb-6">
                <button 
                  type="button" 
                  className="px-6 py-2 rounded bg-gray-800 text-gray-300 hover:bg-gray-700" 
                  onClick={closeAddModal}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  form="adForm" 
                  className="px-6 py-2 rounded bg-[#FAD007] text-gray-900 font-semibold hover:brightness-80"
                  disabled={loading}
                >
                  {loading ? "Saving..." : "Save"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}