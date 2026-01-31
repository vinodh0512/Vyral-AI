import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
    email: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        lowercase: true
    },
    password: {
        type: String,
        required: true
    },
    role: {
        type: String,
        enum: ['company', 'influencer'],
        required: true
    },
    name: {
        type: String,
        trim: true
    },
    handle: {
        type: String,
        trim: true
    },
    onboardingData: {
        type: Object,
        default: {}
    },
    isOnboarded: {
        type: Boolean,
        default: false
    },
    createdAt: {
        type: Date,
        default: Date.now
    },
    instagramStats: {
        type: Object,
        default: {}
    },
    youtubeStats: {
        type: Object,
        default: {}
    }
});

const User = mongoose.model('User', userSchema);
export default User;
