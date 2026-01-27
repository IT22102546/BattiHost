// WordPressProduct.model.js (CLEAN VERSION - No Unicode issues)
import mongoose from "mongoose";

const wordpressProductSchema = new mongoose.Schema({
    // Core WordPress fields
    ID: {
        type: Number,
        required: true,
        unique: true,
        index: true
    },
    post_author: {
        type: Number,
        required: true,
        default: 0
    },
    post_date: {
        type: String,
        required: true
    },
    post_date_gmt: {
        type: String,
        required: true
    },
    post_content: {
        type: String,
        required: true
    },
    post_title: {
        type: String,
        required: true
    },
    post_excerpt: {
        type: String,
        default: ''
    },
    post_status: {
        type: String,
        default: 'publish'
    },
    comment_status: {
        type: String,
        default: 'open'
    },
    ping_status: {
        type: String,
        default: 'closed'
    },
    post_password: {
        type: String,
        default: ''
    },
    post_name: {
        type: String,
        required: true,
        index: true
    },
    to_ping: {
        type: String,
        default: ''
    },
    pinged: {
        type: String,
        default: ''
    },
    post_modified: {
        type: String,
        required: true
    },
    post_modified_gmt: {
        type: String,
        required: true
    },
    post_content_filtered: {
        type: String,
        default: ''
    },
    post_parent: {
        type: Number,
        default: 0
    },
    guid: {
        type: String,
        required: true
    },
    menu_order: {
        type: Number,
        default: 0
    },
    post_type: {
        type: String,
        default: 'product'
    },
    post_mime_type: {
        type: String,
        default: ''
    },
    comment_count: {
        type: Number,
        default: 0
    },
    
    // Image fields
    featured_image: {
        attachment_id: {
            type: Number,
            default: null
        },
        url: {
            type: String,
            default: ''
        },
        filename: {
            type: String,
            default: ''
        },
        mime_type: {
            type: String,
            default: ''
        }
    },
    
    gallery_images: {
        type: [String],
        default: []
    },
    
    // Additional fields
    phone_numbers: {
        type: [String],
        default: []
    },
    whatsapp_numbers: {
        type: [String],
        default: []
    },
    location: {
        type: String,
        default: ''
    },
    district: {
        type: String,
        default: ''
    },
    ad_category: {
        type: String,
        default: 'Other'
    },
    price: {
        amount: {
            type: Number,
            default: 0
        },
        currency: {
            type: String,
            default: 'LKR'
        },
        display_text: {
            type: String,
            default: ''
        },
        is_special_offer: {
            type: Boolean,
            default: false
        }
    },
    is_featured: {
        type: Boolean,
        default: false
    },
    view_count: {
        type: Number,
        default: 0
    },
    contact_click_count: {
        type: Number,
        default: 0
    },
    metadata: {
        type: mongoose.Schema.Types.Mixed,
        default: {}
    },
    business_name: {
        type: String,
        default: ''
    },
    business_type: {
        type: String,
        default: null
    },
    import_source: {
        type: String,
        default: 'wordpress_sql'
    },
    imported_at: {
        type: Date,
        default: Date.now
    },
    last_updated_at: {
        type: Date,
        default: Date.now
    },
    is_active: {
        type: Boolean,
        default: true
    },
    slug: {
        type: String,
        default: ''
    },
    meta_description: {
        type: String,
        default: ''
    },
    processing_errors: {
        type: [String],
        default: []
    },
    notes: {
        type: [String],
        default: []
    }
    
}, {
    timestamps: true,
    collection: 'wordpress_products',
    toJSON: { 
        virtuals: true,
        transform: function(doc, ret) {
            delete ret.__v;
            delete ret._id;
            
            ret.has_featured_image = doc.hasFeaturedImage;
            ret.total_images = doc.totalImages;
            ret.formatted_post_date = doc.formattedPostDate;
            ret.is_recent = doc.isRecent;
            
            return ret;
        }
    },
    toObject: { virtuals: true }
});

