import mongoose from 'mongoose';

const accountSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    accountNumber: { type: String, required: true, unique: true, index: true },
    accountType: { type: String, enum: ['SAVINGS', 'CHECKING'], default: 'SAVINGS' },
    balance: { type: Number, required: true, default: 0, min: 0 },
    currency: { type: String, default: 'INR' },
    status: { type: String, enum: ['ACTIVE', 'FROZEN', 'CLOSED'], default: 'ACTIVE' },
  },
  { timestamps: true }
);

export const Account = mongoose.models.Account || mongoose.model('Account', accountSchema);
