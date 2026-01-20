import QRCode from "qrcode";
import crypto from "crypto";

interface QRCodeData {
  shiftRegistrationId: number;
  employeeId: number;
  timestamp: number;
  signature: string;
}

const QR_SECRET = process.env.JWT_SECRET || "qr-secret-key";

/**
 * Generate signature cho QR code data
 */
const generateSignature = (data: string): string => {
  return crypto.createHmac("sha256", QR_SECRET).update(data).digest("hex");
};

/**
 * Verify signature của QR code
 */
const verifySignature = (data: string, signature: string): boolean => {
  const expectedSignature = generateSignature(data);
  return expectedSignature === signature;
};

/**
 * Generate QR code cho check-in
 */
export const generateCheckInQR = async (
  shiftRegistrationId: number,
  employeeId: number
): Promise<string> => {
  const timestamp = Date.now();
  const dataString = `${shiftRegistrationId}-${employeeId}-${timestamp}`;
  const signature = generateSignature(dataString);

  const qrData: QRCodeData = {
    shiftRegistrationId,
    employeeId,
    timestamp,
    signature,
  };

  // Generate QR code as base64 data URL
  const qrCodeDataURL = await QRCode.toDataURL(JSON.stringify(qrData), {
    errorCorrectionLevel: "H",
    type: "image/png",
    width: 300,
    margin: 1,
  });

  return qrCodeDataURL;
};

/**
 * Parse và verify QR code data
 */
export const parseQRCode = (qrDataString: string): QRCodeData | null => {
  try {
    const qrData: QRCodeData = JSON.parse(qrDataString);

    // Verify required fields
    if (
      !qrData.shiftRegistrationId ||
      !qrData.employeeId ||
      !qrData.timestamp ||
      !qrData.signature
    ) {
      return null;
    }

    // Verify signature
    const dataString = `${qrData.shiftRegistrationId}-${qrData.employeeId}-${qrData.timestamp}`;
    if (!verifySignature(dataString, qrData.signature)) {
      return null;
    }

    // Check timestamp expiry (QR valid for 5 minutes)
    const now = Date.now();
    const fiveMinutes = 5 * 60 * 1000;
    if (now - qrData.timestamp > fiveMinutes) {
      throw new Error("QR code đã hết hạn (quá 5 phút)");
    }

    return qrData;
  } catch (error) {
    if (error instanceof Error && error.message.includes("hết hạn")) {
      throw error;
    }
    return null;
  }
};

/**
 * Generate simple QR for shift (admin tạo trước)
 */
export const generateShiftQR = async (shiftId: number): Promise<string> => {
  const qrData = {
    type: "shift",
    shiftId,
    timestamp: Date.now(),
  };

  return await QRCode.toDataURL(JSON.stringify(qrData), {
    errorCorrectionLevel: "M",
    width: 200,
  });
};
