import { useState, useEffect, useRef } from "react";
import {
  FiSearch,
  FiFilter,
  FiCalendar,
  FiPhone,
  FiMapPin,
  FiTag,
  FiUser,
  FiCheckCircle,
  FiXCircle,
  FiClock,
  FiEye,
  FiTrash2,
  FiChevronLeft,
  FiChevronRight,
  FiChevronsLeft,
  FiChevronsRight,
  FiMoreHorizontal,
  FiSave,
  FiX,
  FiMaximize,
} from "react-icons/fi";
import { FaCircleCheck, FaCircleXmark } from "react-icons/fa6";
import { FaUserGroup } from "react-icons/fa6";
import { CgSandClock } from "react-icons/cg";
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

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [sorting, setSorting] = useState({
    field: "postingDate",
    direction: "desc",
  });

  // Slide in modal
  const [isSlideOpen, setIsSlideOpen] = useState(false);

  // Image management states
  const [editedImages, setEditedImages] = useState([]);
  const [imagesModified, setImagesModified] = useState(false);
  const [fullscreenImage, setFullscreenImage] = useState(null);

  // Fetch advertisements
  useEffect(() => {
    const fetchAds = async () => {
      try {
        setError(null);
        setSuccess(null);
        setLoading(true);
        const response = await fetch("/api/advertisements/list", {
          credentials: "include",
        });

        if (!response.ok) {
          throw new Error("Failed to fetch advertisements");
        }

        const data = await response.json();

        // Ensure we have an array of advertisements, even if the response is empty
        const advertisements = data.advertisements || [];
        setAds(advertisements);

        // Extract unique categories and districts for filters
        const uniqueCategories = [
          ...new Set(advertisements.map((ad) => ad.category).filter(Boolean)),
        ];
        const uniqueDistricts = [
          ...new Set(advertisements.map((ad) => ad.district).filter(Boolean)),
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

    // Clear messages when unmounting
    return () => {
      setError(null);
      setSuccess(null);
    };
  }, []);

  // Auto-dismiss success and error messages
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

  // Handle click outside to close action menu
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

  // Filter ads based on current filters
  const filteredAds = ads.filter((ad) => {
    // Filter by status
    if (filters.status !== "all" && ad.status !== filters.status) {
      return false;
    }

    // Filter by category
    if (filters.category !== "all" && ad.category !== filters.category) {
      return false;
    }

    // Filter by district
    if (filters.district !== "all" && ad.district !== filters.district) {
      return false;
    }

    // Search by heading, details, or username
    if (filters.search) {
      const searchTerm = filters.search.toLowerCase();
      return (
        ad.heading.toLowerCase().includes(searchTerm) ||
        ad.details.toLowerCase().includes(searchTerm) ||
        ad.username.toLowerCase().includes(searchTerm)
      );
    }

    return true;
  });

  // Handle filter changes
  const handleFilterChange = (filterName, value) => {
    setFilters((prev) => ({ ...prev, [filterName]: value }));
  };

  // Handle ad selection for detailed view
  const handleAdSelect = (ad) => {
    setSelectedAd(ad);
    // Initialize editedImages with the ad's images
    setEditedImages(ad.images ? [...ad.images] : []);
    setImagesModified(false);
    setIsSlideOpen(true);
  };

  // Close detailed view
  const closeDetailView = () => {
    // Check if there are unsaved image changes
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
    // Wait for slide out animation to complete before clearing the ad data
    setTimeout(() => {
      setSelectedAd(null);
      setRejectionReason("");
      setShowRejectionModal(false);
      setEditedImages([]);
      setImagesModified(false);
      setFullscreenImage(null);
    }, 300);
  };

  // Handle image removal
  const handleImageRemove = (index) => {
    setEditedImages((prev) => {
      const newImages = [...prev];
      newImages.splice(index, 1);
      setImagesModified(true);
      return newImages;
    });
  };

  // Save image changes
  const handleSaveImages = async () => {
    if (!selectedAd || !imagesModified) return;

    setActionLoading(true);
    try {
      const response = await fetch(
        `/api/advertisements/${selectedAd._id}/images`,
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

      // Update the ad in the local state
      setAds((prevAds) =>
        prevAds.map((ad) =>
          ad._id === selectedAd._id ? { ...ad, images: editedImages } : ad
        )
      );

      // Update selected ad
      setSelectedAd({ ...selectedAd, images: editedImages });

      setImagesModified(false);
      setSuccess("Advertisement images updated successfully");
    } catch (error) {
      setError(error.message || "Failed to update images");
    } finally {
      setActionLoading(false);
    }
  };

  // Handle ad approval
  const handleApprove = async (adId) => {
    try {
      setActionLoading(true);

      // Handle single approval or batch approval
      const adsToProcess = adId
        ? ads.filter((ad) => ad._id === adId)
        : selectedAds;

      // Strict validation: Only allow pending ads to be approved
      const pendingAds = adsToProcess.filter((ad) => ad.status === "pending");
      const nonPendingAds = adsToProcess.filter(
        (ad) => ad.status !== "pending"
      );

      // Show warning for non-pending ads
      if (nonPendingAds.length > 0) {
        const nonPendingMessages = nonPendingAds.map(
          (ad) => `"${ad.title}" (Status: ${ad.status})`
        );
        alert(
          `Cannot approve advertisements that are not pending:\n${nonPendingMessages.join(
            "\n"
          )}\n\nOnly pending advertisements can be approved.`
        );
      }

      if (pendingAds.length === 0) {
        throw new Error(
          "No pending advertisements selected for approval. Only pending ads can be approved."
        );
      }

      // Confirmation dialog with strict warning
      const confirmMessage =
        pendingAds.length === 1
          ? `⚠️ CONFIRMATION REQUIRED ⚠️\n\nYou are about to approve "${pendingAds[0].title}".\n\nOnce approved, this advertisement:\n• Cannot be changed back to pending\n• Cannot be rejected\n• Can only be deleted\n\nThis action is PERMANENT. Do you want to continue?`
          : `⚠️ CONFIRMATION REQUIRED ⚠️\n\nYou are about to approve ${pendingAds.length} advertisements.\n\nOnce approved, these advertisements:\n• Cannot be changed back to pending\n• Cannot be rejected\n• Can only be deleted\n\nThis action is PERMANENT. Do you want to continue?`;

      if (!confirm(confirmMessage)) {
        setActionLoading(false);
        return;
      }

      const idsToApprove = pendingAds.map((ad) => ad._id);

      // For logging
      console.log("Approving pending ads:", idsToApprove);

      // Handle single approval
      if (idsToApprove.length === 1) {
        const response = await fetch(
          `/api/advertisements/${idsToApprove[0]}/status`,
          {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
            },
            credentials: "include",
            body: JSON.stringify({ status: "approved" }),
          }
        );

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(
            errorData.message || "Failed to approve advertisement"
          );
        }

        // Update the ad in the list
        setAds((prevAds) =>
          prevAds.map((ad) =>
            ad._id === idsToApprove[0] ? { ...ad, status: "approved" } : ad
          )
        );

        // Update selected ad if open
        if (selectedAd && selectedAd._id === idsToApprove[0]) {
          setSelectedAd({ ...selectedAd, status: "approved" });
        }

        setSuccess(
          "Advertisement approved successfully. Status is now permanent and can only be deleted."
        );
      }
      // Handle multiple approvals
      else {
        let successCount = 0;
        let failCount = 0;

        // Process each approval
        for (const id of idsToApprove) {
          try {
            const response = await fetch(`/api/advertisements/${id}/status`, {
              method: "PUT",
              headers: {
                "Content-Type": "application/json",
              },
              credentials: "include",
              body: JSON.stringify({ status: "approved" }),
            });

            if (response.ok) {
              successCount++;
            } else {
              failCount++;
              console.error(`Failed to approve ad ${id}`);
            }
          } catch (error) {
            failCount++;
            console.error(`Error approving ad ${id}:`, error);
          }
        }

        // Update ads in the list for successful approvals
        setAds((prevAds) =>
          prevAds.map((ad) =>
            idsToApprove.includes(ad._id) ? { ...ad, status: "approved" } : ad
          )
        );

        // Update selected ad if applicable
        if (selectedAd && idsToApprove.includes(selectedAd._id)) {
          setSelectedAd({ ...selectedAd, status: "approved" });
        }

        // Show result message
        if (successCount > 0 && failCount === 0) {
          setSuccess(
            `${successCount} advertisement${
              successCount > 1 ? "s" : ""
            } approved successfully. Status is now permanent and can only be deleted.`
          );
        } else if (successCount > 0 && failCount > 0) {
          setSuccess(
            `${successCount} advertisement${
              successCount > 1 ? "s" : ""
            } approved successfully. ${failCount} failed. Approved ads can now only be deleted.`
          );
        } else {
          setError(
            `Failed to approve ${failCount} advertisement${
              failCount > 1 ? "s" : ""
            }`
          );
        }

        // Clear selection after batch approval
        setSelectedAds([]);
        setSelectAll(false);
      }

      setTimeout(() => {
        setSuccess(null);
        setError(null);
      }, 5000);
    } catch (err) {
      console.error("Error approving advertisement(s):", err);
      setError(err.message || "Failed to approve advertisement(s)");
      setTimeout(() => setError(null), 5000);
    } finally {
      setActionLoading(false);
    }
  };

  // Open rejection modal
  const openRejectionModal = () => {
    setShowRejectionModal(true);
  };

  // Handle ad rejection
  const handleReject = async () => {
    if (!rejectionReason.trim()) {
      setError("Please provide a reason for rejection");
      setTimeout(() => setError(null), 3000);
      return;
    }

    try {
      setActionLoading(true);

      // Determine which ads to reject - prioritize bulk selection over single ad
      const adsToProcess =
        selectedAds.length > 0 ? selectedAds : selectedAd ? [selectedAd] : [];

      // Strict validation: Only allow pending ads to be rejected
      const pendingAds = adsToProcess.filter((ad) => ad.status === "pending");
      const nonPendingAds = adsToProcess.filter(
        (ad) => ad.status !== "pending"
      );

      // Show warning for non-pending ads
      if (nonPendingAds.length > 0) {
        const nonPendingMessages = nonPendingAds.map(
          (ad) => `"${ad.title}" (Status: ${ad.status})`
        );
        alert(
          `Cannot reject advertisements that are not pending:\n${nonPendingMessages.join(
            "\n"
          )}\n\nOnly pending advertisements can be rejected.`
        );
      }

      if (pendingAds.length === 0) {
        throw new Error(
          "No pending advertisements selected for rejection. Only pending ads can be rejected."
        );
      }

      // Additional confirmation with strict warning
      const confirmMessage =
        pendingAds.length === 1
          ? `⚠️ FINAL CONFIRMATION ⚠️\n\nYou are about to reject "${pendingAds[0].title}" with reason:\n"${rejectionReason}"\n\nOnce rejected, this advertisement:\n• Cannot be changed back to pending\n• Cannot be approved\n• Can only be deleted\n\nThis action is PERMANENT. Do you want to continue?`
          : `⚠️ FINAL CONFIRMATION ⚠️\n\nYou are about to reject ${pendingAds.length} advertisements with reason:\n"${rejectionReason}"\n\nOnce rejected, these advertisements:\n• Cannot be changed back to pending\n• Cannot be approved\n• Can only be deleted\n\nThis action is PERMANENT. Do you want to continue?`;

      if (!confirm(confirmMessage)) {
        setActionLoading(false);
        return;
      }

      const adsToReject = pendingAds;

      // For logging
      console.log(
        "Rejecting ads:",
        adsToReject.map((ad) => ad._id)
      );

      // Handle single rejection
      if (adsToReject.length === 1) {
        const adId = adsToReject[0]._id;
        const response = await fetch(`/api/advertisements/${adId}/status`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({
            status: "rejected",
            rejectionReason: rejectionReason,
          }),
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(
            errorData.message || "Failed to reject advertisement"
          );
        }

        // Update the ad in the list
        setAds((prevAds) =>
          prevAds.map((ad) =>
            ad._id === adId
              ? { ...ad, status: "rejected", rejectionReason }
              : ad
          )
        );

        // Update selected ad if it's the one being rejected
        if (selectedAd && selectedAd._id === adId) {
          setSelectedAd({ ...selectedAd, status: "rejected", rejectionReason });
        }

        setSuccess(
          "Advertisement rejected successfully. Status is now permanent and can only be deleted."
        );
      }
      // Handle multiple rejections
      else {
        let successCount = 0;
        let failCount = 0;

        // Process each rejection
        for (const ad of adsToReject) {
          try {
            const response = await fetch(
              `/api/advertisements/${ad._id}/status`,
              {
                method: "PUT",
                headers: {
                  "Content-Type": "application/json",
                },
                credentials: "include",
                body: JSON.stringify({
                  status: "rejected",
                  rejectionReason: rejectionReason,
                }),
              }
            );

            if (response.ok) {
              successCount++;
            } else {
              failCount++;
              console.error(`Failed to reject ad ${ad._id}`);
            }
          } catch (error) {
            failCount++;
            console.error(`Error rejecting ad ${ad._id}:`, error);
          }
        }

        // Update ads in the list for successful rejections
        setAds((prevAds) =>
          prevAds.map((ad) =>
            adsToReject.some((rejectedAd) => rejectedAd._id === ad._id)
              ? { ...ad, status: "rejected", rejectionReason }
              : ad
          )
        );

        // Update selected ad if applicable
        if (selectedAd && adsToReject.some((ad) => ad._id === selectedAd._id)) {
          setSelectedAd({ ...selectedAd, status: "rejected", rejectionReason });
        }

        // Show result message
        if (successCount > 0 && failCount === 0) {
          setSuccess(
            `${successCount} advertisement${
              successCount > 1 ? "s" : ""
            } rejected successfully. Status is now permanent and can only be deleted.`
          );
        } else if (successCount > 0 && failCount > 0) {
          setSuccess(
            `${successCount} advertisement${
              successCount > 1 ? "s" : ""
            } rejected successfully. ${failCount} failed. Rejected ads can now only be deleted.`
          );
        } else {
          setError(
            `Failed to reject ${failCount} advertisement${
              failCount > 1 ? "s" : ""
            }`
          );
        }
      }

      // Clear selection and close modal
      setSelectedAds([]);
      setSelectAll(false);
      setShowRejectionModal(false);
      setRejectionReason("");
      setTimeout(() => {
        setSuccess(null);
        setError(null);
      }, 5000);
    } catch (err) {
      console.error("Error rejecting advertisement(s):", err);
      setError(err.message || "Failed to reject advertisement(s)");
      setTimeout(() => setError(null), 5000);
    } finally {
      setActionLoading(false);
    }
  };

  // Get status badge color with visual indicators for finality
  const getStatusColor = (status) => {
    switch (status) {
      case "approved":
        return "bg-[#1c4934] text-[#10ec67]";
      case "pending":
        return "bg-[#3b3616] text-[#E7D128]";
      case "rejected":
        return "bg-[#67444a] text-[#EF4444]";
      default:
        return "bg-gray-500 text-white";
    }
  };

  // Get status icon
  const getStatusIcon = (status) => {
    switch (status) {
      case "approved":
        return <FiCheckCircle className="w-4 h-4" />;
      case "pending":
        return <FiClock className="w-4 h-4" />;
      case "rejected":
        return <FiXCircle className="w-4 h-4" />;
      default:
        return null;
    }
  };

  // Format date
  const formatDate = (dateString) => {
    const options = { year: "numeric", month: "short", day: "numeric" };
    return new Date(dateString).toLocaleDateString(undefined, options);
  };

  // Handle sorting
  const handleSort = (field) => {
    setSorting((prev) => ({
      field,
      direction:
        prev.field === field && prev.direction === "asc" ? "desc" : "asc",
    }));
  };

  // Sort and paginate ads
  const sortedAds = [...filteredAds].sort((a, b) => {
    const fieldA = a[sorting.field];
    const fieldB = b[sorting.field];

    if (typeof fieldA === "string") {
      return sorting.direction === "asc"
        ? fieldA.localeCompare(fieldB)
        : fieldB.localeCompare(fieldA);
    }

    return sorting.direction === "asc" ? fieldA - fieldB : fieldB - fieldA;
  });

  // Get current items for pagination
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = sortedAds.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(sortedAds.length / itemsPerPage);

  // Update selectAll state based on selectedAds
  useEffect(() => {
    const selectableAds = currentItems.filter((ad) => ad.status === "pending");
    const selectedSelectableAds = selectedAds.filter(
      (ad) => ad.status === "pending"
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

  // Change page
  const paginate = (pageNumber) => setCurrentPage(pageNumber);

  // Handle delete ad
  const openDeleteConfirm = (ad, e) => {
    e.stopPropagation();
    setAdToDelete(ad);
    setDeleteConfirmModal(true);
  };

  const handleDelete = async () => {
    if (!adToDelete) return;

    try {
      setActionLoading(true);
      const response = await fetch(`/api/advertisements/${adToDelete._id}`, {
        method: "DELETE",
        credentials: "include",
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to delete advertisement");
      }

      // Update ads list by removing the deleted ad
      setAds((prevAds) => prevAds.filter((ad) => ad._id !== adToDelete._id));
      setSuccess("Advertisement deleted successfully");
      setDeleteConfirmModal(false);
      setAdToDelete(null);

      // Close the detail view if the deleted ad was selected
      if (selectedAd && selectedAd._id === adToDelete._id) {
        closeDetailView();
      }
    } catch (err) {
      console.error("Error deleting advertisement:", err);
      setError(err.message || "Failed to delete advertisement");
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="space-y-6 text-gray-200 h-full">
      {/* Header */}
      <div className="mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Ads Detailed Page</h1>
          <p className="text-gray-400 text-sm mt-1">
            Monitor key metrics, optimize workflows, and drive business growth
          </p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {/* Total Ads */}
        <div className="bg-[#172125] p-5 rounded-lg border border-[#01B0FD4D]/35 grid grid-cols-2 gap-4">
          <div className="flex flex-col">
            <h3 className="font-medium">Total ads</h3>
            <h2 className="text-3xl font-bold">{ads.length}</h2>
          </div>
          <div className="flex items-center justify-center">
            <div className="h-10 w-10 rounded-full bg-[#1c242f] flex items-center justify-center">
              <FaUserGroup className="text-[#00b0fc] text-xl" />
            </div>
          </div>
        </div>

        {/* Pending Ads */}
        <div className="bg-[#1C1B17] p-5 rounded-lg border border-[#FFB8004D]/30 grid grid-cols-2 gap-4">
          <div className="flex flex-col">
            <h3 className="font-medium">Pending ads</h3>
            <h2 className="text-3xl font-bold">
              {ads.filter((ad) => ad.status === "pending").length}
            </h2>
          </div>
          <div className="flex items-center justify-center">
            <div className="h-10 w-10 rounded-full bg-[#29311c] flex items-center justify-center">
              <CgSandClock className="text-xl text-[#e7d028]" />
            </div>
          </div>
        </div>

        {/* Approved Ads */}
        <div className="bg-[#121C1C] p-5 rounded-lg border border-[#04B4624D]/30 grid grid-cols-2 gap-4">
          <div className="flex flex-col">
            <h3 className="font-medium">Approved Ads</h3>
            <h2 className="text-3xl font-bold">
              {ads.filter((ad) => ad.status === "approved").length}
            </h2>
          </div>
          <div className="flex items-center justify-center">
            <div className="h-10 w-10 rounded-full bg-[#1d301c] flex items-center justify-center">
              <FaCircleCheck className="text-xl text-[#05b363] " />
            </div>
          </div>
        </div>

        {/* Rejected Ads */}
        <div className="bg-[#1C1312] p-5 rounded-lg border border-[#FF00004D]/30 grid grid-cols-2 gap-4">
          <div className="flex flex-col">
            <h3 className="font-medium">Rejected Ads</h3>
            <h2 className="text-3xl font-bold">
              {ads.filter((ad) => ad.status === "rejected").length}
            </h2>
          </div>
          <div className="flex items-center justify-center">
            <div className="h-10 w-10 rounded-full bg-[#301f1d] flex items-center justify-center">
              <FaCircleXmark className="text-xl text-[#fe0003]" />
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      {showFilters && (
        <div
          className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 rounded-lg border border-gray-700"
          style={{ backgroundColor: "#1a1b20" }}
        >
          {/* Status Filter */}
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
              <option value="rejected">Rejected</option>
            </select>
          </div>

          {/* Category Filter */}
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

          {/* District Filter */}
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

      {/* Loading State */}
      {loading && (
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#fde720]"></div>
        </div>
      )}

      {/* Error State */}
      {error && !loading && (
        <div className="bg-red-500 text-white p-4 rounded-lg mb-4">{error}</div>
      )}

      {/* Success State */}
      {success && !loading && (
        <div className="bg-green-500 text-white p-4 rounded-lg mb-4">
          {success}
        </div>
      )}

      {/* Page Title */}
      <div className="mb-4">
        <h1 className="text-2xl font-bold text-white">All Ads</h1>
      </div>

      {/* Header Actions - Single Row Layout */}
      <div className="py-4 mb-6">
        <div className="flex items-center justify-between gap-4">
          {/* Left Side - Search and Filters */}
          <div className="flex items-center gap-4 flex-1">
            {/* Search Bar */}
            <div className="flex-1 max-w-md">
              <div className="relative">
                <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  value={filters.search}
                  onChange={(e) => handleFilterChange("search", e.target.value)}
                  placeholder="Search for..."
                  className="w-full pl-10 pr-3 py-2 rounded-lg border border-gray-700 text-gray-200 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#fde720] focus:border-transparent"
                  style={{ backgroundColor: "#1F2027" }}
                />
              </div>
            </div>
            {/* Filter Dropdowns */}
            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowFilters(!showFilters)}
                className="px-4 py-2 rounded-lg flex items-center gap-2 bg-[#1F2027] text-[#f2d313] font-medium hover:bg-[#f2d313] hover:text-[#241f2c] transition-colors"
              >
                <FiFilter size={16} />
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
                <option value="rejected">Rejected</option>
              </select>
            </div>
          </div>

          {/* Right Side - Action Buttons */}
          <div className="flex items-center gap-2">
            <button className="px-4 py-2 rounded-lg bg-[#1F2027] text-[#f2d313] font-medium flex items-center gap-2 hover:bg-gray-600 transition-colors">
              <span>Export as ▾</span>
            </button>

            <button
              onClick={() => {
                if (selectedAds.length === 0) {
                  setError(
                    "Please select at least one advertisement to approve"
                  );
                  setTimeout(() => setError(null), 3000);
                  return;
                }
                const pendingAds = selectedAds.filter(
                  (ad) => ad.status === "pending"
                );
                if (pendingAds.length === 0) {
                  setError(
                    "No pending advertisements selected. Only pending ads can be approved."
                  );
                  setTimeout(() => setError(null), 3000);
                  return;
                }
                // Call handleApprove without adId to trigger batch approval
                handleApprove();
              }}
              className="px-4 py-2 rounded-lg bg-[#0D7C3A] text-white font-medium flex items-center gap-2 hover:bg-green-700 disabled:opacity-50 transition-colors"
              disabled={
                actionLoading ||
                selectedAds.length === 0 ||
                selectedAds.filter((ad) => ad.status === "pending").length === 0
              }
              title={
                selectedAds.length > 0 &&
                selectedAds.filter((ad) => ad.status === "pending").length === 0
                  ? "Only pending advertisements can be approved"
                  : "Approve selected pending advertisements (permanent action)"
              }
            >
                <FaCircleCheck size={14} />

              <span>
                Approve{" "}
                {selectedAds.length > 0
                  ? `(${
                      selectedAds.filter((ad) => ad.status === "pending").length
                    })`
                  : ""}
              </span>
            </button>

            <button
              onClick={() => {
                if (selectedAds.length === 0) {
                  setError(
                    "Please select at least one advertisement to reject"
                  );
                  setTimeout(() => setError(null), 3000);
                  return;
                }
                const pendingAds = selectedAds.filter(
                  (ad) => ad.status === "pending"
                );
                if (pendingAds.length === 0) {
                  setError(
                    "No pending advertisements selected. Only pending ads can be rejected."
                  );
                  setTimeout(() => setError(null), 3000);
                  return;
                }
                setShowRejectionModal(true);
              }}
              className="px-4 py-2 rounded-lg bg-red-600 text-white font-medium flex items-center gap-2 hover:bg-red-700 disabled:opacity-50 transition-colors"
              disabled={
                actionLoading ||
                selectedAds.length === 0 ||
                selectedAds.filter((ad) => ad.status === "pending").length === 0
              }
              title={
                selectedAds.length > 0 &&
                selectedAds.filter((ad) => ad.status === "pending").length === 0
                  ? "Only pending advertisements can be rejected"
                  : "Reject selected pending advertisements (permanent action)"
              }
            >
                <FaCircleXmark size={14} />

              <span>
                Reject{" "}
                {selectedAds.length > 0
                  ? `(${
                      selectedAds.filter((ad) => ad.status === "pending").length
                    })`
                  : ""}
              </span>
            </button>
          </div>
        </div>
      </div>
      {/* Advertisement Table */}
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
                        title="Select all pending ads (approved/rejected ads cannot be selected)"
                        onChange={() => {
                          const selectableAds = currentItems.filter(
                            (ad) => ad.status === "pending"
                          );
                          if (selectAll) {
                            // Deselect all selectable ads
                            setSelectedAds((prev) =>
                              prev.filter((ad) => ad.status !== "pending")
                            );
                          } else {
                            // Select all selectable ads (only pending ones)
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
                    <th
                      className="px-4 py-3 cursor-pointer hover:text-[#fde720]"
                      onClick={() => handleSort("_id")}
                    >
                      <div className="flex items-center gap-1">
                        Ad ID{" "}
                        {sorting.field === "_id" && (
                          <span>{sorting.direction === "asc" ? "↑" : "↓"}</span>
                        )}
                      </div>
                    </th>
                    <th
                      className="px-4 py-3 cursor-pointer hover:text-[#fde720]"
                      onClick={() => handleSort("heading")}
                    >
                      <div className="flex items-center gap-1">
                        Heading ▾
                        {sorting.field === "heading" && (
                          <span>{sorting.direction === "asc" ? "↑" : "↓"}</span>
                        )}
                      </div>
                    </th>
                    <th
                      className="px-4 py-3 cursor-pointer hover:text-[#fde720]"
                      onClick={() => handleSort("username")}
                    >
                      <div className="flex items-center gap-1">
                        User{" "}
                        {sorting.field === "username" && (
                          <span>{sorting.direction === "asc" ? "↑" : "↓"}</span>
                        )}
                      </div>
                    </th>
                    <th className="px-4 py-3">Contact</th>
                    <th
                      className="px-4 py-3 cursor-pointer hover:text-[#fde720]"
                      onClick={() => handleSort("postingDate")}
                    >
                      <div className="flex items-center gap-1">
                        Date{" "}
                        {sorting.field === "postingDate" && (
                          <span>{sorting.direction === "asc" ? "▴" : "▾"}</span>
                        )}
                      </div>
                    </th>
                    <th
                      className="px-4 py-3 cursor-pointer hover:text-[#fde720]"
                      onClick={() => handleSort("adType")}
                    >
                      <div className="flex items-center gap-1">
                        Type{" "}
                        {sorting.field === "adType" && (
                          <span>{sorting.direction === "asc" ? "↑" : "↓"}</span>
                        )}
                      </div>
                    </th>
                    <th
                      className="px-4 py-3 cursor-pointer hover:text-[#fde720]"
                      onClick={() => handleSort("status")}
                    >
                      <div className="flex items-center gap-1">
                        Status{" "}
                        {sorting.field === "status" && (
                          <span>{sorting.direction === "asc" ? "↑" : "↓"}</span>
                        )}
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
                              ad.status === "approved" ||
                              ad.status === "rejected"
                                ? "opacity-50 cursor-not-allowed"
                                : ""
                            }`}
                            checked={selectedAds.some(
                              (selectedAd) => selectedAd._id === ad._id
                            )}
                            disabled={
                              ad.status === "approved" ||
                              ad.status === "rejected"
                            }
                            title={
                              ad.status === "approved" ||
                              ad.status === "rejected"
                                ? `Cannot select ${ad.status} ads`
                                : ""
                            }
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
                              src={
                                ad.images[0].startsWith("/uploads")
                                  ? ad.images[0]
                                  : `/uploads/${ad.images[0]}`
                              }
                              alt={ad.heading}
                              onError={(e) => {
                                e.target.onerror = null;
                                e.target.src = "https://via.placeholder.com/40";
                              }}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full bg-gray-800 flex items-center justify-center text-gray-400">
                              <FiTag />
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
                          {ad.adType === "digital" ? "Digital" : "Regular"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-1 text-xs font-medium rounded-full flex items-center gap-1 max-w-fit ${getStatusColor(
                            ad.status
                          )}`}
                          title={
                            ad.status === "approved"
                              ? "Status: APPROVED - This ad can only be deleted (no status changes allowed)"
                              : ad.status === "rejected"
                              ? "Status: REJECTED - This ad can only be deleted (no status changes allowed)"
                              : "Status: PENDING - Can be approved or rejected"
                          }
                        >
                          {ad.status.charAt(0).toUpperCase() +
                            ad.status.slice(1)}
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
                            className="p-1.5 bg-gray-800 text-gray-300 rounded-full hover:bg-gray-700"
                          >
                            <FiMoreHorizontal size={16} />
                          </button>

                          {/* Dropdown Menu */}
                          {openActionMenuId === ad._id && (
                            <div
                              className="absolute right-0 mt-2 w-48 py-2 bg-black rounded-lg shadow-lg z-10 "
                              ref={actionMenuRef}
                            >
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleAdSelect(ad);
                                  setOpenActionMenuId(null);
                                }}
                                className="w-full text-left px-4 py-2 hover:bg-gray-700 flex items-center gap-2 text-gray-200"
                              >
                                <FiEye size={16} className="text-[#FAD007]" />
                                <span>View</span>
                              </button>

                              {ad.status === "pending" && (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleApprove(ad._id);
                                    setOpenActionMenuId(null);
                                  }}
                                  disabled={actionLoading}
                                  className={`w-full text-left px-4 py-2 hover:bg-gray-700 flex items-center gap-2 text-gray-200 ${
                                    actionLoading
                                      ? "opacity-50 cursor-not-allowed"
                                      : ""
                                  }`}
                                >
                                  <FiCheckCircle
                                    size={16}
                                    className="text-[#FAD007]"
                                  />
                                  <span>Approve</span>
                                </button>
                              )}

                              {ad.status === "pending" && (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedAd(ad);
                                    openRejectionModal();
                                    setOpenActionMenuId(null);
                                  }}
                                  disabled={actionLoading}
                                  className={`w-full text-left px-4 py-2 hover:bg-gray-700 flex items-center gap-2 text-gray-200 ${
                                    actionLoading
                                      ? "opacity-50 cursor-not-allowed"
                                      : ""
                                  }`}
                                >
                                  <FiXCircle
                                    size={16}
                                    className="text-[#FAD007]"
                                  />
                                  <span>Reject</span>
                                </button>
                              )}

                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setAdToDelete(ad);
                                  setDeleteConfirmModal(true);
                                  setOpenActionMenuId(null);
                                }}
                                disabled={actionLoading}
                                className={`w-full text-left px-4 py-2 hover:bg-gray-700 flex items-center gap-2 text-gray-200 ${
                                  actionLoading
                                    ? "opacity-50 cursor-not-allowed"
                                    : ""
                                }`}
                              >
                                <FiTrash2
                                  size={16}
                                  className="text-[#FAD007]"
                                />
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
                  onClick={() =>
                    setFilters({
                      status: "all",
                      category: "all",
                      district: "all",
                      search: "",
                    })
                  }
                  className="mt-4 px-4 py-2 rounded-lg bg-gray-700 hover:bg-gray-600 text-white text-sm"
                >
                  Reset Filters
                </button>
              </div>
            )}
          </div>

          {/* Pagination */}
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
                  className={`p-2 rounded ${
                    currentPage === 1
                      ? "text-white"
                      : "hover:bg-gray-800 text-white"
                  }`}
                >
                  <FiChevronsLeft size={16} />
                </button>
                <button
                  onClick={() => paginate(Math.max(1, currentPage - 1))}
                  disabled={currentPage === 1}
                  className={`p-2 rounded ${
                    currentPage === 1
                      ? "text-white"
                      : "hover:bg-gray-800 text-white"
                  }`}
                >
                  <FiChevronLeft size={16} />
                </button>

                {[...Array(totalPages)].map((_, i) => {
                  // Show pages around the current page
                  if (
                    i + 1 === 1 || // First page
                    i + 1 === totalPages || // Last page
                    (i + 1 >= currentPage - 1 && i + 1 <= currentPage + 1) // Pages around current
                  ) {
                    return (
                      <button
                        key={i}
                        onClick={() => paginate(i + 1)}
                        className={`w-8 h-8 rounded flex items-center justify-center ${
                          currentPage === i + 1
                            ? "bg-[#FAD007] text-black font-medium"
                            : "hover:bg-gray-800 text-gray-300"
                        }`}
                      >
                        {i + 1}
                      </button>
                    );
                  }

                  // Add ellipsis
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
                  className={`p-2 rounded ${
                    currentPage === totalPages
                      ? "text-white"
                      : "hover:bg-gray-800 text-white"
                  }`}
                >
                  <FiChevronRight size={16} />
                </button>
                <button
                  onClick={() => paginate(totalPages)}
                  disabled={currentPage === totalPages}
                  className={`p-2 rounded ${
                    currentPage === totalPages
                      ? "text-white"
                      : "hover:bg-gray-800 text-white"
                  }`}
                >
                  <FiChevronsRight size={16} />
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Advertisement Detail Modal - Sliding from right */}
      {selectedAd && (
        <div className="fixed inset-0 z-50 bg-black/50 overflow-hidden">
          {/* Semi-transparent overlay with click handler to close */}
          <div className="absolute inset-0" onClick={closeDetailView}></div>

          {/* Sliding panel */}
          <div
            className={`fixed top-0 right-0 bottom-0 w-full md:w-2/3 lg:w-1/2 shadow-xl border-l border-gray-700 transform transition-transform duration-300 ease-in-out flex flex-col ${
              isSlideOpen ? "translate-x-0" : "translate-x-full"
            }`}
            style={{ backgroundColor: "#1a1b20" }}
          >
            {/* Modal Header */}
            <div
              className="p-4 border-b border-gray-700 flex items-center justify-between sticky top-0 bg-gray-900 z-10"
              style={{ backgroundColor: "#1a1b20" }}
            >
              <div className="flex items-center gap-2">
                <h3 className="text-xl font-bold text-white">
                  Ad Details/Image Review
                </h3>
              </div>
              <button
                onClick={closeDetailView}
                className="text-gray-400 hover:text-white p-1 rounded-full -right-6 hover:bg-gray-700"
              >
                <svg
                  className="w-6 h-6"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>

            {/* Modal Body - Scrollable */}
            <div className="overflow-y-auto flex-grow p-6 ">
              {/* Image container with ad details */}
              <div
                className=" bg-black rounded-lg overflow-hidden mb-6"              >
                {/* Ad title and status */}
                <div className="p-4 border-b border-gray-700">
                  <h3 className="text-xl font-bold text-white">
                    {selectedAd.heading}
                  </h3>
                  {/* <div className="flex items-center mt-2">
                  <span
                    className={`px-2 py-1 text-xs font-medium rounded-full flex items-center gap-1 ${getStatusColor(
                      selectedAd.status
                    )}`}
                  >
                    {getStatusIcon(selectedAd.status)}{" "}
                    {selectedAd.status.charAt(0).toUpperCase() +
                      selectedAd.status.slice(1)}
                  </span>
                </div> */}
                </div>
                {/* Ad Info Section */}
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
                        Ad Type:
                      </span>
                      <span className="text-white">
                        {selectedAd.adType || "Digital"}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-gray-400 min-w-[100px]">
                        Contact:
                      </span>
                      <span className="text-white">{selectedAd.phone1}</span>
                    </div>
                    {/* <div className="flex items-center gap-2">
                      <span className="text-gray-400 min-w-[100px]">
                        Category:
                      </span>
                      <span className="text-white">{selectedAd.category}</span>
                    </div> */}
                    {/* <div className="flex items-center gap-2">
                      <span className="text-gray-400 min-w-[100px]">
                        Location:
                      </span>
                      <span className="text-white">
                        {selectedAd.address}, {selectedAd.district}
                      </span>
                    </div> */}
                  </div>
                </div>

                {/* Image Gallery */}
                {editedImages.length > 0 && (
                  <div className="p-4 border-t border-gray-700">
                    <div className="flex justify-between items-center mb-3">
                      <h4 className="text-lg font-semibold text-white">
                        Images
                      </h4>
                      {imagesModified && (
                        <span className="text-yellow-400 text-xs font-medium">
                          * Images modified
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                      {editedImages.map((img, index) => (
                        <div
                          key={index}
                          className="relative aspect-square rounded-lg overflow-hidden border border-gray-700 group bg-black"
                        >
                          <img
                            src={
                              img.startsWith("/uploads")
                                ? img
                                : `/uploads/${img}`
                            }
                            alt={`${selectedAd.heading} - Image ${index + 1}`}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              e.target.onerror = null;
                              e.target.parentNode.innerHTML =
                                '<div class="w-full h-full bg-gray-800 flex items-center justify-center text-gray-400">Image Error</div>';
                            }}
                          />
                          {/* Controls overlay */}
                          <div className="absolute inset-0 bg-black bg-opacity-50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            {/* View button */}
                            <button
                              onClick={() => setFullscreenImage(img)}
                              className="absolute w-8 h-8 rounded-full bg-white flex items-center justify-center text-black mx-1"
                            >
                              <svg
                                className="w-5 h-5"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                                />
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                                />
                              </svg>
                            </button>

                            {/* X button */}
                            <button
                              onClick={() => handleImageRemove(index)}
                              className="absolute top-2 right-2 bg-red-500 text-white p-1 rounded-full w-6 h-6 flex items-center justify-center"
                            >
                              <svg
                                className="w-4 h-4"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M6 18L18 6M6 6l12 12"
                                />
                              </svg>
                            </button>
                          </div>

                          {/* Number badge */}
                          <div className="absolute top-2 left-2">
                            <div className="w-6 h-6 bg-yellow-400 rounded-full flex items-center justify-center text-black text-xs font-bold">
                              {index + 1}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Image actions moved outside gallery */}
                  </div>
                )}

                {/* Fullscreen Image Viewer */}
                {fullscreenImage && (
                  <div className="fixed inset-0 z-[70] bg-black bg-opacity-90 flex items-center justify-center p-4">
                    <div className="relative max-w-4xl max-h-full">
                      <img
                        src={
                          fullscreenImage.startsWith("/uploads")
                            ? fullscreenImage
                            : `/uploads/${fullscreenImage}`
                        }
                        alt="Enlarged view"
                        className="max-w-full max-h-[80vh] object-contain"
                      />
                      <button
                        onClick={() => setFullscreenImage(null)}
                        className="absolute top-4 right-4 bg-red-500 text-white p-2 rounded-full"
                      >
                        <svg
                          className="w-6 h-6"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M6 18L18 6M6 6l12 12"
                          />
                        </svg>
                      </button>
                    </div>
                  </div>
                )}

                {/* Description */}
                {/* <div className="p-4 border-t border-gray-700">
                  <h4 className="text-lg font-semibold text-white mb-2">
                    Description
                  </h4>
                  <p className="text-gray-300 whitespace-pre-line">
                    {selectedAd.details}
                  </p>
                </div> */}

                {/* Additional Contact Info */}
                {/* <div className="p-4 border-t border-gray-700">
                  <h4 className="text-lg font-semibold text-white mb-2">
                    Additional Contact Information
                  </h4>
                  <div className="space-y-2">
                    {selectedAd.phone2 && (
                      <div className="flex items-start gap-2">
                        <FiPhone className="text-gray-400 mt-1" />
                        <div>
                          <span className="text-gray-400 block text-sm">
                            Secondary Phone
                          </span>
                          <span className="text-white">
                            {selectedAd.phone2}
                          </span>
                        </div>
                      </div>
                    )}
                    {selectedAd.whatsapp && (
                      <div className="flex items-start gap-2">
                        <svg
                          className="w-4 h-4 text-gray-400 mt-1"
                          viewBox="0 0 24 24"
                          fill="currentColor"
                        >
                          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z" />
                        </svg>
                        <div>
                          <span className="text-gray-400 block text-sm">
                            WhatsApp
                          </span>
                          <span className="text-white">
                            {selectedAd.whatsapp}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </div> */}

                {/* Rejection Reason (if applicable) */}
                {selectedAd.status === "rejected" &&
                  selectedAd.rejectionReason && (
                    <div className="p-4 border-t border-gray-700">
                      <div className="bg-red-500/20 border border-red-500 rounded-lg p-4">
                        <h4 className="text-lg font-semibold text-white mb-2 flex items-center gap-2">
                          <FiXCircle /> Rejection Reason
                        </h4>
                        <p className="text-gray-300">
                          {selectedAd.rejectionReason}
                        </p>
                      </div>
                    </div>
                  )}
              </div>
              <div className="flex justify-end space-x-3">
                {/* Image Actions - Moved to right side */}
                <button
                  onClick={() => {
                    setEditedImages(
                      selectedAd.images ? [...selectedAd.images] : []
                    );
                    setImagesModified(false);
                  }}
                  className="px-4 py-2 rounded-lg bg-gray-700 hover:bg-gray-600 text-white"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveImages}
                  disabled={!imagesModified || actionLoading}
                  className={`px-4 py-2 rounded-lg bg-[#fad107] hover:bg-[#f9c80e] text-black font-medium ${
                    !imagesModified || actionLoading
                      ? "opacity-50 cursor-not-allowed"
                      : ""
                  }`}
                >
                  {actionLoading ? "Saving..." : "Save"}
                </button>
              </div>
            </div>
            {/* Modal Footer - Sticky */}
            <div
              className="p-4 flex justify-between sticky bottom-0 bg-[#141519]"
              style={{ backgroundColor: "#1a1b20" }}
            >
              <div>
                {/* Only show approve/reject buttons for pending ads */}
                {/* {selectedAd.status === "pending" && (
                  <>
                    <button
                      onClick={() => handleApprove(selectedAd._id)}
                      disabled={actionLoading}
                      className={`px-4 py-2 rounded-lg bg-green-600 hover:bg-green-700 text-white flex items-center gap-2 ${
                        actionLoading ? "opacity-50 cursor-not-allowed" : ""
                      }`}
                      title="Approve this advertisement (permanent action)"
                    >
                      <svg
                        className="w-5 h-5"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                      >
                        <path
                          fillRule="evenodd"
                          d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                          clipRule="evenodd"
                        />
                      </svg>
                      Approve
                    </button>

                    <button
                      onClick={openRejectionModal}
                      disabled={actionLoading}
                      className={`px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white flex items-center gap-2 ${
                        actionLoading ? "opacity-50 cursor-not-allowed" : ""
                      }`}
                      title="Reject this advertisement (permanent action)"
                    >
                      <svg
                        className="w-5 h-5"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                      >
                        <path
                          fillRule="evenodd"
                          d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                          clipRule="evenodd"
                        />
                      </svg>
                      Reject
                    </button>
                  </>
                )} */}

                {/* Show status information for non-pending ads */}
                {/* {selectedAd.status !== 'pending' && (
                  <div className="flex items-center gap-2 text-gray-400">
                    <span className="text-sm">
                      {selectedAd.status === 'approved' 
                        ? '✅ This advertisement has been approved and can only be deleted' 
                        : '❌ This advertisement has been rejected and can only be deleted'
                      }
                    </span>
                  </div>
                )} */}
              </div>

              
            </div>
          </div>
        </div>
      )}

      {/* Rejection Reason Modal */}
      {showRejectionModal && (
        <div className="fixed inset-0 z-[60] bg-black/80 flex items-center justify-center p-4">
          <div
            className="bg-gray-900 rounded-lg w-full max-w-md border border-gray-700 overflow-hidden"
            style={{ backgroundColor: "#1a1b20" }}
          >
            {/* Modal Header */}
            <div className="p-4 border-b border-gray-700 flex items-center justify-between">
              <h3 className="text-xl font-bold text-white">
                Reject Advertisement
                {selectedAds.filter((ad) => ad.status === "pending").length > 1
                  ? "s"
                  : ""}
              </h3>
              <button
                onClick={() => {
                  setShowRejectionModal(false);
                  setRejectionReason("");
                }}
                className="text-gray-400 hover:text-white p-1 rounded-full hover:bg-gray-700"
              >
                <svg
                  className="w-6 h-6"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-4">
              <p className="text-gray-300 mb-4">
                {selectedAds.filter((ad) => ad.status === "pending").length > 1
                  ? `You are about to reject ${
                      selectedAds.filter((ad) => ad.status === "pending").length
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

            {/* Modal Footer */}
            <div className="p-4 border-t border-gray-700 flex justify-end space-x-3">
              <button
                onClick={() => {
                  setShowRejectionModal(false);
                  setRejectionReason("");
                }}
                className="px-4 py-2 rounded-lg bg-gray-700 hover:bg-gray-600 text-white"
              >
                Cancel
              </button>
              <button
                onClick={handleReject}
                disabled={actionLoading || !rejectionReason.trim()}
                className={`px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white flex items-center gap-2 ${
                  actionLoading || !rejectionReason.trim()
                    ? "opacity-50 cursor-not-allowed"
                    : ""
                }`}
              >
                {actionLoading ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <svg
                    className="w-5 h-5"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                  >
                    <path
                      fillRule="evenodd"
                      d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                      clipRule="evenodd"
                    />
                  </svg>
                )}
                Confirm Rejection
                {selectedAds.filter((ad) => ad.status === "pending").length > 1
                  ? ` (${
                      selectedAds.filter((ad) => ad.status === "pending").length
                    })`
                  : ""}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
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
                className="px-4 py-2 rounded-lg bg-gray-700 hover:bg-gray-600 text-white"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={actionLoading}
                className={`px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white flex items-center gap-2 ${
                  actionLoading ? "opacity-50 cursor-not-allowed" : ""
                }`}
              >
                {actionLoading ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <FiTrash2 className="w-5 h-5" />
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
