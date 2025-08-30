import React from "react";

export const Card = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(function Card(
  { children, className = "", ...props },
  ref
) {
  return (
    <div ref={ref} {...props} className={`rounded-2xl border bg-white ${className}`}>
      {children}
    </div>
  );
});
Card.displayName = "Card";

export const CardContent = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(function CardContent(
  { children, className = "", ...props },
  ref
) {
  return (
    <div ref={ref} {...props} className={`p-4 ${className}`}>
      {children}
    </div>
  );
});
CardContent.displayName = "CardContent";

export const CardHeader = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(function CardHeader(
  { children, className = "", ...props },
  ref
) {
  return (
    <div ref={ref} {...props} className={`px-4 pt-4 ${className}`}>
      {children}
    </div>
  );
});
CardHeader.displayName = "CardHeader";

export const CardTitle = React.forwardRef<HTMLHeadingElement, React.HTMLAttributes<HTMLHeadingElement>>(function CardTitle(
  { children, className = "", ...props },
  ref
) {
  return (
    <h3 ref={ref} {...props} className={`text-lg font-medium ${className}`}>
      {children}
    </h3>
  );
});
CardTitle.displayName = "CardTitle";
