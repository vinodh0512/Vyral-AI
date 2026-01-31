import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = express.Router();

// Register
router.post('/register', async (req, res) => {
    try {
        const { email, password, role, name, handle } = req.body;

        // Check if user exists
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ message: 'User already exists' });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 12);

        // Create user
        const user = new User({
            email,
            password: hashedPassword,
            role,
            name,
            handle
        });

        await user.save();

        // Create token
        const token = jwt.sign(
            { userId: user._id, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: '24h' }
        );

        res.status(201).json({ token, userId: user._id, role: user.role });
    } catch (err) {
        res.status(500).json({ message: 'Registration failed', error: err.message });
    }
});

// Login
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        // Find user
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        // Check password
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        // Fetch YouTube Stats if handle exists and 'youtube' is in connected platforms
        // We use user.onboardingData.platforms to check if they selected YouTube.
        // Assuming user.handle is the YouTube handle/username.
        const connectedPlatforms = user.onboardingData?.platforms || [];
        // Check for 'youtube' (case insensitive)
        const isYoutubeConnected = connectedPlatforms.some(p => p.toLowerCase() === 'youtube');

        if (user.role === 'influencer' && user.handle && isYoutubeConnected) {
            try {
                const pythonScriptPath = path.join(__dirname, '../python/youtube_analytics.py');

                // Format handle to URL
                let handle = user.handle.trim();
                // Ensure handle starts with @ if it's not a full URL (though user code assumes URL, we build it)
                if (!handle.startsWith('@') && !handle.startsWith('http')) {
                    handle = '@' + handle;
                }

                // If the user provided a full URL in handle, usage might differ, but assuming username
                // as per typical onboarding.
                // Construct URL:
                const channelUrl = handle.startsWith('http') ? handle : `https://www.youtube.com/${handle}`;

                console.log(`Spawning YouTube script for URL: ${channelUrl}`);

                const pythonProcess = spawn('python', [
                    pythonScriptPath,
                    '-u', channelUrl
                ]);

                let dataString = '';
                let errorString = '';

                // Set a timeout for the process (longer for YouTube as it might take time)
                const timeout = setTimeout(() => {
                    console.error('Python script timed out, killing process');
                    pythonProcess.kill();
                }, 60000); // 60 seconds

                for await (const chunk of pythonProcess.stdout) {
                    dataString += chunk;
                }

                for await (const chunk of pythonProcess.stderr) {
                    errorString += chunk;
                }

                clearTimeout(timeout);

                if (errorString) {
                    console.error('Python script stderr:', errorString);
                }

                if (dataString) {
                    try {
                        const stats = JSON.parse(dataString);
                        if (!stats.error) {
                            console.log('Successfully fetched YouTube stats');
                            user.youtubeStats = stats;
                            await user.save();
                        } else {
                            console.log('YouTube script returned error:', stats.error);
                        }
                    } catch (e) {
                        console.error('Error parsing Python output:', e, 'Raw output:', dataString);
                    }
                }
            } catch (err) {
                console.error('Failed to execute YouTube script:', err);
                // Continue login even if stats fetch fails
            }
        }

        // Create token
        const token = jwt.sign(
            { userId: user._id, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: '24h' }
        );

        res.json({ token, userId: user._id, role: user.role, isOnboarded: user.isOnboarded });
    } catch (err) {
        res.status(500).json({ message: 'Login failed', error: err.message });
    }
});

export default router;
