const mongoose = require('mongoose');

const complaintSchema = new mongoose.Schema({
  student:     { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  category:    { type: String, enum: ['Plumbing', 'Electrical', 'Furniture', 'Cleanliness', 'Network', 'Other'], required: true },
  description: { type: String, required: true, minlength: 10 },
  priority:    { type: String, enum: ['Low', 'Medium', 'High'], default: 'Medium' },
  status:      { type: String, enum: ['Pending', 'In Progress', 'Resolved', 'Closed'], default: 'Pending' },
  roomNo:      { type: String },
  adminNote:   { type: String },
}, { timestamps: true });

module.exports = mongoose.model('Complaint', complaintSchema);
