const Report = require('../models/Report');
const User = require('../models/User');
const logger = require('../config/logger');
const { getIO } = require('../services/websocket');

/**
 * Submit a community noise report.
 */
exports.submitReport = async (req, res) => {
  try {
    const { latitude, longitude, locationName, source, severity, noiseLevel, note } = req.body;

    if (!latitude || !longitude || !source || !severity) {
      return res.status(400).json({
        error: 'latitude, longitude, source, and severity are required',
      });
    }

    const report = new Report({
      userId: req.userId,
      location: {
        type: 'Point',
        coordinates: [parseFloat(longitude), parseFloat(latitude)],
      },
      locationName: locationName || '',
      source,
      severity: parseInt(severity),
      noiseLevel: noiseLevel ? parseFloat(noiseLevel) : severity * 20,
      note: note || '',
    });

    // Handle audio attachment
    if (req.file) {
      // In production: upload to S3/GCS and store URL
      report.audioUrl = `uploads/audio/${req.file.filename}`;
    }

    await report.save();

    // Increment user's report count
    await User.findByIdAndUpdate(req.userId, { $inc: { reports: 1 } });

    // Broadcast to nearby users via WebSocket
    try {
      const io = getIO();
      io.emit('community:new-report', {
        id: report._id,
        source: report.source,
        severity: report.severity,
        noiseLevel: report.noiseLevel,
        location: report.location,
        createdAt: report.createdAt,
      });
    } catch (e) {
      // WebSocket not critical
    }

    res.status(201).json(report);
  } catch (err) {
    logger.error('Report submission failed:', err);
    res.status(500).json({ error: 'Failed to submit report' });
  }
};

/**
 * Get nearby community reports.
 */
exports.getNearbyReports = async (req, res) => {
  try {
    const { latitude, longitude, radius = 5000, limit = 50 } = req.query;

    if (!latitude || !longitude) {
      return res.status(400).json({ error: 'latitude and longitude are required' });
    }

    const reports = await Report.find({
      location: {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [parseFloat(longitude), parseFloat(latitude)],
          },
          $maxDistance: parseInt(radius), // meters
        },
      },
      flagged: false,
      spamScore: { $lt: 0.7 },
      createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }, // last 24h
    })
      .populate('userId', 'username')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .lean();

    res.json(reports);
  } catch (err) {
    logger.error('Failed to fetch nearby reports:', err);
    res.status(500).json({ error: 'Failed to fetch reports' });
  }
};

/**
 * Vote on a report (upvote/downvote).
 */
exports.voteReport = async (req, res) => {
  try {
    const { id } = req.params;
    const { vote } = req.body; // 'up' or 'down'

    if (!['up', 'down'].includes(vote)) {
      return res.status(400).json({ error: 'vote must be "up" or "down"' });
    }

    const report = await Report.findById(id);
    if (!report) return res.status(404).json({ error: 'Report not found' });

    // Check if user already voted
    const existingVote = report.votedBy.find(
      (v) => v.userId.toString() === req.userId
    );

    if (existingVote) {
      // Toggle or change vote
      if (existingVote.vote === vote) {
        // Remove vote
        report.votedBy = report.votedBy.filter(
          (v) => v.userId.toString() !== req.userId
        );
        if (vote === 'up') report.upvotes--;
        else report.downvotes--;
      } else {
        // Change vote
        existingVote.vote = vote;
        if (vote === 'up') {
          report.upvotes++;
          report.downvotes--;
        } else {
          report.downvotes++;
          report.upvotes--;
        }
      }
    } else {
      // New vote
      report.votedBy.push({ userId: req.userId, vote });
      if (vote === 'up') report.upvotes++;
      else report.downvotes++;
    }

    await report.save();
    res.json({ upvotes: report.upvotes, downvotes: report.downvotes });
  } catch (err) {
    logger.error('Vote failed:', err);
    res.status(500).json({ error: 'Vote failed' });
  }
};

/**
 * Flag a report as inappropriate/spam.
 */
exports.flagReport = async (req, res) => {
  try {
    const { id } = req.params;

    const report = await Report.findByIdAndUpdate(
      id,
      { $inc: { flagCount: 1 } },
      { new: true }
    );

    if (!report) return res.status(404).json({ error: 'Report not found' });

    // Auto-flag if enough reports
    if (report.flagCount >= 5) {
      report.flagged = true;
      await report.save();
    }

    res.json({ success: true, flagged: report.flagged });
  } catch (err) {
    logger.error('Flag failed:', err);
    res.status(500).json({ error: 'Flag failed' });
  }
};

/**
 * Get community leaderboard.
 */
exports.getLeaderboard = async (req, res) => {
  try {
    const { period = 'month', limit = 10 } = req.query;

    let dateFilter = {};
    if (period === 'week') {
      dateFilter = { createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } };
    } else if (period === 'month') {
      dateFilter = { createdAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } };
    }

    const leaderboard = await Report.aggregate([
      { $match: { flagged: false, ...dateFilter } },
      {
        $group: {
          _id: '$userId',
          reportCount: { $sum: 1 },
          totalUpvotes: { $sum: '$upvotes' },
        },
      },
      { $sort: { reportCount: -1 } },
      { $limit: parseInt(limit) },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'user',
        },
      },
      { $unwind: '$user' },
      {
        $project: {
          username: '$user.username',
          reportCount: 1,
          totalUpvotes: 1,
        },
      },
    ]);

    res.json(leaderboard);
  } catch (err) {
    logger.error('Leaderboard failed:', err);
    res.status(500).json({ error: 'Failed to fetch leaderboard' });
  }
};
