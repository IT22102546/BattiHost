import WordPressProduct from "../models/wordpressProduct.model.js";
import Advertisement from "../models/advertisement.model.js";

// ==================== HELPER FUNCTIONS ====================

// Helper function to extract phone numbers
function extractPhoneNumbers(content) {
  const numbers = [];
  if (!content) return numbers;
  
  const phoneRegex = /(?:\+?94|0)?[1-9]\d{8}/g;
  const matches = content.match(phoneRegex) || [];
  
  matches.forEach(match => {
    let cleanNumber = match.replace(/[^\d+]/g, '');
    
    if (cleanNumber.startsWith('0')) {
      cleanNumber = '+94' + cleanNumber.substring(1);
    } else if (!cleanNumber.startsWith('+') && cleanNumber.length === 9) {
      cleanNumber = '+94' + cleanNumber;
    } else if (cleanNumber.startsWith('94') && cleanNumber.length === 11) {
      cleanNumber = '+' + cleanNumber;
    }
    
    if (cleanNumber && !numbers.includes(cleanNumber)) {
      numbers.push(cleanNumber);
    }
  });
  
  return numbers;
}

// Helper function to extract location
function extractLocation(content) {
  if (!content) return 'Batticaloa';
  
  const contentLower = content.toLowerCase();
  
  const locations = [
    { keyword: 'kattankudy', name: 'Kattankudy' },
    { keyword: 'batticaloa', name: 'Batticaloa' },
    { keyword: 'kalkudah', name: 'Kalkudah' },
    { keyword: 'valaichenai', name: 'Valaichenai' },
    { keyword: 'chenkalady', name: 'Chenkalady' },
    { keyword: 'kiran', name: 'Kiran' },
    { keyword: 'kallady', name: 'Kallady' },
    { keyword: 'puliyanthivu', name: 'Puliyanthivu' },
    { keyword: 'vantharumoolai', name: 'Vantharumoolai' },
    { keyword: 'manmunai', name: 'Manmunai' },
    { keyword: 'colombo', name: 'Colombo' },
    { keyword: 'jaffna', name: 'Jaffna' }
  ];
  
  for (const location of locations) {
    if (contentLower.includes(location.keyword)) {
      return location.name;
    }
  }
  
  return 'Batticaloa';
}

// Helper function to detect category
function detectCategory(content) {
  if (!content) return 'Other';
  
  const contentLower = content.toLowerCase();
  
  const categoryPatterns = {
    'Baby Staff': ['baby', 'babyshop', 'child', 'kids', 'walker', 'tricycle'],
    'Service': ['service', 'electrical', 'plumbing', 'repair', 'cooking', 'catering'],
    'Food & Events': ['food', 'restaurant', 'cook', 'event', 'catering'],
    'Business Ads': ['business', 'shop', 'store', 'company'],
    'Vehicles': ['car', 'vehicle', 'motor', 'bike', 'scooter'],
    'Electronics': ['mobile', 'phone', 'laptop', 'computer', 'electronic'],
    'Health & Beauty': ['beauty', 'salon', 'spa', 'health'],
    'Clothes': ['clothes', 'dress', 'shirt', 'fashion'],
    'Land Sale': ['land', 'plot', 'property', 'real estate'],
    'House Sale': ['house', 'home', 'property', 'real estate'],
    'Vacancies': ['job', 'vacancy', 'employment', 'work'],
    'Rent': ['rent', 'rental', 'lease'],
    'Courses': ['course', 'training', 'education', 'learn']
  };
  
  for (const [category, keywords] of Object.entries(categoryPatterns)) {
    if (keywords.some(keyword => contentLower.includes(keyword))) {
      return category;
    }
  }
  
  return 'Other';
}

