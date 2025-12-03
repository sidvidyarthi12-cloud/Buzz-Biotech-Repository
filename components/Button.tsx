

import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  children: React.ReactNode;
}

const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  children,
  className,
  ...props
}) => {
  const baseStyles = 'font-semibold rounded-lg focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-200';

  const variantStyles = {
    primary: 'bg-primary text-white hover:bg-primary-dark focus:ring-accent-blue',
    secondary: 'bg-secondary text-white hover:bg-secondary-dark focus:ring-accent-blue',
    danger: 'bg-danger text-white hover:bg-danger-dark focus:ring-accent-blue',
    ghost: 'bg-transparent text-text-primary border border-accent-gold hover:bg-accent-gold/10 dark:text-accent-gold dark:hover:bg-accent-gold/20 focus:ring-accent-blue',
  };

  const sizeStyles = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2 text-base',
    lg: 'px-6 py-3 text-lg',
  };

  const combinedClassName = `${baseStyles} ${variantStyles[variant]} ${sizeStyles[size]} ${className}`;

  return (
    <button className={combinedClassName} {...props}>
      {children}
    </button>
  );
};

export default Button;