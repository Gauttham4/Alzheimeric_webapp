const express = require('express');
const router = express.Router();
const axios = require('axios');
const multer = require('multer');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');
const auth = require('../middleware/auth');

// Configure multer for audio uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = path.join(__dirname, '..', 'temp_audio');
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '.webm';
    cb(null, `${Date.now()}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

router.post('/', auth, upload.single('audio'), async (req, res) => {
  let tempFilePath = null;
 
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No audio file provided' });
    }

    tempFilePath = req.file.path;
   
    console.log('Received audio file:', {
      originalName: req.file.originalname,
      mimetype: req.file.mimetype,
      size: req.file.size,
      path: tempFilePath
    });

    // Create FormData for Sarvam API
    const formData = new FormData();
   
    // Read file and append to form
    const audioStream = fs.createReadStream(tempFilePath);
    formData.append('file', audioStream, {
      filename: req.file.originalname,
      contentType: req.file.mimetype
    });

    console.log('Calling Sarvam Speech-to-Text-Translate API...');
    
    // Call Sarvam Speech-to-Text-Translate API
    // This endpoint automatically detects language and translates to English
    const response = await axios.post(
      'https://api.sarvam.ai/speech-to-text-translate',
      formData,
      {
        headers: {
          ...formData.getHeaders(),
          'API-Subscription-Key': process.env.SARVAM_API_KEY || 'sk_27l1mv6q_cf5E23qCsAA0bqUSspywYYek'
        },
        timeout: 30000
      }
    );

    console.log('Sarvam API response:', JSON.stringify(response.data, null, 2));

    // Clean up temp file
    if (fs.existsSync(tempFilePath)) {
      fs.unlinkSync(tempFilePath);
    }

    // Extract the English translation and detected language
    // IMPORTANT: The API returns 'transcript' not 'text'
    const englishText = response.data.transcript || "";
    const detectedLanguage = response.data.language_code || "unknown";

    console.log(`Detected Language: ${detectedLanguage}`);
    console.log(`English Translation: "${englishText}"`);

    // Return the English translation and detected language
    res.json({
      transcript: englishText,  // English translation
      language_code: detectedLanguage,  // Detected language
      original_language: detectedLanguage  // Original language spoken
    });

  } catch (error) {
    console.error('Transcription error:', {
      message: error.message,
      response: error.response?.data,
      status: error.response?.status
    });
   
    // Clean up temp file on error
    if (tempFilePath && fs.existsSync(tempFilePath)) {
      try {
        fs.unlinkSync(tempFilePath);
      } catch (cleanupError) {
        console.error('Error cleaning up temp file:', cleanupError);
      }
    }

    // 502 rather than the upstream status: a 401 from the speech API must not look like an expired login
    res.status(error.response ? 502 : 500).json({
      error: 'Transcription failed',
      details: error.response?.data || error.message
    });
  }
});

module.exports = router;