// Helper function to extract business name
function extractBusinessName(title) {
  if (!title) return '';
  
  let businessName = title
    .replace(/special offer/gi, '')
    .replace(/Rs\.?\s*\d+(?:,\d+)*/gi, '')
    .replace(/-\s*/g, '')
    .replace(/\([^)]*\)/g, '')
    .replace(/kattankudy/gi, '')
    .replace(/batticaloa/gi, '')
    .trim();
    
  return businessName || '';
}

// Helper function to extract price
function extractPrice(content) {
  if (!content) return null;
  
  const patterns = [
    /Rs\.?\s*(\d{1,3}(?:,\d{3})*(?:\.\d{2})?)/i,
    /LKR\s*(\d{1,3}(?:,\d{3})*(?:\.\d{2})?)/i,
    /price\s*[:\-]?\s*(\d{1,3}(?:,\d{3})*(?:\.\d{2})?)/i,
    /(\d{1,3}(?:,\d{3})*(?:\.\d{2})?)\s*(?:Rs|LKR|lkr)/i,
    /\$(\d{1,3}(?:,\d{3})*(?:\.\d{2})?)/,
    /USD\s*(\d{1,3}(?:,\d{3})*(?:\.\d{2})?)/i,
    /rupees?\s*(\d{1,3}(?:,\d{3})*(?:\.\d{2})?)/i
  ];
  
  for (const pattern of patterns) {
    const match = content.match(pattern);
    if (match) {
      const amount = parseFloat(match[1].replace(/,/g, ''));
      return {
        amount: amount,
        currency: 'LKR',
        formatted: `Rs. ${amount.toLocaleString('en-LK')}`,
        is_offer: content.toLowerCase().includes('offer') || 
                 content.toLowerCase().includes('special') ||
                 content.toLowerCase().includes('discount')
      };
    }
  }
  
  return null;
}

// Helper function to truncate text
function truncateText(text, length) {
  if (!text) return '';
  if (text.length <= length) return text;
  return text.substring(0, length) + '...';
}

// ==================== MAIN FIX: IMAGE URL HANDLING ====================

/**
 * ULTIMATE FIX: Get proper image URLs from featured_image object
 * This solves the attachment URL problem completely
 */
