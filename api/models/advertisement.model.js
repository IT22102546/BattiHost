import mongoose from "mongoose";

const advertisementSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    username: {
        type: String,
        required: true
    },
    category: {
        type: String,
        enum: [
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
        ]
    },
    heading: {
        type: String,
        required: true,
        maxlength: 100
    },
    details: {
        type: String,
        required: true
    },
    phone1: {
        type: String,
        required: true
    },
    phone2: {
        type: String
    },
    whatsapp: {
        type: String
    },
    address: {
        type: String,
        required: true
    },
    district: {
        type: String,
    },
    images: [{
        type: String,
        required: false
    }],
    verifiedContact: {
        type: String,
        required: true
    },
    orderId: {
        type: String,
        unique: true
    },
    paymentStatus: {
        type: String,
        enum: ['pending', 'paid', 'failed', 'cancelled', 'refunded','refund_required_manual', 'charged_back'],
        default: 'pending'
    },
    paymentMethod: {
        type: String,
        default: 'payhere'
    },
    paymentReference: {
        type: String
    },
    paymentId: {
        type: String
    },
    amount: {
        type: Number,
        required: true
    },
    currency: {
        type: String,
        default: 'LKR'
    },
    paidAt: {
        type: Date
    },
    status: {
        type: String,
        enum: ['pending', 'approved', 'rejected', 'pending_payment'],
        default: 'pending'
    },
    rejectionReason: {
        type: String
    },
    postingDate: {
        type: Date,
        default: Date.now
    },
    views: {
        type: Number,
        default: 0
    },
    wpPostId: {
    type: Number,
    default: null
  },
    
    isPublished: {
        type: Boolean,
        default: false
    },
    publishedAt: {
        type: Date
    },
    lastPublishedAt: {
        type: Date
    }
}, { timestamps: true });

const Advertisement = mongoose.model('Advertisement', advertisementSchema);
export default Advertisement;