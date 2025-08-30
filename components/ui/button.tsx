import React from 'react';

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'default' | 'outline';
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ children, onClick, className = '', variant = 'default', ...rest }, ref) => {
    const baseStyles = 'px-3 py-2 text-sm rounded transition-all duration-200 font-medium inline-flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed';
    
    const variantStyles = {
      default: 'bg-slate-100 hover:bg-slate-200 text-slate-900',
      outline: 'border border-slate-200 bg-transparent hover:bg-slate-50 text-slate-900'
    };

    const finalClassName = `${baseStyles} ${variantStyles[variant]} ${className}`;

    return (
      <button 
        ref={ref} 
        onClick={onClick} 
        className={finalClassName} 
        {...rest}
      >
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';