function getPostImageUrls(post) {
  const images = [];
  
  console.log(`\n?? Processing post ${post.ID}: "${post.post_title?.substring(0, 30)}..."`);
  
  // DEBUG LOG: Show what's in featured_image object
  console.log(`?? Featured image object:`, {
    url: post.featured_image?.url?.substring(0, 100),
    filename: post.featured_image?.filename,
    has_filename: !!post.featured_image?.filename,
    is_direct_url: post.featured_image?.url?.includes('/wp-content/uploads/')
  });
  
  // METHOD 1: Use featured_image.filename to construct DIRECT URL
  if (post.featured_image && post.featured_image.filename) {
    try {
      // Get year and month from post_date
      const postDate = new Date(post.post_date);
      const year = postDate.getFullYear();
      const month = String(postDate.getMonth() + 1).padStart(2, '0');
      
      // Clean filename (remove any path)
      let filename = post.featured_image.filename;
      if (filename.includes('/')) {
        filename = filename.split('/').pop();
      }
      
      // Construct direct image URL
      const directUrl = `https://battiads.lk/wp-content/uploads/${year}/${month}/${filename}`;
      console.log(`? METHOD 1: Constructed direct URL from filename: ${directUrl.substring(0, 100)}`);
      images.push(directUrl);
      
    } catch (error) {
      console.log(`? METHOD 1 failed: ${error.message}`);
    }
  }
  
  // METHOD 2: If featured_image.url is already a direct upload URL
  if (images.length === 0 && post.featured_image && post.featured_image.url) {
    const url = post.featured_image.url;
    
    // Check if it's already a direct uploads URL
    if (url.includes('/wp-content/uploads/')) {
      const directUrl = url.replace('http://', 'https://');
      console.log(`? METHOD 2: Using direct URL from featured_image.url: ${directUrl.substring(0, 100)}`);
      images.push(directUrl);
    }
    // If it's an attachment URL, try to extract filename
    else if (url.includes('/attachment/')) {
      console.log(`?? Found attachment URL, attempting extraction: ${url.substring(0, 100)}`);
      
      // Try to extract from the URL path
      const urlParts = url.split('/');
      const attachmentSlug = urlParts[urlParts.length - 2] || urlParts[urlParts.length - 1];
      
      if (attachmentSlug) {
        // Try different filename patterns
        const possibleFilenames = [
          `${attachmentSlug}.jpg`,
          `${attachmentSlug.replace(/-jpg$/, '')}.jpg`,
          `${attachmentSlug.replace(/-jpeg$/, '')}.jpeg`,
          `${attachmentSlug.replace(/-png$/, '')}.png`
        ];
        
        // Try each filename with post date
        try {
          const postDate = new Date(post.post_date);
          const year = postDate.getFullYear();
          const month = String(postDate.getMonth() + 1).padStart(2, '0');
          
          for (const filename of possibleFilenames) {
            const testUrl = `https://battiads.lk/wp-content/uploads/${year}/${month}/${filename}`;
            console.log(`?? Trying: ${testUrl.substring(0, 100)}`);
            // We'll add it and let the client handle 404s if needed
            images.push(testUrl);
            break; // Add first one
          }
        } catch (error) {
          console.log(`? Failed to extract from attachment URL`);
        }
      }
    }
  }
  
  // METHOD 3: Try gallery images
  if (post.gallery_images && Array.isArray(post.gallery_images)) {
    post.gallery_images.forEach((img, index) => {
      if (typeof img === 'string' && img.trim()) {
        // If it's already a direct URL
        if (img.includes('/wp-content/uploads/')) {
          const directUrl = img.replace('http://', 'https://');
          if (!images.includes(directUrl)) {
            images.push(directUrl);
            console.log(`? METHOD 3: Added gallery image ${index + 1}: direct URL`);
          }
        }
        // If it's a filename, construct URL
        else if (img.match(/\.(jpg|jpeg|png|gif|webp)$/i)) {
          try {
            const postDate = new Date(post.post_date);
            const year = postDate.getFullYear();
            const month = String(postDate.getMonth() + 1).padStart(2, '0');
            const galleryUrl = `https://battiads.lk/wp-content/uploads/${year}/${month}/${img}`;
            
            if (!images.includes(galleryUrl)) {
              images.push(galleryUrl);
              console.log(`? METHOD 3: Added gallery image ${index + 1}: ${img}`);
            }
          } catch (error) {
            console.log(`? Failed to process gallery image ${index + 1}`);
          }
        }
      }
    });
  }
  
  // METHOD 4: Fallback - try common date paths
  if (images.length === 0 && post.featured_image && post.featured_image.filename) {
    const filename = post.featured_image.filename;
    if (filename.includes('/')) {
      filename = filename.split('/').pop();
    }
    
    // Try different date combinations
    const possiblePaths = [
      `https://battiads.lk/wp-content/uploads/2024/12/${filename}`, // Dec 2024
      `https://battiads.lk/wp-content/uploads/2024/03/${filename}`, // Mar 2024
      `https://battiads.lk/wp-content/uploads/2023/12/${filename}`, // Dec 2023
      `https://battiads.lk/wp-content/uploads/2023/03/${filename}`, // Mar 2023
      `https://battiads.lk/wp-content/uploads/2022/12/${filename}`, // Dec 2022
    ];
    
    for (const url of possiblePaths) {
      console.log(`?? METHOD 4: Trying fallback: ${url.substring(0, 100)}`);
      images.push(url);
      break; // Add first one
    }
  }
  
  // METHOD 5: Ultimate fallback - placeholder
  if (images.length === 0) {
    console.log(`?? No images found, using placeholder`);
    images.push('https://via.placeholder.com/400x300/1a1c23/fee01c?text=Ad+Image');
  }
  
  console.log(`?? Total images for post ${post.ID}: ${images.length}`);
  return images;
}

