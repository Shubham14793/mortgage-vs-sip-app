import React from 'react';

type LabelProps = React.LabelHTMLAttributes<HTMLLabelElement>;

export const Label = React.forwardRef<HTMLLabelElement, LabelProps>(
  ({ className = '', ...rest }, ref) => {
    return <label ref={ref} className={`text-sm font-medium text-gray-700 ${className}`} {...rest} />;
  }
);

Label.displayName = 'Label';
