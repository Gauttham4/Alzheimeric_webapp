require('dotenv').config();
const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const axios = require('axios');
const FormData = require('form-data');
const Quiz = require('../models/Quiz');
const User = require('../models/User');
const PatientQuery = require("../models/PatientQuerry");

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = path.join(__dirname, '..', 'uploads');
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}_${file.originalname}`;
    cb(null, uniqueName);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowedMimes = ['audio/mp3', 'audio/mpeg', 'audio/wav', 'audio/webm', 'audio/ogg', 'audio/mp4'];
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only audio files are allowed.'));
    }
  }
});

// Function to transcribe audio and translate to English using Sarvam API
async function transcribeWithSarvam(audioFilePath) {
  console.log('\n=== STARTING TRANSCRIPTION ===');
  console.log('Audio file path:', audioFilePath);
  console.log('File exists:', fs.existsSync(audioFilePath));
  
  if (fs.existsSync(audioFilePath)) {
    const stats = fs.statSync(audioFilePath);
    console.log('File size:', stats.size, 'bytes');
  }

  try {
    const formData = new FormData();
    const audioStream = fs.createReadStream(audioFilePath);
    
    formData.append('file', audioStream, {
      filename: path.basename(audioFilePath),
      contentType: 'audio/webm'
    });

    const API_KEY = process.env.SARVAM_API_KEY || 'sk_27l1mv6q_cf5E23qCsAA0bqUSspywYYek';
    console.log('Using API Key:', API_KEY.substring(0, 10) + '...');
    console.log('Calling Sarvam API: https://api.sarvam.ai/speech-to-text-translate');

    const response = await axios.post(
      'https://api.sarvam.ai/speech-to-text-translate',
      formData,
      {
        headers: {
          ...formData.getHeaders(),
          'API-Subscription-Key': API_KEY
        },
        timeout: 30000
      }
    );

    console.log('\n=== SARVAM API RESPONSE ===');
    console.log('Status:', response.status);
    console.log('Full Response:', JSON.stringify(response.data, null, 2));
    
    // IMPORTANT: The API returns 'transcript' not 'text'
    const englishText = response.data.transcript || "";
    const detectedLanguage = response.data.language_code || "unknown";

    console.log('\n=== EXTRACTED DATA ===');
    console.log('English Text:', `"${englishText}"`);
    console.log('Text Length:', englishText.length);
    console.log('Detected Language:', detectedLanguage);
    console.log('=== TRANSCRIPTION COMPLETE ===\n');

    if (!englishText || englishText.trim() === "") {
      console.warn('⚠️ WARNING: Sarvam returned empty text!');
      return {
        text: "",
        language: detectedLanguage,
        success: false,
        error: "Sarvam API returned empty text"
      };
    }

    return {
      text: englishText,
      language: detectedLanguage,
      success: true
    };

  } catch (error) {
    console.error('\n=== SARVAM API ERROR ===');
    console.error('Error Type:', error.constructor.name);
    console.error('Error Message:', error.message);
    
    if (error.response) {
      console.error('Response Status:', error.response.status);
      console.error('Response Data:', JSON.stringify(error.response.data, null, 2));
      console.error('Response Headers:', error.response.headers);
    } else if (error.request) {
      console.error('No response received from API');
      console.error('Request details:', error.request);
    }
    console.error('=== ERROR END ===\n');
    
    return {
      text: "",
      error: error.response?.data?.message || error.message,
      language: "unknown",
      success: false
    };
  }
}

// POST API for submitting the quiz
router.post('/', upload.any(), async (req, res) => {
  console.log('\n\n========================================');
  console.log('NEW QUIZ SUBMISSION RECEIVED');
  console.log('========================================');
  
  try {
    const { userId } = req.body;
    
    if (!userId) {
      return res.status(400).json({ error: 'User ID is required' });
    }

    console.log('User ID:', userId);
    console.log('Number of files uploaded:', req.files?.length || 0);

    const user = await User.findById(userId);
    if (!user) {
      return res.status(400).json({ error: 'User not found' });
    }

    const patientQuery = await PatientQuery.findOne({ user: user._id });
    if (!patientQuery) {
      return res.status(400).json({ 
        error: 'Patient query not found. Please fill in your personal details first.' 
      });
    }

    const answers = [];
    const convertedTexts = [];
    let processedCount = 0;
    let successCount = 0;

    // Process each question's audio file
    for (const key in req.body) {
      if (key.startsWith('answer_question_')) {
        const questionIndex = key.match(/question_(\d+)/)[1];
        const audioFile = req.files.find(
          (file) => file.fieldname === `audioFile_question_${questionIndex}`
        );

        let convertedText = "";
        let detectedLanguage = "unknown";
        let processingError = null;

        if (audioFile) {
          processedCount++;
          console.log(`\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
          console.log(`PROCESSING QUESTION ${questionIndex}`);
          console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
          
          const filePath = path.join(__dirname, '..', 'uploads', audioFile.filename);
          const stats = fs.statSync(filePath);
          
          console.log('Audio File:', audioFile.filename);
          console.log('File Size:', stats.size, 'bytes');
          console.log('MIME Type:', audioFile.mimetype);
          
          if (stats.size === 0) {
            console.error('❌ ERROR: Audio file is empty (0 bytes)');
            processingError = "Uploaded audio file is empty";
            convertedText = "";
            detectedLanguage = "unknown";
          } else {
            // Call Sarvam API
            const transcription = await transcribeWithSarvam(filePath);
            
            convertedText = transcription.text || "";
            detectedLanguage = transcription.language || "unknown";
            
            if (transcription.success && convertedText) {
              successCount++;
              console.log('✅ SUCCESS: Transcription complete');
              console.log('Language:', detectedLanguage);
              console.log('English Text:', `"${convertedText}"`);
            } else {
              console.error('❌ FAILED: No text returned');
              processingError = transcription.error || "Transcription returned empty text";
              console.error('Error:', processingError);
            }
          }

          convertedTexts.push({
            questionIndex: parseInt(questionIndex),
            text: convertedText,
            detectedLanguage: detectedLanguage,
            error: processingError
          });
        } else {
          console.log(`\nQuestion ${questionIndex}: No audio file uploaded`);
        }

        answers[questionIndex - 1] = {
          answer: req.body[key] || "",
          audioFile: audioFile ? audioFile.filename : null,
          convertedText: convertedText,
          language: detectedLanguage,
          processingError: processingError
        };
      }
    }

    console.log('\n========================================');
    console.log('PROCESSING SUMMARY');
    console.log('========================================');
    console.log('Total Questions Processed:', processedCount);
    console.log('Successfully Transcribed:', successCount);
    console.log('Failed:', processedCount - successCount);
    console.log('========================================\n');

    // Save to database
    let quiz = await Quiz.findOne({ user: user._id });

    if (quiz) {
      console.log('Updating existing quiz:', quiz._id);
      quiz.answers = answers;
      quiz.updatedAt = Date.now();
      await quiz.save();
    } else {
      console.log('Creating new quiz');
      quiz = new Quiz({ 
        user: user._id, 
        answers,
        createdAt: Date.now()
      });
      await quiz.save();

      if (!patientQuery.quizAnswers.includes(quiz._id)) {
        patientQuery.quizAnswers.push(quiz._id);
        await patientQuery.save();
      }
    }

    console.log('Quiz saved successfully:', quiz._id);
    console.log('Answers in DB:', quiz.answers.length);
    
    // Log what was actually saved
    quiz.answers.forEach((ans, idx) => {
      console.log(`Q${idx + 1}: Text="${ans.convertedText}", Lang=${ans.language}, Audio=${ans.audioFile}`);
    });

    const responseData = {
      message: 'Quiz submitted successfully!',
      quizId: quiz._id,
      convertedTexts: convertedTexts,
      totalQuestions: answers.length,
      processedSuccessfully: successCount,
      processingDetails: convertedTexts
    };

    res.status(200).json(responseData);
    
  } catch (error) {
    console.error('\n❌ FATAL ERROR in quiz submission:', error);
    console.error('Stack trace:', error.stack);
    res.status(500).json({ 
      error: 'Error submitting quiz',
      details: error.message 
    });
  }
});