// Indexes
wordpressProductSchema.index({ ID: 1 });
wordpressProductSchema.index({ post_status: 1 });
wordpressProductSchema.index({ post_date: -1 });
wordpressProductSchema.index({ post_name: 1 });
wordpressProductSchema.index({ 'featured_image.url': 1 });
wordpressProductSchema.index({ post_type: 1 });

// Virtual fields
wordpressProductSchema.virtual('hasFeaturedImage').get(function() {
    return !!(this.featured_image && this.featured_image.url && this.featured_image.url.trim() !== '');
});

wordpressProductSchema.virtual('totalImages').get(function() {
    let count = 0;
    if (this.hasFeaturedImage) count++;
    if (this.gallery_images && Array.isArray(this.gallery_images)) {
        count += this.gallery_images.length;
    }
    return count;
});

wordpressProductSchema.virtual('formattedPostDate').get(function() {
    if (!this.post_date) return '';
    
    try {
        const date = new Date(this.post_date);
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    } catch (error) {
        return this.post_date;
    }
});

wordpressProductSchema.virtual('isRecent').get(function() {
    if (!this.post_date) return false;
    
    try {
        const postDate = new Date(this.post_date);
        const now = new Date();
        const diffDays = Math.floor((now - postDate) / (1000 * 60 * 60 * 24));
        return diffDays <= 30;
    } catch (error) {
        return false;
    }
});

wordpressProductSchema.virtual('extractedPhoneNumbers').get(function() {
    const numbers = [];
    const content = this.post_content + ' ' + this.post_excerpt;
    
    // Extract phone numbers using regex
    const phoneRegex = /(\+?\d{1,4}[\s\-\.]?)?\(?\d{2,4}\)?[\s\-\.]?\d{3,4}[\s\-\.]?\d{3,4}/g;
    const matches = content.match(phoneRegex) || [];
    
    matches.forEach(match => {
        let cleanNumber = match.replace(/[^\d+]/g, '');
        
        // Format Sri Lankan numbers
        if (cleanNumber.startsWith('0')) {
            cleanNumber = '+94' + cleanNumber.substring(1);
        } else if (!cleanNumber.startsWith('+') && cleanNumber.length === 9) {
            cleanNumber = '+94' + cleanNumber;
        }
        
        if (cleanNumber && !numbers.includes(cleanNumber)) {
            numbers.push(cleanNumber);
        }
    });
    
    return numbers;
});

// COMPLETELY CLEAN VERSION - No Unicode characters
wordpressProductSchema.virtual('extractedPrice').get(function() {
    const content = this.post_content + ' ' + this.post_title;
    
    // Look for price patterns - CLEAN ASCII ONLY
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
});

wordpressProductSchema.virtual('extractedLocation').get(function() {
    const content = (this.post_content + ' ' + this.post_title).toLowerCase();
    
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
        { keyword: 'manmunai', name: 'Manmunai' }
    ];
    
    for (const location of locations) {
        if (content.includes(location.keyword)) {
            return location.name;
        }
    }
    
    return 'Batticaloa';
});

// Static methods
wordpressProductSchema.statics.findPublished = function() {
    return this.find({ post_status: 'publish' });
};

wordpressProductSchema.statics.findWithImages = function() {
    return this.find({
        post_status: 'publish',
        'featured_image.url': { $exists: true, $ne: '' }
    });
};

wordpressProductSchema.statics.findByCategory = async function(categoryName) {
    const allProducts = await this.find({ post_status: 'publish' });
    return allProducts.filter(product => {
        const content = (product.post_content + ' ' + product.post_title).toLowerCase();
        const categoryKeywords = {
            'Baby Staff': ['baby', 'babyshop', 'child', 'kids', 'walker', 'tricycle', 'cot', 'frock', 'suit'],
            'Vehicles': ['car', 'vehicle', 'motor', 'bike', 'scooter', 'threewheel'],
            'Electronics': ['mobile', 'phone', 'laptop', 'computer', 'tv', 'electronic'],
            'Service': ['service', 'electrical', 'plumbing', 'repair', 'cooking', 'catering'],
            'Food & Events': ['food', 'restaurant', 'cook', 'event', 'catering'],
            'Business': ['business', 'shop', 'store', 'company', 'commercial']
        };
        
        if (categoryKeywords[categoryName]) {
            return categoryKeywords[categoryName].some(keyword => content.includes(keyword));
        }
        return false;
    });
};

