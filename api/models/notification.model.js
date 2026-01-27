// models/notification.model.js
import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true,
        maxlength: 200
    },
    description: {
        type: String,
        required: true
    },
    image: {
        type: String,
        required: false
    },
    linkType: {
        type: String,
        enum: ['external', 'internal', 'none'],
        default: 'none'
    },
    externalLink: {
        type: String,
        default: ''
    },
    internalLink: {
        type: String,
        default: ''
    },
    target: {
        type: String,
        enum: ['_blank', '_self'],
        default: '_blank'
    },
    startDate: {
        type: Date,
        required: true,
        default: Date.now
    },
    endDate: {
        type: Date,
        required: true
    },
    status: {
        type: String,
        enum: ['Active', 'Inactive', 'Expired'],
        default: 'Active'
    },
    priority: {
        type: String,
        enum: ['Low', 'Medium', 'High', 'Critical'],
        default: 'Medium'
    },
    category: {
        type: String,
        enum: ['General', 'Promotional', 'System', 'Update', 'Alert', 'Maintenance'],
        default: 'General'
    },
    // Make createdBy optional for common notifications
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: false, // Changed from true to false
        default: null
    },
    createdAt: {
        type: Date,
        default: Date.now
    },
    updatedAt: {
        type: Date,
        default: Date.now
    },
    views: {
        type: Number,
        default: 0
    },
    clicks: {
        type: Number,
        default: 0
    },
    isPublished: {
        type: Boolean,
        default: true
    },
    publishedAt: {
        type: Date,
        default: Date.now
    },
    // For scheduled notifications
    isScheduled: {
        type: Boolean,
        default: false
    },
    scheduledDate: {
        type: Date
    }
}, { timestamps: true });

// Indexes for better performance
notificationSchema.index({ status: 1, isPublished: 1 });
notificationSchema.index({ startDate: 1, endDate: 1 });
notificationSchema.index({ category: 1 });
notificationSchema.index({ priority: 1 });

// Pre-save middleware to update status based on dates
notificationSchema.pre('save', function(next) {
    const now = new Date();
    
    // Auto-update status based on dates
    if (this.endDate < now) {
        this.status = 'Expired';
    } else if (this.status === 'Expired' && this.endDate >= now) {
        this.status = 'Active';
    }
    
    // Update scheduled status
    if (this.isScheduled && this.scheduledDate && this.scheduledDate <= now) {
        this.isScheduled = false;
        this.isPublished = true;
        this.publishedAt = now;
    }
    
    this.updatedAt = now;
    next();
});

const Notification = mongoose.model('Notification', notificationSchema);

export default Notification;