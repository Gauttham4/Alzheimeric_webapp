const mongoose = require('mongoose');

const patientQuerySchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User ID is required'],
    unique: true,
    index: true
  },
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true
  },
  gender: {
    type: String,
    required: [true, 'Gender is required'],
    enum: ['male', 'female', 'other'],
    lowercase: true
  },
  age: {
    type: Number,
    required: [true, 'Age is required'],
    min: [0, 'Age cannot be negative'],
    max: [150, 'Age must be realistic']
  },
  dateOfBirth: {
    type: Date,
    required: [true, 'Date of birth is required']
  },
  occupation: {
    type: String,
    required: [true, 'Occupation is required'],
    trim: true
  },
  address: {
    type: String,
    required: [true, 'Address is required'],
    trim: true
  },
  mobileNo: {
    type: String,
    required: [true, 'Mobile number is required'],
    trim: true,
    validate: {
      validator: function(v) {
        return /^[0-9]{10}$/.test(v);
      },
      message: 'Mobile number must be 10 digits'
    }
  },
  previousSurgery: {
    type: String,
    enum: ['yes', 'no', ''],
    default: ''
  },
  previousSurgeryDetails: {
    type: String,
    default: '',
    trim: true
  },
  medicalPrescription: {
    type: String,
    enum: ['yes', 'no', ''],
    default: ''
  },
  medicalPrescriptionDetails: {
    type: String,
    default: '',
    trim: true
  },
  chronicDisease: {
    type: String,
    enum: ['yes', 'no', ''],
    default: ''
  },
  chronicDiseaseDetails: {
    type: String,
    default: '',
    trim: true
  },
  quizAnswers: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Quiz'
  }],
  // NEW FIELD: Doctor completion status
  isCompleted: {
    type: Boolean,
    default: false,
    index: true // Add index for faster filtering
  },
  // NEW FIELD: Track who completed and when
  completedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User', // Reference to the doctor who marked it complete
    default: null
  },
  completedAt: {
    type: Date,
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
  status: {
    type: String,
    enum: ['pending', 'quiz_completed', 'reviewed'],
    default: 'pending'
  }
});

// Update the updatedAt timestamp before saving
patientQuerySchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  
  // If isCompleted is being set to true and completedAt is not set
  if (this.isCompleted && !this.completedAt) {
    this.completedAt = Date.now();
  }
  
  // If isCompleted is being set to false, clear completion tracking
  if (!this.isCompleted) {
    this.completedAt = null;
    this.completedBy = null;
  }
  
  next();
});

// Virtual field to check if quiz is completed
patientQuerySchema.virtual('hasCompletedQuiz').get(function() {
  return this.quizAnswers && this.quizAnswers.length > 0;
});

// Method to get patient summary
patientQuerySchema.methods.getSummary = function() {
  return {
    id: this._id,
    name: this.name,
    age: this.age,
    gender: this.gender,
    hasCompletedQuiz: this.quizAnswers && this.quizAnswers.length > 0,
    status: this.status,
    isCompleted: this.isCompleted,
    completedAt: this.completedAt,
    createdAt: this.createdAt,
    medicalHistory: {
      hasPreviousSurgery: this.previousSurgery === 'yes',
      hasCurrentPrescription: this.medicalPrescription === 'yes',
      hasChronicDisease: this.chronicDisease === 'yes'
    }
  };
};

// Method to mark as completed
patientQuerySchema.methods.markAsCompleted = function(doctorId) {
  this.isCompleted = true;
  this.completedBy = doctorId;
  this.completedAt = Date.now();
  return this.save();
};

// Method to mark as pending
patientQuerySchema.methods.markAsPending = function() {
  this.isCompleted = false;
  this.completedBy = null;
  this.completedAt = null;
  return this.save();
};

// Static method to find patient by user ID
patientQuerySchema.statics.findByUserId = function(userId) {
  return this.findOne({ user: userId })
    .populate('user')
    .populate('quizAnswers');
};

// Static method to find all completed patients
patientQuerySchema.statics.findCompleted = function() {
  return this.find({ isCompleted: true })
    .populate('user')
    .populate('quizAnswers')
    .populate('completedBy', 'name email')
    .sort({ completedAt: -1 });
};

// Static method to find all pending patients
patientQuerySchema.statics.findPending = function() {
  return this.find({ isCompleted: false })
    .populate('user')
    .populate('quizAnswers')
    .sort({ createdAt: -1 });
};

// Static method to get completion statistics
patientQuerySchema.statics.getCompletionStats = async function() {
  const total = await this.countDocuments();
  const completed = await this.countDocuments({ isCompleted: true });
  const pending = await this.countDocuments({ isCompleted: false });
  
  return {
    total,
    completed,
    pending,
    completionRate: total > 0 ? ((completed / total) * 100).toFixed(2) : 0
  };
};

// Ensure virtuals are included in JSON
patientQuerySchema.set('toJSON', { virtuals: true });
patientQuerySchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('PatientQuery', patientQuerySchema);