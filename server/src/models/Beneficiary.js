import mongoose from 'mongoose';

const beneficiarySchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true },
    accountNumber: { type: String, required: true, trim: true },
    bankName: { type: String, default: 'BankSphere Demo Bank', trim: true },
    nickname: { type: String, default: '', trim: true },
  },
  { timestamps: true }
);

beneficiarySchema.index({ userId: 1, accountNumber: 1 }, { unique: true });

export const Beneficiary = mongoose.models.Beneficiary || mongoose.model('Beneficiary', beneficiarySchema);
