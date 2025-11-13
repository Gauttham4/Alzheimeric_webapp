const express = require('express');
const router = express.Router();
const PatientQuery = require('../models/PatientQuerry');
const auth = require('../middleware/auth'); // Add your auth middleware

// GET completion statistics
router.get('/stats', auth, async (req, res) => {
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
router.get('/completed', auth, async (req, res) => {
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
router.get('/pending', auth, async (req, res) => {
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
router.get('/', async (req, res) => {
  try {
    const queries = await PatientQuery.find()
      .populate('user', 'name email')
      .populate({
        path: 'quizAnswers',
        model: 'Quiz',
        select: 'answers createdAt updatedAt'
      })
      .populate('completedBy', 'name email') // Populate doctor who completed
      .sort({ createdAt: -1 });

    console.log('Fetched queries with populated data:', JSON.stringify(queries, null, 2));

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

// GET single patient query by user ID
router.get('/user/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    
    const query = await PatientQuery.findOne({ user: userId })
      .populate('user', 'name email')
      .populate({
        path: 'quizAnswers',
        model: 'Quiz',
        select: 'answers createdAt updatedAt'
      })
      .populate('completedBy', 'name email');

    if (!query) {
      return res.status(404).json({
        success: false,
        error: 'Patient query not found for this user'
      });
    }

    console.log('Fetched single query:', JSON.stringify(query, null, 2));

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

// POST - Create new patient query
router.post('/', async (req, res) => {
  try {
    const newQuery = new PatientQuery(req.body);
    const savedQuery = await newQuery.save();
    
    res.status(201).json({
      success: true,
      message: 'Patient query created successfully',
      data: savedQuery
    });
  } catch (error) {
    console.error('Error creating patient query:', error);
    res.status(500).json({
      success: false,
      error: 'Error creating patient query',
      details: error.message
    });
  }
});

// PATCH - Toggle patient completion status
router.patch('/:id/complete', auth, async (req, res) => {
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
    const updatedQuery = await PatientQuery.findById(patientId)
      .populate('user', 'name email')
      .populate({
        path: 'quizAnswers',
        model: 'Quiz',
        select: 'answers createdAt updatedAt'
      })
      .populate('completedBy', 'name email');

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

// PATCH - Bulk update completion status for multiple patients
router.patch('/bulk-complete', auth, async (req, res) => {
  try {
    const { patientIds, isCompleted } = req.body;

    if (!Array.isArray(patientIds) || patientIds.length === 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'Patient IDs array is required' 
      });
    }

    const updateData = {
      isCompleted,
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

// PUT - Update patient query
router.put('/:id', auth, async (req, res) => {
  try {
    const patientId = req.params.id;
    
    const updatedQuery = await PatientQuery.findByIdAndUpdate(
      patientId,
      { ...req.body, updatedAt: Date.now() },
      { new: true, runValidators: true }
    )
    .populate('user', 'name email')
    .populate({
      path: 'quizAnswers',
      model: 'Quiz',
      select: 'answers createdAt updatedAt'
    })
    .populate('completedBy', 'name email');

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
    console.error('Error updating patient query:', error);
    res.status(500).json({
      success: false,
      error: 'Error updating patient query',
      details: error.message
    });
  }
});

// DELETE - Delete patient query
router.delete('/:id', auth, async (req, res) => {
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