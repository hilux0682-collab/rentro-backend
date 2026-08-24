import { Response } from 'express';
import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { Tenant } from '../models/Tenant.js';
import { generateToken } from '../utils/jwt.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';
import { AuthenticatedRequest } from '../middleware/auth.js';

export const ownerLogin = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email: email.toLowerCase(), role: 'owner' }).select('+password');
    if (!user || !user.password) {
      return sendError(res, 'Invalid credentials', 401);
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return sendError(res, 'Invalid credentials', 401);
    }

    const token = generateToken({
      userId: (user._id as any).toString(),
      role: 'owner',
      email: user.email,
    });

    const userObj = user.toObject();
    delete userObj.password;

    return sendSuccess(res, 'Owner login successful', { user: userObj, token });
  } catch (error: any) {
    return sendError(res, error.message || 'Server error', 500);
  }
};

export const tenantLogin = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { mobileNumber, password } = req.body;

    const user = await User.findOne({ mobileNumber, role: 'tenant' }).select('+password');
    if (!user || !user.password) {
      return sendError(res, 'Invalid credentials. Please check your mobile number and password.', 401);
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return sendError(res, 'Invalid credentials', 401);
    }

    const tenant = await Tenant.findOne({ user: user._id }).populate('property');

    const token = generateToken({
      userId: (user._id as any).toString(),
      role: 'tenant',
      tenantId: tenant ? (tenant._id as any).toString() : undefined,
      mobileNumber: user.mobileNumber,
    });

    const userObj = user.toObject();
    delete userObj.password;

    return sendSuccess(res, 'Tenant login successful', {
      user: userObj,
      tenant,
      token,
    });
  } catch (error: any) {
    return sendError(res, error.message || 'Server error', 500);
  }
};

export const getMe = async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) {
      return sendError(res, 'Unauthorized', 401);
    }

    const user = await User.findById(req.user.userId);
    if (!user) {
      return sendError(res, 'User not found', 44);
    }

    let tenantData = null;
    if (user.role === 'tenant') {
      tenantData = await Tenant.findOne({ user: user._id }).populate('property owner');
    }

    return sendSuccess(res, 'User profile fetched successfully', {
      user,
      tenant: tenantData,
    });
  } catch (error: any) {
    return sendError(res, error.message || 'Server error', 500);
  }
};

export const changePassword = async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (!req.user) {
      return sendError(res, 'Unauthorized', 401);
    }

    const { oldPassword, newPassword } = req.body;

    const user = await User.findById(req.user.userId).select('+password');
    if (!user || !user.password) {
      return sendError(res, 'User not found', 404);
    }

    const isMatch = await bcrypt.compare(oldPassword, user.password);
    if (!isMatch) {
      return sendError(res, 'Incorrect current password', 400);
    }

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(newPassword, salt);
    await user.save();

    return sendSuccess(res, 'Password changed successfully');
  } catch (error: any) {
    return sendError(res, error.message || 'Server error', 500);
  }
};
