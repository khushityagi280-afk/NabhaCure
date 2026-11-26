/**
 * Geospatial helper utilities.
 */

const EARTH_RADIUS_KM = 6371;

/**
 * Convert degrees to radians.
 */
const toRad = (deg) => (deg * Math.PI) / 180;

/**
 * Haversine formula to calculate the great-circle distance between two points.
 * Returns distance in kilometers. This is a straight-line (as-the-crow-flies)
 * distance, NOT road distance.
 *
 * @param {number} lat1
 * @param {number} lng1
 * @param {number} lat2
 * @param {number} lng2
 * @returns {number} distance in km
 */
export function haversineDistance(lat1, lng1, lat2, lng2) {
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_KM * c;
}

/**
 * Validate that a value is a valid number within lat/lng bounds.
 */
export function isValidCoordinate(lat, lng) {
  return (
    typeof lat === "number" &&
    typeof lng === "number" &&
    !Number.isNaN(lat) &&
    !Number.isNaN(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

/**
 * Build a MongoDB geoWithin query for finding documents within a radius (in meters).
 * Uses centerSphere which expects radians.
 * @param {number} lat
 * @param {number} lng
 * @param {number} maxDistanceKm
 */
export function geoWithinQuery(lat, lng, maxDistanceKm = 50) {
  const radius = maxDistanceKm / EARTH_RADIUS_KM; // convert km to radians
  return {
    $geoWithin: {
      $centerSphere: [[lng, lat], radius],
    },
  };
}

export default { haversineDistance, isValidCoordinate, geoWithinQuery };
