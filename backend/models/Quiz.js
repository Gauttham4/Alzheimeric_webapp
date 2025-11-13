const mongoose = require('mongoose');

const quizSchema = new mongoose.Schema({
  user: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true,
    index: true // Add index for faster queries
  },
  answers: [
    {
      answer: {
        type: String,
        default: ""
      },
      audioFile: {
        type: String,
        default: null
      },
      convertedText: {
        type: String,
        default: ""
      },
      language: {
        type: String,
        default: "unknown"
      },
      processingError: {
        type: String,
        default: null
      },
      recordedAt: {
        type: Date,
        default: Date.now
      }
    }
  ],
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  },
  status: {
    type: String,
    enum: ['incomplete', 'completed', 'reviewed'],
    default: 'incomplete'
  }
});

// Update the updatedAt timestamp before saving
quizSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  
  // Update status based on answers
  const totalQuestions = 16; // Total number of questions
  const answeredQuestions = this.answers.filter(a => a.audioFile).length;
  
  if (answeredQuestions === totalQuestions) {
    this.status = 'completed';
  } else if (answeredQuestions > 0) {
    this.status = 'incomplete';
  }
  
  next();
});

// Add method to get quiz statistics
quizSchema.methods.getStatistics = function() {
  const totalQuestions = 16;
  const answeredQuestions = this.answers.filter(a => a.audioFile).length;
  const transcribedQuestions = this.answers.filter(a => a.convertedText && a.convertedText !== "").length;
  const errorQuestions = this.answers.filter(a => a.processingError).length;
  
  return {
    totalQuestions,
    answeredQuestions,
    transcribedQuestions,
    errorQuestions,
    completionPercentage: (answeredQuestions / totalQuestions) * 100,
    status: this.status
  };
};

// Add static method to find quiz by user ID
quizSchema.statics.findByUserId = function(userId) {
  return this.findOne({ user: userId }).populate('user');
};

module.exports = mongoose.model('Quiz', quizSchema);