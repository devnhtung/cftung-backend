import { getDistance } from "geolib";

// Lấy tọa độ quán từ env
const SHOP_LATITUDE = parseFloat(process.env.SHOP_LATITUDE || "0");
const SHOP_LONGITUDE = parseFloat(process.env.SHOP_LONGITUDE || "0");
const GPS_RADIUS_METERS = parseInt(process.env.GPS_RADIUS_METERS || "50");

interface Coordinates {
  latitude: number;
  longitude: number;
}

/**
 * Kiểm tra vị trí có trong bán kính cho phép không
 */
export const validateLocation = (
  userLat: number,
  userLong: number
): boolean => {
  if (SHOP_LATITUDE === 0 || SHOP_LONGITUDE === 0) {
    console.warn("⚠️ Shop coordinates not configured, GPS validation disabled");
    return true; // Disable validation nếu chưa config
  }

  const distance = getDistance(
    { latitude: SHOP_LATITUDE, longitude: SHOP_LONGITUDE },
    { latitude: userLat, longitude: userLong }
  );

  return distance <= GPS_RADIUS_METERS;
};

/**
 * Tính khoảng cách từ vị trí đến quán (meters)
 */
export const getDistanceFromShop = (
  userLat: number,
  userLong: number
): number => {
  return getDistance(
    { latitude: SHOP_LATITUDE, longitude: SHOP_LONGITUDE },
    { latitude: userLat, longitude: userLong }
  );
};

/**
 * Validate coordinates format
 */
export const isValidCoordinates = (lat: number, long: number): boolean => {
  return (
    lat >= -90 &&
    lat <= 90 &&
    long >= -180 &&
    long <= 180 &&
    !isNaN(lat) &&
    !isNaN(long)
  );
};

/**
 * Get shop coordinates
 */
export const getShopCoordinates = (): Coordinates => {
  return {
    latitude: SHOP_LATITUDE,
    longitude: SHOP_LONGITUDE,
  };
};
