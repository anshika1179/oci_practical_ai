import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    action: { type: String, required: true, index: true },
    resource: { type: String, default: '' },
    details: { type: mongoose.Schema.Types.Mixed, default: {} },
    source: { type: String, enum: ['WEB', 'MCP', 'AI_ASSISTANT', 'SYSTEM'], default: 'WEB' },
  },
  { timestamps: true }
);

export const AuditLog = mongoose.models.AuditLog || mongoose.model('AuditLog', auditLogSchema);
