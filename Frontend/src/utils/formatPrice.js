export const hasValidPrice = (price) =>
  typeof price === 'number' && Number.isFinite(price) && price > 0;

export const formatPrice = (price) => {
  if (!hasValidPrice(price)) return null;
  return Number.isInteger(price) ? `₹${price}` : `₹${price.toFixed(2)}`;
};
