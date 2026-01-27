import { useState, useEffect, useRef } from "react";
import {
  Search,
  Filter,
  Calendar,
  Phone,
  MapPin,
  Tag,
  User,
  CheckCircle,
  XCircle,
  Clock,
  Eye,
  Trash2,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  MoreHorizontal,
  Save,
  X,
  Maximize,
  Users,
  Edit,
  Download,
  ArrowLeft,
  Globe,
  EyeOff
} from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";

export default function AdsDirectory() {
  const [ads, setAds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [filters, setFilters] = useState({
    status: "all",
    category: "all",
    district: "all",
    search: "",
    username: "",
    userId: "",
  });
  const [showFilters, setShowFilters] = useState(false);
  const [selectedAd, setSelectedAd] = useState(null);
  const [categories, setCategories] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [actionLoading, setActionLoading] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");
  const [showRejectionModal, setShowRejectionModal] = useState(false);
  const [deleteConfirmModal, setDeleteConfirmModal] = useState(false);
  const [adToDelete, setAdToDelete] = useState(null);
  const [openActionMenuId, setOpenActionMenuId] = useState(null);
  const actionMenuRef = useRef(null);
  const [selectedAds, setSelectedAds] = useState([]);
  const [selectAll, setSelectAll] = useState(false);

  const [showApprovalModal, setShowApprovalModal] = useState(false);
  const [approvalData, setApprovalData] = useState({
    district: "",
    category: ""
  });

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [sorting, setSorting] = useState({
    field: "postingDate",
    direction: "desc",
  });

  const [isSlideOpen, setIsSlideOpen] = useState(false);

  const [editedImages, setEditedImages] = useState([]);
  const [imagesModified, setImagesModified] = useState(false);
  const [fullscreenImage, setFullscreenImage] = useState(null);

  const navigate = useNavigate();
  const location = useLocation();

  const districtOptions = [
    "Ampara", "Anuradhapura", "Badulla", "Batticaloa", "Colombo",
    "Galle", "Gampaha", "Hambantota", "Jaffna", "Kalutara",
    "Kandy", "Kegalle", "Kilinochchi", "Kurunegala", "Mannar",
    "Matale", "Matara", "Monaragala", "Mullaitivu", "Nuwara Eliya",
    "Polonnaruwa", "Puttalam", "Ratnapura", "Trincomalee", "Vavuniya"
  ];

  const categoryOptions = [
    'Land Sale',
    'House Sale',
    'Vacancies',
    'Baby Staff',
    'Business Ads',
    'Rent',
    'Service',
    'Courses',
    'Vehicles',
    'Electronics',
    'Clothes',
    'Other',
    'Health & Beauty',
    'Shop Sale',
    'Food & Events'
  ];

  // Check for filters from user management page
  useEffect(() => {
    const checkForFilters = () => {
      const storedFilters = sessionStorage.getItem('adsDirectoryFilters');
      if (storedFilters) {
        try {
          const filterData = JSON.parse(storedFilters);
          if (Date.now() - filterData.timestamp < 5 * 60 * 1000) {
            setFilters(prev => ({
              ...prev,
              userId: filterData.userId || "",
              username: filterData.username || "",
              status: filterData.status || "all"
            }));
            setSuccess(`Showing ${filterData.status} ads for user: ${filterData.username}`);
            
            setTimeout(() => {
              sessionStorage.removeItem('adsDirectoryFilters');
            }, 1000);
          }
        } catch (err) {
          console.error("Error parsing stored filters:", err);
        }
      }

      if (location.state) {
        const { userId, userFilter, statusFilter } = location.state;
        if (userId || userFilter || statusFilter) {
          setFilters(prev => ({
            ...prev,
            userId: userId || "",
            username: userFilter || "",
            status: statusFilter || "all"
          }));
          
          if (userFilter && statusFilter) {
            setSuccess(`Showing ${statusFilter} ads for user: ${userFilter}`);
          } else if (userFilter) {
            setSuccess(`Showing ads for user: ${userFilter}`);
          } else if (statusFilter) {
            setSuccess(`Showing ${statusFilter} ads`);
          }
        }
      }
    };

    checkForFilters();
  }, [location.state]);

  const getImageUrl = (imagePath) => {
    if (!imagePath) return null;

    if (imagePath.startsWith('ad-') || imagePath.startsWith('digital-ad-')) {
      return `/uploads/${imagePath}`;
    }

    if (imagePath.startsWith('/uploads/')) {
      return imagePath;
    }

    if (imagePath.startsWith('http')) {
      return imagePath;
    }

    return `/uploads/${imagePath}`;
  };

  useEffect(() => {
    const fetchAds = async () => {
      try {
        setError(null);
        setSuccess(null);
        setLoading(true);
        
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
            rejectionReason: ad.rejectionReason,
            isPublished: ad.isPublished || false
          }));
          
          digitalAds = formattedDigitalAds;
        }

        // Combine both types of ads
        const allAds = [...regularAds, ...digitalAds];
        setAds(allAds);

        // Extract unique categories and districts from regular ads only
        const uniqueCategories = [
          ...new Set(regularAds.map((ad) => ad.category).filter(Boolean)),
        ];
        const uniqueDistricts = [
          ...new Set(regularAds.map((ad) => ad.district).filter(Boolean)),
        ];

        setCategories(uniqueCategories);
        setDistricts(uniqueDistricts);

        setLoading(false);
      } catch (err) {
        console.error("Error fetching ads:", err);
        setError(err.message);
        setLoading(false);
      }
    };

    fetchAds();

    return () => {
      setError(null);
      setSuccess(null);
    };
  }, []);

  useEffect(() => {
    if (success) {
      const timer = setTimeout(() => {
        setSuccess(null);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [success]);

  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => {
        setError(null);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [error]);

  useEffect(() => {
    function handleClickOutside(event) {
      if (
        openActionMenuId &&
        actionMenuRef.current &&
        !actionMenuRef.current.contains(event.target)
      ) {
        setOpenActionMenuId(null);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [actionMenuRef, openActionMenuId]);

  // UPDATED FUNCTION: Toggle publish status for both regular and digital ads
// UPDATED FUNCTION: Toggle publish status for both regular and digital ads
const handleTogglePublish = async (adId = null, isPublished = null) => {
  try {
    setActionLoading(true);

    const adsToProcess = adId
      ? [ads.find(ad => ad._id === adId)]
      : selectedAds.filter(ad => ad.status === "approved");

    if (adsToProcess.length === 0) {
      setError("No approved advertisements selected for publish/unpublish");
      setActionLoading(false);
      return;
    }

    // If isPublished is not provided, toggle the first ad's current state
    let targetPublishState = isPublished;
    if (targetPublishState === null && adsToProcess[0]) {
      targetPublishState = !adsToProcess[0].isPublished;
    }

    const action = targetPublishState ? "publish" : "unpublish";
    const confirmMessage = adsToProcess.length === 1
      ? `Are you sure you want to ${action} the advertisement "${adsToProcess[0].heading}"?`
      : `Are you sure you want to ${action} ${adsToProcess.length} advertisements?`;

    if (!confirm(confirmMessage)) {
      setActionLoading(false);
      return;
    }

    let successCount = 0;
    let failCount = 0;

    // Single ad publish/unpublish
    if (adId) {
      const ad = adsToProcess[0];
      const isDigital = ad.isDigital;
      
      try {
        // FIXED: Use correct endpoint for digital ads
        const endpoint = isDigital 
          ? `https://bc.battiads.com/api/digitaladvertisements/${adId}/publish`
          : `https://bc.battiads.com/api/advertisements/${adId}/publish`;

        console.log(`🔄 ${action}ing ${isDigital ? 'digital' : 'regular'} ad:`, {
          endpoint,
          adId,
          isPublished: targetPublishState
        });

        const response = await fetch(endpoint, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({
            isPublished: targetPublishState
          }),
        });

        const responseData = await response.json();
        console.log(`📤 ${action} response:`, responseData);

        if (response.ok) {
          successCount++;
          // Update local state
          setAds((prevAds) =>
            prevAds.map((prevAd) =>
              prevAd._id === adId
                ? { ...prevAd, isPublished: targetPublishState }
                : prevAd
            )
          );

          if (selectedAd && selectedAd._id === adId) {
            setSelectedAd({
              ...selectedAd,
              isPublished: targetPublishState
            });
          }
        } else {
          console.error(`❌ ${action} failed:`, responseData);
          failCount++;
        }
      } catch (error) {
        console.error(`❌ Error ${action}ing ${isDigital ? 'digital' : 'regular'} ad ${adId}:`, error);
        failCount++;
      }
    } else {
      // Bulk publish/unpublish - separate regular and digital ads
      const regularAdIds = adsToProcess.filter(ad => !ad.isDigital).map(ad => ad._id);
      const digitalAdIds = adsToProcess.filter(ad => ad.isDigital).map(ad => ad._id);

      // Process regular ads
      if (regularAdIds.length > 0) {
        try {
          const response = await fetch("https://bc.battiads.com/api/advertisements/bulk-publish", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            credentials: "include",
            body: JSON.stringify({
              adIds: regularAdIds,
              isPublished: targetPublishState
            }),
          });

          if (response.ok) {
            const result = await response.json();
            successCount += result.data ? result.data.length : regularAdIds.length;
          } else {
            failCount += regularAdIds.length;
          }
        } catch (error) {
          console.error(`❌ Error bulk ${action}ing regular ads:`, error);
          failCount += regularAdIds.length;
        }
      }

      // Process digital ads
      if (digitalAdIds.length > 0) {
        try {
          const response = await fetch("https://bc.battiads.com/api/digitaladvertisements/bulk-publish", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            credentials: "include",
            body: JSON.stringify({
              adIds: digitalAdIds,
              isPublished: targetPublishState
            }),
          });

          if (response.ok) {
            const result = await response.json();
            successCount += result.data ? result.data.length : digitalAdIds.length;
          } else {
            failCount += digitalAdIds.length;
          }
        } catch (error) {
          console.error(`❌ Error bulk ${action}ing digital ads:`, error);
          failCount += digitalAdIds.length;
        }
      }

      // Update local state for all processed ads
      setAds((prevAds) =>
        prevAds.map((prevAd) =>
          adsToProcess.some(ad => ad._id === prevAd._id)
            ? { ...prevAd, isPublished: targetPublishState }
            : prevAd
        )
      );

      // Update selected ad if it's in the bulk operation
      if (selectedAd && adsToProcess.some(ad => ad._id === selectedAd._id)) {
        setSelectedAd({
          ...selectedAd,
          isPublished: targetPublishState
        });
      }
    }

    if (successCount > 0 && failCount === 0) {
      setSuccess(
        `${successCount} advertisement${successCount > 1 ? "s" : ""} ${action}ed successfully`
      );
    } else if (successCount > 0 && failCount > 0) {
      setSuccess(
        `${successCount} advertisement${successCount > 1 ? "s" : ""} ${action}ed successfully. ${failCount} failed.`
      );
    } else {
      setError(
        `Failed to ${action} ${failCount} advertisement${failCount > 1 ? "s" : ""}`
      );
    }

    // Reset selections
    setSelectedAds([]);
    setSelectAll(false);

  } catch (err) {
    console.error(`❌ Error ${action}ing advertisement(s):`, err);
    setError(err.message || `Failed to ${action} advertisement(s)`);
  } finally {
    setActionLoading(false);
  }
};

  // Rest of your existing functions remain the same...
  const filteredAds = ads.filter((ad) => {
    // Status filter
    if (filters.status !== "all" && ad.status !== filters.status) {
      return false;
    }

    // Category filter
    if (filters.category !== "all" && ad.category !== filters.category) {
      return false;
    }

    // District filter
    if (filters.district !== "all" && ad.district !== filters.district) {
      return false;
    }

    // User ID filter (from user management) - PRIMARY FILTER
    if (filters.userId) {
      if (ad.userId !== filters.userId && ad.userId?._id !== filters.userId) {
        return false;
      }
    }

    // Username filter (fallback)
    if (filters.username && !filters.userId && ad.username !== filters.username) {
      return false;
    }

    // Search filter
    if (filters.search) {
      const searchTerm = filters.search.toLowerCase();
      return (
        (ad.heading && ad.heading.toLowerCase().includes(searchTerm)) ||
        (ad.details && ad.details.toLowerCase().includes(searchTerm)) ||
        (ad.username && ad.username.toLowerCase().includes(searchTerm))
      );
    }

    return true;
  });

  const handleFilterChange = (filterName, value) => {
    setFilters((prev) => ({ ...prev, [filterName]: value }));
    setCurrentPage(1);
  };

  // Clear username filter
  const clearUsernameFilter = () => {
    setFilters(prev => ({ ...prev, username: "" }));
  };

  // Clear userId filter
  const clearUserIdFilter = () => {
    setFilters(prev => ({ ...prev, userId: "", username: "" }));
  };

  // Clear status filter
  const clearStatusFilter = () => {
    setFilters(prev => ({ ...prev, status: "all" }));
  };

  // Clear all filters
  const clearAllFilters = () => {
    setFilters({
      status: "all",
      category: "all",
      district: "all",
      search: "",
      username: "",
      userId: "",
    });
    setCurrentPage(1);
  };

  const handleAdSelect = (ad) => {
    setSelectedAd(ad);
    setEditedImages(ad.images ? [...ad.images] : []);
    setImagesModified(false);
    setIsSlideOpen(true);
  };

  const closeDetailView = () => {
    if (imagesModified) {
      if (
        !confirm(
          "You have unsaved changes to the images. Are you sure you want to close without saving?"
        )
      ) {
        return;
      }
    }

    setIsSlideOpen(false);
    setTimeout(() => {
      setSelectedAd(null);
      setRejectionReason("");
      setShowRejectionModal(false);
      setEditedImages([]);
      setImagesModified(false);
      setFullscreenImage(null);
    }, 300);
  };

  const handleImageRemove = (index) => {
    setEditedImages((prev) => {
      const newImages = [...prev];
      newImages.splice(index, 1);
      setImagesModified(true);
      return newImages;
    });
  };

  const handleSaveImages = async () => {
    if (!selectedAd || !imagesModified) return;

    setActionLoading(true);
    try {
      // For digital ads, handle single image update
      if (selectedAd.isDigital) {
        const response = await fetch(
          `https://bc.battiads.com/api/digitaladvertisements/${selectedAd._id}`,
          {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
            },
            credentials: "include",
            body: JSON.stringify({
              image: editedImages[0] || null // Digital ads have single image
            }),
          }
        );

        if (!response.ok) {
          throw new Error("Failed to update digital advertisement image");
        }

        setAds((prevAds) =>
          prevAds.map((ad) =>
            ad._id === selectedAd._id ? { ...ad, images: editedImages } : ad
          )
        );

        setSelectedAd({ ...selectedAd, images: editedImages });
        setImagesModified(false);
        setSuccess("Digital advertisement image updated successfully");
      } else {
        // Regular ads with multiple images
        const response = await fetch(
          `https://bc.battiads.com/api/advertisements/${selectedAd._id}/images`,
          {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
            },
            credentials: "include",
            body: JSON.stringify({
              images: editedImages,
            }),
          }
        );

        if (!response.ok) {
          throw new Error("Failed to update advertisement images");
        }

        setAds((prevAds) =>
          prevAds.map((ad) =>
            ad._id === selectedAd._id ? { ...ad, images: editedImages } : ad
          )
        );

        setSelectedAd({ ...selectedAd, images: editedImages });
        setImagesModified(false);
        setSuccess("Advertisement images updated successfully");
      }
    } catch (error) {
      setError(error.message || "Failed to update images");
    } finally {
      setActionLoading(false);
    }
  };

  const openApprovalModal = (adId = null, isEdit = false) => {
    if (adId) {
      const ad = ads.find(a => a._id === adId);
      if (ad) {
        setApprovalData({
          district: ad.district || "",
          category: ad.category || ""
        });
      }
    } else {
      setApprovalData({
        district: "",
        category: ""
      });
    }
    setShowApprovalModal(true);
  };

  const handleUpdateDistrictCategory = async (adId = null) => {
    try {
      setActionLoading(true);

      const adsToProcess = adId
        ? ads.filter((ad) => ad._id === adId)
        : selectedAds;

      // Filter out digital ads (they don't have district/category)
      const regularAdsToProcess = adsToProcess.filter(ad => !ad.isDigital);

      if (regularAdsToProcess.length === 0) {
        setError("No regular advertisements selected for update. Digital ads don't have district/category.");
        setActionLoading(false);
        return;
      }

      if (!approvalData.district || !approvalData.category) {
        setError("District and Category are required");
        setActionLoading(false);
        return;
      }

      const confirmMessage = adId
        ? `Update district and category for "${adsToProcess[0].heading}"?\n\nDistrict: ${approvalData.district}\nCategory: ${approvalData.category}`
        : `Update district and category for ${adsToProcess.length} advertisements?\n\nDistrict: ${approvalData.district}\nCategory: ${approvalData.category}`;

      if (!confirm(confirmMessage)) {
        setActionLoading(false);
        return;
      }

      let successCount = 0;
      let failCount = 0;

      for (const ad of adsToProcess) {
        try {
          const response = await fetch(`https://bc.battiads.com/api/advertisements/${ad._id}/district-category`, {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
            },
            credentials: "include",
            body: JSON.stringify({
              district: approvalData.district,
              category: approvalData.category,
            }),
          });

          if (response.ok) {
            successCount++;
            // Update local state
            setAds((prevAds) =>
              prevAds.map((prevAd) =>
                prevAd._id === ad._id
                  ? { ...prevAd, district: approvalData.district, category: approvalData.category }
                  : prevAd
              )
            );

            if (selectedAd && selectedAd._id === ad._id) {
              setSelectedAd({
                ...selectedAd,
                district: approvalData.district,
                category: approvalData.category
              });
            }
          } else {
            const errorData = await response.json();
            console.error(`Failed to update ad ${ad._id}:`, errorData);
            failCount++;
          }
        } catch (error) {
          console.error(`Error updating ad ${ad._id}:`, error);
          failCount++;
        }
      }

      if (successCount > 0 && failCount === 0) {
        setSuccess(
          `${successCount} advertisement${
            successCount > 1 ? "s" : ""
          } updated successfully`
        );
      } else if (successCount > 0 && failCount > 0) {
        setSuccess(
          `${successCount} advertisement${
            successCount > 1 ? "s" : ""
          } updated successfully. ${failCount} failed.`
        );
      } else {
        setError(
          `Failed to update ${failCount} advertisement${
            failCount > 1 ? "s" : ""
          }`
        );
      }

      setSelectedAds([]);
      setSelectAll(false);
      setShowApprovalModal(false);
      setApprovalData({ district: "", category: "" });

    } catch (err) {
      console.error("Error updating advertisement(s):", err);
      setError(err.message || "Failed to update advertisement(s)");
    } finally {
      setActionLoading(false);
    }
  };

  const handleApprove = async (adId = null) => {
    try {
      setActionLoading(true);

      const adsToProcess = adId
        ? ads.filter((ad) => ad._id === adId)
        : selectedAds;

      // Include both pending and pending_payment status for approval
      const approvableAds = adsToProcess.filter((ad) => 
        ad.status === "pending" || ad.status === "pending_payment"
      );
      
      if (approvableAds.length === 0) {
        setError("No approvable advertisements selected. Only pending or pending_payment ads can be approved.");
        setActionLoading(false);
        return;
      }

      // Check if any digital ads are selected
      const digitalAds = approvableAds.filter(ad => ad.isDigital);
      const regularAds = approvableAds.filter(ad => !ad.isDigital);

      // For regular ads, district and category are required
      if (regularAds.length > 0 && (!approvalData.district || !approvalData.category)) {
        setError("District and Category are required for regular advertisements");
        setActionLoading(false);
        return;
      }

      let successCount = 0;
      let failCount = 0;

      for (const ad of approvableAds) {
        try {
          // Prepare request body based on ad type
          const requestBody = {
            status: "approved"
          };

          // Add district and category only for regular ads
          if (!ad.isDigital) {
            requestBody.district = approvalData.district;
            requestBody.category = approvalData.category;
          }

          // Use different endpoints for digital vs regular ads
          const endpoint = ad.isDigital 
            ? `https://bc.battiads.com/api/digitaladvertisements/${ad._id}/status`
            : `https://bc.battiads.com/api/advertisements/${ad._id}/status`;

          const response = await fetch(endpoint, {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
            },
            credentials: "include",
            body: JSON.stringify(requestBody),
          });

          if (response.ok) {
            successCount++;
            
            // Update local state
            setAds((prevAds) =>
              prevAds.map((prevAd) =>
                prevAd._id === ad._id ? {
                  ...prevAd,
                  status: "approved",
                  // Only update district/category for regular ads
                  ...(!ad.isDigital && {
                    district: approvalData.district,
                    category: approvalData.category
                  })
                } : prevAd
              )
            );

            // Update selected ad if it's currently viewed
            if (selectedAd && selectedAd._id === ad._id) {
              setSelectedAd({
                ...selectedAd,
                status: "approved",
                // Only update district/category for regular ads
                ...(!ad.isDigital && {
                  district: approvalData.district,
                  category: approvalData.category
                })
              });
            }
          } else {
            const errorData = await response.json();
            console.error(`Failed to approve ad ${ad._id}:`, errorData);
            failCount++;
          }
        } catch (error) {
          console.error(`Error approving ad ${ad._id}:`, error);
          failCount++;
        }
      }

      // Show success/error message
      if (successCount > 0 && failCount === 0) {
        setSuccess(
          `${successCount} advertisement${
            successCount > 1 ? "s" : ""
          } approved successfully`
        );
      } else if (successCount > 0 && failCount > 0) {
        setSuccess(
          `${successCount} advertisement${
            successCount > 1 ? "s" : ""
          } approved successfully. ${failCount} failed.`
        );
      } else {
        setError(
          `Failed to approve ${failCount} advertisement${
            failCount > 1 ? "s" : ""
          }`
        );
      }

      // Reset selections and close modal
      setSelectedAds([]);
      setSelectAll(false);
      setShowApprovalModal(false);
      setApprovalData({ district: "", category: "" });

    } catch (err) {
      console.error("Error approving advertisement:", err);
      setError(err.message || "Failed to approve advertisement");
    } finally {
      setActionLoading(false);
    }
  };

  const openRejectionModal = (ad = null) => {
    if (ad) {
      setSelectedAd(ad);
    }
    setShowRejectionModal(true);
  };

  const handleReject = async () => {
    if (!rejectionReason.trim()) {
      setError("Please provide a reason for rejection");
      setTimeout(() => setError(null), 3000);
      return;
    }

    try {
      setActionLoading(true);

      const adsToProcess = selectedAds.length > 0 ? selectedAds : selectedAd ? [selectedAd] : [];
      const rejectableAds = adsToProcess.filter((ad) => 
        ad.status === "pending" || ad.status === "pending_payment" || ad.status === "approved"
      );
      
      if (rejectableAds.length === 0) {
        throw new Error("No rejectable advertisements selected.");
      }

      // Check payment types
      const paidAds = rejectableAds.filter(ad => ad.paymentStatus === 'paid');
      const bankTransferAds = paidAds.filter(ad => ad.paymentId && ad.paymentId.startsWith('PAYFT'));
      const regularPaidAds = paidAds.filter(ad => !ad.paymentId || !ad.paymentId.startsWith('PAYFT'));

      let refundMessage = "";
      if (paidAds.length > 0) {
        refundMessage = `\n\n💰 REFUND NOTICE:`;
        
        if (regularPaidAds.length > 0) {
          refundMessage += `\n${regularPaidAds.length} regular payment(s) will be automatically refunded:`;
          regularPaidAds.forEach(ad => {
            refundMessage += `\n• "${ad.heading}" - LKR ${ad.amount || '50.00'}`;
          });
        }
        
        if (bankTransferAds.length > 0) {
          refundMessage += `\n\n🚨 MANUAL REFUND REQUIRED:`;
          refundMessage += `\n${bankTransferAds.length} bank transfer payment(s) detected. These require MANUAL refund processing:`;
          bankTransferAds.forEach(ad => {
            refundMessage += `\n• "${ad.heading}" - LKR ${ad.amount || '50.00'} (ID: ${ad.paymentId})`;
          });
          refundMessage += `\n\nPlease contact your bank to process these refunds manually.`;
        }
      }

      const confirmMessage =
        rejectableAds.length === 1
          ? `⚠️ FINAL CONFIRMATION ⚠️\n\nYou are about to reject "${rejectableAds[0].heading}" with reason:\n"${rejectionReason}"${refundMessage}\n\nOnce rejected, this advertisement:\n• Cannot be changed back to pending\n• Cannot be approved\n• Can only be deleted\n\nThis action is PERMANENT. Do you want to continue?`
          : `⚠️ FINAL CONFIRMATION ⚠️\n\nYou are about to reject ${rejectableAds.length} advertisements with reason:\n"${rejectionReason}"${refundMessage}\n\nOnce rejected, these advertisements:\n• Cannot be changed back to pending\n• Cannot be approved\n• Can only be deleted\n\nThis action is PERMANENT. Do you want to continue?`;

      if (!confirm(confirmMessage)) {
        setActionLoading(false);
        return;
      }

      let successCount = 0;
      let failCount = 0;
      let autoRefundCount = 0;
      let manualRefundCount = 0;

      for (const ad of rejectableAds) {
        try {
          console.log(`🔄 Processing rejection for ad: ${ad._id}`, {
            paymentStatus: ad.paymentStatus,
            paymentId: ad.paymentId,
            isBankTransfer: ad.paymentId && ad.paymentId.startsWith('PAYFT')
          });

          let refundResult = null;
          
          // Only process refund for paid ads
          if (ad.paymentStatus === 'paid') {
            const isBankTransfer = ad.paymentId && ad.paymentId.startsWith('PAYFT');
            
            if (!isBankTransfer) {
              // Process automatic refund for non-bank transfers
              try {
                console.log(`💰 Processing automatic refund for: ${ad._id}`);
                const refundResponse = await fetch('https://bc.battiads.com/api/refund/process-refund', {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                  },
                  credentials: 'include',
                  body: JSON.stringify({
                    advertisementId: ad._id,
                    paymentId: ad.paymentId,
                    orderId: ad.orderId,
                    amount: ad.amount || 50.00,
                    reason: `Advertisement rejected: ${rejectionReason}`,
                    isDigital: ad.isDigital || false
                  })
                });

                if (refundResponse.ok) {
                  refundResult = await refundResponse.json();
                  console.log('✅ Automatic refund successful:', refundResult);
                  autoRefundCount++;
                }
              } catch (refundError) {
                console.error(`❌ Automatic refund failed:`, refundError);
              }
            } else {
              // Bank transfer - mark for manual refund
              console.log(`🏦 Bank transfer detected - marking for manual refund: ${ad.paymentId}`);
              manualRefundCount++;
            }
          }

          // Update advertisement status
          const endpoint = ad.isDigital 
            ? `https://bc.battiads.com/api/digitaladvertisements/${ad._id}/status`
            : `https://bc.battiads.com/api/advertisements/${ad._id}/status`;

          const requestBody = {
            status: "rejected",
            rejectionReason: rejectionReason,
          };

          // Set appropriate payment status based on refund type
          if (ad.paymentStatus === 'paid') {
            const isBankTransfer = ad.paymentId && ad.paymentId.startsWith('PAYFT');
            if (isBankTransfer) {
              requestBody.paymentStatus = 'refund_required_manual';
            } else if (refundResult && refundResult.success) {
              requestBody.paymentStatus = 'refunded';
            }
            // If automatic refund failed, keep as 'paid' but rejected
          }

          console.log(`📤 Sending rejection request:`, requestBody);

          const response = await fetch(endpoint, {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
            },
            credentials: "include",
            body: JSON.stringify(requestBody),
          });

          if (response.ok) {
            successCount++;
            
            // Update local state
            setAds((prevAds) =>
              prevAds.map((prevAd) =>
                prevAd._id === ad._id
                  ? { 
                      ...prevAd, 
                      status: "rejected", 
                      rejectionReason,
                      // Update payment status accordingly
                      ...(ad.paymentStatus === 'paid' && {
                        paymentStatus: ad.paymentId && ad.paymentId.startsWith('PAYFT') 
                          ? 'refund_required_manual' 
                          : (refundResult && refundResult.success ? 'refunded' : ad.paymentStatus)
                      })
                    }
                  : prevAd
              )
            );

            if (selectedAd && selectedAd._id === ad._id) {
              setSelectedAd({ 
                ...selectedAd, 
                status: "rejected", 
                rejectionReason,
                ...(ad.paymentStatus === 'paid' && {
                  paymentStatus: ad.paymentId && ad.paymentId.startsWith('PAYFT') 
                    ? 'refund_required_manual' 
                    : (refundResult && refundResult.success ? 'refunded' : ad.paymentStatus)
                })
              });
            }

          } else {
            failCount++;
          }
        } catch (error) {
          console.error(`❌ Error rejecting ad ${ad._id}:`, error);
          failCount++;
        }
      }

      // Show comprehensive results
      let successMessage = "";
      if (successCount > 0) {
        successMessage = `${successCount} advertisement${successCount > 1 ? "s" : ""} rejected successfully.`;
        
        if (autoRefundCount > 0) {
          successMessage += ` ${autoRefundCount} automatic refund${autoRefundCount > 1 ? "s" : ""} processed.`;
        }
        
        if (manualRefundCount > 0) {
          successMessage += ` ${manualRefundCount} manual refund${manualRefundCount > 1 ? "s" : ""} required for bank transfers.`;
        }
        
        if (failCount > 0) {
          successMessage += ` ${failCount} advertisement${failCount > 1 ? "s" : ""} failed.`;
        }
      } else {
        setError(`Failed to reject ${failCount} advertisement${failCount > 1 ? "s" : ""}`);
      }

      if (successMessage) {
        setSuccess(successMessage);
        
        // Show special alert for manual refunds
        if (manualRefundCount > 0) {
          setTimeout(() => {
            alert(`🚨 MANUAL REFUND REQUIRED\n\n${manualRefundCount} bank transfer payment(s) require manual refund processing.\n\nPlease contact your bank to process these refunds:\nAmount: Rs. ${bankTransferAds.reduce((sum, ad) => sum + (ad.amount || 50), 0)}\n\nPayment IDs:\n${bankTransferAds.map(ad => `• ${ad.paymentId}`).join('\n')}`);
          }, 1000);
        }
      }

      // Reset selections
      setSelectedAds([]);
      setSelectAll(false);
      setShowRejectionModal(false);
      setRejectionReason("");

    } catch (err) {
      console.error("❌ Error rejecting advertisement(s):", err);
      setError(err.message || "Failed to reject advertisement(s)");
    } finally {
      setActionLoading(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "approved":
        return "bg-[#1c4934] text-[#10ec67]";
      case "pending":
        return "bg-[#3b3616] text-[#E7D128]";
      case "pending_payment":
        return "bg-[#3b3616] text-[#E7D128]";
      case "rejected":
        return "bg-[#67444a] text-[#EF4444]";
      default:
        return "bg-gray-500 text-white";
    }
  };

  const getPaymentStatusColor = (paymentStatus) => {
    switch (paymentStatus) {
      case "paid":
        return "bg-[#1c4934] text-[#10ec67]";
      case "pending":
        return "bg-[#3b3616] text-[#E7D128]";
      case "failed":
        return "bg-[#67444a] text-[#EF4444]";
      case "cancelled":
        return "bg-[#67444a] text-[#EF4444]";
      case "refunded":
        return "bg-[#1e3a5c] text-[#60a5fa]";
      case "refund_required_manual":
        return "bg-[#7c2d12] text-[#fdba74]";
      case "charged_back":
        return "bg-[#5b21b6] text-[#a78bfa]";
      default:
        return "bg-gray-500 text-white";
    }
  };

  const getPaymentStatusText = (paymentStatus) => {
    switch (paymentStatus) {
      case "paid":
        return "Paid";
      case "pending":
        return "Pending";
      case "failed":
        return "Failed";
      case "cancelled":
        return "Cancelled";
      case "refunded":
        return "Refunded";
      case "refund_required_manual":
        return "Manual Refund Required";
      case "charged_back":
        return "Charged Back";
      default:
        return "Not Paid";
    }
  };

  const getPublishStatusColor = (isPublished) => {
    return isPublished 
      ? "bg-[#1c4934] text-[#10ec67]" 
      : "bg-[#3b3616] text-[#E7D128]";
  };

  const formatDate = (dateString) => {
    const options = { year: "numeric", month: "short", day: "numeric" };
    return new Date(dateString).toLocaleDateString(undefined, options);
  };

  const handleSort = (field) => {
    setSorting((prev) => ({
      field,
      direction:
        prev.field === field && prev.direction === "asc" ? "desc" : "asc",
    }));
  };

 const sortedAds = [...filteredAds].sort((a, b) => {
  let fieldA, fieldB;

  // Handle different field types
  if (sorting.field === "adType") {
    // Determine ad type based on multiple possible fields
    fieldA = a.adType === 'digital' || a.isDigital ? 'digital' : 'regular';
    fieldB = b.adType === 'digital' || b.isDigital ? 'digital' : 'regular';
  } else if (sorting.field === "isPublished") {
    fieldA = a.isPublished;
    fieldB = b.isPublished;
  } else {
    fieldA = a[sorting.field];
    fieldB = b[sorting.field];
  }

  // Handle undefined/null values
  if (fieldA == null) fieldA = '';
  if (fieldB == null) fieldB = '';

  if (typeof fieldA === "string") {
    return sorting.direction === "asc"
      ? fieldA.localeCompare(fieldB)
      : fieldB.localeCompare(fieldA);
  }

  // For dates
  if (sorting.field === "postingDate") {
    const dateA = new Date(fieldA).getTime();
    const dateB = new Date(fieldB).getTime();
    return sorting.direction === "asc" ? dateA - dateB : dateB - dateA;
  }

  // For boolean fields (isPublished)
  if (typeof fieldA === "boolean") {
    return sorting.direction === "asc" 
      ? (fieldA === fieldB ? 0 : fieldA ? 1 : -1)
      : (fieldA === fieldB ? 0 : fieldA ? -1 : 1);
  }

  // For IDs and other fields
  return sorting.direction === "asc" ? fieldA - fieldB : fieldB - fieldA;
});

  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = sortedAds.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(sortedAds.length / itemsPerPage);

  useEffect(() => {
    const selectableAds = currentItems.filter((ad) => 
      ad.status === "pending" || ad.status === "pending_payment" || ad.status === "approved"
    );
    const selectedSelectableAds = selectedAds.filter(
      (ad) => ad.status === "pending" || ad.status === "pending_payment" || ad.status === "approved"
    );

    if (selectedSelectableAds.length === 0) {
      setSelectAll(false);
    } else if (
      selectedSelectableAds.length === selectableAds.length &&
      selectableAds.length > 0
    ) {
      setSelectAll(true);
    } else {
      setSelectAll(false);
    }
  }, [selectedAds, currentItems]);

  const paginate = (pageNumber) => setCurrentPage(pageNumber);

  const openDeleteConfirm = (ad, e) => {
    if (e) e.stopPropagation();
    setAdToDelete(ad);
    setDeleteConfirmModal(true);
  };

  const handleDelete = async () => {
    if (!adToDelete) return;

    try {
      setActionLoading(true);
      
      const endpoint = adToDelete.isDigital 
        ? `https://bc.battiads.com/api/digitaladvertisements/${adToDelete._id}`
        : `https://bc.battiads.com/api/advertisements/${adToDelete._id}`;

      const response = await fetch(endpoint, {
        method: "DELETE",
        credentials: "include",
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to delete advertisement");
      }

      setAds((prevAds) => prevAds.filter((ad) => ad._id !== adToDelete._id));
      setSelectedAds((prev) => prev.filter((ad) => ad._id !== adToDelete._id));
      setSuccess("Advertisement deleted successfully");
      setDeleteConfirmModal(false);
      setAdToDelete(null);

      if (selectedAd && selectedAd._id === adToDelete._id) {
        closeDetailView();
      }
    } catch (err) {
      console.error("❌ Error deleting advertisement:", err);
      setError(err.message || "Failed to delete advertisement");
    } finally {
      setActionLoading(false);
    }
  };

  const getApprovableAdsCount = () => {
    return selectedAds.filter(ad => 
      ad.status === "pending" || ad.status === "pending_payment"
    ).length;
  };

  const getEditableAdsCount = () => {
    return selectedAds.filter(ad => ad.status === "approved").length;
  };

  const getPublishableAdsCount = () => {
    return selectedAds.filter(ad => ad.status === "approved").length;
  };

  // Sort arrow component
  const SortArrow = ({ field }) => {
    if (sorting.field !== field) {
      return <span className="text-gray-400">↕</span>;
    }
    return <span>{sorting.direction === "asc" ? "↑" : "↓"}</span>;
  };

  // Navigate back to user management
  const navigateToUserManagement = () => {
    navigate('/app/user-management');
  };

  return (
    <div className="space-y-6 text-gray-200 h-full ml-4 mr-4 mt-4">
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <div>
            
            <h1 className="text-2xl font-bold text-white">Ads Detailed Page</h1>
            <p className="text-gray-400 text-sm mt-1">
              Monitor key metrics, optimize workflows, and drive business growth
            </p>
          </div>
        </div>
      </div>

      {/* Active Filters Display */}
      {(filters.userId || filters.username || filters.status !== "all") && (
        <div className="bg-[#1a1b20] p-4 rounded-lg border border-gray-700">
          <div className="flex items-center justify-between">
            <h3 className="text-white font-medium">Active Filters</h3>
            <button
              onClick={clearAllFilters}
              className="text-sm text-[#fde720] hover:text-yellow-300 transition-colors"
            >
              Clear All
            </button>
          </div>
          <div className="flex flex-wrap gap-2 mt-2">
            {filters.userId && (
              <div className="flex items-center gap-2 bg-[#2a2b30] px-3 py-1 rounded-full">
                <span className="text-white text-sm">User ID: {filters.userId.substring(0, 8)}...</span>
                <button
                  onClick={clearUserIdFilter}
                  className="text-gray-400 hover:text-white"
                >
                  <X size={14} />
                </button>
              </div>
            )}
            {filters.username && !filters.userId && (
              <div className="flex items-center gap-2 bg-[#2a2b30] px-3 py-1 rounded-full">
                <span className="text-white text-sm">User: {filters.username}</span>
                <button
                  onClick={clearUsernameFilter}
                  className="text-gray-400 hover:text-white"
                >
                  <X size={14} />
                </button>
              </div>
            )}
            {filters.status !== "all" && (
              <div className="flex items-center gap-2 bg-[#2a2b30] px-3 py-1 rounded-full">
                <span className="text-white text-sm">Status: {filters.status}</span>
                <button
                  onClick={clearStatusFilter}
                  className="text-gray-400 hover:text-white"
                >
                  <X size={14} />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

<div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
  <div className="bg-[#172125] p-5 rounded-lg border border-[#01B0FD4D]/35 grid grid-cols-2 gap-4">
    <div className="flex flex-col">
      <h3 className="font-medium">Total ads</h3>
      <h2 className="text-3xl font-bold">{ads.length}</h2>
    </div>
    <div className="flex items-center justify-center">
      <div className="h-10 w-10 rounded-full bg-[#1c242f] flex items-center justify-center">
        <Users className="text-[#00b0fc] text-xl" />
      </div>
    </div>
  </div>

  <div className="bg-[#2a1f17] p-5 rounded-lg border border-[#FF6B004D]/30 grid grid-cols-2 gap-4">
    <div className="flex flex-col">
      <h3 className="font-medium">Pending Payment</h3>
      <h2 className="text-3xl font-bold">
        {ads.filter((ad) => ad.status === "pending_payment").length}
      </h2>
    </div>
    <div className="flex items-center justify-center">
      <div className="h-10 w-10 rounded-full bg-[#332211] flex items-center justify-center">
        <Clock className="text-xl text-[#ff8c00]" />
      </div>
    </div>
  </div>

  <div className="bg-[#1C1B17] p-5 rounded-lg border border-[#FFB8004D]/30 grid grid-cols-2 gap-4">
    <div className="flex flex-col">
      <h3 className="font-medium">Pending Review</h3>
      <h2 className="text-3xl font-bold">
        {ads.filter((ad) => ad.status === "pending").length}
      </h2>
    </div>
    <div className="flex items-center justify-center">
      <div className="h-10 w-10 rounded-full bg-[#29311c] flex items-center justify-center">
        <Clock className="text-xl text-[#e7d028]" />
      </div>
    </div>
  </div>

  <div className="bg-[#121C1C] p-5 rounded-lg border border-[#04B4624D]/30 grid grid-cols-2 gap-4">
    <div className="flex flex-col">
      <h3 className="font-medium">Approved Ads</h3>
      <h2 className="text-3xl font-bold">
        {ads.filter((ad) => ad.status === "approved").length}
      </h2>
    </div>
    <div className="flex items-center justify-center">
      <div className="h-10 w-10 rounded-full bg-[#1d301c] flex items-center justify-center">
        <CheckCircle className="text-xl text-[#05b363]" />
      </div>
    </div>
  </div>

  <div className="bg-[#1C1312] p-5 rounded-lg border border-[#FF00004D]/30 grid grid-cols-2 gap-4">
    <div className="flex flex-col">
      <h3 className="font-medium">Published Ads</h3>
      <h2 className="text-3xl font-bold">
        {ads.filter((ad) => ad.isPublished).length}
      </h2>
    </div>
    <div className="flex items-center justify-center">
      <div className="h-10 w-10 rounded-full bg-[#1d301c] flex items-center justify-center">
        <Globe className="text-xl text-[#05b363]" />
      </div>
    </div>
  </div>
</div>

      {showFilters && (
        <div
          className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 rounded-lg border border-gray-700"
          style={{ backgroundColor: "#1a1b20" }}
        >
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">
              Status
            </label>
            <select
              value={filters.status}
              onChange={(e) => handleFilterChange("status", e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-gray-700 text-gray-200 focus:outline-none focus:ring-2 focus:ring-[#fde720] focus:border-transparent"
              style={{ backgroundColor: "#2a2b30" }}
            >
              <option value="all">All Statuses</option>
              <option value="approved">Approved</option>
              <option value="pending">Pending</option>
              <option value="pending_payment">Pending Payment</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">
              Category
            </label>
            <select
              value={filters.category}
              onChange={(e) => handleFilterChange("category", e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-gray-700 text-gray-200 focus:outline-none focus:ring-2 focus:ring-[#fde720] focus:border-transparent"
              style={{ backgroundColor: "#2a2b30" }}
            >
              <option value="all">All Categories</option>
              {categories.map((category, index) => (
                <option key={index} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">
              District
            </label>
            <select
              value={filters.district}
              onChange={(e) => handleFilterChange("district", e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-gray-700 text-gray-200 focus:outline-none focus:ring-2 focus:ring-[#fde720] focus:border-transparent"
              style={{ backgroundColor: "#2a2b30" }}
            >
              <option value="all">All Districts</option>
              {districts.map((district, index) => (
                <option key={index} value={district}>
                  {district}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {loading && (
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#fde720]"></div>
        </div>
      )}

      {error && !loading && (
        <div className="bg-red-500 text-white p-4 rounded-lg mb-4">{error}</div>
      )}

      {success && !loading && (
        <div className="bg-green-500 text-white p-4 rounded-lg mb-4">
          {success}
        </div>
      )}

      <div className="mb-4">
        <h1 className="text-2xl font-bold text-white">All Ads</h1>
        {filters.userId && (
          <p className="text-gray-400 text-sm mt-1">
            Showing ads for user ID: <span className="text-[#fde720]">{filters.userId.substring(0, 8)}...</span>
            {filters.status !== "all" && (
              <> with status: <span className="text-[#fde720]">{filters.status}</span></>
            )}
          </p>
        )}
        {filters.username && !filters.userId && (
          <p className="text-gray-400 text-sm mt-1">
            Showing ads for user: <span className="text-[#fde720]">{filters.username}</span>
            {filters.status !== "all" && (
              <> with status: <span className="text-[#fde720]">{filters.status}</span></>
            )}
          </p>
        )}
      </div>

      <div className="py-4 mb-6">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 flex-1">
            <div className="flex-1 max-w-md">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input
                  value={filters.search}
                  onChange={(e) => handleFilterChange("search", e.target.value)}
                  placeholder="Search for..."
                  className="w-full pl-10 pr-3 py-2 rounded-lg border border-gray-700 text-gray-200 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#fde720] focus:border-transparent"
                  style={{ backgroundColor: "#1F2027" }}
                />
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowFilters(!showFilters)}
                className="px-4 py-2 rounded-lg flex items-center gap-2 bg-[#1F2027] text-[#f2d313] font-medium hover:bg-[#f2d313] hover:text-[#241f2c] transition-colors"
              >
                <Filter size={16} />
                <span>Filter</span>
              </button>

              <select
                value={filters.status}
                onChange={(e) => handleFilterChange("status", e.target.value)}
                className="px-4 py-2 rounded-lg border-none bg-[#1F2027] text-[#f2d313] focus:outline-none focus:ring-2 focus:text-white focus:ring-gray-600 focus:border-transparent min-w-[120px]"
              >
                <option value="all">Status ▾</option>
                <option value="approved">Approved</option>
                <option value="pending">Pending</option>
                <option value="pending_payment">Pending Payment</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Publish/Unpublish Button */}
            <button
              onClick={() => {
                const publishableCount = getPublishableAdsCount();
                if (publishableCount === 0) {
                  setError("Please select at least one approved advertisement to publish/unpublish");
                  setTimeout(() => setError(null), 3000);
                  return;
                }
                
                // Check if all selected ads are already published
                const allPublished = selectedAds.every(ad => ad.isPublished);
                const allUnpublished = selectedAds.every(ad => !ad.isPublished);
                
                let targetState = true; // Default to publish
                
                if (allPublished) {
                  // If all are published, ask to unpublish
                  targetState = false;
                } else if (allUnpublished) {
                  // If all are unpublished, ask to publish
                  targetState = true;
                } else {
                  // Mixed selection - ask user what they want to do
                  const publishCount = selectedAds.filter(ad => !ad.isPublished).length;
                  const unpublishCount = selectedAds.filter(ad => ad.isPublished).length;
                  
                  const userChoice = confirm(
                    `Selected ads have mixed publish states:\n\n` +
                    `${publishCount} ads are unpublished\n` +
                    `${unpublishCount} ads are published\n\n` +
                    `Click OK to PUBLISH all, Cancel to UNPUBLISH all.`
                  );
                  
                  targetState = userChoice;
                }
                
                handleTogglePublish(null, targetState);
              }}
              className="px-4 py-2 rounded-lg bg-purple-600 text-white font-medium flex items-center gap-2 hover:bg-purple-700 disabled:opacity-50 transition-colors"
              disabled={
                actionLoading || getPublishableAdsCount() === 0
              }
            >
              <Globe size={14} />
              <span>
                {selectedAds.length > 0 && selectedAds.every(ad => ad.isPublished) 
                  ? "Unpublish" 
                  : "Publish"
                }{" "}
                {getPublishableAdsCount() > 0
                  ? `(${getPublishableAdsCount()})`
                  : ""}
              </span>
            </button>

            <button
              onClick={() => {
                const approvableCount = getApprovableAdsCount();
                if (approvableCount === 0) {
                  setError(
                    "Please select at least one pending or pending_payment advertisement to approve"
                  );
                  setTimeout(() => setError(null), 3000);
                  return;
                }
                openApprovalModal();
              }}
              className="px-4 py-2 rounded-lg bg-[#0D7C3A] text-white font-medium flex items-center gap-2 hover:bg-green-700 disabled:opacity-50 transition-colors"
              disabled={
                actionLoading || getApprovableAdsCount() === 0
              }
            >
              <CheckCircle size={14} />
              <span>
                Approve{" "}
                {getApprovableAdsCount() > 0
                  ? `(${getApprovableAdsCount()})`
                  : ""}
              </span>
            </button>

            <button
              onClick={() => {
                const rejectableCount = getApprovableAdsCount() + getEditableAdsCount();
                if (rejectableCount === 0) {
                  setError(
                    "Please select at least one advertisement to reject"
                  );
                  setTimeout(() => setError(null), 3000);
                  return;
                }
                openRejectionModal();
              }}
              className="px-4 py-2 rounded-lg bg-red-600 text-white font-medium flex items-center gap-2 hover:bg-red-700 disabled:opacity-50 transition-colors"
              disabled={
                actionLoading || (getApprovableAdsCount() === 0 && getEditableAdsCount() === 0)
              }
            >
              <XCircle size={14} />
              <span>
                Reject{" "}
                {(getApprovableAdsCount() > 0 || getEditableAdsCount() > 0)
                  ? `(${getApprovableAdsCount() + getEditableAdsCount()})`
                  : ""}
              </span>
            </button>

            <button
              onClick={() => {
                const editableCount = selectedAds.filter(ad => 
                  ad.status !== "rejected"
                ).length;
                
                if (editableCount === 0) {
                  setError(
                    "Please select at least one advertisement to update (rejected ads cannot be updated)"
                  );
                  setTimeout(() => setError(null), 3000);
                  return;
                }
                openApprovalModal();
              }}
              className="px-4 py-2 rounded-lg bg-blue-600 text-white font-medium flex items-center gap-2 hover:bg-blue-700 disabled:opacity-50 transition-colors"
              disabled={
                actionLoading || selectedAds.filter(ad => ad.status !== "rejected").length === 0
              }
            >
              <Edit size={14} />
              <span>
                Update District/Category{" "}
                {selectedAds.filter(ad => ad.status !== "rejected").length > 0
                  ? `(${selectedAds.filter(ad => ad.status !== "rejected").length})`
                  : ""}
              </span>
            </button>
          </div>
        </div>
      </div>

      {!loading && !error && (
        <>
          <div
            className="overflow-x-auto"
            style={{ backgroundColor: "#121318" }}
          >
            {filteredAds.length > 0 ? (
              <table className="w-full text-sm text-left">
                <thead className="text-sm bg-black">
                  <tr>
                    <th className="px-4 py-3 w-10">
                      <input
                        type="checkbox"
                        className="rounded bg-gray-800 border-gray-600"
                        checked={selectAll}
                        onChange={() => {
                          const selectableAds = currentItems.filter(
                            (ad) => ad.status === "pending" || ad.status === "pending_payment" || ad.status === "approved"
                          );
                          if (selectAll) {
                            setSelectedAds((prev) =>
                              prev.filter((ad) => 
                                ad.status !== "pending" && 
                                ad.status !== "pending_payment" && 
                                ad.status !== "approved"
                              )
                            );
                          } else {
                            const newSelections = selectableAds.filter(
                              (ad) =>
                                !selectedAds.some(
                                  (selected) => selected._id === ad._id
                                )
                            );
                            setSelectedAds((prev) => [
                              ...prev,
                              ...newSelections,
                            ]);
                          }
                          setSelectAll(!selectAll);
                        }}
                      />
                    </th>
                    <th className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        Ad ID
                      </div>
                    </th>
                    <th className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        Heading
                      </div>
                    </th>
                    <th
                      className="px-4 py-3 cursor-pointer hover:text-[#fde720]"
                      onClick={() => handleSort("username")}
                    >
                      <div className="flex items-center gap-1">
                        User <SortArrow field="username" />
                      </div>
                    </th>
                    <th className="px-4 py-3">Contact</th>
                    <th
                      className="px-4 py-3 cursor-pointer hover:text-[#fde720]"
                      onClick={() => handleSort("postingDate")}
                    >
                      <div className="flex items-center gap-1">
                        Date <SortArrow field="postingDate" />
                      </div>
                    </th>
                    <th
                      className="px-4 py-3 cursor-pointer hover:text-[#fde720]"
                      onClick={() => handleSort("adType")}
                    >
                      <div className="flex items-center gap-1">
                        Type <SortArrow field="adType" />
                      </div>
                    </th>
                    <th
                      className="px-4 py-3 cursor-pointer hover:text-[#fde720]"
                      onClick={() => handleSort("status")}
                    >
                      <div className="flex items-center gap-1">
                        Status <SortArrow field="status" />
                      </div>
                    </th>
                    <th className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        Payment Status
                      </div>
                    </th>
                    <th
                      className="px-4 py-3 cursor-pointer hover:text-[#fde720]"
                      onClick={() => handleSort("isPublished")}
                    >
                      <div className="flex items-center gap-1">
                        Published <SortArrow field="isPublished" />
                      </div>
                    </th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {currentItems.map((ad, idx) => (
                    <tr
                      key={ad._id}
                      onClick={() =>
                        openActionMenuId !== ad._id && handleAdSelect(ad)
                      }
                      className={`border-b border-gray-800 hover:bg-gray-800/30 cursor-pointer ${idx % 2 === 0 ? 'bg-[#1F2027]' : 'bg-[#0F0F0F]'}`}
                    >
                      <td className="px-4 py-3">
                        <div className="relative">
                          <input
                            type="checkbox"
                            className={`rounded bg-gray-800 border-gray-600 ${
                              ad.status === "rejected"
                                ? "opacity-50 cursor-not-allowed"
                                : ""
                            }`}
                            checked={selectedAds.some(
                              (selectedAd) => selectedAd._id === ad._id
                            )}
                            disabled={ad.status === "rejected"}
                            onChange={(e) => {
                              e.stopPropagation();
                              if (e.target.checked) {
                                setSelectedAds((prev) => [...prev, ad]);
                              } else {
                                setSelectedAds((prev) =>
                                  prev.filter((item) => item._id !== ad._id)
                                );
                                setSelectAll(false);
                              }
                            }}
                          />
                        </div>
                      </td>
                      <td className="px-4 py-3 font-medium text-white">
                        #{ad._id.substring(ad._id.length - 5)}
                      </td>
                      <td className="px-4 py-3 flex items-center gap-3">
                        <div className="w-10 h-10 flex-shrink-0 overflow-hidden rounded">
                          {ad.images && ad.images.length > 0 ? (
                            <img
                              src={getImageUrl(ad.images[0])}
                              alt={ad.heading}
                              onError={(e) => {
                                e.target.onerror = null;
                                e.target.src = "https://via.placeholder.com/40";
                              }}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full bg-gray-800 flex items-center justify-center text-gray-400">
                              <Tag size={18} />
                            </div>
                          )}
                        </div>
                        <span className="font-medium">{ad.heading}</span>
                      </td>
                      <td className="px-4 py-3">{ad.username}</td>
                      <td className="px-4 py-3">{ad.phone1 || "-"}</td>
                      <td className="px-4 py-3">
                        {formatDate(ad.postingDate)}
                      </td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-1 rounded text-xs font-medium">
                          {ad.adType === "digital" || ad.isDigital ? "Digital" : "Regular"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-1 text-xs font-medium rounded-full flex items-center gap-1 max-w-fit ${getStatusColor(
                            ad.status
                          )}`}
                        >
                          {ad.status === "pending_payment" 
                            ? "Pending Payment" 
                            : ad.status.charAt(0).toUpperCase() + ad.status.slice(1)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-1 text-xs font-medium rounded-full flex items-center gap-1 max-w-fit ${getPaymentStatusColor(
                            ad.paymentStatus
                          )}`}
                        >
                          {getPaymentStatusText(ad.paymentStatus)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-1 text-xs font-medium rounded-full flex items-center gap-1 max-w-fit ${getPublishStatusColor(
                            ad.isPublished
                          )}`}
                        >
                          {ad.isPublished ? "Published" : "Unpublished"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="relative">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setOpenActionMenuId(
                                openActionMenuId === ad._id ? null : ad._id
                              );
                            }}
                            className="p-1.5 bg-gray-800 text-gray-300 rounded-full hover:bg-gray-700 transition-colors"
                          >
                            <MoreHorizontal size={16} />
                          </button>

                          {openActionMenuId === ad._id && (
                            <div
                              className="absolute right-0 mt-2 w-48 py-2 bg-gray-900 rounded-lg shadow-xl z-50 border border-gray-600"
                              ref={actionMenuRef}
                            >
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleAdSelect(ad);
                                  setOpenActionMenuId(null);
                                }}
                                className="w-full text-left px-4 py-2 hover:bg-gray-800 flex items-center gap-3 text-gray-200 transition-colors"
                              >
                                <Eye size={16} className="text-blue-400 flex-shrink-0" />
                                <span>View</span>
                              </button>

                              {ad.status === "approved" && (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleTogglePublish(ad._id);
                                    setOpenActionMenuId(null);
                                  }}
                                  className="w-full text-left px-4 py-2 hover:bg-gray-800 flex items-center gap-3 text-gray-200 transition-colors"
                                >
                                  {ad.isPublished ? (
                                    <EyeOff size={16} className="text-yellow-400 flex-shrink-0" />
                                  ) : (
                                    <Globe size={16} className="text-green-400 flex-shrink-0" />
                                  )}
                                  <span>{ad.isPublished ? "Unpublish" : "Publish"}</span>
                                </button>
                              )}

                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openDeleteConfirm(ad, e);
                                  setOpenActionMenuId(null);
                                }}
                                disabled={actionLoading}
                                className={`w-full text-left px-4 py-2 hover:bg-gray-800 flex items-center gap-3 text-gray-200 transition-colors ${
                                  actionLoading ? "opacity-50 cursor-not-allowed" : ""
                                }`}
                              >
                                <Trash2 size={16} className="text-red-400 flex-shrink-0" />
                                <span>Delete</span>
                              </button>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="text-center py-12 text-gray-400">
                <div className="text-5xl mb-4">😕</div>
                <p>No advertisements found matching your criteria.</p>
                <button
                  onClick={clearAllFilters}
                  className="mt-4 px-4 py-2 rounded-lg bg-gray-700 hover:bg-gray-600 text-white text-sm transition-colors"
                >
                  Reset Filters
                </button>
              </div>
            )}
          </div>

          {filteredAds.length > 0 && (
            <div className="flex items-center justify-between mt-4 text-sm text-white">
              <div>
                Showing {indexOfFirstItem + 1} to{" "}
                {Math.min(indexOfLastItem, sortedAds.length)} of{" "}
                {sortedAds.length} entries
              </div>
              <div className="flex items-center space-x-1">
                <button
                  onClick={() => paginate(1)}
                  disabled={currentPage === 1}
                  className={`p-2 rounded transition-colors ${
                    currentPage === 1
                      ? "text-gray-500 cursor-not-allowed"
                      : "hover:bg-gray-800 text-white"
                  }`}
                >
                  <ChevronsLeft size={16} />
                </button>
                <button
                  onClick={() => paginate(Math.max(1, currentPage - 1))}
                  disabled={currentPage === 1}
                  className={`p-2 rounded transition-colors ${
                    currentPage === 1
                      ? "text-gray-500 cursor-not-allowed"
                      : "hover:bg-gray-800 text-white"
                  }`}
                >
                  <ChevronLeft size={16} />
                </button>

                {[...Array(totalPages)].map((_, i) => {
                  if (
                    i + 1 === 1 ||
                    i + 1 === totalPages ||
                    (i + 1 >= currentPage - 1 && i + 1 <= currentPage + 1)
                  ) {
                    return (
                      <button
                        key={i}
                        onClick={() => paginate(i + 1)}
                        className={`w-8 h-8 rounded flex items-center justify-center transition-colors ${
                          currentPage === i + 1
                            ? "bg-[#FAD007] text-black font-medium"
                            : "hover:bg-gray-800 text-gray-300"
                        }`}
                      >
                        {i + 1}
                      </button>
                    );
                  }

                  if (i + 1 === currentPage - 2 || i + 1 === currentPage + 2) {
                    return (
                      <span key={i} className="px-1">
                        ...
                      </span>
                    );
                  }

                  return null;
                })}

                <button
                  onClick={() =>
                    paginate(Math.min(totalPages, currentPage + 1))
                  }
                  disabled={currentPage === totalPages}
                  className={`p-2 rounded transition-colors ${
                    currentPage === totalPages
                      ? "text-gray-500 cursor-not-allowed"
                      : "hover:bg-gray-800 text-white"
                  }`}
                >
                  <ChevronRight size={16} />
                </button>
                <button
                  onClick={() => paginate(totalPages)}
                  disabled={currentPage === totalPages}
                  className={`p-2 rounded transition-colors ${
                    currentPage === totalPages
                      ? "text-gray-500 cursor-not-allowed"
                      : "hover:bg-gray-800 text-white"
                  }`}
                >
                  <ChevronsRight size={16} />
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Detail View Slide Panel */}
      {selectedAd && (
        <div className="fixed inset-0 z-50 bg-black/50 overflow-hidden">
          <div className="absolute inset-0" onClick={closeDetailView}></div>

          <div
            className={`fixed top-0 right-0 bottom-0 w-full md:w-2/3 lg:w-1/2 shadow-xl border-l border-gray-700 transform transition-transform duration-300 ease-in-out flex flex-col ${
              isSlideOpen ? "translate-x-0" : "translate-x-full"
            }`}
            style={{ backgroundColor: "#1a1b20" }}
          >
            <div
              className="p-4 border-b border-gray-700 flex items-center justify-between"
              style={{ backgroundColor: "#1a1b20" }}
            >
              <div className="flex items-center gap-2">
                <h3 className="text-xl font-bold text-white">
                  Ad Details/Image Review
                </h3>
              </div>
              <button
                onClick={closeDetailView}
                className="text-gray-400 hover:text-white p-2 rounded-full hover:bg-gray-700 transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <div className="overflow-y-auto flex-1 p-6">
              <div className="flex gap-2 mb-6 flex-wrap">
                {(selectedAd.status === "pending" || selectedAd.status === "pending_payment") && (
                  <button
                    onClick={() => {
                      setSelectedAds([selectedAd]);
                      openApprovalModal(selectedAd._id);
                    }}
                    className="px-4 py-2 rounded-lg bg-[#0D7C3A] text-white font-medium flex items-center gap-2 hover:bg-green-700 disabled:opacity-50 transition-colors"
                    disabled={actionLoading}
                  >
                    <CheckCircle size={14} />
                    <span>Approve</span>
                  </button>
                )}

                {(selectedAd.status === "pending" || selectedAd.status === "pending_payment" || selectedAd.status === "approved") && (
                  <button
                    onClick={() => {
                      setSelectedAds([selectedAd]);
                      openRejectionModal(selectedAd);
                    }}
                    className="px-4 py-2 rounded-lg bg-red-600 text-white font-medium flex items-center gap-2 hover:bg-red-700 disabled:opacity-50 transition-colors"
                    disabled={actionLoading}
                  >
                    <XCircle size={14} />
                    <span>Reject</span>
                  </button>
                )}

                {selectedAd.status === "approved" && (
                  <button
                    onClick={() => {
                      handleTogglePublish(selectedAd._id);
                    }}
                    className={`px-4 py-2 rounded-lg font-medium flex items-center gap-2 hover:opacity-90 disabled:opacity-50 transition-colors ${
                      selectedAd.isPublished 
                        ? "bg-yellow-600 text-white hover:bg-yellow-700" 
                        : "bg-purple-600 text-white hover:bg-purple-700"
                    }`}
                    disabled={actionLoading}
                  >
                    {selectedAd.isPublished ? (
                      <EyeOff size={14} />
                    ) : (
                      <Globe size={14} />
                    )}
                    <span>{selectedAd.isPublished ? "Unpublish" : "Publish"}</span>
                  </button>
                )}

                {selectedAd.status !== "rejected" && !selectedAd.isDigital && (
                  <button
                    onClick={() => {
                      setSelectedAds([selectedAd]);
                      openApprovalModal(selectedAd._id, true);
                    }}
                    className="px-4 py-2 rounded-lg bg-blue-600 text-white font-medium flex items-center gap-2 hover:bg-blue-700 disabled:opacity-50 transition-colors"
                    disabled={actionLoading}
                  >
                    <Edit size={14} />
                    <span>Update District/Category</span>
                  </button>
                )}

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    openDeleteConfirm(selectedAd, e);
                  }}
                  className="px-4 py-2 rounded-lg bg-red-800 text-white font-medium flex items-center gap-2 hover:bg-red-900 disabled:opacity-50 transition-colors"
                  disabled={actionLoading}
                >
                  <Trash2 size={14} />
                  <span>Delete</span>
                </button>
              </div>

              <div className="bg-black rounded-lg overflow-hidden mb-6">
                <div className="p-4 border-b border-gray-700">
                  <h3 className="text-xl font-bold text-white">
                    {selectedAd.heading}
                  </h3>
                  {selectedAd.isDigital && (
                    <div className="mt-2">
                      <span className="px-2 py-1 bg-blue-600 text-white text-xs rounded-full">
                        Digital Advertisement
                      </span>
                    </div>
                  )}
                </div>
                <div className="p-4 border-b border-gray-700">
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center gap-2">
                      <span className="text-gray-400 min-w-[100px]">User:</span>
                      <span className="text-white">{selectedAd.username}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-gray-400 min-w-[100px]">Date:</span>
                      <span className="text-white">
                        {formatDate(selectedAd.postingDate)}
                      </span>
                    </div>
                   
                    <div className="flex items-center gap-2">
                      <span className="text-gray-400 min-w-[100px]">
                        Contact:
                      </span>
                      <span className="text-white">{selectedAd.phone1}</span>
                    </div>
                    
                    {!selectedAd.isDigital && selectedAd.district && (
                      <div className="flex items-center gap-2">
                        <span className="text-gray-400 min-w-[100px]">District:</span>
                        <span className="text-white">{selectedAd.district}</span>
                      </div>
                    )}
                    
                    {!selectedAd.isDigital && selectedAd.category && (
                      <div className="flex items-center gap-2">
                        <span className="text-gray-400 min-w-[100px]">Category:</span>
                        <span className="text-white">{selectedAd.category}</span>
                      </div>
                    )}
                    
                    {selectedAd.isDigital && selectedAd.groupLink && (
                      <div className="flex items-center gap-2">
                        <span className="text-gray-400 min-w-[100px]">Group Link:</span>
                        <a href={selectedAd.groupLink} target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline">
                          View Group
                        </a>
                      </div>
                    )}
                    
                    <div className="flex items-center gap-2">
                      <span className="text-gray-400 min-w-[100px]">Status:</span>
                      <span
                        className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(
                          selectedAd.status
                        )}`}
                      >
                        {selectedAd.status === "pending_payment" 
                          ? "Pending Payment" 
                          : selectedAd.status.charAt(0).toUpperCase() + selectedAd.status.slice(1)
                        }
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-gray-400 min-w-[100px]">Published:</span>
                      <span
                        className={`px-2 py-1 text-xs font-medium rounded-full ${getPublishStatusColor(
                          selectedAd.isPublished
                        )}`}
                      >
                        {selectedAd.isPublished ? "Published" : "Unpublished"}
                      </span>
                    </div>
                    
                    {selectedAd.orderId && (
                      <div className="flex items-center gap-2">
                        <span className="text-gray-400 min-w-[100px]">Payment ID:</span>
                        <span className="text-white font-mono text-sm">{selectedAd.orderId}</span>
                      </div>
                    )}
                    
                    {selectedAd.paidAt && (
                      <div className="flex items-center gap-2">
                        <span className="text-gray-400 min-w-[100px]">Paid At:</span>
                        <span className="text-white">{formatDate(selectedAd.paidAt)}</span>
                      </div>
                    )}

                    {selectedAd.rejectionReason && (
                      <div className="flex items-start gap-2">
                        <span className="text-gray-400 min-w-[100px]">Rejection Reason:</span>
                        <span className="text-white text-sm">{selectedAd.rejectionReason}</span>
                      </div>
                    )}
                  </div>
                </div>

                {selectedAd.details && (
                  <div className="p-4 border-b border-gray-700">
                    <h4 className="text-lg font-semibold text-white mb-2">
                      {selectedAd.isDigital ? 'Group Introduction' : 'Ad Details'}
                    </h4>
                    <p className="text-gray-300 whitespace-pre-wrap">{selectedAd.details}</p>
                  </div>
                )}

                {editedImages.length > 0 && (
                  <div className="p-4 border-t border-gray-700">
                    <div className="flex justify-between items-center mb-3">
                      <h4 className="text-lg font-semibold text-white">
                        {selectedAd.isDigital ? 'Advertisement Image' : 'Images'}
                      </h4>
                      {imagesModified && (
                        <span className="text-yellow-400 text-xs font-medium">
                          * Images modified
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                      {editedImages.map((img, index) => {
                        const imageUrl = getImageUrl(img);
                        
                        const downloadImage = async (imageUrl, imageName) => {
                          try {
                            const response = await fetch(imageUrl);
                            const blob = await response.blob();
                            const url = window.URL.createObjectURL(blob);
                            const link = document.createElement('a');
                            link.href = url;
                            
                            const fileExtension = imageUrl.split('.').pop()?.split('?')[0] || 'jpg';
                            link.download = `ad-image-${index + 1}-${selectedAd._id.substring(selectedAd._id.length - 5)}.${fileExtension}`;
                            
                            document.body.appendChild(link);
                            link.click();
                            document.body.removeChild(link);
                            window.URL.revokeObjectURL(url);
                            
                            setSuccess(`Image ${index + 1} downloaded successfully`);
                          } catch (error) {
                            console.error('Error downloading image:', error);
                            setError('Failed to download image');
                          }
                        };

                        return (
                          <div
                            key={index}
                            className="relative aspect-square rounded-lg overflow-hidden border border-gray-700 group bg-black"
                          >
                            {imageUrl ? (
                              <img
                                src={imageUrl}
                                alt={`${selectedAd.heading} - Image ${index + 1}`}
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  e.target.onerror = null;
                                  e.target.parentNode.innerHTML =
                                    '<div class="w-full h-full bg-gray-800 flex items-center justify-center text-gray-400">Image Error</div>';
                                }}
                              />
                            ) : (
                              <div className="w-full h-full bg-gray-800 flex items-center justify-center text-gray-400">
                                <Tag />
                              </div>
                            )}
                            <div className="absolute inset-0 bg-black bg-opacity-50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1">
                              <button
                                onClick={() => setFullscreenImage(img)}
                                className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white hover:bg-blue-700 transition-colors"
                                title="Expand image"
                              >
                                <Maximize size={14} />
                              </button>

                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  downloadImage(imageUrl, `ad-image-${index + 1}`);
                                }}
                                className="w-8 h-8 rounded-full bg-green-600 flex items-center justify-center text-white hover:bg-green-700 transition-colors"
                                title="Download image"
                              >
                                <Download size={14} />
                              </button>

                              <button
                                onClick={() => handleImageRemove(index)}
                                className="w-8 h-8 bg-red-600 text-white rounded-full flex items-center justify-center hover:bg-red-700 transition-colors"
                                title="Remove image"
                              >
                                <X size={14} />
                              </button>
                            </div>

                            <div className="absolute top-2 left-2">
                              <div className="w-6 h-6 bg-yellow-400 rounded-full flex items-center justify-center text-black text-xs font-bold">
                                {index + 1}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex justify-end space-x-3 sticky bottom-0 bg-[#1a1b20] pt-4 pb-2 border-t border-gray-700">
                <button
                  onClick={() => {
                    setEditedImages(
                      selectedAd.images ? [...selectedAd.images] : []
                    );
                    setImagesModified(false);
                  }}
                  disabled={!imagesModified}
                  className={`px-4 py-2 rounded-lg bg-gray-700 hover:bg-gray-600 text-white transition-colors ${
                    !imagesModified ? "opacity-50 cursor-not-allowed" : ""
                  }`}
                >
                  Cancel Changes
                </button>
                <button
                  onClick={handleSaveImages}
                  disabled={!imagesModified || actionLoading}
                  className={`px-4 py-2 rounded-lg bg-[#fad107] hover:bg-[#f9c80e] text-black font-medium transition-colors flex items-center gap-2 ${
                    !imagesModified || actionLoading
                      ? "opacity-50 cursor-not-allowed"
                      : ""
                  }`}
                >
                  {actionLoading ? (
                    <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin"></div>
                  ) : (
                    <Save size={16} />
                  )}
                  Save Images
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Rest of the modals remain the same */}
      {showApprovalModal && (
        <div className="fixed inset-0 z-[60] bg-black/80 flex items-center justify-center p-4">
          <div
            className="bg-gray-900 rounded-lg w-full max-w-md border border-gray-700 overflow-hidden"
            style={{ backgroundColor: "#1a1b20" }}
          >
            <div className="p-4 border-b border-gray-700 flex items-center justify-between">
              <h3 className="text-xl font-bold text-white">
                {getApprovableAdsCount() > 0
                  ? "Approve Advertisement"
                  : "Update District/Category"}
                {selectedAds.length > 1 ? "s" : ""}
              </h3>
              <button
                onClick={() => {
                  setShowApprovalModal(false);
                  setApprovalData({ district: "", category: "" });
                }}
                className="text-gray-400 hover:text-white p-1 rounded-full hover:bg-gray-700 transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-4">
              <p className="text-gray-300 mb-4">
                {getApprovableAdsCount() > 0
                  ? getApprovableAdsCount() > 1
                    ? `You are about to approve ${getApprovableAdsCount()} advertisements.`
                    : "Please confirm approval for this advertisement."
                  : selectedAds.filter(ad => ad.status !== "rejected" && !ad.isDigital).length > 1
                  ? `You are about to update district and category for ${selectedAds.filter(ad => ad.status !== "rejected" && !ad.isDigital).length} advertisements.`
                  : "Please set district and category for this advertisement."}
              </p>

              {(getApprovableAdsCount() === 0 || selectedAds.some(ad => !ad.isDigital)) && (
                <>
                  <div className="mb-4">
                    <label className="block text-gray-400 mb-2">District *</label>
                    <select
                      value={approvalData.district}
                      onChange={(e) => setApprovalData(prev => ({...prev, district: e.target.value}))}
                      className="w-full p-3 rounded-lg border border-gray-700 bg-gray-800 text-white focus:ring-2 focus:ring-[#fde720] focus:border-transparent"
                      required={getApprovableAdsCount() === 0 || selectedAds.some(ad => !ad.isDigital)}
                    >
                      <option value="">Select District</option>
                      {districtOptions.map((district) => (
                        <option key={district} value={district}>
                          {district}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="mb-4">
                    <label className="block text-gray-400 mb-2">Category *</label>
                    <select
                      value={approvalData.category}
                      onChange={(e) => setApprovalData(prev => ({...prev, category: e.target.value}))}
                      className="w-full p-3 rounded-lg border border-gray-700 bg-gray-800 text-white focus:ring-2 focus:ring-[#fde720] focus:border-transparent"
                      required={getApprovableAdsCount() === 0 || selectedAds.some(ad => !ad.isDigital)}
                    >
                      <option value="">Select Category</option>
                      {categoryOptions.map((category) => (
                        <option key={category} value={category}>
                          {category}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}

              {getApprovableAdsCount() > 0 && selectedAds.every(ad => ad.isDigital) && (
                <div className="mb-4 p-3 bg-blue-900/30 border border-blue-700 rounded-lg">
                  <p className="text-blue-300 text-sm">
                    Digital advertisements don't require district and category.
                  </p>
                </div>
              )}
            </div>

            <div className="p-4 border-t border-gray-700 flex justify-end space-x-3">
              <button
                onClick={() => {
                  setShowApprovalModal(false);
                  setApprovalData({ district: "", category: "" });
                }}
                className="px-4 py-2 rounded-lg bg-gray-700 hover:bg-gray-600 text-white transition-colors"
              >
                Cancel
              </button>
              {getApprovableAdsCount() > 0 ? (
                <button
                  onClick={() => handleApprove()}
                  disabled={actionLoading || 
                    (selectedAds.some(ad => !ad.isDigital) && (!approvalData.district || !approvalData.category))
                  }
                  className={`px-4 py-2 rounded-lg bg-green-600 hover:bg-green-700 text-white flex items-center gap-2 transition-colors ${
                    actionLoading || 
                    (selectedAds.some(ad => !ad.isDigital) && (!approvalData.district || !approvalData.category))
                      ? "opacity-50 cursor-not-allowed"
                      : ""
                  }`}
                >
                  {actionLoading ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  ) : (
                    <CheckCircle className="w-5 h-5" />
                  )}
                  Confirm Approval
                  {getApprovableAdsCount() > 1
                    ? ` (${getApprovableAdsCount()})`
                    : ""}
                </button>
              ) : (
                <button
                  onClick={() => handleUpdateDistrictCategory()}
                  disabled={actionLoading || !approvalData.district || !approvalData.category}
                  className={`px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-2 transition-colors ${
                    actionLoading || !approvalData.district || !approvalData.category
                      ? "opacity-50 cursor-not-allowed"
                      : ""
                  }`}
                >
                  {actionLoading ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  ) : (
                    <Edit className="w-5 h-5" />
                  )}
                  Update
                  {selectedAds.filter(ad => ad.status !== "rejected" && !ad.isDigital).length > 1
                    ? ` (${selectedAds.filter(ad => ad.status !== "rejected" && !ad.isDigital).length})`
                    : ""}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {fullscreenImage && (
        <div className="fixed inset-0 z-[70] bg-black bg-opacity-90 flex items-center justify-center p-4">
          <div className="relative max-w-4xl max-h-full">
            <img
              src={getImageUrl(fullscreenImage)}
              alt="Enlarged view"
              className="max-w-full max-h-[80vh] object-contain"
              onError={(e) => {
                e.target.onerror = null;
                e.target.src = "https://via.placeholder.com/400x300?text=Image+Not+Found";
              }}
            />
            
            <div className="absolute top-4 right-4 flex gap-2">
              <button
                onClick={() => {
                  const imageUrl = getImageUrl(fullscreenImage);
                  const downloadImage = async () => {
                    try {
                      const response = await fetch(imageUrl);
                      const blob = await response.blob();
                      const url = window.URL.createObjectURL(blob);
                      const link = document.createElement('a');
                      link.href = url;
                      
                      const fileExtension = imageUrl.split('.').pop()?.split('?')[0] || 'jpg';
                      link.download = `ad-image-fullscreen-${selectedAd._id.substring(selectedAd._id.length - 5)}.${fileExtension}`;
                      
                      document.body.appendChild(link);
                      link.click();
                      document.body.removeChild(link);
                      window.URL.revokeObjectURL(url);
                      
                      setSuccess('Image downloaded successfully');
                    } catch (error) {
                      console.error('Error downloading image:', error);
                      setError('Failed to download image');
                    }
                  };
                  downloadImage();
                }}
                className="bg-green-600 text-white p-2 rounded-full hover:bg-green-700 transition-colors"
                title="Download image"
              >
                <Download size={20} />
              </button>

              <button
                onClick={() => setFullscreenImage(null)}
                className="bg-red-600 text-white p-2 rounded-full hover:bg-red-700 transition-colors"
              >
                <X size={20} />
              </button>
            </div>
          </div>
        </div>
      )}

      {showRejectionModal && (
        <div className="fixed inset-0 z-[60] bg-black/80 flex items-center justify-center p-4">
          <div
            className="bg-gray-900 rounded-lg w-full max-w-md border border-gray-700 overflow-hidden"
            style={{ backgroundColor: "#1a1b20" }}
          >
            <div className="p-4 border-b border-gray-700 flex items-center justify-between">
              <h3 className="text-xl font-bold text-white">
                Reject Advertisement
                {selectedAds.filter((ad) => 
                  ad.status === "pending" || ad.status === "pending_payment" || ad.status === "approved"
                ).length > 1
                  ? "s"
                  : ""}
              </h3>
              <button
                onClick={() => {
                  setShowRejectionModal(false);
                  setRejectionReason("");
                }}
                className="text-gray-400 hover:text-white p-1 rounded-full hover:bg-gray-700 transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-4">
              <p className="text-gray-300 mb-4">
                {selectedAds.filter((ad) => 
                  ad.status === "pending" || ad.status === "pending_payment" || ad.status === "approved"
                ).length > 1
                  ? `You are about to reject ${
                      selectedAds.filter((ad) => 
                        ad.status === "pending" || ad.status === "pending_payment" || ad.status === "approved"
                      ).length
                    } advertisements. Please provide a reason for rejection.`
                  : "Please provide a reason for rejecting this advertisement."}
              </p>

              <textarea
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Enter rejection reason..."
                className="w-full p-3 rounded-lg border border-gray-700 bg-gray-800 text-white placeholder-gray-400 focus:ring-2 focus:ring-[#fde720] focus:border-transparent"
                rows={4}
              />
            </div>

            <div className="p-4 border-t border-gray-700 flex justify-end space-x-3">
              <button
                onClick={() => {
                  setShowRejectionModal(false);
                  setRejectionReason("");
                }}
                className="px-4 py-2 rounded-lg bg-gray-700 hover:bg-gray-600 text-white transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleReject}
                disabled={actionLoading || !rejectionReason.trim()}
                className={`px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white flex items-center gap-2 transition-colors ${
                  actionLoading || !rejectionReason.trim()
                    ? "opacity-50 cursor-not-allowed"
                    : ""
                }`}
              >
                {actionLoading ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <XCircle className="w-5 h-5" />
                )}
                Confirm Rejection
                {selectedAds.filter((ad) => 
                  ad.status === "pending" || ad.status === "pending_payment" || ad.status === "approved"
                ).length > 1
                  ? ` (${
                      selectedAds.filter((ad) => 
                        ad.status === "pending" || ad.status === "pending_payment" || ad.status === "approved"
                      ).length
                    })`
                  : ""}
              </button>
            </div>
          </div>
        </div>
      )}

      {deleteConfirmModal && adToDelete && (
        <div className="fixed inset-0 z-[60] bg-black/80 flex items-center justify-center p-4">
          <div className="bg-gray-900 rounded-lg p-6 w-full max-w-md border border-gray-700">
            <h3 className="text-xl font-bold text-white mb-4">
              Confirm Delete
            </h3>
            <p className="text-gray-300 mb-4">
              Are you sure you want to delete the advertisement "
              <span className="text-white">{adToDelete.heading}</span>"? This
              action cannot be undone.
            </p>

            <div className="flex justify-end space-x-3 mt-4">
              <button
                onClick={() => {
                  setDeleteConfirmModal(false);
                  setAdToDelete(null);
                }}
                className="px-4 py-2 rounded-lg bg-gray-700 hover:bg-gray-600 text-white transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={actionLoading}
                className={`px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white flex items-center gap-2 transition-colors ${
                  actionLoading ? "opacity-50 cursor-not-allowed" : ""
                }`}
              >
                {actionLoading ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <Trash2 className="w-5 h-5" />
                )}
                Delete Advertisement
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}