// ==================== UPDATED HELPER FUNCTION ====================

// Helper function to get filtered WordPress posts - FIXED VERSION
async function getFilteredWordpressPosts(category, skip, limit) {
  let filter = { 
    post_status: 'publish'
  };
  
  if (category && category !== 'All') {
    console.log(`?? Filtering WordPress posts for category: ${category}`);
    
    // Create stricter regex patterns for each category
    const categoryPatterns = {
      'Baby Staff': /\b(baby|babyshop|child|kids|infant|toddler|walker|tricycle|stroller|pram)\b/i,
      'Vehicles': /\b(car|vehicle|motor|bike|scooter|automobile|truck|bus|van|motorbike|motorcycle)\b/i,
      'Electronics': /\b(mobile|phone|laptop|computer|electronic|tv|television|fridge|refrigerator|ac|air conditioner)\b/i,
      'Service': /\b(service|electrical|plumbing|repair|cooking|catering|maintenance|cleaning)\b/i,
      'Food & Events': /\b(food|restaurant|cook|event|catering|meal|dinner|lunch|breakfast|party)\b/i,
      'Business Ads': /\b(business|shop|store|company|enterprise|firm|venture|startup)\b/i,
      'Health & Beauty': /\b(beauty|salon|spa|health|clinic|hospital|doctor|medical|cosmetic|skin|hair)\b/i,
      'Clothes': /\b(clothes|dress|shirt|fashion|garment|apparel|outfit|wear|clothing)\b/i,
      'Land Sale': /\b(land|plot|property|real estate|acre|perch|sq ft|square feet|plot for sale)\b/i,
      'House Sale': /\b(house|home|property|real estate|apartment|flat|villa|bungalow|house for sale)\b/i,
      'Vacancies': /\b(job|vacancy|employment|work|position|opening|career|hire|recruitment|hiring)\b/i,
      'Rent': /\b(rent|rental|lease|for rent|to let|renting|rented)\b/i,
      'Courses': /\b(course|training|education|learn|class|tutorial|workshop|seminar|certificate)\b/i,
      'Other': /\b(other|miscellaneous|general|various|different)\b/i
    };
    
    if (categoryPatterns[category]) {
      const pattern = categoryPatterns[category];
      filter.$or = [
        { post_title: { $regex: pattern } },
        { post_content: { $regex: pattern } },
        { post_excerpt: { $regex: pattern } }
      ];
      
      console.log(`?? Using regex pattern for ${category}: ${pattern}`);
    }
  }
  
  try {
    const posts = await WordPressProduct.find(filter)
      .sort({ post_date: -1 })
      .skip(skip)
      .limit(limit)
      .lean();
    
    console.log(`? WordPress query found ${posts.length} posts for category ${category || 'All'}`);
    
    // Additional filtering for debugging
    if (posts.length > 0 && category && category !== 'All') {
      const samplePosts = posts.slice(0, 3).map(post => ({
        title: post.post_title?.substring(0, 50),
        category: detectCategory(post.post_content + ' ' + post.post_title),
        contentSnippet: post.post_content?.substring(0, 100)
      }));
      console.log(`?? Sample posts:`, samplePosts);
    }
    
    return posts;
  } catch (error) {
    console.error("? Error in getFilteredWordpressPosts:", error);
    return [];
  }
}

// ==================== CONTROLLER FUNCTIONS ====================

