import React, { forwardRef } from 'react';

const TextFeild = forwardRef(({ label, error, className = '', ...props }, ref) => {
  return (
    <div className="form-group">
      {label && <label>{label}</label>}
      <input
        ref={ref}
        className={`form-input ${error ? 'error' : ''} ${className}`}
        {...props}
      />
      {error && <span className="error-message">{error.message}</span>}
    </div>
  );
});

TextFeild.displayName = 'TextFeild';

export default TextFeild;
