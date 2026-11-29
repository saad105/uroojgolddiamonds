import React from 'react';
import { formatINR } from '../lib/format.js';

/**
 * Shows a gold rate, or a pulsing placeholder while the live rate is being fetched.
 * Pass `value` (number, formatted as ₹) or `children` (already formatted text).
 */
const RateValue = ({ loading, value, children, width = 'w-16' }) =>
  loading ? (
    <span
      className={`inline-block align-middle ${width} h-[0.8em] rounded-sm bg-current opacity-30 animate-pulse`}
      role="status"
      aria-label="Loading live rate"
    />
  ) : (
    <>{children ?? formatINR(value)}</>
  );

export default RateValue;
