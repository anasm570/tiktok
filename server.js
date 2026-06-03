const express = require('express');
const ytdl = require('ytdl-core');
const axios = require('axios');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(__dirname));

// دالة لتحميل فيديو يوتيوب
async function downloadYouTube(url, res) {
    try {
        const info = await ytdl.getInfo(url);
        const title = info.videoDetails.title.replace(/[^\w\s]/gi, '');
        res.header('Content-Disposition', `attachment; filename="${title}.mp4"`);
        ytdl(url, { quality: 'highest' }).pipe(res);
    } catch (err) {
        res.status(500).json({ error: 'فشل تحميل فيديو يوتيوب: ' + err.message });
    }
}

// دالة لتحميل فيديو تيك توك (بدون علامة مائية)
async function downloadTikTok(url, res) {
    try {
        // استخدام API مجاني (tikwm)
        const apiUrl = `https://tikwm.com/api/?url=${encodeURIComponent(url)}`;
        const response = await axios.get(apiUrl);
        const data = response.data;
        if (data && data.data && data.data.play) {
            const videoUrl = data.data.play;
            const videoResponse = await axios({ method: 'get', url: videoUrl, responseType: 'stream' });
            res.header('Content-Disposition', 'attachment; filename="tiktok_video.mp4"');
            videoResponse.data.pipe(res);
        } else {
            throw new Error('لم يتم العثور على رابط الفيديو');
        }
    } catch (err) {
        res.status(500).json({ error: 'فشل تحميل تيك توك: ' + err.message });
    }
}

// دالة لتحميل انستقرام (فيديو أو صورة)
async function downloadInstagram(url, res) {
    try {
        // استخدام API مجاني (instasave)
        const apiUrl = `https://instasave.io/api/v1/post?url=${encodeURIComponent(url)}`;
        const response = await axios.get(apiUrl);
        const data = response.data;
        if (data && data.status === 'success') {
            const mediaUrl = data.media[0].url;
            const fileExt = mediaUrl.includes('.mp4') ? 'mp4' : 'jpg';
            const mediaResponse = await axios({ method: 'get', url: mediaUrl, responseType: 'stream' });
            res.header('Content-Disposition', `attachment; filename="instagram_media.${fileExt}"`);
            mediaResponse.data.pipe(res);
        } else {
            throw new Error('لم يتم العثور على الوسائط');
        }
    } catch (err) {
        res.status(500).json({ error: 'فشل تحميل انستقرام: ' + err.message });
    }
}

// دالة لتحميل فيسبوك (فيديو)
async function downloadFacebook(url, res) {
    try {
        const apiUrl = `https://fbdown.net/api/ajaxDownload.php`;
        const formData = new URLSearchParams();
        formData.append('url', url);
        const response = await axios.post(apiUrl, formData, {
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
        });
        const data = response.data;
        if (data && data.hd) {
            const videoUrl = data.hd;
            const videoResponse = await axios({ method: 'get', url: videoUrl, responseType: 'stream' });
            res.header('Content-Disposition', 'attachment; filename="facebook_video.mp4"');
            videoResponse.data.pipe(res);
        } else if (data && data.sd) {
            const videoUrl = data.sd;
            const videoResponse = await axios({ method: 'get', url: videoUrl, responseType: 'stream' });
            res.header('Content-Disposition', 'attachment; filename="facebook_video.mp4"');
            videoResponse.data.pipe(res);
        } else {
            throw new Error('لم يتم العثور على رابط الفيديو');
        }
    } catch (err) {
        res.status(500).json({ error: 'فشل تحميل فيسبوك: ' + err.message });
    }
}

// API نقطة نهاية للتحميل
app.post('/api/download', async (req, res) => {
    const { url, platform } = req.body;
    if (!url) return res.status(400).json({ error: 'الرابط مطلوب' });

    try {
        if (platform === 'youtube') {
            await downloadYouTube(url, res);
        } else if (platform === 'tiktok') {
            await downloadTikTok(url, res);
        } else if (platform === 'instagram') {
            await downloadInstagram(url, res);
        } else if (platform === 'facebook') {
            await downloadFacebook(url, res);
        } else {
            res.status(400).json({ error: 'منصة غير مدعومة' });
        }
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// تقديم الصفحة الرئيسية
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
    console.log(`✅ خادم التحميل يعمل على المنفذ ${PORT}`);
});