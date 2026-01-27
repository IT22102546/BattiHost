import mongoose from "mongoose";

const digitalAdvertisementSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    username: {
        type: String,
        required: true
    },
    groupName: {
        type: String,
        required: true
    },
    groupIntro: {
        type: String,
        required: true
    },
    groupLink: {
        type: String,
        required: true
    },
    whatsapp: {
        type: String
    },
    image: {
        type: String,
        required: false
    },
    verifiedContact: {
        type: String,
        required: true
    },
    // Payment fields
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
        required: true,
        default: 50 // LKR 50 for digital ads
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
        default: 'pending_payment'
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
    isMobile: {
        type: Boolean,
        default: false
    },
    // NEW FIELDS: Publish functionality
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

const DigitalAdvertisement = mongoose.model('DigitalAdvertisement', digitalAdvertisementSchema);
export default DigitalAdvertisement;