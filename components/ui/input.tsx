import React from 'react';

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`border p-2 rounded ${props.className ?? ''}`} {...props} />;
}