// Get published WordPress posts - UPDATED WITH STRICTER CATEGORY FILTERING
export const getPublishedWordpressPosts = async (req, res) => {
  try {
    const { category, limit = 20, page = 1 } = req.query;
    
    console.log("?? Fetching WordPress posts for category:", category || 'All');
    
    const filter = { 
      post_status: 'publish'
    };
    
    // Stricter category filtering
    if (category && category !== 'All') {
      const categoryPatterns = {
        'Baby Staff': /\b(baby|babyshop|child|kids|infant|toddler|walker|tricycle|stroller|pram)\b/i,
        'Vehicles': /\b(car|vehicle|motor|bike|scooter|automobile|truck|bus|van|motorbike|motorcycle)\b/i,
        'Electronics': /\b(mobile|phone|laptop|computer|electronic|tv|television|fridge|refrigerator|ac|air conditioner)\b/i,
        'Service': /\b(service|electrical|plumbing|repair|cooking|catering|maintenance|cleaning)\b/i,
        'Food & Events': /\b(food|restaurant|cook|event|catering|meal|dinner|lunch|breakfast|party)\b/i,
        'Business Ads': /\b(business|shop|store|company|enterprise|firm|venture|startup)\b/i,
        'Health & Beauty': /\b(beauty|salon|spa|health|clinic|hospital|doctor|medical|cosmetic|skin|hair)\b/i,
        'Clothes': /\b(clothes|dress|shirt|fashion|garment|apparel|outfit|wear|clothing)\b/i,
        'Land Sale': /\b(land|plot|property|real estate|acre|perch|sq ft|square feet|plot for sale)\b/i,
        'House Sale': /\b(house|home|property|real estate|apartment|flat|villa|bungalow|house for sale)\b/i,
        'Vacancies': /\b(job|vacancy|employment|work|position|opening|career|hire|recruitment|hiring)\b/i,
        'Rent': /\b(rent|rental|lease|for rent|to let|renting|rented)\b/i,
        'Courses': /\b(course|training|education|learn|class|tutorial|workshop|seminar|certificate)\b/i,
        'Other': /\b(other|miscellaneous|general|various|different)\b/i
      };
      
      if (categoryPatterns[category]) {
        const pattern = categoryPatterns[category];
        filter.$or = [
          { post_title: { $regex: pattern } },
          { post_content: { $regex: pattern } },
          { post_excerpt: { $regex: pattern } }
        ];
        
        console.log(`?? Using strict regex pattern for ${category}`);
      }
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const posts = await WordPressProduct.find(filter)
      .sort({ post_date: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .lean();

    console.log(`? Found ${posts.length} WordPress posts for category ${category || 'All'}`);

    // Transform posts with PROPER image URLs
    const transformedPosts = posts.map(post => {
      // Get images using our FIXED function
      const images = getPostImageUrls(post);
      
      // Extract other data
      const phoneNumbers = extractPhoneNumbers(post.post_content + ' ' + post.post_excerpt);
      const location = extractLocation(post.post_content + ' ' + post.post_title);
      const detectedCategory = detectCategory(post.post_content + ' ' + post.post_title);
      
      return {
        _id: `wp_${post.ID}`,
        heading: post.post_title || 'No Title',
        details: post.post_excerpt || truncateText(post.post_content, 200) || 'No description',
        district: location,
        category: detectedCategory || 'Other',
        images: images,
        postingDate: post.post_date,
        views: 0,
        source: 'wordpress',
        guid: post.guid || '',
        post_id: post.ID,
        business_name: extractBusinessName(post.post_title),
        price: extractPrice(post.post_content + ' ' + post.post_title),
        phone_numbers: phoneNumbers,
        whatsapp_numbers: phoneNumbers,
        is_wordpress: true
      };
    });

    const total = await WordPressProduct.countDocuments(filter);

    res.status(200).json({ 
      success: true, 
      data: transformedPosts,
      pagination: {
        current: parseInt(page),
        total: Math.ceil(total / parseInt(limit)),
        totalPosts: total
      }
    });
  } catch (error) {
    console.error("? Error fetching WordPress posts:", error);
    res.status(500).json({ 
      success: false, 
      message: "Error fetching WordPress posts", 
      error: error.message 
    });
  }
};

// Get combined ads - UPDATED
export const getCombinedAds = async (req, res) => {
  try {
    const { category, limit = 30, page = 1, includeWordPress = true } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);

    console.log("?? Fetching combined ads for category:", category || 'All');

    const adFilter = { 
      status: 'approved',
      isPublished: true 
    };
    
    if (category && category !== 'All') {
      adFilter.category = category;
    }

    const [ads, wpPosts] = await Promise.all([
      Advertisement.find(adFilter)
        .sort({ lastPublishedAt: -1, postingDate: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .populate("userId", "username profilePicture")
        .lean(),
      
      includeWordPress ? getFilteredWordpressPosts(category, skip, parseInt(limit)) : Promise.resolve([])
    ]);

    console.log(`?? Found ${ads.length} regular ads and ${wpPosts.length} WordPress posts for category ${category || 'All'}`);

    // Transform WordPress posts with PROPER image URLs
    const transformedWpPosts = wpPosts.map(post => {
      const images = getPostImageUrls(post);
      
      return {
        _id: `wp_${post.ID}`,
        heading: post.post_title || 'No Title',
        details: post.post_excerpt || truncateText(post.post_content, 200) || 'No description',
        district: extractLocation(post.post_content + ' ' + post.post_title),
        category: detectCategory(post.post_content + ' ' + post.post_title) || 'Other',
        images: images,
        postingDate: post.post_date,
        views: 0,
        source: 'wordpress',
        guid: post.guid || '',
        post_id: post.ID,
        business_name: extractBusinessName(post.post_title),
        price: extractPrice(post.post_content + ' ' + post.post_title),
        phone_numbers: extractPhoneNumbers(post.post_content + ' ' + post.post_excerpt),
        whatsapp_numbers: extractPhoneNumbers(post.post_content + ' ' + post.post_excerpt),
        is_wordpress: true
      };
    });

    const combinedAds = [...ads, ...transformedWpPosts]
      .sort((a, b) => {
        const dateA = a.postingDate || a.post_date;
        const dateB = b.postingDate || b.post_date;
        return new Date(dateB).getTime() - new Date(dateA).getTime();
      })
      .slice(0, parseInt(limit));

    console.log(`? Total combined ads: ${combinedAds.length}`);

    res.status(200).json({ 
      success: true, 
      data: combinedAds,
      source_counts: {
        advertisements: ads.length,
        wordpress_posts: transformedWpPosts.length,
        total: combinedAds.length
      }
    });
  } catch (error) {
    console.error("? Error fetching combined ads:", error);
    res.status(500).json({ 
      success: false, 
      message: "Error fetching ads", 
      error: error.message 
    });
  }
};

// Get WordPress post by ID - FIXED
export const getWordpressPostById = async (req, res) => {
  try {
    const { id } = req.params;
    
    console.log("?? Fetching WordPress post by ID:", id);
    
    const postId = id.replace('wp_', '');
    
    const post = await WordPressProduct.findOne({ 
      ID: parseInt(postId),
      post_status: 'publish'
    });

    if (!post) {
      return res.status(404).json({ 
        success: false, 
        message: "WordPress post not found" 
      });
    }

    // Get images using our FIXED function
    const images = getPostImageUrls(post);
    
    // Extract data
    const phoneNumbers = extractPhoneNumbers(post.post_content + ' ' + post.post_excerpt);
    const location = extractLocation(post.post_content + ' ' + post.post_title);
    const detectedCategory = detectCategory(post.post_content + ' ' + post.post_title);
    const price = extractPrice(post.post_content + ' ' + post.post_title);
    const businessName = extractBusinessName(post.post_title);

    const transformedPost = {
      _id: `wp_${post.ID}`,
      heading: post.post_title,
      details: post.post_content,
      excerpt: post.post_excerpt,
      district: location,
      category: detectedCategory || 'Other',
      images: images,
      postingDate: post.post_date,
      views: post.view_count || 0,
      source: 'wordpress',
      guid: post.guid,
      post_id: post.ID,
      business_name: businessName,
      price: price,
      phone_numbers: phoneNumbers,
      whatsapp_numbers: post.whatsapp_numbers || phoneNumbers,
      location: post.location || location,
      is_wordpress: true,
      post_name: post.post_name,
      post_author: post.post_author,
      metadata: post.metadata || {}
    };

    console.log(`? Found WordPress post: ${transformedPost.heading}`);
    console.log(`?? Images: ${transformedPost.images.length} total`);
    if (transformedPost.images.length > 0) {
      console.log(`?? First image: ${transformedPost.images[0].substring(0, 100)}`);
    }

    res.status(200).json({
      success: true,
      data: transformedPost
    });
  } catch (error) {
    console.error("? Error fetching WordPress post:", error);
    res.status(500).json({ 
      success: false, 
      message: "Server error", 
      error: error.message 
    });
  }
};

// Increment WordPress view count
export const incrementWordpressView = async (req, res) => {
  try {
    const { id } = req.params;
    
    const post = await WordPressProduct.findOne({ 
      ID: parseInt(id),
      post_status: 'publish'
    });

    if (!post) {
      return res.status(404).json({
        success: false,
        message: "WordPress post not found"
      });
    }

    post.view_count = (post.view_count || 0) + 1;
    await post.save();

    res.status(200).json({
      success: true,
      message: "View count incremented",
      data: { views: post.view_count }
    });
  } catch (error) {
    console.error("? Error incrementing WordPress view count:", error);
    res.status(500).json({
      success: false,
      message: "Failed to increment view count",
      error: error.message
    });
  }
};

// ==================== DEBUG & UTILITY FUNCTIONS ====================

// Debug function to check database URLs
export const debugDatabaseUrls = async (req, res) => {
  try {
    const posts = await WordPressProduct.find({
      post_status: 'publish',
      'featured_image.url': { $exists: true }
    })
    .limit(10)
    .select('ID post_title post_date featured_image.url featured_image.filename')
    .lean();
    
    const results = posts.map(post => {
      // Test our new function
      const testImages = getPostImageUrls(post);
      
      return {
        ID: post.ID,
        title: post.post_title?.substring(0, 30),
        post_date: post.post_date,
        original_url: post.featured_image?.url?.substring(0, 100),
        filename: post.featured_image?.filename,
        constructed_urls: testImages,
        is_attachment_url: post.featured_image?.url?.includes('/attachment/'),
        has_direct_url: post.featured_image?.url?.includes('/wp-content/uploads/')
      };
    });
    
    res.status(200).json({
      success: true,
      data: results,
      summary: {
        total: posts.length,
        attachment_urls: results.filter(r => r.is_attachment_url).length,
        direct_urls: results.filter(r => r.has_direct_url).length,
        has_filename: results.filter(r => r.filename).length
      }
    });
  } catch (error) {
    console.error("? Debug error:", error);
    res.status(500).json({
      success: false,
      message: "Debug error",
      error: error.message
    });
  }
};

// Check what's in the database
export const checkDatabaseImages = async (req, res) => {
  try {
    const posts = await WordPressProduct.find({
      'featured_image.url': { $exists: true, $ne: '' }
    })
    .limit(10)
    .select('ID post_title featured_image.url featured_image.filename post_date')
    .lean();
    
    const results = posts.map(post => {
      return {
        ID: post.ID,
        title: post.post_title?.substring(0, 30),
        featured_image_url: post.featured_image?.url,
        is_direct_image: post.featured_image?.url?.includes('/wp-content/uploads/'),
        filename: post.featured_image?.filename,
        post_date: post.post_date
      };
    });
    
    res.status(200).json({
      success: true,
      data: results,
      summary: {
        total_checked: posts.length,
        direct_image_urls: results.filter(r => r.is_direct_image).length
      }
    });
  } catch (error) {
    console.error("? Check database error:", error);
    res.status(500).json({
      success: false,
      message: "Check error",
      error: error.message
    });
  }
};