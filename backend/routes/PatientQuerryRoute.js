const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const PatientQuery = require('../models/PatientQuerry');
const auth = require('../middleware/auth'); // Add your auth middleware

const doctorOnly = [auth, auth.requireRole('doctor')];

// Fields a patient is allowed to set on their own record
const PATIENT_FIELDS = [
  'name',
  'gender',
  'age',
  'dateOfBirth',
  'occupation',
  'address',
  'mobileNo',
  'previousSurgery',
  'previousSurgeryDetails',
  'medicalPrescription',
  'medicalPrescriptionDetails',
  'chronicDisease',
  'chronicDiseaseDetails'
];

// Reject malformed ids up front so they return 400 instead of a CastError 500
const validateId = (param) => (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params[param])) {
    return res.status(400).json({
      success: false,
      error: 'Invalid ID',
      message: 'Invalid ID'
    });
  }
  next();
};

const withDetails = (query) =>
  query
    .populate('user', 'name email')
    .populate({
      path: 'quizAnswers',
      model: 'Quiz',
      select: 'answers createdAt updatedAt'
    })
    .populate('completedBy', 'name email'); // Populate doctor who completed

// GET completion statistics
router.get('/stats', doctorOnly, async (req, res) => {
  try {
    const stats = await PatientQuery.getCompletionStats();

    res.status(200).json({
      success: true,
      message: 'Statistics retrieved successfully',
      data: stats
    });
  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({
      success: false,
      error: 'Error fetching statistics',
      details: error.message
    });
  }
});

// GET all completed patients
router.get('/completed', doctorOnly, async (req, res) => {
  try {
    const completedPatients = await PatientQuery.findCompleted();

    res.status(200).json({
      success: true,
      message: 'Completed patients retrieved successfully',
      count: completedPatients.length,
      data: completedPatients
    });
  } catch (error) {
    console.error('Error fetching completed patients:', error);
    res.status(500).json({
      success: false,
      error: 'Error fetching completed patients',
      details: error.message
    });
  }
});

// GET all pending patients
router.get('/pending', doctorOnly, async (req, res) => {
  try {
    const pendingPatients = await PatientQuery.findPending();

    res.status(200).json({
      success: true,
      message: 'Pending patients retrieved successfully',
      count: pendingPatients.length,
      data: pendingPatients
    });
  } catch (error) {
    console.error('Error fetching pending patients:', error);
    res.status(500).json({
      success: false,
      error: 'Error fetching pending patients',
      details: error.message
    });
  }
});

// GET all patient queries with populated quiz answers
router.get('/', doctorOnly, async (req, res) => {
  try {
    const queries = await withDetails(PatientQuery.find()).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      message: 'Patient queries retrieved successfully',
      data: queries
    });
  } catch (error) {
    console.error('Error fetching patient queries:', error);
    res.status(500).json({
      success: false,
      error: 'Error fetching patient queries',
      details: error.message
    });
  }
});

// GET single patient query by user ID (patients can only read their own)
router.get('/user/:userId', auth, validateId('userId'), async (req, res) => {
  try {
    const { userId } = req.params;

    if (req.user.role !== 'doctor' && req.user.id !== userId) {
      return res.status(403).json({
        success: false,
        error: 'You do not have access to this record'
      });
    }

    const query = await withDetails(PatientQuery.findOne({ user: userId }));

    // Not having filled in the form yet is a normal state, not an error
    if (!query) {
      return res.status(200).json({
        success: true,
        message: 'No patient query found for this user',
        data: null
      });
    }

    res.status(200).json({
      success: true,
      message: 'Patient query retrieved successfully',
      data: query
    });
  } catch (error) {
    console.error('Error fetching patient query:', error);
    res.status(500).json({
      success: false,
      error: 'Error fetching patient query',
      details: error.message
    });
  }
});

