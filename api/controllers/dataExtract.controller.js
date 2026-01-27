import Advertisement from "../models/advertisement.model.js";
import BannerAd from "../models/BannerAd.model.js";
import User from "../models/user.model.js";
import XLSX from 'xlsx';
import ExcelJS from 'exceljs';
import fs from 'fs';
import path from 'path';

// Get extract data for advertisements
export const getExtractData = async (req, res) => {
  try {
    const { type, format, dateFrom, dateTo, status } = req.query;
    
    let data = [];
    let filename = '';
    
    if (type === 'advertisements' || type === 'all') {
      const query = {};
      
      // Add date filter if provided
      if (dateFrom || dateTo) {
        query.postingDate = {};
        if (dateFrom) query.postingDate.$gte = new Date(dateFrom);
        if (dateTo) query.postingDate.$lte = new Date(dateTo);
      }
      
      // Add status filter if provided
      if (status && status !== 'all') {
        query.status = status;
      }
      
      const ads = await Advertisement.find(query)
        .populate('userId', 'name email mobile username')
        .sort({ postingDate: -1 });
      
      const adData = ads.map(ad => ({
        ID: ad._id.toString(),
        Username: ad.username,
        UserName: ad.userId?.name || 'N/A',
        UserEmail: ad.userId?.email || 'N/A',
        UserMobile: ad.userId?.mobile || 'N/A',
        UserUsername: ad.userId?.username || 'N/A',
        Category: ad.category,
        Heading: ad.heading,
        Details: ad.details,
        Phone1: ad.phone1,
        Phone2: ad.phone2 || 'N/A',
        WhatsApp: ad.whatsapp || 'N/A',
        Address: ad.address,
        District: ad.district || 'N/A',
        Images: ad.images ? ad.images.join(', ') : 'No images',
        ImageCount: ad.images ? ad.images.length : 0,
        ImageNames: ad.images || [], // Store actual image names array for embedding
        VerifiedContact: ad.verifiedContact,
        Status: ad.status,
        RejectionReason: ad.rejectionReason || 'N/A',
        PostingDate: ad.postingDate.toISOString().split('T')[0],
        Views: ad.views,
        CreatedAt: ad.createdAt.toISOString().split('T')[0],
        UpdatedAt: ad.updatedAt.toISOString().split('T')[0]
      }));
      
      data = data.concat(adData);
      filename = `advertisements_${new Date().toISOString().split('T')[0]}`;
    }
    
    if (type === 'banners' || type === 'all') {
      const query = {};
      
      // Add date filter if provided
      if (dateFrom || dateTo) {
        query.createdAt = {};
        if (dateFrom) query.createdAt.$gte = new Date(dateFrom);
        if (dateTo) query.createdAt.$lte = new Date(dateTo);
      }
      
      // Add status filter if provided
      if (status && status !== 'all') {
        query.status = status;
      }
      
      const banners = await BannerAd.find(query).sort({ createdAt: -1 });
      
      const bannerData = banners.map(banner => ({
        ID: banner._id.toString(),
        Name: banner.name,
        Description: banner.description,
        Image: banner.image,
        Placement: banner.placement,
        StartDate: banner.startDate.toISOString().split('T')[0],
        EndDate: banner.endDate.toISOString().split('T')[0],
        Status: banner.status,
        Views: banner.views,
        CreatedAt: banner.createdAt.toISOString().split('T')[0],
        UpdatedAt: banner.updatedAt.toISOString().split('T')[0]
      }));
      
      if (type === 'all') {
        // Combine both datasets with a type identifier
        const combinedBannerData = bannerData.map(item => ({
          Type: 'Banner Ad',
          ...item
        }));
        const combinedAdData = data.map(item => ({
          Type: 'Advertisement',
          ...item
        }));
        data = [...combinedAdData, ...combinedBannerData];
        filename = `all_data_${new Date().toISOString().split('T')[0]}`;
      } else {
        data = bannerData;
        filename = `banner_ads_${new Date().toISOString().split('T')[0]}`;
      }
    }
    
    if (format === 'excel') {
      // Use exceljs to create workbook with embedded images
      const workbook = new ExcelJS.Workbook();
      const sheetName = type === 'all' ? 'All Data' : (type === 'banners' ? 'Banner Ads' : 'Advertisements');
      const sheet = workbook.addWorksheet(sheetName);

      // Use the same uploads directory that the server serves (from api/index.js)
      let uploadsDir = path.resolve(process.cwd(), 'api', 'Frontend', 'uploads');
      let digitalUploadsDir = path.resolve(process.cwd(), 'api', 'Frontend', 'digital-uploads');

      // Fallback to project-level Frontend folders if api/Frontend doesn't exist
      if (!fs.existsSync(uploadsDir)) {
        const altUploads = path.resolve(process.cwd(), 'Frontend', 'uploads');
        if (fs.existsSync(altUploads)) {
          uploadsDir = altUploads;
          console.warn('Using alternate uploads dir:', altUploads);
        } else {
          console.warn('Uploads directory not found:', uploadsDir, 'or', altUploads);
        }
      }

      console.log('Excel generation - Using uploads dir:', uploadsDir);

      // Determine max images per row (query param or dataset analysis)
      // Support 0-15 images per row, default 3
      const requestedMax = parseInt(req.query.maxImages, 10);
      const maxInData = Math.max(0, ...data.map(d => {
        if (Array.isArray(d.ImageNames)) return d.ImageNames.length;
        if (typeof d.Images === 'string' && d.Images !== 'No images') {
          return d.Images.split(',').filter(img => img.trim()).length;
        }
        return 0;
      }));
      
      // Validate maxImages: 0-15 range, default 3
      let maxImages = 3; // default
      if (Number.isInteger(requestedMax) && requestedMax >= 0 && requestedMax <= 15) {
        maxImages = requestedMax;
      } else if (maxInData > 0) {
        maxImages = Math.min(Math.max(3, maxInData), 15);
      }

      console.log(`Excel generation - Max images per row: ${maxImages} (requested: ${requestedMax}, found in data: ${maxInData}, range: 0-15)`);

      // Build headers and insert Image 1..Image N columns
      const baseHeaders = Object.keys(data[0] || {}).filter(h => !h.startsWith('Image') && h !== 'Images');
      const imageCols = Array.from({ length: maxImages }, (_, i) => `Image ${i + 1}`);
      const headers = [...baseHeaders, ...imageCols];

      // Configure worksheet columns
      sheet.columns = headers.map(h => ({
        header: h,
        key: h,
        width: h.startsWith('Image') ? 20 : (h === 'Details' || h === 'Description' ? 30 : 15)
      }));

      // Add rows with image columns empty for now
      data.forEach(item => {
        const rowValues = headers.map(h => {
          if (h.startsWith('Image')) return ''; // leave blank for image placement
          const v = item[h];
          if (Array.isArray(v)) return v.join(', ');
          return v ?? '';
        });
        sheet.addRow(rowValues);
      });

      // Embed images into Image 1..N columns
      for (let i = 0; i < data.length; i++) {
        const item = data[i];
        const rowNumber = i + 2; // headers row + 1-based rows
        
        // Gather image filenames (prefer ImageNames array)
        let filenames = [];
        if (Array.isArray(item.ImageNames) && item.ImageNames.length) {
          filenames = item.ImageNames.map(x => path.basename(x));
        } else if (typeof item.Images === 'string' && item.Images !== 'No images') {
          filenames = item.Images.split(',')
            .map(x => path.basename(x.trim()))
            .filter(Boolean);
        } else if (item.Image) {
          filenames = [path.basename(String(item.Image))];
        }

        // Embed up to maxImages per row (0-15 supported)
        const imagesToEmbed = Math.min(filenames.length, maxImages);
        for (let imgIdx = 0; imgIdx < imagesToEmbed; imgIdx++) {
          const filename = filenames[imgIdx];
          if (!filename || filename === 'undefined' || filename === 'null') continue;

          // Try common paths to find the image
          const candidates = [
            path.join(uploadsDir, filename),
            path.join(uploadsDir, 'ads', filename),
            path.join(uploadsDir, 'banner-ads', filename),
            path.join(uploadsDir, 'digital-uploads', filename),
            path.join(digitalUploadsDir, filename)
          ];
          
          const foundPath = candidates.find(p => fs.existsSync(p));
          if (!foundPath) {
            console.warn(`Image ${imgIdx + 1} not found for Excel embed: ${filename} - tried:`, candidates);
            continue;
          }

          try {
            const buffer = fs.readFileSync(foundPath);
            let ext = path.extname(filename).replace('.', '').toLowerCase();
            if (!['png', 'jpg', 'jpeg', 'gif', 'webp'].includes(ext)) ext = 'jpeg';
            
            const imgId = workbook.addImage({ 
              buffer, 
              extension: ext 
            });

            // Place image in Image N column (1-based naming)
            const colIndex = headers.indexOf(`Image ${imgIdx + 1}`);
            if (colIndex !== -1) {
              sheet.addImage(imgId, {
                tl: { col: colIndex, row: rowNumber - 1 },
                ext: { width: 100, height: 75 } // Slightly smaller for more images
              });
              
              // Ensure row height accommodates images (adjust for multiple images)
              const currentHeight = sheet.getRow(rowNumber).height || 15;
              sheet.getRow(rowNumber).height = Math.max(currentHeight, 80);
              
              console.log(`Successfully embedded image ${imgIdx + 1}/${imagesToEmbed}: ${filename} for row ${rowNumber}`);
            }
          } catch (err) {
            console.warn(`Failed to embed image ${imgIdx + 1} (${filename}):`, err.message);
          }
        }
        
        // Log summary for this row
        if (filenames.length > 0) {
          console.log(`Row ${rowNumber}: Embedded ${imagesToEmbed} out of ${filenames.length} available images (max: ${maxImages})`);
        }
      }

      // Write workbook to buffer and send
      const buffer = await workbook.xlsx.writeBuffer();
      
      // Set headers for file download
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}.xlsx"`);
      
      return res.send(buffer);
    } else {
      // Return JSON data
      return res.json({
        success: true,
        data,
        total: data.length,
        type,
        generatedAt: new Date().toISOString()
      });
    }
    
  } catch (error) {
    console.error('Data extraction error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to extract data',
      error: error.message
    });
  }
};

// Get extract statistics
export const getExtractStats = async (req, res) => {
  try {
    const [
      totalAds,
      pendingAds,
      approvedAds,
      rejectedAds,
      totalBanners,
      activeBanners,
      inactiveBanners,
      totalUsers
    ] = await Promise.all([
      Advertisement.countDocuments(),
      Advertisement.countDocuments({ status: 'pending' }),
      Advertisement.countDocuments({ status: 'approved' }),
      Advertisement.countDocuments({ status: 'rejected' }),
      BannerAd.countDocuments(),
      BannerAd.countDocuments({ status: 'Active' }),
      BannerAd.countDocuments({ status: 'Inactive' }),
      User.countDocuments()
    ]);
    
    res.json({
      success: true,
      stats: {
        advertisements: {
          total: totalAds,
          pending: pendingAds,
          approved: approvedAds,
          rejected: rejectedAds
        },
        banners: {
          total: totalBanners,
          active: activeBanners,
          inactive: inactiveBanners
        },
        users: {
          total: totalUsers
        }
      }
    });
  } catch (error) {
    console.error('Stats extraction error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get statistics',
      error: error.message
    });
  }
};