wordpressProductSchema.statics.getStats = async function() {
    const total = await this.countDocuments({ post_status: 'publish' });
    const withImages = await this.countDocuments({
        post_status: 'publish',
        'featured_image.url': { $exists: true, $ne: '' }
    });
    const recent = await this.countDocuments({
        post_status: 'publish',
        post_date: { 
            $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
        }
    });
    
    return {
        total_products: total,
        with_images: withImages,
        recent_products: recent,
        percentage_with_images: total > 0 ? Math.round((withImages / total) * 100) : 0
    };
};

// Instance methods
wordpressProductSchema.methods.getImageData = function() {
    if (!this.featured_image || !this.featured_image.url) {
        return {
            has_images: false,
            featured_image: null,
            gallery_count: this.gallery_images?.length || 0,
            all_images: []
        };
    }
    
    const images = [{
        url: this.featured_image.url,
        type: 'featured',
        filename: this.featured_image.filename,
        attachment_id: this.featured_image.attachment_id
    }];
    
    if (this.gallery_images && Array.isArray(this.gallery_images)) {
        this.gallery_images.forEach((imgUrl, index) => {
            if (typeof imgUrl === 'string' && imgUrl.trim() !== '') {
                images.push({
                    url: imgUrl,
                    type: 'gallery',
                    index: index
                });
            }
        });
    }
    
    return {
        has_images: true,
        featured_image: this.featured_image.url,
        gallery_count: images.length - 1,
        all_images: images
    };
};

wordpressProductSchema.methods.extractBusinessName = function() {
    const content = this.post_content.toLowerCase();
    const title = this.post_title.toLowerCase();
    
    if (content.includes('babyshop') || title.includes('babyshop')) {
        return 'The BabyShop Kattankudy';
    }
    
    if (content.includes('foodieats')) {
        return 'FoodiEats';
    }
    
    if (content.includes('agm electrical') || content.includes('electrical & plumbing')) {
        return 'AGM Electrical & Plumbing Service';
    }
    
    // Extract from title (remove price and special offer text)
    let businessName = this.post_title
        .replace(/special offer/gi, '')
        .replace(/Rs\.?\s*\d+(?:,\d+)*/gi, '')
        .replace(/-\s*/g, '')
        .trim();
    
    return businessName || '';
};

// Pre-save middleware
wordpressProductSchema.pre('save', function(next) {
    // Ensure is_active based on post_status
    this.is_active = this.post_status === 'publish';
    
    // Auto-populate extracted fields if not set
    if (!this.location || this.location === '') {
        this.location = this.extractedLocation;
    }
    
    if (!this.business_name || this.business_name === '') {
        this.business_name = this.extractBusinessName();
    }
    
    // Auto-detect category based on content
    if (!this.ad_category || this.ad_category === 'Other') {
        const content = (this.post_content + ' ' + this.post_title).toLowerCase();
        
        if (content.includes('baby') || content.includes('babyshop')) {
            this.ad_category = 'Baby Staff';
        } else if (content.includes('food') || content.includes('cook') || content.includes('catering')) {
            this.ad_category = 'Food & Events';
        } else if (content.includes('electrical') || content.includes('plumbing') || content.includes('service')) {
            this.ad_category = 'Service';
        } else if (content.includes('car') || content.includes('vehicle') || content.includes('bike')) {
            this.ad_category = 'Vehicles';
        } else {
            this.ad_category = 'Other';
        }
    }
    
    // Update timestamp
    this.last_updated_at = new Date();
    
    next();
});

const WordPressProduct = mongoose.model('WordPressProduct', wordpressProductSchema);

export default WordPressProduct;