// POST - Create the logged-in patient's query, or update it if they already have one
router.post('/', auth, async (req, res) => {
  try {
    const details = {};
    PATIENT_FIELDS.forEach((field) => {
      if (req.body[field] !== undefined) {
        details[field] = req.body[field];
      }
    });

    let patientQuery = await PatientQuery.findOne({ user: req.user.id });
    const isNew = !patientQuery;

    if (isNew) {
      patientQuery = new PatientQuery({ ...details, user: req.user.id });
    } else {
      patientQuery.set(details);
    }

    const savedQuery = await patientQuery.save();

    res.status(isNew ? 201 : 200).json({
      success: true,
      message: isNew ? 'Patient query created successfully' : 'Patient query updated successfully',
      data: savedQuery
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const firstError = Object.values(error.errors)[0];
      return res.status(400).json({
        success: false,
        error: firstError ? firstError.message : 'Invalid patient details',
        details: error.message
      });
    }
    console.error('Error creating patient query:', error);
    res.status(500).json({
      success: false,
      error: 'Error creating patient query',
      details: error.message
    });
  }
});

// PATCH - Bulk update completion status for multiple patients
router.patch('/bulk-complete', doctorOnly, async (req, res) => {
  try {
    const { patientIds, isCompleted } = req.body;

    if (!Array.isArray(patientIds) || patientIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Patient IDs array is required'
      });
    }

    if (!patientIds.every((id) => mongoose.isValidObjectId(id))) {
      return res.status(400).json({
        success: false,
        message: 'Patient IDs array contains an invalid ID'
      });
    }

    const updateData = {
      isCompleted: Boolean(isCompleted),
      updatedAt: Date.now()
    };

    if (isCompleted) {
      updateData.completedBy = req.user.id;
      updateData.completedAt = Date.now();
    } else {
      updateData.completedBy = null;
      updateData.completedAt = null;
    }

    const result = await PatientQuery.updateMany(
      { _id: { $in: patientIds } },
      { $set: updateData }
    );

    res.status(200).json({
      success: true,
      message: `${result.modifiedCount} patients updated successfully`,
      data: {
        matchedCount: result.matchedCount,
        modifiedCount: result.modifiedCount
      }
    });

  } catch (error) {
    console.error('Error in bulk update:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during bulk update',
      error: error.message
    });
  }
});

// PATCH - Toggle patient completion status
router.patch('/:id/complete', doctorOnly, validateId('id'), async (req, res) => {
  try {
    const { isCompleted } = req.body;
    const patientId = req.params.id;

    // Find the patient query
    const patientQuery = await PatientQuery.findById(patientId);

    if (!patientQuery) {
      return res.status(404).json({
        success: false,
        message: 'Patient record not found'
      });
    }

    // Update completion status
    if (isCompleted) {
      await patientQuery.markAsCompleted(req.user.id); // Pass doctor ID
    } else {
      await patientQuery.markAsPending();
    }

    // Return updated patient query with populated fields
    const updatedQuery = await withDetails(PatientQuery.findById(patientId));

    res.status(200).json({
      success: true,
      message: isCompleted ? 'Patient marked as completed' : 'Patient marked as pending',
      data: updatedQuery
    });

  } catch (error) {
    console.error('Error updating completion status:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while updating completion status',
      error: error.message
    });
  }
});

// PUT - Update patient query
router.put('/:id', doctorOnly, validateId('id'), async (req, res) => {
  try {
    const patientId = req.params.id;

    const updatedQuery = await withDetails(
      PatientQuery.findByIdAndUpdate(
        patientId,
        { ...req.body, updatedAt: Date.now() },
        { new: true, runValidators: true }
      )
    );

    if (!updatedQuery) {
      return res.status(404).json({
        success: false,
        error: 'Patient query not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Patient query updated successfully',
      data: updatedQuery
    });
  } catch (error) {
    if (error.name === 'ValidationError' || error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        error: 'Invalid patient details',
        details: error.message
      });
    }
    console.error('Error updating patient query:', error);
    res.status(500).json({
      success: false,
      error: 'Error updating patient query',
      details: error.message
    });
  }
});

// DELETE - Delete patient query
router.delete('/:id', doctorOnly, validateId('id'), async (req, res) => {
  try {
    const patientId = req.params.id;

    const deletedQuery = await PatientQuery.findByIdAndDelete(patientId);

    if (!deletedQuery) {
      return res.status(404).json({
        success: false,
        error: 'Patient query not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Patient query deleted successfully',
      data: deletedQuery
    });
  } catch (error) {
    console.error('Error deleting patient query:', error);
    res.status(500).json({
      success: false,
      error: 'Error deleting patient query',
      details: error.message
    });
  }
});

module.exports = router;
