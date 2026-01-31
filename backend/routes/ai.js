import express from 'express';
import User from '../models/User.js';
import jwt from 'jsonwebtoken';

const router = express.Router();

const authenticate = (req, res, next) => {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ message: 'Unauthorized' });
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = decoded;
        next();
    } catch (err) {
        res.status(401).json({ message: 'Invalid token' });
    }
};

router.post('/chat', authenticate, async (req, res) => {
    try {
        const { message } = req.body;
        const lowerMessage = message.toLowerCase();

        // 1. Detect Mentions (e.g. @username)
        const match = lowerMessage.match(/@([a-zA-Z0-9_.]+)/);

        let contextData = null;
        let mentionedUser = null;

        if (match) {
            const handle = match[1];
            const regex = new RegExp(handle, 'i');

            mentionedUser = await User.findOne({
                role: 'influencer',
                $or: [
                    { 'onboardingData.socialHandles.youtube': regex },
                    { name: regex },
                    { 'onboardingData.socialHandles.instagram': regex }
                ]
            }).select('name onboardingData youtubeStats instagramStats');

            if (mentionedUser) {
                const ytStats = mentionedUser.youtubeStats?.overall_stats || {};
                const igStats = mentionedUser.instagramStats || {};

                // Parse YouTube stats
                const ytSubsRaw = ytStats.subscribers || '0';
                const ytSubs = parseInt(typeof ytSubsRaw === 'string' ? ytSubsRaw.replace(/,/g, '') : ytSubsRaw.toString());
                const totalViewsRaw = ytStats.total_views || '0';
                const totalViews = parseInt(typeof totalViewsRaw === 'string' ? totalViewsRaw.replace(/,/g, '') : totalViewsRaw.toString());
                const videoCount = parseInt(ytStats.total_videos_count || '0');

                // Parse Instagram stats
                const igFollowersRaw = igStats.follower_count || '0';
                const igFollowers = parseInt(typeof igFollowersRaw === 'string' ? igFollowersRaw.replace(/,/g, '') : igFollowersRaw.toString());
                const posts = igStats.posts || [];
                const mediaCount = igStats.media_count || posts.length || 0;

                // Calculate Instagram metrics
                let avgLikes = 0;
                let engagementRate = 0;
                if (posts.length > 0) {
                    const totalLikes = posts.reduce((sum, post) => sum + (parseInt(post.likes) || 0), 0);
                    avgLikes = Math.round(totalLikes / posts.length);
                    if (igFollowers > 0) {
                        engagementRate = parseFloat(((avgLikes / igFollowers) * 100).toFixed(2));
                    }
                }

                // Calculate YouTube metrics
                let avgViewsPerVideo = 0;
                if (totalViews > 0 && videoCount > 0) {
                    avgViewsPerVideo = Math.round(totalViews / videoCount);
                }

                // Determine primary platform
                const primaryPlatform = igFollowers > ytSubs ? 'Instagram' : 'YouTube';

                // Build comprehensive context with BOTH platforms
                contextData = {
                    name: mentionedUser.name,
                    primaryPlatform: primaryPlatform,
                    niche: mentionedUser.onboardingData?.industry || 'General',

                    // Instagram data
                    instagram: {
                        followers: igFollowers,
                        posts: mediaCount,
                        avgLikes: avgLikes,
                        engagementRate: engagementRate,
                        bio: igStats.bio || '',
                        verified: igStats.is_verified || false,
                        hasData: igFollowers > 0
                    },

                    // YouTube data
                    youtube: {
                        subscribers: ytSubs,
                        totalViews: totalViews,
                        videoCount: videoCount,
                        avgViewsPerVideo: avgViewsPerVideo,
                        hasData: ytSubs > 0
                    }
                };
            }
        }

        // 2. Call Python AI Server (The "Brain")
        try {
            const aiResponse = await fetch('http://127.0.0.1:8080/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    user_input: message,
                    context: contextData // Pass the RAG data if we found it
                })
            });

            if (!aiResponse.ok) throw new Error('AI Server responded with error');

            const aiData = await aiResponse.json();

            // Return the AI's generated response + the context for the UI card
            res.json({ response: aiData.reply, context: contextData });

        } catch (aiErr) {
            console.error('AI Server Error:', aiErr.message);
            // Fallback if Python server is not running
            let fallbackText = "I'm currently unable to connect to my neural engine. ";
            if (contextData) {
                fallbackText += `However, I did find data for ${contextData.name}. Subscribers: ${contextData.subscribers}.`;
            } else {
                fallbackText += "Please ensure the Python AI Server is running.";
            }
            res.json({ response: fallbackText, context: contextData });
        }

    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'AI Processing Error', error: err.message });
    }
});

// New endpoint: Get all influencers for broader AI context
router.get('/influencers', authenticate, async (req, res) => {
    try {
        const influencers = await User.find({ role: 'influencer' })
            .select('name onboardingData instagramStats youtubeStats')
            .limit(50); // Limit to prevent overwhelming the AI

        const formattedInfluencers = influencers.map(inf => {
            const ytStats = inf.youtubeStats?.overall_stats || {};
            const igStats = inf.instagramStats || {};

            const ytSubsRaw = ytStats.subscribers || '0';
            const ytSubs = parseInt(typeof ytSubsRaw === 'string' ? ytSubsRaw.replace(/,/g, '') : ytSubsRaw.toString());

            const igFollowersRaw = igStats.follower_count || '0';
            const igFollowers = parseInt(typeof igFollowersRaw === 'string' ? igFollowersRaw.replace(/,/g, '') : igFollowersRaw.toString());

            return {
                name: inf.name,
                platform: igFollowers > ytSubs ? 'Instagram' : 'YouTube',
                followers: Math.max(igFollowers, ytSubs),
                niche: inf.onboardingData?.industry || 'General',
                handle: inf.onboardingData?.socialHandles?.instagram || inf.onboardingData?.socialHandles?.youtube || 'N/A'
            };
        });

        res.json({ influencers: formattedInfluencers });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Error fetching influencers', error: err.message });
    }
});

export default router;
