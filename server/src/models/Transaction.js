import mongoose from 'mongoose';

const transactionSchema = new mongoose.Schema(
  {
    referenceId: { type: String, required: true, unique: true, index: true },
    idempotencyKey: { type: String, unique: true, sparse: true },
    type: { type: String, enum: ['DEPOSIT', 'WITHDRAWAL', 'TRANSFER'], required: true, index: true },
    amount: { type: Number, required: true, min: 0.01 },
    status: { type: String, enum: ['COMPLETED', 'FAILED', 'PENDING'], default: 'COMPLETED', index: true },
    senderAccountId: { type: mongoose.Schema.Types.ObjectId, ref: 'Account', default: null, index: true },
    receiverAccountId: { type: mongoose.Schema.Types.ObjectId, ref: 'Account', default: null, index: true },
    description: { type: String, default: '' },
    balanceAfter: { type: Number, default: null },
  },
  { timestamps: true }
);

transactionSchema.index({ createdAt: -1 });

export const Transaction = mongoose.models.Transaction || mongoose.model('Transaction', transactionSchema);