// GET API to retrieve quiz results
router.get('/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const quiz = await Quiz.findOne({ user: userId }).populate('user');
    
    if (!quiz) {
      return res.status(404).json({ error: 'Quiz not found for this user' });
    }

    res.status(200).json({
      message: 'Quiz retrieved successfully',
      data: quiz
    });
  } catch (error) {
    console.error('Error retrieving quiz:', error);
    res.status(500).json({ 
      error: 'Error retrieving quiz',
      details: error.message 
    });
  }
});

// GET API to retrieve audio file
router.get('/audio/:filename', (req, res) => {
  try {
    const { filename } = req.params;
    const filePath = path.join(__dirname, '..', 'uploads', filename);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'Audio file not found' });
    }

    const ext = path.extname(filename).toLowerCase();
    const contentTypes = {
      '.mp3': 'audio/mpeg',
      '.wav': 'audio/wav',
      '.webm': 'audio/webm',
      '.ogg': 'audio/ogg',
      '.mp4': 'audio/mp4'
    };
    
    const contentType = contentTypes[ext] || 'audio/mpeg';
    
    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
    
    const fileStream = fs.createReadStream(filePath);
    fileStream.pipe(res);
  } catch (error) {
    console.error('Error serving audio file:', error);
    res.status(500).json({ 
      error: 'Error serving audio file',
      details: error.message 
    });
  }
});

module.exports = router;