import React, { useState, useRef } from "react";
import API from "../utils/api";
import { formatPrice, hasValidPrice } from "../utils/formatPrice";
import "../styles/orders.css";

import PhoneInput, { validatePhone } from "./PhoneInput";

const MIN_QUANTITY = 1;
const MAX_QUANTITY = 99;

const parseRawQuantity = (value) => {
  if (typeof value !== "string" || !/^\d+$/.test(value)) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) ? parsed : null;
};

const parseValidQuantity = (value) => {
  const parsed = parseRawQuantity(value);
  return parsed !== null && parsed >= MIN_QUANTITY && parsed <= MAX_QUANTITY
    ? parsed
    : null;
};

const getQuantityValidationError = (raw) => {
  const parsed = parseRawQuantity(raw);
  if (parsed === null || parsed < MIN_QUANTITY) {
    return "Quantity must be at least 1";
  }
  if (parsed > MAX_QUANTITY) {
    return `Quantity cannot exceed ${MAX_QUANTITY}`;
  }
  return null;
};

const OrderModal = ({ food, onClose, onSuccess }) => {
  const [quantity, setQuantity] = useState("1");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const isSubmittingRef = useRef(false);

  if (!food) return null;

  const rawNumericQuantity = parseRawQuantity(quantity);
  const validQuantity = parseValidQuantity(quantity);
  const partnerName =
    food.foodPartner?.name || food.foodPartnerName || "Restaurant";
  const unitPriceValid = hasValidPrice(food.price);
  const formattedUnitPrice = formatPrice(food.price);
  const calculatedTotal =
    unitPriceValid && validQuantity !== null
      ? Math.round(food.price * validQuantity * 100) / 100
      : null;
  const formattedTotal = formatPrice(calculatedTotal);

  const clearQuantityError = () => {
    setErrors((prev) => {
      if (!prev.quantity) return prev;
      const next = { ...prev };
      delete next.quantity;
      return next;
    });
  };

  const handleQuantityChange = (e) => {
    const raw = e.target.value;
    if (!/^\d*$/.test(raw)) return;

    setQuantity(raw);

    if (raw === "") {
      clearQuantityError();
      return;
    }

    const qtyError = getQuantityValidationError(raw);
    if (qtyError) {
      setErrors((prev) => ({
        ...prev,
        quantity: qtyError,
      }));
    } else {
      clearQuantityError();
    }
  };

  const handleQuantityBlur = () => {
    const qtyError = getQuantityValidationError(quantity);
    if (qtyError) {
      setErrors((prev) => ({
        ...prev,
        quantity: qtyError,
      }));
      return;
    }
    if (quantity !== String(validQuantity)) {
      setQuantity(String(validQuantity));
    }
    clearQuantityError();
  };

  const handleIncrement = () => {
    if (rawNumericQuantity !== null && rawNumericQuantity >= MAX_QUANTITY) return;
    const nextQty = validQuantity !== null ? validQuantity + 1 : MIN_QUANTITY;
    setQuantity(String(nextQty));
    clearQuantityError();
  };

  const handleDecrement = () => {
    if (validQuantity === null || validQuantity <= MIN_QUANTITY) return;
    setQuantity(String(validQuantity - 1));
    clearQuantityError();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading || isSubmittingRef.current) return;
    setErrors({});
    let newErrors = {};

    if (!deliveryAddress.trim()) {
      newErrors.deliveryAddress = "Delivery address is required";
    }

    const [countryCode, ...phoneParts] = contactPhone.split(" ");
    const phoneError = validatePhone(countryCode || '+91', phoneParts.join(" ") || contactPhone);
    if (phoneError) {
      newErrors.contactPhone = phoneError;
    }

    const qtyError = getQuantityValidationError(quantity);
    if (qtyError) {
      newErrors.quantity = qtyError;
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    isSubmittingRef.current = true;
    setLoading(true);

    try {
      const response = await API.post("/api/orders", {
        foodId: food._id,
        quantity: validQuantity,
        deliveryAddress: deliveryAddress.trim(),
        contactPhone: contactPhone.trim(),
      });

      if (onSuccess) {
        onSuccess(response.data.order);
      }
      onClose();
    } catch (err) {
      console.error("Order placement error:", err);
      setErrors({ form: err.response?.data?.message || "Failed to place order. Please try again." });
    } finally {
      setLoading(false);
      isSubmittingRef.current = false;
    }
  };

  return (
    <div className="order-modal-backdrop" onClick={onClose}>
      <div
        className="order-modal-card"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="order-modal-header">
          <h2 className="order-modal-title">Order Meal</h2>
          <button
            className="order-modal-close"
            onClick={onClose}
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        <div className="order-modal-food-info">
          <div className="order-modal-food-name-row">
            <div className="order-modal-food-name">{food.name}</div>
            {formattedUnitPrice && (
              <span className="order-modal-unit-price">{formattedUnitPrice} / item</span>
            )}
          </div>
          <div className="order-modal-food-partner">From: {partnerName}</div>
        </div>

        {errors.form && <div className="order-modal-error">{errors.form}</div>}

        <form className="order-modal-form" onSubmit={handleSubmit} noValidate>
          <div>
            <label htmlFor="order-quantity-input" className="order-modal-label">Quantity</label>
            <div className={`order-qty-control ${errors.quantity ? 'input-error' : ''}`}>
              <button
                type="button"
                className="order-qty-btn order-qty-btn--dec"
                onClick={handleDecrement}
                disabled={loading || validQuantity === null || validQuantity <= MIN_QUANTITY}
                aria-label="Decrease quantity"
              >
                −
              </button>
              <input
                id="order-quantity-input"
                className="order-qty-input"
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                aria-invalid={Boolean(errors.quantity)}
                value={quantity}
                onChange={handleQuantityChange}
                onBlur={handleQuantityBlur}
                disabled={loading}
              />
              <button
                type="button"
                className="order-qty-btn order-qty-btn--inc"
                onClick={handleIncrement}
                disabled={loading || (rawNumericQuantity !== null && rawNumericQuantity >= MAX_QUANTITY)}
                aria-label="Increase quantity"
              >
                +
              </button>
            </div>
            {errors.quantity && <span style={{ color: '#f43f5e', fontSize: '12px', marginTop: '4px', display: 'block' }}>{errors.quantity}</span>}
          </div>

          <div>
            <label className="order-modal-label">Delivery Address</label>
            <textarea
              className={`order-modal-textarea ${errors.deliveryAddress ? 'input-error' : ''}`}
              rows="3"
              placeholder="Enter full delivery address with landmark..."
              value={deliveryAddress}
              onChange={(e) => setDeliveryAddress(e.target.value)}
              required
              style={errors.deliveryAddress ? { border: '1px solid #f43f5e' } : {}}
            />
            {errors.deliveryAddress && <span style={{ color: '#f43f5e', fontSize: '12px', marginTop: '2px', display: 'block' }}>{errors.deliveryAddress}</span>}
          </div>

          <div>
            <label className="order-modal-label">Contact Phone</label>
            <PhoneInput 
              value={contactPhone} 
              onChange={setContactPhone} 
              error={errors.contactPhone} 
            />
          </div>

          <div className="order-modal-summary">
            <div className="order-modal-summary-row">
              <span>Price per item</span>
              <span>{formattedUnitPrice || "Not set"}</span>
            </div>
            <div className="order-modal-summary-row">
              <span>Quantity</span>
              <span>× {validQuantity ?? "—"}</span>
            </div>
            <div className="order-modal-summary-total">
              <span>Total Amount</span>
              <span>{formattedTotal || "N/A"}</span>
            </div>
          </div>

          <div className="order-modal-footer">
            <button
              type="button"
              className="order-modal-btn-cancel"
              onClick={onClose}
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="order-modal-btn-submit"
              disabled={loading}
            >
              {loading
                ? "Placing…"
                : formattedTotal
                  ? `Confirm Order (${formattedTotal})`
                  : "Confirm Order"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default OrderModal;
