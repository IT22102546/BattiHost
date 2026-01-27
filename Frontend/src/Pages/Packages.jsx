import { useMemo, useState, useEffect } from "react";
import { FiSearch, FiPlus, FiTrash2, FiEdit3, FiX, FiPackage, FiEye, FiFilter } from "react-icons/fi";
import { FaSort, FaSortUp, FaSortDown } from "react-icons/fa";
import regularIcon from "../assets/images/icon1.png";
import digitalIcon from "../assets/images/icon2.png";

export default function Packages() {
  const [statusDropdownOpen, setStatusDropdownOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState("");
  const [query, setQuery] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [selectedPackage, setSelectedPackage] = useState(null);
  const [isSlideOpen, setIsSlideOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    type: "Regular",
    description: "",
    price: "",
    duration: "",
    maxAds: "",
    features: [""],
    status: "Active",
    popularity: "None"
  });
  
  const [formErrors, setFormErrors] = useState({});
  const [sortBy, setSortBy] = useState("name");
  const [sortOrder, setSortOrder] = useState("asc");
  const [packages, setPackages] = useState([]);
  const [isEditMode, setIsEditMode] = useState(false);
  const [deleteModal, setDeleteModal] = useState(null); // Added delete modal state

  // Fetch packages from API
  useEffect(() => {
    fetchPackages();
  }, []);

  

  const fetchPackages = async () => {
    setLoading(true);
    try {
      const response = await fetch('https://bc.battiads.com/api/packages');
      const data = await response.json();
      
      if (data.success) {
        setPackages(data.packages);
      } else {
        setError('Failed to fetch packages');
      }
    } catch (error) {
      console.error('Error fetching packages:', error);
      setError('Failed to fetch packages');
    } finally {
      setLoading(false);
    }
  };

  // Filter and sort packages
  const filtered = useMemo(() => {
    let result = packages.filter((pkg) =>
      (pkg.name.toLowerCase().includes(query.toLowerCase()) ||
      pkg.description.toLowerCase().includes(query.toLowerCase()) ||
      pkg.pid.toLowerCase().includes(query.toLowerCase())) &&
      (statusFilter === "" || pkg.status === statusFilter)
    );

    // Sort logic
    result.sort((a, b) => {
      let aValue = a[sortBy];
      let bValue = b[sortBy];
      if (typeof aValue === "string") {
        aValue = aValue.toLowerCase();
        bValue = bValue.toLowerCase();
      }
      if (sortOrder === "asc") {
        return aValue > bValue ? 1 : -1;
      } else {
        return aValue < bValue ? 1 : -1;
      }
    });
    return result;
  }, [packages, query, sortBy, sortOrder, statusFilter]);

  const handleSort = (field) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortBy(field);
      setSortOrder("asc");
    }
  };

  const getSortIcon = (field) => {
    if (sortBy !== field) return <FaSort className="w-3 h-3 text-gray-500" />;
    return sortOrder === "asc" ? 
      <FaSortUp className="w-3 h-3 text-[#fde720]" /> : 
      <FaSortDown className="w-3 h-3 text-[#fde720]" />;
  };

  const openDetailView = (pkg) => {
    setSelectedPackage(pkg);
    setIsSlideOpen(true);
  };

  const closeDetailView = () => {
    setIsSlideOpen(false);
    setTimeout(() => {
      setSelectedPackage(null);
    }, 300);
  };

  const removePackage = async (id) => {
    try {
      const response = await fetch(`https://bc.battiads.com/api/packages/${id}`, {
        method: 'DELETE'
      });
      
      const data = await response.json();
      
      if (data.success) {
        setPackages(packages.filter((pkg) => pkg._id !== id));
        
        if (selectedPackage && selectedPackage._id === id) {
          closeDetailView();
        }
        
        setSuccess('Package deleted successfully');
        setTimeout(() => setSuccess(null), 3000);
      } else {
        setError('Failed to delete package');
        setTimeout(() => setError(null), 3000);
      }
    } catch (error) {
      console.error('Error deleting package:', error);
      setError('Failed to delete package');
      setTimeout(() => setError(null), 3000);
    } finally {
      setDeleteModal(null);
    }
  };

  // Validate form data
  const validateForm = () => {
    const errors = {};
    
    if (!formData.name.trim()) {
      errors.name = "Package name is required";
    }
    
    if (!formData.type) {
      errors.type = "Package type is required";
    }
    
    if (!formData.description.trim()) {
      errors.description = "Description is required";
    }
    
    if (!formData.price || isNaN(formData.price) || parseFloat(formData.price) <= 0) {
      errors.price = "Valid price is required";
    }
    
    if (!formData.duration.trim()) {
      errors.duration = "Duration is required";
    }
    
    if (!formData.maxAds || isNaN(formData.maxAds) || parseInt(formData.maxAds) <= 0) {
      errors.maxAds = "Valid max ads count is required";
    }
    
    // Validate features (at least one non-empty feature)
    const validFeatures = formData.features.filter(f => f.trim() !== "");
    if (validFeatures.length === 0) {
      errors.features = "At least one feature is required";
    }
    
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
    
    if (formErrors[field]) {
      setFormErrors(prev => ({
        ...prev,
        [field]: ""
      }));
    }
  };

  const handleSubmitPackage = async () => {
    if (!validateForm()) {
      return;
    }
    
    try {
      const url = isEditMode ? `https://bc.battiads.com/api/packages/${formData._id}` : 'https://bc.battiads.com/api/packages';
      const method = isEditMode ? 'PUT' : 'POST';
      
      // Determine icon based on package type
      const icon = formData.type === "Digital" ? digitalIcon : regularIcon;
      
      const packageData = {
        name: formData.name,
        type: formData.type,
        description: formData.description,
        price: parseFloat(formData.price),
        duration: formData.duration,
        maxAds: parseInt(formData.maxAds),
        features: formData.features.filter(f => f.trim() !== ""),
        status: formData.status,
        popularity: formData.popularity,
        icon: icon
      };
      
      const response = await fetch(url, {
        method: method,
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(packageData)
      });
      
      const data = await response.json();
      
      if (data.success) {
        if (isEditMode) {
          setPackages(packages.map(pkg => pkg._id === formData._id ? data.package : pkg));
          setSuccess('Package updated successfully');
        } else {
          setPackages([...packages, data.package]);
          setSuccess('Package created successfully');
        }
        
        setShowModal(false);
        setFormData({
          name: "",
          type: "Regular",
          description: "",
          price: "",
          duration: "",
          maxAds: "",
          features: [""],
          status: "Active",
          popularity: "None"
        });
        setFormErrors({});
        setIsEditMode(false);
        
        setTimeout(() => setSuccess(null), 3000);
      } else {
        setError(data.error || 'Failed to save package');
        setTimeout(() => setError(null), 3000);
      }
    } catch (error) {
      console.error('Error saving package:', error);
      setError('Failed to save package');
      setTimeout(() => setError(null), 3000);
    }
  };

  const editPackage = (pkg) => {
    setFormData({
      _id: pkg._id,
      name: pkg.name,
      type: pkg.type,
      description: pkg.description,
      price: pkg.price.toString(),
      duration: pkg.duration,
      maxAds: pkg.maxAds.toString(),
      features: pkg.features.length > 0 ? pkg.features : [""],
      status: pkg.status,
      popularity: pkg.popularity || "None"
    });
    setIsEditMode(true);
    setShowModal(true);
  };

  const addFeature = () => {
    setFormData(prev => ({
      ...prev,
      features: [...prev.features, ""]
    }));
  };

  const updateFeature = (index, value) => {
    setFormData(prev => ({
      ...prev,
      features: prev.features.map((feature, i) => i === index ? value : feature)
    }));
  };

  const removeFeature = (index) => {
    if (formData.features.length <= 1) return;
    setFormData(prev => ({
      ...prev,
      features: prev.features.filter((_, i) => i !== index)
    }));
  };

  useEffect(() => {
    if (success) {
      const timer = setTimeout(() => setSuccess(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [success]);

  return (
    <>
      <div className="space-y-6 px-2 text-white ml-4 mr-4 mt-4">
        {/* Header */}
        <div className="flex flex-col gap-1 mb-2">
          <h1 className="text-3xl font-bold text-white">Package Management</h1>
          <p className="text-gray-400 text-sm mt-1">Drive business growth</p>
        </div>

        {/* Subtopic above search bar */}
        <div className="mb-2">
          <h2 className="text-2xl font-semibold text-white">Package</h2>
        </div>

        {/* Search, Filter, Status (left) and Add Package (right) */}
        <div className="flex flex-row items-center justify-between gap-4">
          {/* Left controls */}
          <div className="flex flex-row items-center gap-3">
            <div className="relative w-64">
              <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Search packages..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-[#1F2027] border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#fde720] focus:border-transparent"
              />
            </div>
            <button className="px-4 py-2 bg-[#1F2027] text-[#fde720] rounded-lg font-medium flex items-center gap-2 hover:bg-gray-600 transition-colors">
              <FiFilter className="w-4 h-4" />
              Filter
            </button>
            {/* Status dropdown placeholder */}
            <div className="relative">
              <button
                type="button"
                className="px-4 py-2 bg-[#1F2027] text-[#fde720] rounded-lg font-medium flex items-center gap-2 hover:bg-gray-600 transition-colors"
                onClick={() => setStatusDropdownOpen((open) => !open)}
              >
                {statusFilter ? statusFilter : "Status"}
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                </svg>
              </button>
              {statusDropdownOpen && (
                <div className="absolute left-0 mt-2 w-32 bg-gray-800 border border-gray-700 rounded-lg shadow-lg z-10">
                  <button
                    className={`block w-full text-left px-4 py-2 text-sm rounded-t-lg text-white hover:bg-gray-700 ${statusFilter === "" ? "bg-gray-700" : ""}`}
                    onClick={() => { setStatusFilter(""); setStatusDropdownOpen(false); }}
                  >All</button>
                  <button
                    className={`block w-full text-left px-4 py-2 text-sm text-white hover:bg-gray-700 ${statusFilter === "Active" ? "bg-gray-700" : ""}`}
                    onClick={() => { setStatusFilter("Active"); setStatusDropdownOpen(false); }}
                  >Active</button>
                  <button
                    className={`block w-full text-left px-4 py-2 text-sm rounded-b-lg text-white hover:bg-gray-700 ${statusFilter === "Inactive" ? "bg-gray-700" : ""}`}
                    onClick={() => { setStatusFilter("Inactive"); setStatusDropdownOpen(false); }}
                  >Inactive</button>
                </div>
              )}
            </div>
          </div>
          {/* Right control: Add Package button */}
          <button
            onClick={() => {
              setFormData({
                name: "",
                type: "Regular",
                description: "",
                price: "",
                duration: "",
                maxAds: "",
                features: [""],
                status: "Active",
                popularity: "None"
              });
              setIsEditMode(false);
              setShowModal(true);
            }}
            className="flex items-center gap-2 bg-[#fde720] text-black px-6 py-3 rounded-lg font-semibold hover:brightness-95 transition-all w-fit"
          >
            <FiPlus className="w-5 h-5" />
            Add Package
          </button>
        </div>

        {/* Success Message */}
        {success && (
          <div className="bg-green-900/20 border border-green-500 text-green-300 p-4 rounded-lg mb-4">
            {success}
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="bg-red-900/20 border border-red-500 text-red-300 p-4 rounded-lg mb-4">
            {error}
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="text-center py-12 bg-gray-900">
            <p className="text-gray-400">Loading packages...</p>
          </div>
        )}

        {/* Packages Table */}
        {!loading && (
          <div className="overflow-x-auto rounded-lg">
            <table className="w-full divide-y divide-gray-700 rounded-lg">
              <thead className="">
                <tr>
                  <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-300 w-8">
                    <input
                      type="checkbox"
                      className="rounded border-gray-600 bg-gray-700 text-[#fde720] focus:ring-[#fde720] focus:ring-offset-gray-800"
                    />
                  </th>
                  
                  <th 
                    scope="col" 
                    className="px-6 py-3.5 text-left text-sm font-semibold text-gray-300 cursor-pointer hover:text-white transition-colors"
                    onClick={() => handleSort("pid")}
                  >
                    <div className="flex items-center gap-2">
                      PID
                      {getSortIcon("pid")}
                    </div>
                  </th>
                  
                  <th scope="col" className="px-6 py-3.5 text-left text-sm font-semibold text-gray-300">
                    Icon
                  </th>
                  
                  <th 
                    scope="col" 
                    className="px-6 py-3.5 text-left text-sm font-semibold text-gray-300 cursor-pointer hover:text-white transition-colors"
                    onClick={() => handleSort("name")}
                  >
                    <div className="flex items-center gap-2">
                      Name
                      {getSortIcon("name")}
                    </div>
                  </th>
                  
                  <th 
                    scope="col" 
                    className="px-6 py-3.5 text-left text-sm font-semibold text-gray-300 cursor-pointer hover:text-white transition-colors"
                    onClick={() => handleSort("type")}
                  >
                    <div className="flex items-center gap-2">
                      Type
                      {getSortIcon("type")}
                    </div>
                  </th>
                  
                  <th scope="col" className="px-6 py-3.5 text-left text-sm font-semibold text-gray-300">
                    Description
                  </th>
                  
                  <th 
                    scope="col" 
                    className="px-6 py-3.5 text-left text-sm font-semibold text-gray-300 cursor-pointer hover:text-white transition-colors"
                    onClick={() => handleSort("status")}
                  >
                    <div className="flex items-center gap-2">
                      Status
                      {getSortIcon("status")}
                    </div>
                  </th>
                  
                  <th scope="col" className="px-6 py-3.5 text-left text-sm font-semibold text-gray-300">
                    Actions
                  </th>
                </tr>
              </thead>
              
              <tbody className="bg-[#0f0f0f] divide-y divide-gray-700">
                {filtered.map((pkg, idx) => (
                  <tr key={pkg._id} className={`hover:bg-[#1f1f27] transition-colors ${idx % 2 === 0 ? 'bg-[#1F2027]' : 'bg-[#0F0F0F]'}`}>
                    <td className="px-3 py-4 whitespace-nowrap">
                      <input
                        type="checkbox"
                        className="rounded border-gray-600 bg-gray-700 text-[#fde720] focus:ring-[#fde720] focus:ring-offset-gray-800"
                      />
                    </td>
                    
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                      {pkg.pid}
                    </td>
                    
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                     <img src={pkg.icon || (pkg.type === "Digital" ? digitalIcon : regularIcon)} />

                    </td>
                    
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-white">{pkg.name}</div>
                      <div className="text-sm text-gray-400">{pkg.duration}</div>
                    </td>
                    
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                      {pkg.type}
                    </td>
                    
                    <td className="px-6 py-4 text-sm text-gray-300 max-w-xs">
                      <div className="truncate">{pkg.description}</div>
                    </td>
                    
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        pkg.status === "Active" 
                          ? "bg-[#0d7e3b] text-white" 
                          : "bg-[#f04343] text-white"
                      }`}>
                        {pkg.status}
                      </span>
                    </td>
                    
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => openDetailView(pkg)}
                          className="text-blue-400 hover:text-blue-300 transition-colors"
                          title="View Details"
                        >
                          <FiEye className="w-4 h-4" />
                        </button>
                        
                        <button
                          onClick={() => editPackage(pkg)}
                          className="text-yellow-400 hover:text-yellow-300 transition-colors"
                          title="Edit Package"
                        >
                          <FiEdit3 className="w-4 h-4" />
                        </button>
                        
                        <button
                          onClick={() => setDeleteModal(pkg._id)}
                          className="text-red-400 hover:text-red-300 transition-colors"
                          title="Delete Package"
                        >
                          <FiTrash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            
            {filtered.length === 0 && (
              <div className="text-center py-12 bg-gray-900">
                <FiPackage className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                <p className="text-gray-400">No packages found</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Package Detail Slide */}
      {selectedPackage && (
        <div 
          className={`fixed inset-0 z-50 overflow-hidden transition-all duration-300 ${
            isSlideOpen ? 'visible' : 'invisible'
          }`}
          style={{ top: 0, left: 0, right: 0, bottom: 0 }}
        >
          <div className="absolute inset-0 bg-black bg-opacity-50" onClick={closeDetailView} />
          
          <div 
            className={`absolute right-0 w-full max-w-md transform transition-transform duration-300 ease-in-out ${
              isSlideOpen ? 'translate-x-0' : 'translate-x-full'
            }`}
            style={{ 
              backgroundColor: '#1a1b1e',
              top: 0,
              bottom: 0,
              height: '100vh'
            }}
          >
            <div className="flex flex-col h-full">
              {/* Header */}
              <div className="flex items-center justify-between p-6 border-b border-gray-700 flex-shrink-0">
                <h2 className="text-xl font-semibold text-white">Package Details</h2>
                <button
                  onClick={closeDetailView}
                  className="text-gray-400 hover:text-white transition-colors"
                >
                  <FiX className="w-6 h-6" />
                </button>
              </div>
              
              {/* Content */}
              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                {/* Package Info */}
                <div className="text-center">
                  <div className="mb-3 flex justify-center">
                    <img src={selectedPackage.icon || (selectedPackage.type === "Digital" ? digitalIcon : regularIcon)} alt={selectedPackage.name} className="w-16 h-16 object-contain" />
                  </div>
                  <h3 className="text-xl font-semibold text-white mb-1">{selectedPackage.name}</h3>
                  <p className="text-gray-400 text-sm">{selectedPackage.pid}</p>
                  <p className="text-gray-400 text-sm mt-1">Type: {selectedPackage.type}</p>
                  {selectedPackage.popularity && selectedPackage.popularity !== "None" && (
                    <p className="text-gray-400 text-sm mt-1">Popularity: {selectedPackage.popularity}</p>
                  )}
                </div>
                
                {/* Price and Duration */}
                <div className="bg-gray-800 p-4 rounded-lg">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-gray-400">Price</span>
                    <span className="text-xl font-bold text-[#fde720]">LKR {selectedPackage.price}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-400">Duration</span>
                    <span className="text-white">{selectedPackage.duration}</span>
                  </div>
                </div>
                
                {/* Status and Stats */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-gray-800 p-4 rounded-lg text-center">
                    <p className="text-gray-400 text-sm mb-1">Status</p>
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      selectedPackage.status === "Active" 
                        ? "bg-green-900/30 text-green-300 border border-green-700" 
                        : "bg-red-900/30 text-red-300 border border-red-700"
                    }`}>
                      {selectedPackage.status}
                    </span>
                  </div>
                  <div className="bg-gray-800 p-4 rounded-lg text-center">
                    <p className="text-gray-400 text-sm mb-1">Max Ads</p>
                    <p className="text-white font-semibold">{selectedPackage.maxAds}</p>
                  </div>
                </div>
                
                {/* Description */}
                <div>
                  <h4 className="text-white font-semibold mb-2">Description</h4>
                  <p className="text-gray-300 text-sm leading-relaxed">{selectedPackage.description}</p>
                </div>
                
                {/* Features */}
                <div>
                  <h4 className="text-white font-semibold mb-3">Features</h4>
                  <ul className="space-y-2">
                    {selectedPackage.features.map((feature, index) => (
                      <li key={index} className="flex items-center gap-2 text-gray-300 text-sm">
                        <span className="text-green-400">✓</span>
                        {feature}
                      </li>
                    ))}
                  </ul>
                </div>
                
                {/* Additional Info */}
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-gray-400">Created Date</span>
                    <span className="text-white">{new Date(selectedPackage.createdAt).toLocaleDateString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Subscribers</span>
                    <span className="text-white">{selectedPackage.subscriberCount || 0}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add/Edit Package Modal */}
      {showModal && (
        <div className={`fixed inset-0 z-50 overflow-hidden transition-all duration-300 ${showModal ? 'visible' : 'invisible'}`} style={{top:0,left:0,right:0,bottom:0}}>
          <div className="absolute inset-0 bg-black bg-opacity-50" onClick={() => setShowModal(false)} />
          <div className={`absolute right-0 w-full max-w-lg transform transition-transform duration-300 ease-in-out ${showModal ? 'translate-x-0' : 'translate-x-full'}`} style={{backgroundColor:'#18191c',top:0,bottom:0,height:'100vh'}}>
            <div className="flex flex-col h-full">
              <div className="border-b border-gray-800 px-6 py-4 flex items-center justify-between rounded-t-lg bg-[#18191c]">
                <span className="text-sm text-white font-semibold">
                  {isEditMode ? 'Edit Package' : 'Add New Package'}
                </span>
                <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-white">
                  <FiX className="w-6 h-6" />
                </button>
              </div>
              <div className="p-5 flex-1 overflow-y-auto">
                <div className="bg-[#09090A] rounded-lg p-5">
                  <div className="text-white text-sm font-semibold mb-3">Package information</div>
                  <div className="grid grid-cols-2 gap-x-6 gap-y-4 items-start">
                    <div className="flex flex-col gap-2 col-span-1">
                      <label className="text-xs text-gray-300 font-medium">Name *</label>
                      <input
                        type="text"
                        value={formData.name}
                        onChange={e => handleInputChange('name', e.target.value)}
                        placeholder="Enter name"
                        className="bg-[#232427] text-white rounded-md px-3 py-2 border-none outline-none placeholder-gray-500 text-sm"
                      />
                      {formErrors.name && <span className="text-red-400 text-xs">{formErrors.name}</span>}
                    </div>
                    
                    <div className="flex flex-col gap-2 col-span-1">
                      <label className="text-xs text-gray-300 font-medium">Type *</label>
                      <select
                        value={formData.type}
                        onChange={e => handleInputChange('type', e.target.value)}
                        className="bg-[#232427] text-white rounded-md px-3 py-2 border-none outline-none text-sm"
                      >
                        <option value="Regular">Regular</option>
                        <option value="Digital">Digital</option>
                      </select>
                      {formErrors.type && <span className="text-red-400 text-xs">{formErrors.type}</span>}
                    </div>
                    
                    <div className="flex flex-col gap-2 col-span-1">
                      <label className="text-xs text-gray-300 font-medium">Price *</label>
                      <input
                        type="number"
                        value={formData.price}
                        onChange={e => handleInputChange('price', e.target.value)}
                        placeholder="Enter price"
                        className="bg-[#232427] text-white rounded-md px-3 py-2 border-none outline-none placeholder-gray-500 text-sm"
                      />
                      {formErrors.price && <span className="text-red-400 text-xs">{formErrors.price}</span>}
                    </div>
                    
                    <div className="flex flex-col gap-2 col-span-1">
                      <label className="text-xs text-gray-300 font-medium">Duration *</label>
                      <input
                        type="text"
                        value={formData.duration}
                        onChange={e => handleInputChange('duration', e.target.value)}
                        placeholder="e.g., 30 days"
                        className="bg-[#232427] text-white rounded-md px-3 py-2 border-none outline-none placeholder-gray-500 text-sm"
                      />
                      {formErrors.duration && <span className="text-red-400 text-xs">{formErrors.duration}</span>}
                    </div>
                    
                    <div className="flex flex-col gap-2 col-span-1">
                      <label className="text-xs text-gray-300 font-medium">Max Ads *</label>
                      <input
                        type="number"
                        value={formData.maxAds}
                        onChange={e => handleInputChange('maxAds', e.target.value)}
                        placeholder="Enter max ads"
                        className="bg-[#232427] text-white rounded-md px-3 py-2 border-none outline-none placeholder-gray-500 text-sm"
                      />
                      {formErrors.maxAds && <span className="text-red-400 text-xs">{formErrors.maxAds}</span>}
                    </div>
                    
                    <div className="flex flex-col gap-2 col-span-1">
                      <label className="text-xs text-gray-300 font-medium">Popularity</label>
                      <select
                        value={formData.popularity}
                        onChange={e => handleInputChange('popularity', e.target.value)}
                        className="bg-[#232427] text-white rounded-md px-3 py-2 border-none outline-none text-sm"
                      >
                        <option value="None">None</option>
                        <option value="Popular">Popular</option>
                        <option value="Recommended">Recommended</option>
                      </select>
                    </div>
                    
                    <div className="flex flex-col gap-2 col-span-1">
                      <label className="text-xs text-gray-300 font-medium">Status</label>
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
                    
                    <div className="col-span-2 flex flex-col gap-2">
                      <label className="text-xs text-gray-300 font-medium">Description *</label>
                      <textarea
                        value={formData.description}
                        onChange={e => handleInputChange('description', e.target.value)}
                        placeholder="Description"
                        rows={4}
                        className="bg-[#232427] text-white rounded-md px-3 py-2 border-none outline-none placeholder-gray-500 text-sm resize-none"
                      />
                      {formErrors.description && <span className="text-red-400 text-xs">{formErrors.description}</span>}
                    </div>
                    
                    <div className="col-span-2 flex flex-col gap-2">
                      <div className="flex justify-between items-center">
                        <label className="text-xs text-gray-300 font-medium">Features *</label>
                        <button
                          type="button"
                          onClick={addFeature}
                          className="text-xs text-[#fde720] hover:underline"
                        >
                          + Add Feature
                        </button>
                      </div>
                      
                      {formData.features.map((feature, index) => (
                        <div key={index} className="flex items-center gap-2 mb-2">
                          <input
                            type="text"
                            value={feature}
                            onChange={e => updateFeature(index, e.target.value)}
                            placeholder={`Feature ${index + 1}`}
                            className="flex-1 bg-[#232427] text-white rounded-md px-3 py-2 border-none outline-none placeholder-gray-500 text-sm"
                          />
                          {formData.features.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeFeature(index)}
                              className="text-red-400 hover:text-red-300 p-2"
                            >
                              <FiTrash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      ))}
                      {formErrors.features && <span className="text-red-400 text-xs">{formErrors.features}</span>}
                    </div>
                  </div>
                </div>
                <div className="flex justify-end gap-3 mt-6">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="px-5 py-2 rounded-md bg-[#191717] text-gray-300 font-medium hover:brightness-95"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSubmitPackage}
                    className="px-5 py-2 rounded-md bg-[#FAD007] text-black font-semibold hover:brightness-95"
                  >
                    {isEditMode ? 'Update' : 'Save'}
                  </button>
                </div>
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
            <p className="text-gray-300 mb-6">Are you sure you want to delete this package? This action cannot be undone.</p>
            <div className="flex justify-end gap-3">
              <button 
                className="px-4 py-2 rounded bg-gray-700 text-gray-300 hover:bg-gray-600"
                onClick={() => setDeleteModal(null)}
              >
                Cancel
              </button>
              <button 
                className="px-4 py-2 rounded bg-red-600 text-white hover:bg-red-700"
                onClick={() => removePackage(deleteModal)}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}